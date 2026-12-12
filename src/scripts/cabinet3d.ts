// @ts-nocheck — ported from the vanilla-JS 3D filing cabinet prototype.
/**
 * Immersive 3D filing cabinet for the home page. Lazily imported only when the 3D view is active.
 * Each project is a folder hanging in an open drawer; flip with drag/swipe, horizontal scroll,
 * arrow keys or the pager. Opening the front folder pulls it out and navigates to the project page.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export interface CabinetProject {
  slug: string;
  n: string;
  title: string;
  color: string;
  tags: string[];
  kind: string;
  year: string;
  date: string;
  summary: string;
  href: string;
  meta: string;
  specs: string[];
  cover?: string;
}

export interface Cabinet3D {
  setFilter(tag: string): void;
  dispose(): void;
}

const SERIF = '"Fraunces Variable", "Iowan Old Style", Georgia, serif';
const SANS = '"Inter Variable", -apple-system, "Segoe UI", Helvetica, Arial, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace';

export async function mountCabinet3D(root: HTMLElement, PROJECTS: CabinetProject[]): Promise<Cabinet3D> {
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionQuery.matches;
  const onMotion = (e) => { reducedMotion = e.matches; };
  motionQuery.addEventListener?.('change', onMotion);

  // Textures are drawn on canvases, so make sure the site fonts are ready first.
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load(`600 44px ${SERIF}`),
        document.fonts.load(`500 24px ${SANS}`),
        document.fonts.load(`600 20px ${MONO}`),
      ]),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
  } catch { /* fall back to system fonts */ }

  const q = (sel) => root.querySelector(sel);
  const stage = q('[data-stage]');
  const live = q('[data-live]');
  const dotsEl = q('[data-dots]');
  const empty = q('[data-empty]');
  const openLink = q('[data-open-link]');

  /** Indices of the folders that match the current filter, in drawer order. */
  let order = PROJECTS.map((_, i) => i);
  let rank = 0; // position within `order` of the front folder
  let hovered = -1;
  let openIndex = -1;
  let openStage = 0;
  let introStart = -1;
  let inView = false;
  let disposed = false;
  let navTimer = 0;

  const activeIndex = () => order[rank] ?? -1;
  const clampRank = (r) => Math.max(0, Math.min(order.length - 1, r));

  /* ---------------------------------------------------------------- */
  /* HUD                                                               */
  /* ---------------------------------------------------------------- */
  let dots = [];
  function buildDots() {
    dotsEl.replaceChildren();
    dots = order.map((pi, r) => {
      const p = PROJECTS[pi];
      const b = document.createElement('button');
      b.className = 'dot';
      b.type = 'button';
      b.style.setProperty('--c', p.color);
      b.setAttribute('aria-label', `Folder ${p.n}: ${p.title}`);
      b.addEventListener('click', () => go(r));
      dotsEl.appendChild(b);
      return b;
    });
  }

  function updateHud() {
    const has = order.length > 0;
    empty.hidden = has;
    root.classList.toggle('is-empty', !has);
    if (!has) return;
    const p = PROJECTS[activeIndex()];
    q('[data-num]').textContent = p.n;
    q('[data-num]').style.color = p.color;
    q('[data-title]').textContent = p.title;
    q('[data-meta]').textContent = p.meta;
    openLink.href = p.href;
    openLink.setAttribute('aria-label', `Open project: ${p.title}`);
    dots.forEach((d, r) => d.setAttribute('aria-current', r === rank ? 'true' : 'false'));
    q('[data-prev]').disabled = rank === 0;
    q('[data-next]').disabled = rank === order.length - 1;
    live.textContent = `Folder ${rank + 1} of ${order.length}: ${p.title}`;
  }

  /* ---------------------------------------------------------------- */
  /* Renderer                                                          */
  /* ---------------------------------------------------------------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  const isSmall = () => Math.min(innerWidth, innerHeight) < 560;
  renderer.setPixelRatio(Math.min(devicePixelRatio, isSmall() ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  stage.appendChild(renderer.domElement);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  scene.add(camera);
  const scrimMat = new THREE.MeshBasicMaterial({ color: 0x0c0b0a, transparent: true, opacity: 0, depthWrite: false });
  const scrim = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), scrimMat);
  scrim.position.z = -3.2;
  scrim.renderOrder = 5;
  scrim.visible = false;
  camera.add(scrim);

  scene.add(new THREE.HemisphereLight(0xfff1de, 0x2a221c, 0.55));
  const key = new THREE.DirectionalLight(0xffe6c7, 2.4);
  key.position.set(-3.2, 7.5, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(isSmall() ? 1024 : 2048, isSmall() ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xa9c2ff, 0.45);
  fill.position.set(4, 3, 3);
  scene.add(fill);
  const rim = new THREE.PointLight(0xffc98a, 6, 12, 2);
  rim.position.set(0, 3.2, -1.2);
  scene.add(rim);

  /* ---------------------------------------------------------------- */
  /* Texture helpers                                                   */
  /* ---------------------------------------------------------------- */
  function rng(seed) {
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  }
  function paperGrain(ctx, w, h, seed, alpha = 0.05) {
    const r = rng(seed);
    for (let k = 0; k < (w * h) / 220; k++) {
      ctx.fillStyle = r() > 0.5 ? `rgba(255,255,255,${alpha * r()})` : `rgba(0,0,0,${alpha * r()})`;
      ctx.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 1.2);
    }
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function shade(hex, amt) {
    const c = new THREE.Color(hex);
    const hsl = {}; c.getHSL(hsl);
    c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + amt)));
    return `#${c.getHexString()}`;
  }
  /** Shrink the font until the text fits (down to minPx), then ellipsize. */
  function fitText(ctx, text, maxW, weight, px, minPx, family) {
    let size = px;
    ctx.font = `${weight} ${size}px ${family}`;
    while (ctx.measureText(text).width > maxW && size > minPx) {
      size -= 1;
      ctx.font = `${weight} ${size}px ${family}`;
    }
    if (ctx.measureText(text).width <= maxW) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
    return `${t.trimEnd()}…`;
  }
  function wrap(ctx, text, maxW, maxLines) {
    const words = text.split(/\s+/);
    const lines = [];
    let line = '';
    for (const wd of words) {
      const test = line ? `${line} ${wd}` : wd;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = wd; } else line = test;
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      const kept = lines.slice(0, maxLines);
      let last = kept[maxLines - 1];
      while (last.length > 1 && ctx.measureText(`${last}…`).width > maxW) last = last.slice(0, -1);
      kept[maxLines - 1] = `${last.trimEnd()}…`;
      return kept;
    }
    return lines;
  }
  const inkOn = (hex) => {
    const c = new THREE.Color(hex);
    const L = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; // THREE.Color is linear
    return L > 0.179 ? '#211e1a' : '#ffffff';
  };

  /* ---------------------------------------------------------------- */
  /* Folder geometry                                                   */
  /* ---------------------------------------------------------------- */
  const W = 3.0, H = 2.0, TAB_W = 0.92, TAB_H = 0.24, COVER_H = 1.74, THICK = 0.012;
  const TAB_SLOPE = 0.07;
  const TAB_XS = [-1, 0, 1].map((k) => k * (W / 2 - TAB_W / 2 - TAB_SLOPE - 0.06));

  function remapUV(geo, w, h) {
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, pos.getY(i) / h);
    uv.needsUpdate = true;
  }
  function backGeometry(tabX) {
    const s = new THREE.Shape();
    const r = 0.05;
    s.moveTo(-W / 2, 0);
    s.lineTo(W / 2, 0);
    s.lineTo(W / 2, H);
    s.lineTo(tabX + TAB_W / 2 + TAB_SLOPE, H);
    s.quadraticCurveTo(tabX + TAB_W / 2 + 0.01, H, tabX + TAB_W / 2, H + 0.06);
    s.lineTo(tabX + TAB_W / 2 - 0.02, H + TAB_H - r);
    s.quadraticCurveTo(tabX + TAB_W / 2 - 0.03, H + TAB_H, tabX + TAB_W / 2 - 0.03 - r, H + TAB_H);
    s.lineTo(tabX - TAB_W / 2 + 0.03 + r, H + TAB_H);
    s.quadraticCurveTo(tabX - TAB_W / 2 + 0.03, H + TAB_H, tabX - TAB_W / 2 + 0.02, H + TAB_H - r);
    s.lineTo(tabX - TAB_W / 2, H + 0.06);
    s.quadraticCurveTo(tabX - TAB_W / 2 - 0.01, H, tabX - TAB_W / 2 - TAB_SLOPE, H);
    s.lineTo(-W / 2, H);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: THICK, bevelEnabled: false, curveSegments: 6 });
    remapUV(g, W, H + TAB_H);
    return g;
  }
  function coverGeometry() {
    const s = new THREE.Shape();
    const r = 0.04, w = W - 0.02;
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, COVER_H - r);
    s.quadraticCurveTo(w / 2, COVER_H, w / 2 - r, COVER_H);
    s.lineTo(-w / 2 + r, COVER_H);
    s.quadraticCurveTo(-w / 2, COVER_H, -w / 2, COVER_H - r);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: THICK, bevelEnabled: false, curveSegments: 4 });
    remapUV(g, w, COVER_H);
    return g;
  }

  function backTexture(p, i, tabX) {
    const w = 1024, h = Math.round((w * (H + TAB_H)) / W);
    return canvasTex(w, h, (ctx) => {
      ctx.fillStyle = shade(p.color, -0.04);
      ctx.fillRect(0, 0, w, h);
      paperGrain(ctx, w, h, 11 + i);
      ctx.strokeStyle = 'rgba(0,0,0,.12)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        const y = h - (0.05 + k * 0.035) * (h / (H + TAB_H)) * 2;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      const px = (x) => ((x + W / 2) / W) * w;
      const py = (y) => h - (y / (H + TAB_H)) * h;
      const lx = px(tabX - TAB_W / 2 + 0.08), rx = px(tabX + TAB_W / 2 - 0.08);
      const ty = py(H + TAB_H - 0.04), by = py(H + 0.03);
      ctx.fillStyle = '#fbf8f1';
      roundRect(ctx, lx, ty, rx - lx, by - ty, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.18)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = p.color;
      ctx.fillRect(lx, ty, 10, by - ty);
      ctx.fillStyle = '#2a2622';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round((by - ty) * 0.5)}px ${MONO}`;
      ctx.fillText(p.n, lx + 22, (ty + by) / 2 + 1);
      const tx = lx + 22 + (by - ty) * 0.95;
      const label = fitText(ctx, p.title.toUpperCase(), rx - tx - 14, 600, Math.round((by - ty) * 0.44), Math.round((by - ty) * 0.34), SANS);
      ctx.fillText(label, tx, (ty + by) / 2 + 1);
    });
  }

  function coverTexture(p, i) {
    const w = 1024, h = Math.round((w * COVER_H) / (W - 0.02));
    return canvasTex(w, h, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, shade(p.color, 0.04));
      g.addColorStop(1, shade(p.color, -0.03));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      paperGrain(ctx, w, h, 99 + i, 0.06);
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      ctx.fillRect(0, 0, w, 6);
      const sx = 52, sy = 46, sw = 560, sh = 178;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#fbf8f1';
      roundRect(ctx, sx, sy, sw, sh, 8); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(40,40,40,.15)';
      ctx.lineWidth = 1.5;
      for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(sx + 20, sy + 62 + k * 30); ctx.lineTo(sx + sw - 20, sy + 62 + k * 30); ctx.stroke(); }
      ctx.fillStyle = '#6d655b';
      ctx.font = `600 22px ${MONO}`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(`PROJECT ${p.n}  ·  ${p.year}`, sx + 22, sy + 40);
      ctx.fillStyle = '#211e1a';
      const t = fitText(ctx, p.title, sw - 44, 600, 44, 30, SERIF);
      ctx.fillText(t, sx + 22, sy + 98);
      ctx.fillStyle = '#4a443d';
      ctx.font = `500 24px ${SANS}`;
      ctx.fillText(fitText(ctx, p.tags.slice(0, 3).join(' · '), sw - 44, 500, 24, 18, SANS), sx + 22, sy + 150);
      // rubber stamp
      const ink = inkOn(p.color) === '#ffffff' ? 'rgba(255,255,255,.8)' : 'rgba(33,30,26,.7)';
      ctx.save();
      ctx.translate(w - 170, 140);
      ctx.rotate(-0.18);
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineWidth = 6;
      roundRect(ctx, -110, -46, 220, 92, 10); ctx.stroke();
      ctx.lineWidth = 2;
      roundRect(ctx, -100, -36, 200, 72, 6); ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const stamp = fitText(ctx, p.kind.toUpperCase(), 176, 800, 52, 26, SANS);
      ctx.fillText(stamp, 0, 3);
      ctx.restore();
    });
  }

  const FIG = { x: 60, y: 150, w: 420, h: 280 };
  function drawSketch(ctx, p, i) {
    const { x: fx, y: fy, w: fw, h: fh } = FIG;
    ctx.fillStyle = '#f7f3ea';
    ctx.fillRect(fx, fy, fw, fh);
    ctx.strokeStyle = 'rgba(40,70,120,.12)'; ctx.lineWidth = 1;
    for (let x = fx; x < fx + fw; x += 20) { ctx.beginPath(); ctx.moveTo(x, fy); ctx.lineTo(x, fy + fh); ctx.stroke(); }
    for (let y = fy; y < fy + fh; y += 20) { ctx.beginPath(); ctx.moveTo(fx, y); ctx.lineTo(fx + fw, y); ctx.stroke(); }
    ctx.save();
    ctx.translate(fx + fw / 2, fy + fh / 2);
    ctx.strokeStyle = p.color; ctx.lineWidth = 4;
    if (p.kind !== 'PCB') {
      const teeth = 12, ro = 100, ri = 82;
      ctx.beginPath();
      for (let k = 0; k <= teeth * 4; k++) {
        const a = (k / (teeth * 4)) * Math.PI * 2;
        const r = k % 4 < 2 ? ro : ri;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(-130, 0); ctx.lineTo(130, 0); ctx.moveTo(0, -125); ctx.lineTo(0, 125); ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeRect(-150, -100, 300, 200);
      ctx.lineWidth = 3;
      const r = rng(7 + i);
      for (let k = 0; k < 9; k++) {
        const y = -80 + k * 20, x0 = -130 + r() * 40;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + 60 + r() * 60, y);
        ctx.lineTo(x0 + 90 + r() * 60, y + 18 * (r() > 0.5 ? 1 : -1)); ctx.lineTo(130, y + 18); ctx.stroke();
      }
      ctx.fillStyle = '#2b2b2b';
      ctx.fillRect(-40, -30, 80, 60);
      ctx.fillStyle = '#c9a43a';
      for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(-130 + k * 52, 88, 7, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2;
    ctx.strokeRect(fx, fy, fw, fh);
  }

  function paperTexture(p, i, pw, ph) {
    const w = 1024, h = Math.round((w * ph) / pw);
    const tex = canvasTex(w, h, (ctx) => {
      ctx.fillStyle = '#f7f3ea';
      ctx.fillRect(0, 0, w, h);
      paperGrain(ctx, w, h, 300 + i, 0.035);
      ctx.fillStyle = p.color;
      ctx.fillRect(0, 0, w, 10);
      ctx.fillStyle = '#7a7064';
      ctx.font = `600 20px ${MONO}`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(fitText(ctx, `PROJECT ${p.n} — ${p.date.toUpperCase()}`, w - 120, 600, 20, 14, MONO), 60, 62);
      ctx.fillStyle = '#1f1c18';
      ctx.fillText(fitText(ctx, p.title, w - 120, 600, 48, 32, SERIF), 60, 122);
      drawSketch(ctx, p, i);
      ctx.fillStyle = '#2b2722';
      ctx.font = `400 22px ${SERIF}`;
      wrap(ctx, p.summary, w - 520 - 60, 9).forEach((ln, k) => ctx.fillText(ln, 520, 186 + k * 32));
      ctx.font = `500 19px ${SANS}`;
      ctx.fillStyle = '#4a443d';
      p.specs.slice(0, 3).forEach((s, k) => {
        ctx.fillText(fitText(ctx, `▪ ${s}`, w - 120, 500, 19, 14, SANS), 60, 486 + k * 32);
      });
    });
    if (p.cover) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (disposed) return;
        const ctx = tex.image.getContext('2d');
        const { x, y, w: fw, h: fh } = FIG;
        const s = Math.max(fw / img.naturalWidth, fh / img.naturalHeight);
        const sw = fw / s, sh = fh / s;
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, fw, fh); ctx.clip();
        ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, fw, fh);
        ctx.restore();
        ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2;
        ctx.strokeRect(x, y, fw, fh);
        tex.needsUpdate = true;
        requestRender();
      };
      img.src = p.cover;
    }
    return tex;
  }

  /* ---------------------------------------------------------------- */
  /* Cabinet + drawer                                                  */
  /* ---------------------------------------------------------------- */
  const steel = new THREE.MeshStandardMaterial({ color: 0x44464d, metalness: 0.55, roughness: 0.42 });
  const steelInner = new THREE.MeshStandardMaterial({ color: 0x28292e, metalness: 0.4, roughness: 0.6 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe2ded6, metalness: 1, roughness: 0.22 });
  const shadowBlack = new THREE.MeshBasicMaterial({ color: 0x070707 });

  const drawer = new THREE.Group();
  scene.add(drawer);

  const IN_X = 1.68, WALL_H = 1.0, Z_FRONT = 1.05, Z_BACK = -1.9, WT = 0.05;
  function box(w, h, d, mat, x, y, z, r = 0.012) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  const depth = Z_FRONT - Z_BACK;
  drawer.add(box(IN_X * 2 + WT * 2, WT, depth, steelInner, 0, -WT / 2, (Z_FRONT + Z_BACK) / 2));
  drawer.add(box(WT, WALL_H, depth, steel, -IN_X - WT / 2, WALL_H / 2 - WT, (Z_FRONT + Z_BACK) / 2));
  drawer.add(box(WT, WALL_H, depth, steel, IN_X + WT / 2, WALL_H / 2 - WT, (Z_FRONT + Z_BACK) / 2));
  drawer.add(box(IN_X * 2 + WT * 2, WALL_H, WT, steel, 0, WALL_H / 2 - WT, Z_BACK - WT / 2));
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, depth, 12), chrome);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(s * (IN_X - 0.02), WALL_H - WT + 0.02, (Z_FRONT + Z_BACK) / 2);
    rail.castShadow = true;
    drawer.add(rail);
  }
  const FRONT_W = 3.95, FRONT_H = 1.32;
  drawer.add(box(FRONT_W, FRONT_H, 0.1, steel, 0, 1.06 - FRONT_H / 2, Z_FRONT + 0.05, 0.03));
  const fz = Z_FRONT + 0.1;
  const handleBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 1.0, 6, 16), chrome);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 0.36, fz + 0.1);
  handleBar.castShadow = true;
  drawer.add(handleBar);
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.12, 12), chrome);
    post.rotation.x = Math.PI / 2;
    post.position.set(s * 0.52, 0.36, fz + 0.05);
    drawer.add(post);
  }
  const labelHolder = box(1.1, 0.34, 0.03, chrome, 0, 0.78, fz + 0.01, 0.01);
  drawer.add(labelHolder);
  const years = PROJECTS.map((p) => +p.year).filter(Boolean);
  const span = years.length ? (Math.min(...years) === Math.max(...years) ? `${years[0]}` : `${Math.min(...years)}–${Math.max(...years)}`) : '';
  const labelCard = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 0.26),
    new THREE.MeshStandardMaterial({
      roughness: 0.85,
      map: canvasTex(512, 130, (ctx, w, h) => {
        ctx.fillStyle = '#f4efe3'; ctx.fillRect(0, 0, w, h);
        paperGrain(ctx, w, h, 5);
        ctx.fillStyle = '#2a2622'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `600 46px ${SERIF}`; ctx.fillText('Projects', w / 2, 52);
        ctx.font = `500 20px ${MONO}`; ctx.fillStyle = '#6d655b';
        ctx.fillText(`${PROJECTS.length} FILES${span ? ` · ${span}` : ''}`, w / 2, 100);
      }),
    }),
  );
  labelCard.position.set(0, 0.78, fz + 0.03);
  drawer.add(labelCard);

  const cabinet = new THREE.Group();
  scene.add(cabinet);
  const CAB_W = 4.15, CAB_TOP = 1.42, CAB_FRONT = -2.0;
  cabinet.add(box(CAB_W, 8, 4.5, steel, 0, CAB_TOP - 4, CAB_FRONT - 2.25, 0.05));
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(FRONT_W - 0.02, FRONT_H + 0.02), shadowBlack);
  slot.position.set(0, 1.06 - FRONT_H / 2, CAB_FRONT + 0.002);
  cabinet.add(slot);
  for (let k = 1; k <= 2; k++) {
    const y = 1.06 - FRONT_H / 2 - k * (FRONT_H + 0.08);
    cabinet.add(box(FRONT_W, FRONT_H, 0.08, steel, 0, y, CAB_FRONT + 0.04, 0.03));
    const hb = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 1.0, 6, 16), chrome);
    hb.rotation.z = Math.PI / 2;
    hb.position.set(0, y - 0.1, CAB_FRONT + 0.18);
    cabinet.add(hb);
  }

  /* ---------------------------------------------------------------- */
  /* Label cards on the drawer front (About, Résumé)                    */
  /* They flank the "Projects" plate, in front of every folder, so the  */
  /* folders standing in the drawer can never cover them.               */
  /* Each card is mirrored by a real <a> overlaid on its screen footprint */
  /* ---------------------------------------------------------------- */
  const CARD_W = 0.95, CARD_H = 0.43;
  /** Level with the "Projects" plate, out at the ends of the drawer front. */
  const LABEL_Y = 0.78;
  const deskLinks = [...root.querySelectorAll('[data-desk-link]')];
  const deskCards = deskLinks.map((a, k) => {
    const accent = a.dataset.color || '#dca33a';
    const g = new THREE.Group();
    const x = (k - (deskLinks.length - 1) / 2) * 2.52;
    // The card's own origin is its bottom edge, so centre it on LABEL_Y.
    g.position.set(x, LABEL_Y - CARD_H / 2, fz + 0.03);
    const pivot = new THREE.Group();
    g.add(pivot);
    // Chrome label holder behind the card, matching the drawer's "Projects" plate.
    pivot.add(box(CARD_W + 0.08, CARD_H + 0.07, 0.025, chrome, 0, CARD_H / 2, -0.012, 0.01));
    const body = box(CARD_W, CARD_H, 0.03, new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: 0.85 }), 0, CARD_H / 2, 0, 0.008);
    pivot.add(body);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(CARD_W - 0.02, CARD_H - 0.02),
      new THREE.MeshStandardMaterial({
        roughness: 0.85,
        map: canvasTex(576, 260, (ctx, w, h) => {
          ctx.fillStyle = '#f6f1e6'; ctx.fillRect(0, 0, w, h);
          paperGrain(ctx, w, h, 50 + k);
          ctx.fillStyle = accent; ctx.fillRect(0, 0, 16, h);
          ctx.fillStyle = '#6f665a'; ctx.font = `600 30px ${MONO}`; ctx.textBaseline = 'alphabetic';
          ctx.fillText((a.dataset.sub || '').toUpperCase(), 52, 84);
          ctx.fillStyle = '#211e1a';
          ctx.fillText(fitText(ctx, a.dataset.label || '', w - 110, 600, 76, 40, SERIF), 50, 168);
          ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(52, 206); ctx.lineTo(w - 52, 206); ctx.stroke();
          ctx.fillStyle = accent; ctx.font = `600 34px ${SANS}`; ctx.textAlign = 'right';
          ctx.fillText('→', w - 50, 168);
        }),
      }),
    );
    face.position.set(0, CARD_H / 2, 0.017);
    pivot.add(face);
    drawer.add(g);
    const card = { a, g, pivot, lift: 0, target: 0 };
    const on = () => { card.target = 1; requestRender(); };
    const off = () => { card.target = 0; requestRender(); };
    a.addEventListener('pointerenter', on);
    a.addEventListener('pointerleave', off);
    a.addEventListener('focus', on);
    a.addEventListener('blur', off);
    return card;
  });
  /**
   * Space the label cards across the drawer front. A narrow window doesn't show the
   * whole drawer, so there the two cards close up around the middle and the decorative
   * "Projects" plate steps aside rather than letting About and Résumé run off-screen.
   */
  function layoutDeskCards() {
    const narrow = camera.aspect < 1;
    const spread = narrow ? 1.26 : 2.52;
    deskCards.forEach((c, k) => { c.g.position.x = (k - (deskCards.length - 1) / 2) * spread; });
    labelHolder.visible = labelCard.visible = !narrow;
  }

  const corner = new THREE.Vector3();
  function placeDeskLinks() {
    const w = stage.clientWidth, h = stage.clientHeight;
    for (const c of deskCards) {
      c.g.updateMatrixWorld();
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [cx, cy] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
        corner.set((cx * CARD_W) / 2, cy * CARD_H, 0).applyMatrix4(c.pivot.matrixWorld).project(camera);
        const sx = ((corner.x + 1) / 2) * w, sy = ((1 - corner.y) / 2) * h;
        x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
      }
      Object.assign(c.a.style, { left: `${x0}px`, top: `${y0}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` });
    }
  }

  /* ---------------------------------------------------------------- */
  /* Folders                                                           */
  /* ---------------------------------------------------------------- */
  const coverGeo = coverGeometry();
  const pickables = [];
  const folders = PROJECTS.map((p, i) => {
    const tabX = TAB_XS[i % 3];
    const sideMat = new THREE.MeshStandardMaterial({ color: shade(p.color, -0.12), roughness: 0.9 });
    const group = new THREE.Group();
    const jitter = rng(1000 + i);

    const back = new THREE.Mesh(backGeometry(tabX), [
      new THREE.MeshStandardMaterial({ map: backTexture(p, i, tabX), roughness: 0.82 }),
      sideMat,
    ]);
    back.castShadow = back.receiveShadow = true;
    group.add(back);

    const pw = W - 0.24, ph = H - 0.14;
    const paper = new THREE.Mesh(
      new THREE.PlaneGeometry(pw, ph),
      new THREE.MeshStandardMaterial({ map: paperTexture(p, i, pw, ph), roughness: 0.9 }),
    );
    paper.position.set(0.02, ph / 2 + 0.06, THICK + 0.01);
    paper.receiveShadow = true;
    group.add(paper);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.1, ph - 0.12), new THREE.MeshStandardMaterial({ color: 0xece6d9, roughness: 0.95 }));
    sheet.position.set(-0.04, (ph - 0.12) / 2 + 0.05, THICK + 0.005);
    sheet.rotation.z = 0.012;
    group.add(sheet);

    const coverPivot = new THREE.Group();
    coverPivot.position.z = THICK + 0.03;
    const cover = new THREE.Mesh(coverGeo, [
      new THREE.MeshStandardMaterial({ map: coverTexture(p, i), roughness: 0.78 }),
      sideMat,
    ]);
    cover.castShadow = cover.receiveShadow = true;
    coverPivot.add(cover);
    const liner = new THREE.Mesh(
      new THREE.PlaneGeometry(W - 0.04, COVER_H - 0.02),
      new THREE.MeshStandardMaterial({ color: shade(p.color, 0.1), roughness: 0.85 }),
    );
    liner.rotation.y = Math.PI;
    liner.position.set(0, COVER_H / 2, -0.002);
    liner.receiveShadow = true;
    coverPivot.add(liner);
    group.add(coverPivot);

    group.traverse((o) => { if (o.isMesh) { o.userData.folder = i; pickables.push(o); } });
    drawer.add(group);

    return {
      i, group, coverPivot,
      yaw: (jitter() - 0.5) * 0.03,
      xOff: (jitter() - 0.5) * 0.06,
      cover: 0,
      scale: 1,
      pos: new THREE.Vector3(),
      quat: new THREE.Quaternion(),
      init: false,
    };
  });

  /* ---------------------------------------------------------------- */
  /* Layout                                                            */
  /* ---------------------------------------------------------------- */
  /**
   * How high the folders sit in the drawer. Negative sinks them, which keeps their
   * tabs clear of the About and Résumé cards on top of the cabinet behind them.
   * The drawer front hides the sunk part, so don't go below about -0.3.
   */
  const FOLDER_Y = -0.2;
  const zActive = (a) => -0.05 - a * 0.13;
  /**
   * Folders you have already flipped past pile toward the front of the drawer. Past
   * FLIP_Z_MAX they compress into a thin band instead of leaning out over the drawer
   * front, which would put them outside the cabinet and over the About / Résumé plates.
   */
  const FLIP_Z_MAX = 0.12;
  const flipZ = (z) => (z <= FLIP_Z_MAX ? z : FLIP_Z_MAX + (1 - Math.exp(-(z - FLIP_Z_MAX) * 1.6)) * 0.07);
  const tmpE = new THREE.Euler();
  const tmpQ = new THREE.Quaternion();
  const tmpV = new THREE.Vector3();
  const camTarget = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  let camReady = false;

  function drawerPose(f, r, out) {
    const d = r - rank;
    const za = zActive(rank);
    let z, tilt, y = FOLDER_Y;
    if (d < 0) { z = flipZ(za + 0.2 + (-d - 1) * 0.17); tilt = 0.5; }
    else if (d === 0) { z = za; tilt = -0.15; }
    else { z = za - 0.36 - (d - 1) * 0.2; tilt = -0.06; }
    if (hovered === f.i && openIndex < 0) y += d === 0 ? 0.17 : 0.1;
    out.pos.set(f.xOff, y, z);
    out.quat.setFromEuler(tmpE.set(tilt, f.yaw, 0));
    out.cover = d === 0 && hovered === f.i && openIndex < 0 ? 0.14 : 0;
    out.scale = 1;
    return out;
  }

  function presentPose(out) {
    const aspect = camera.aspect;
    const narrow = aspect < 0.9;
    const dist = 2.4;
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
    const halfW = halfH * aspect;
    const s = narrow ? Math.min((halfW * 2 * 0.86) / W, (halfH * 0.9) / (H + TAB_H)) : (halfH * 2 * 0.62) / (H + TAB_H);
    const local = new THREE.Vector3(0, narrow ? halfH * 0.3 : halfH * 0.05, -dist);
    tmpQ.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromEuler(tmpE.set(-0.04, 0, 0)));
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(tmpQ);
    const world = local.applyMatrix4(camera.matrixWorld).addScaledVector(up, (-H / 2) * s);
    out.pos.copy(drawer.worldToLocal(world));
    out.quat.copy(tmpQ);
    out.scale = s;
    out.cover = narrow ? 1.5 : 1.8;
    return out;
  }

  const target = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), cover: 0, scale: 1 };

  function updateCamera(dt) {
    const aspect = camera.aspect;
    const fit = aspect < 1 ? 1 + (1 - aspect) * 0.95 : 1;
    const za = zActive(Math.max(0, rank));
    const t = tmpV.set(0, 0.95, za - 0.2);
    const p = new THREE.Vector3(0, 3.15 * fit, 5.6 * fit).add(t);
    if (openIndex >= 0) p.y += 0.25;
    if (!reducedMotion) { p.x += pointerNX * 0.35; p.y += pointerNY * 0.2; }
    const k = reducedMotion || !camReady ? 1 : 1 - Math.exp(-dt * 4);
    camTarget.lerp(t, k);
    camPos.lerp(p, k);
    camReady = true;
    camera.position.copy(camPos);
    camera.lookAt(camTarget);
    camera.updateMatrixWorld();
    return camPos.distanceToSquared(p) + camTarget.distanceToSquared(t);
  }

  /* ---------------------------------------------------------------- */
  /* Navigation                                                        */
  /* ---------------------------------------------------------------- */
  function go(r) {
    if (openIndex >= 0 || !order.length) return;
    r = clampRank(r);
    if (r === rank) return;
    rank = r;
    updateHud();
    requestRender();
  }
  function openFolder() {
    const i = activeIndex();
    if (openIndex >= 0 || i < 0) return;
    const href = PROJECTS[i].href;
    // Remember the open folder so Back / × returns to it.
    history.replaceState(history.state, '', `#${encodeURIComponent(PROJECTS[i].slug)}`);
    if (reducedMotion) { location.href = href; return; }
    openIndex = i;
    openStage = 1;
    hovered = -1;
    root.classList.add('is-opening');
    setTimeout(() => { if (openIndex === i) { openStage = 2; requestRender(); } }, 240);
    setTimeout(() => { if (openIndex === i) root.classList.add('leaving'); }, 560);
    navTimer = setTimeout(() => { location.href = href; }, 820);
    requestRender();
  }
  function resetOpen() {
    clearTimeout(navTimer);
    openIndex = -1;
    openStage = 0;
    root.classList.remove('is-opening', 'leaving');
    for (const f of folders) f.init = false;
    scrimMat.opacity = 0;
    requestRender();
  }
  // Coming back via the browser's back button restores this page from the bfcache.
  const onPageShow = (e) => { if (e.persisted) resetOpen(); };
  addEventListener('pageshow', onPageShow);

  function setFilter(tag) {
    const current = activeIndex();
    order = PROJECTS.map((p, i) => i).filter((i) => !tag || PROJECTS[i].tags.includes(tag));
    const keep = order.indexOf(current);
    rank = keep >= 0 ? keep : 0;
    folders.forEach((f) => { f.group.visible = order.includes(f.i); });
    hovered = -1;
    buildDots();
    updateHud();
    requestRender();
  }

  /* Horizontal wheel / trackpad swipes flip; vertical scrolling is left to the page. */
  let wheelAcc = 0, lastFlip = 0;
  const onWheel = (e) => {
    if (openIndex >= 0) return;
    const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (!horizontal && !e.shiftKey) return;
    e.preventDefault();
    wheelAcc += horizontal ? e.deltaX : e.deltaY;
    const now = performance.now();
    if (Math.abs(wheelAcc) > 45 && now - lastFlip > 140) {
      go(rank + Math.sign(wheelAcc));
      wheelAcc = 0;
      lastFlip = now;
    }
  };
  stage.addEventListener('wheel', onWheel, { passive: false });

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let pointerNX = 0, pointerNY = 0;
  let drag = null;

  function pick(e) {
    const r = stage.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(pickables.filter((o) => folders[o.userData.folder].group.visible), false)[0];
    return hit ? hit.object.userData.folder : -1;
  }
  stage.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, mouse: e.pointerType === 'mouse' };
    if (drag.mouse) stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      const r = stage.getBoundingClientRect();
      pointerNX = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointerNY = ((e.clientY - r.top) / r.height) * 2 - 1;
      requestRender();
    }
    if (drag) {
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) drag.moved = true;
      // swipe left / drag down = next folder. Touch uses horizontal only so the page can still scroll.
      const delta = (drag.x - e.clientX) + (drag.mouse ? e.clientY - drag.y : 0);
      if (openIndex < 0 && Math.abs(delta) > 48) {
        go(rank + Math.sign(delta));
        drag.x = e.clientX; drag.y = e.clientY;
      }
      return;
    }
    if (e.pointerType !== 'mouse' || openIndex >= 0) return;
    const h = pick(e);
    if (h !== hovered) { hovered = h; stage.classList.toggle('pointer', h >= 0); requestRender(); }
  });
  stage.addEventListener('pointerup', (e) => {
    const wasDrag = drag?.moved;
    drag = null;
    if (wasDrag || openIndex >= 0) return;
    const h = pick(e);
    if (h < 0) return;
    const r = order.indexOf(h);
    if (r === rank) openFolder();
    else go(r);
  });
  stage.addEventListener('pointercancel', () => { drag = null; });
  stage.addEventListener('pointerleave', () => {
    if (hovered >= 0) { hovered = -1; stage.classList.remove('pointer'); requestRender(); }
  });
  stage.addEventListener('keydown', (e) => {
    if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); go(rank + 1); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(rank - 1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(order.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFolder(); }
  });
  openLink.addEventListener('click', (e) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openFolder();
  });
  q('[data-prev]').addEventListener('click', () => go(rank - 1));
  q('[data-next]').addEventListener('click', () => go(rank + 1));

  /* ---------------------------------------------------------------- */
  /* Resize + render loop (on demand; paused when hidden or offscreen) */
  /* ---------------------------------------------------------------- */
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 40 : 32;
    camera.updateProjectionMatrix();
    layoutDeskCards();
    requestRender();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  const io = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) requestRender();
  });
  io.observe(stage);

  let frameRequested = false, lastT = performance.now(), settleFrames = 0;
  function requestRender() {
    settleFrames = 0;
    if (disposed || frameRequested || !inView || !stage.clientWidth) return;
    frameRequested = true;
    lastT = performance.now();
    requestAnimationFrame(tick);
  }

  function tick(now) {
    frameRequested = false;
    if (disposed || !stage.clientWidth) return;
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const camDelta = updateCamera(dt);

    let introActive = false;
    if (introStart < 0) introStart = now;
    const it = reducedMotion ? 1 : Math.min(1, (now - introStart) / 1400);
    const ease = 1 - Math.pow(1 - it, 3);
    drawer.position.z = -2.6 * (1 - ease);
    if (it < 1) introActive = true;

    let moving = false;
    for (const f of folders) {
      if (!f.group.visible) continue;
      const r = order.indexOf(f.i);
      const d = Math.abs(r - rank);
      if (f.i === openIndex && openStage === 2) presentPose(target);
      else {
        drawerPose(f, r, target);
        if (f.i === openIndex && openStage === 1) {
          target.pos.y += 2.4; target.pos.z += 0.3; target.quat.setFromEuler(tmpE.set(-0.1, 0, 0));
        }
      }
      const isHero = f.i === openIndex;
      const speed = isHero ? 7 : 12 - Math.min(d, 4) * 1.6; // ripple: neighbours lead, distant folders follow
      const k = reducedMotion ? 1 : 1 - Math.exp(-dt * speed);
      const dp = f.pos.distanceToSquared(target.pos);
      const dq = 1 - Math.abs(f.quat.dot(target.quat));
      const dc = Math.abs(f.cover - target.cover) + Math.abs(f.scale - target.scale);
      if (dp > 1e-8 || dq > 1e-8 || dc > 1e-5) moving = true;
      if (!f.init) { f.pos.copy(target.pos); f.quat.copy(target.quat); f.cover = target.cover; f.scale = target.scale; f.init = true; }
      f.pos.lerp(target.pos, k);
      f.quat.slerp(target.quat, k);
      f.cover += (target.cover - f.cover) * (reducedMotion ? 1 : 1 - Math.exp(-dt * 8));
      f.scale += (target.scale - f.scale) * k;
      f.group.scale.setScalar(f.scale);
      f.group.position.copy(f.pos);
      f.group.quaternion.copy(f.quat);
      f.coverPivot.rotation.x = f.cover;
      f.group.renderOrder = isHero ? 10 : 0;
    }
    const scrimTarget = openIndex >= 0 && openStage === 2 ? 0.55 : 0;
    scrimMat.opacity += (scrimTarget - scrimMat.opacity) * (reducedMotion ? 1 : 1 - Math.exp(-dt * 6));
    scrim.visible = scrimMat.opacity > 0.003;
    const camMoving = camDelta > 1e-7 || Math.abs(scrimTarget - scrimMat.opacity) > 0.003;

    for (const c of deskCards) {
      const tgt = openIndex >= 0 ? 0 : c.target;
      c.lift += (tgt - c.lift) * (reducedMotion ? 1 : 1 - Math.exp(-dt * 12));
      if (Math.abs(tgt - c.lift) > 1e-3) moving = true;
      // Hovering eases the card up and out of its holder.
      c.pivot.position.y = c.lift * 0.035;
      c.pivot.position.z = c.lift * 0.045;
    }
    placeDeskLinks();

    renderer.render(scene, camera);
    if (moving || introActive || camMoving) settleFrames = 0;
    else settleFrames++;
    if (settleFrames < 40 && inView) { frameRequested = true; requestAnimationFrame(tick); }
  }

  function dispose() {
    disposed = true;
    clearTimeout(navTimer);
    ro.disconnect();
    io.disconnect();
    removeEventListener('pageshow', onPageShow);
    motionQuery.removeEventListener?.('change', onMotion);
    renderer.dispose();
  }

  {
    // Returning from a project page (…/#slug) puts that folder back at the front.
    const fromHash = PROJECTS.findIndex((p) => p.slug === decodeURIComponent(location.hash.slice(1)));
    if (fromHash >= 0 && order.includes(fromHash)) rank = order.indexOf(fromHash);
  }
  buildDots();
  updateHud();
  resize();
  root.classList.add('ready');
  return { setFilter, dispose };
}
