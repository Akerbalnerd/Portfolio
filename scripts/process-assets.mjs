#!/usr/bin/env node
/**
 * Build-time asset pipeline.
 *
 * For every folder in projects/<slug>/ this script:
 *   - converts CAD STEP files   (projects/<slug>/cad/*.step|*.stp)          -> compressed GLB
 *   - converts PCB STEP files   (projects/<slug>/pcb/[<board>/]*.step)      -> compressed GLB
 *   - renders PCB Gerber sets   (projects/<slug>/pcb/[<board>/]gerbers/ or *.zip) -> SVG (top, bottom, per-layer)
 *   - copies originals so visitors can download them
 *
 * Output goes to public/generated/<slug>/ and a manifest at src/generated/assets.json.
 * Results are cached by content hash in .cache/assets so unchanged files are not reconverted.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, copyFileSync } from 'node:fs';
import { basename, extname, join, relative } from 'node:path';
import { createRequire } from 'node:module';
import { unzipSync, zipSync } from 'fflate';

const require = createRequire(import.meta.url);
const PIPELINE_VERSION = '8';
const ROOT = process.cwd();
const PROJECTS = join(ROOT, 'projects');
const OUT = join(ROOT, 'public', 'generated');
const CACHE = join(ROOT, '.cache', 'assets');
const MANIFEST = join(ROOT, 'src', 'generated', 'assets.json');

const STEP_EXT = new Set(['.step', '.stp']);
const GERBER_EXT = new Set([
  '.gbr', '.ger', '.gtl', '.gbl', '.gts', '.gbs', '.gto', '.gbo', '.gtp', '.gbp', '.gko', '.gm1', '.gml', '.gm',
  '.g1', '.g2', '.g3', '.g4', '.gl1', '.gl2', '.gl3', '.gl4', '.gp1', '.gp2', '.gpt', '.gpb', '.cmp', '.sol',
  '.stc', '.sts', '.plc', '.pls', '.crc', '.crs', '.drl', '.xln', '.exc', '.drd', '.txt', '.nc', '.tap', '.out', '.oln',
]);

const log = (...a) => console.log('[assets]', ...a);
const ensureDir = (d) => mkdirSync(d, { recursive: true });
const hash = (...parts) => {
  const h = createHash('sha256').update(PIPELINE_VERSION);
  for (const p of parts) h.update(p);
  return h.digest('hex').slice(0, 20);
};
const isDir = (p) => existsSync(p) && statSync(p).isDirectory();
const ls = (d) => (isDir(d) ? readdirSync(d).filter((f) => !f.startsWith('.')).sort() : []);
/** URL-safe file name stem: "Part Studio 1 (1)" -> "part-studio-1-1". */
const safeName = (name) =>
  name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'file';
const humanize = (name) =>
  basename(name, extname(name)).replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

// ---------------------------------------------------------------------------
// STEP -> GLB
// ---------------------------------------------------------------------------
let occtPromise;
async function getOcct() {
  if (!occtPromise) {
    const occtimportjs = require('occt-import-js');
    occtPromise = occtimportjs();
  }
  return occtPromise;
}

let gltf;
async function getGltf() {
  if (!gltf) {
    const core = await import('@gltf-transform/core');
    const ext = await import('@gltf-transform/extensions');
    const fns = await import('@gltf-transform/functions');
    const { MeshoptEncoder } = await import('meshoptimizer');
    await MeshoptEncoder.ready;
    gltf = { ...core, ...ext, ...fns, MeshoptEncoder };
  }
  return gltf;
}

async function stepToGlb(stepBuffer) {
  const occt = await getOcct();
  const result = occt.ReadStepFile(new Uint8Array(stepBuffer), {
    linearUnit: 'millimeter',
    linearDeflectionType: 'bounding_box_ratio',
    linearDeflection: 0.0008,
    angularDeflection: 0.35,
  });
  if (!result.success || !result.meshes?.length) throw new Error('occt-import-js could not read the STEP file');

  const g = await getGltf();
  const doc = new g.Document().setLogger(new g.Logger(g.Logger.Verbosity.WARN));
  const buffer = doc.createBuffer();
  const scene = doc.createScene('model');
  // CAD is Z-up, glTF is Y-up: rotate -90deg about X on a root node.
  const root = doc.createNode('root').setRotation([-Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
  scene.addChild(root);

  const materials = new Map();
  const material = (rgb) => {
    // Missing or default-white colours get a neutral slate so shading reads well.
    const c = !rgb || rgb.every((v) => v > 0.96) ? [0.6, 0.65, 0.72] : rgb;
    const key = c.map((v) => v.toFixed(3)).join(',');
    if (!materials.has(key)) {
      const lum = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      const metallic = c[0] > 0.6 && c[1] > 0.45 && c[2] < 0.4 ? 0.85 : lum > 0.7 && Math.abs(c[0] - c[2]) < 0.06 ? 0.4 : 0.05;
      materials.set(key, doc.createMaterial(`m${materials.size}`)
        // STEP colours are sRGB; glTF base colours are linear.
        .setBaseColorFactor([...c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)), 1])
        .setMetallicFactor(metallic)
        .setRoughnessFactor(metallic > 0.5 ? 0.35 : 0.55)
        .setDoubleSided(true));
    }
    return materials.get(key);
  };

  let triangles = 0;
  for (const m of result.meshes) {
    const pos = new Float32Array(m.attributes.position.array);
    const nrm = m.attributes.normal ? new Float32Array(m.attributes.normal.array) : null;
    const idx = new Uint32Array(m.index.array);
    triangles += idx.length / 3;

    // Group triangles by colour (per B-rep face colour when present).
    const groups = new Map();
    const push = (rgb, from, to) => {
      const key = rgb ? rgb.join(',') : 'none';
      if (!groups.has(key)) groups.set(key, { rgb, tris: [] });
      groups.get(key).tris.push([from, to]);
    };
    if (m.brep_faces?.length) {
      for (const f of m.brep_faces) push(f.color ?? m.color, f.first, f.last);
    } else {
      push(m.color, 0, idx.length / 3 - 1);
    }

    const posAcc = doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buffer);
    const nrmAcc = nrm ? doc.createAccessor().setType('VEC3').setArray(nrm).setBuffer(buffer) : null;
    const mesh = doc.createMesh(m.name || 'part');
    for (const { rgb, tris } of groups.values()) {
      const count = tris.reduce((s, [a, b]) => s + (b - a + 1), 0);
      const sub = new Uint32Array(count * 3);
      let o = 0;
      for (const [a, b] of tris) {
        sub.set(idx.subarray(a * 3, (b + 1) * 3), o);
        o += (b - a + 1) * 3;
      }
      const prim = doc.createPrimitive()
        .setAttribute('POSITION', posAcc)
        .setIndices(doc.createAccessor().setType('SCALAR').setArray(sub).setBuffer(buffer))
        .setMaterial(material(rgb));
      if (nrmAcc) prim.setAttribute('NORMAL', nrmAcc);
      mesh.addPrimitive(prim);
    }
    root.addChild(doc.createNode(m.name || 'part').setMesh(mesh));
  }

  await doc.transform(
    g.dedup(),
    g.weld(),
    g.join({ keepNamed: false }),
    g.prune(),
    g.reorder({ encoder: g.MeshoptEncoder }),
    g.quantize({ quantizePosition: 16, quantizeNormal: 10 }),
  );
  doc.createExtension(g.EXTMeshoptCompression).setRequired(true).setEncoderOptions({
    method: g.EXTMeshoptCompression.EncoderMethod.QUANTIZE,
  });
  const io = new g.NodeIO().registerExtensions(g.ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': g.MeshoptEncoder });
  const glb = await io.writeBinary(doc);

  // Bounding box (mm, CAD axes) for display.
  let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const m of result.meshes) {
    const p = m.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
      if (p[i + k] < min[k]) min[k] = p[i + k];
      if (p[i + k] > max[k]) max[k] = p[i + k];
    }
  }
  return { glb: Buffer.from(glb), triangles, size: max.map((v, k) => +(v - min[k]).toFixed(1)), parts: result.meshes.length };
}

async function convertStep(file, outDir, relBase) {
  const buf = readFileSync(file);
  const key = hash(buf);
  const cachedGlb = join(CACHE, `${key}.glb`);
  const cachedMeta = join(CACHE, `${key}.json`);
  let meta;
  if (existsSync(cachedGlb) && existsSync(cachedMeta)) {
    meta = JSON.parse(readFileSync(cachedMeta, 'utf8'));
    log('cached  ', relative(ROOT, file));
  } else {
    const t = Date.now();
    const { glb, ...rest } = await stepToGlb(buf);
    writeFileSync(cachedGlb, glb);
    meta = { ...rest, glbBytes: glb.length };
    writeFileSync(cachedMeta, JSON.stringify(meta));
    log('STEP->GLB', relative(ROOT, file), `${(buf.length / 1024).toFixed(0)}kB -> ${(glb.length / 1024).toFixed(0)}kB`, `${Date.now() - t}ms`);
  }
  const stem = safeName(basename(file, extname(file)));
  const stepOut = `${stem}${extname(file).toLowerCase()}`;
  copyFileSync(cachedGlb, join(outDir, `${stem}.${key.slice(0, 8)}.glb`));
  copyFileSync(file, join(outDir, stepOut));
  return {
    name: basename(file),
    title: humanize(file),
    glb: `${relBase}/${stem}.${key.slice(0, 8)}.glb`,
    download: `${relBase}/${stepOut}`,
    stepBytes: buf.length,
    ...meta,
  };
}

// ---------------------------------------------------------------------------
// Gerber -> SVG
// ---------------------------------------------------------------------------
const LAYER_COLORS = {
  copper: '#d4a24c', soldermask: '#2f8f5b', silkscreen: '#f4f1ea', solderpaste: '#9aa3ad',
  outline: '#e05d44', drill: '#111111', drawing: '#7a7aff', drawingN: '#7a7aff',
};
const BOTTOM_COLORS = { copper: '#4f8fe0', soldermask: '#2f6f8f', silkscreen: '#c7b8f0', solderpaste: '#7f8890' };

function prefixIds(svg, prefix) {
  return svg
    .replace(/\sid="([^"]+)"/g, ` id="${prefix}-$1"`)
    .replace(/(xlink:href|href)="#([^"]+)"/g, `$1="#${prefix}-$2"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${prefix}-$1)`);
}

// Gerber X2 attributes (e.g. KiCad's "-CuIn1.gbr") identify layers that filename matching misses.
function x2Layer(data) {
  const m = /%TF\.FileFunction,([^*%]+)\*?%/.exec(Buffer.from(data).subarray(0, 4096).toString('latin1'));
  if (!m) return {};
  const [fn, ...rest] = m[1].split(',');
  const sideOf = (v) => (v === 'Top' ? 'top' : v === 'Bot' ? 'bottom' : v === 'Inr' ? 'inner' : null);
  const map = { Copper: 'copper', Soldermask: 'soldermask', Legend: 'silkscreen', Paste: 'solderpaste' };
  if (fn === 'Profile') return { type: 'outline', side: 'all' };
  if (!map[fn]) return {};
  const side = sideOf(fn === 'Copper' ? rest[1] : rest[0]);
  return side ? { type: map[fn], side } : {};
}

async function renderGerbers(files, id) {
  const stackup = require('pcb-stackup');
  const layers = files.map(({ name, data }) => ({ filename: name, gerber: Buffer.from(data), ...x2Layer(data) }));
  const s = await stackup(layers, {
    id,
    useOutline: true,
    color: { fr4: '#4a3a1c', cu: '#c8c8c8', cf: '#d9a440', sm: 'rgba(16, 92, 46, 0.86)', ss: '#f6f3ea', sp: '#a8aeb5', out: '#000' },
  });

  // Raw per-file layer composite, everything in mm*1000 and seen from the top.
  const known = s.layers.filter((l) => l.type && l.converter && l.converter.layer?.length);
  let box = [Infinity, Infinity, -Infinity, -Infinity];
  const parts = known.map((l, i) => {
    const c = l.converter;
    const k = c.units === 'in' ? 25.4 : 1;
    const [x, y, w, h] = c.viewBox;
    box = [Math.min(box[0], x * k), Math.min(box[1], y * k), Math.max(box[2], (x + w) * k), Math.max(box[3], (y + h) * k)];
    const color = (l.side === 'bottom' ? BOTTOM_COLORS[l.type] : null) ?? LAYER_COLORS[l.type] ?? '#888';
    const body = `<defs>${c.defs.join('')}</defs>${c.layer.join('')}`;
    return {
      meta: { file: l.filename, type: l.type, side: l.side, color },
      svg: `<g class="gl" data-layer="${i}" color="${color}" fill="${color}" stroke="${color}"${l.type === 'soldermask' ? ' opacity="0.55"' : ''}${k !== 1 ? ` transform="scale(${k})"` : ''}>${body}</g>`,
    };
  });
  const [bx, by, bx2, by2] = box;
  const pad = 0.03 * Math.max(bx2 - bx, by2 - by);
  const vb = [bx - pad, by - pad, bx2 - bx + 2 * pad, by2 - by + 2 * pad].map((v) => +v.toFixed(2));
  // Draw order: big fills first, drills last.
  const order = ['soldermask', 'copper', 'solderpaste', 'silkscreen', 'outline', 'drawing', 'drill'];
  const sortKey = (p) => (p.meta.side === 'bottom' ? 0 : p.meta.side === 'inner' ? 1 : 2) * 10 + order.indexOf(p.meta.type);
  const sorted = parts.map((p, i) => ({ ...p, i })).sort((a, b) => sortKey(a) - sortKey(b));
  const layersSvg =
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${vb.join(' ')}" ` +
    `width="${(vb[2] / 1000).toFixed(2)}mm" height="${(vb[3] / 1000).toFixed(2)}mm" ` +
    `stroke-linecap="round" stroke-linejoin="round" stroke-width="0" fill-rule="evenodd">` +
    `<g transform="translate(0,${(2 * vb[1] + vb[3]).toFixed(2)}) scale(1,-1)">${sorted.map((p) => p.svg).join('')}</g></svg>`;

  const copperCount = known.filter((l) => l.type === 'copper').length;
  return {
    top: prefixIds(s.top.svg, 'top'),
    bottom: prefixIds(s.bottom.svg, 'bot'),
    layersSvg: prefixIds(layersSvg, 'lay'),
    layers: parts.map((p) => p.meta),
    width: +(s.top.width * (s.top.units === 'in' ? 25.4 : 1)).toFixed(2),
    height: +(s.top.height * (s.top.units === 'in' ? 25.4 : 1)).toFixed(2),
    copperLayers: copperCount,
  };
}

function collectGerbers(dir) {
  const files = [];
  for (const f of ls(dir)) {
    const p = join(dir, f);
    if (isDir(p)) continue;
    if (GERBER_EXT.has(extname(f).toLowerCase()) || /\.(gbr|g\d+)$/i.test(f)) files.push({ name: f, data: readFileSync(p) });
  }
  return files;
}

async function convertGerberSet(source, files, outDir, relBase, boardSlug) {
  const key = hash(...files.flatMap((f) => [f.name, f.data]));
  const cached = join(CACHE, `${key}.gerber.json`);
  let data;
  if (existsSync(cached)) {
    data = JSON.parse(readFileSync(cached, 'utf8'));
    log('cached  ', source);
  } else {
    const t = Date.now();
    data = await renderGerbers(files, `pcb${key.slice(0, 6)}`);
    writeFileSync(cached, JSON.stringify(data));
    log('Gerber->SVG', source, `${files.length} files`, `${Date.now() - t}ms`);
  }
  const names = { top: `${boardSlug}-top.svg`, bottom: `${boardSlug}-bottom.svg`, layers: `${boardSlug}-layers.svg` };
  writeFileSync(join(outDir, names.top), data.top);
  writeFileSync(join(outDir, names.bottom), data.bottom);
  writeFileSync(join(outDir, names.layers), data.layersSvg);
  return {
    top: `${relBase}/${names.top}`,
    bottom: `${relBase}/${names.bottom}`,
    layersSvg: `${relBase}/${names.layers}`,
    layers: data.layers,
    width: data.width,
    height: data.height,
    copperLayers: data.copperLayers,
  };
}

async function processBoard(dir, name, outDir, relBase) {
  const board = { name, title: humanize(name) };
  const entries = ls(dir);
  const step = entries.find((f) => STEP_EXT.has(extname(f).toLowerCase()));
  if (step) board.model = await convertStep(join(dir, step), outDir, relBase);

  let gerberFiles = [];
  let download;
  const zip = entries.find((f) => extname(f).toLowerCase() === '.zip');
  if (zip) {
    const unz = unzipSync(readFileSync(join(dir, zip)));
    gerberFiles = Object.entries(unz)
      .filter(([n, d]) => d.length && !n.endsWith('/') && !n.startsWith('__MACOSX'))
      .map(([n, d]) => ({ name: basename(n), data: d }))
      .filter((f) => !f.name.startsWith('.'));
    const zout = `${safeName(basename(zip, extname(zip)))}.zip`;
    copyFileSync(join(dir, zip), join(outDir, zout));
    download = `${relBase}/${zout}`;
  } else {
    const gdir = isDir(join(dir, 'gerbers')) ? join(dir, 'gerbers') : dir;
    gerberFiles = collectGerbers(gdir);
    if (gerberFiles.length) {
      const zname = `${safeName(name)}-gerbers.zip`;
      writeFileSync(join(outDir, zname), zipSync(Object.fromEntries(gerberFiles.map((f) => [f.name, new Uint8Array(f.data)])), { mtime: new Date('2020-01-01') }));
      download = `${relBase}/${zname}`;
    }
  }
  if (gerberFiles.length) {
    board.gerber = await convertGerberSet(relative(ROOT, dir), gerberFiles, outDir, relBase, safeName(name));
    board.gerber.download = download;
    board.gerber.fileCount = gerberFiles.length;
  }
  return board.model || board.gerber ? board : null;
}

// ---------------------------------------------------------------------------
async function main() {
  ensureDir(CACHE);
  rmSync(OUT, { recursive: true, force: true });
  ensureDir(OUT);
  ensureDir(join(ROOT, 'src', 'generated'));

  const manifest = {};
  let failures = 0;
  for (const slug of ls(PROJECTS)) {
    const pdir = join(PROJECTS, slug);
    if (!isDir(pdir) || !existsSync(join(pdir, 'index.md'))) continue;
    const entry = { cad: [], pcb: [] };
    const outDir = join(OUT, slug);
    ensureDir(outDir);
    const relBase = `generated/${slug}`;

    for (const f of ls(join(pdir, 'cad'))) {
      if (!STEP_EXT.has(extname(f).toLowerCase())) continue;
      try {
        entry.cad.push(await convertStep(join(pdir, 'cad', f), outDir, relBase));
      } catch (e) {
        failures++;
        console.error(`[assets] FAILED ${slug}/cad/${f}:`, e.message);
      }
    }

    const pcbDir = join(pdir, 'pcb');
    const boardDirs = ls(pcbDir).filter((f) => isDir(join(pcbDir, f)) && f !== 'gerbers');
    const boards = boardDirs.length ? boardDirs.map((b) => [join(pcbDir, b), b]) : isDir(pcbDir) ? [[pcbDir, slug]] : [];
    for (const [dir, name] of boards) {
      try {
        const b = await processBoard(dir, name, outDir, relBase);
        if (b) entry.pcb.push(b);
      } catch (e) {
        failures++;
        console.error(`[assets] FAILED ${relative(ROOT, dir)}:`, e.message);
      }
    }
    manifest[slug] = entry;
  }
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
  log(`manifest written for ${Object.keys(manifest).length} project(s)`);
  if (failures && process.env.CI) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
