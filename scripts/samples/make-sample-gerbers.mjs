// Generates a small, real 2-layer Gerber/Excellon set for the sample "ATtiny85 Blinky" board.
// Output files are released into the public domain (CC0) along with this script.
//
//   node scripts/samples/make-sample-gerbers.mjs <output-dir> [geometry-json-out]
//
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2] ?? 'projects/attiny-blinky-board/pcb/gerbers';
const geometryOut = process.argv[3];
mkdirSync(out, { recursive: true });

const W = 50, H = 30, R = 2;
const n = (v) => Math.round(v * 1e6).toString();
const xy = (x, y) => `X${n(x)}Y${n(y)}`;

// ---------- Footprints ----------
const soic = { cx: 22, cy: 15 };
const soicPads = [];
for (let i = 0; i < 4; i++) soicPads.push({ pin: i + 1, x: soic.cx - 2.7, y: soic.cy + 1.905 - i * 1.27 });
for (let i = 0; i < 4; i++) soicPads.push({ pin: i + 5, x: soic.cx + 2.7, y: soic.cy - 1.905 + i * 1.27 });

const header = [18.81, 16.27, 13.73, 11.19].map((y, i) => ({ pin: i + 1, x: 6, y }));
const chip0805 = (cx, cy) => [{ x: cx - 0.95, y: cy }, { x: cx + 0.95, y: cy }];
const parts0805 = {
  R1: chip0805(34, 20), R2: chip0805(34, 10),
  D1: chip0805(40, 20), D2: chip0805(40, 10),
  C1: chip0805(22, 21.3),
};
const smd0805 = Object.values(parts0805).flat();
const vias = [[22.95, 19.4], [43, 10], [43, 20]];
const mountHoles = [[3.5, 3.5], [46.5, 3.5], [3.5, 26.5], [46.5, 26.5]];

// ---------- Traces ----------
const topSignal = [
  [[6, 16.27], [14, 16.27], [14.635, 16.905], [19.3, 16.905]], // RESET
  [[6, 13.73], [13, 13.73], [14.905, 15.635], [19.3, 15.635]], // PB3
  [[24.7, 13.095], [28, 13.095], [31.095, 10], [33.05, 10]], // PB0 -> R2
  [[24.7, 14.365], [29.5, 14.365], [29.5, 17.5], [32, 20], [33.05, 20]], // PB1 -> R1
  [[34.95, 20], [39.05, 20]], [[34.95, 10], [39.05, 10]], // R -> LED
  [[40.95, 20], [43, 20]], [[40.95, 10], [43, 10]], // LED -> GND via
  [[22.95, 21.3], [22.95, 19.4]], // C1 -> GND via
];
const topPower = [
  [[6, 18.81], [9, 18.81], [11.5, 21.3], [21.05, 21.3]], // VCC -> C1
  [[24.7, 16.905], [25.9, 16.905], [25.9, 23], [21.05, 23], [21.05, 21.3]], // pin 8 VCC
  [[6, 11.19], [9, 11.19], [11.5, 8.69], [16.5, 8.69], [16.5, 12.4], [17.195, 13.095], [19.3, 13.095]], // GND
];
const bottomPower = [
  [[6, 11.19], [10, 7.2], [43, 7.2], [43, 20]],
  [[22.95, 19.4], [22.95, 7.2]],
];

// ---------- Tiny stroke font (units on a 4 x 6 grid) ----------
const FONT = {
  A: [[[0, 0], [0, 4], [2, 6], [4, 4], [4, 0]], [[0, 3], [4, 3]]],
  B: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]], [[3, 3], [4, 2], [4, 1], [3, 0], [0, 0]]],
  C: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5]]],
  D: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 1], [3, 0], [0, 0]]],
  E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3], [3, 3]]],
  G: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1], [4, 3], [2, 3]]],
  I: [[[1, 0], [3, 0]], [[2, 0], [2, 6]], [[1, 6], [3, 6]]],
  J: [[[1, 6], [4, 6]], [[3, 6], [3, 1], [2, 0], [1, 0], [0, 1]]],
  K: [[[0, 0], [0, 6]], [[4, 6], [0, 2]], [[1.4, 3.4], [4, 0]]],
  L: [[[0, 6], [0, 0], [4, 0]]],
  N: [[[0, 0], [0, 6], [4, 0], [4, 6]]],
  P: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]]],
  R: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]], [[2, 3], [4, 0]]],
  S: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 4], [1, 3], [3, 3], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]]],
  T: [[[0, 6], [4, 6]], [[2, 6], [2, 0]]],
  U: [[[0, 6], [0, 1], [1, 0], [3, 0], [4, 1], [4, 6]]],
  V: [[[0, 6], [2, 0], [4, 6]]],
  Y: [[[0, 6], [2, 3], [4, 6]], [[2, 3], [2, 0]]],
  0: [[[1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0]], [[0.5, 0.8], [3.5, 5.2]]],
  1: [[[1, 5], [2, 6], [2, 0]], [[1, 0], [3, 0]]],
  2: [[[0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [0, 0], [4, 0]]],
  3: [[[0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]], [[1.5, 3], [3, 3]]],
  6: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]]],
  '+': [[[0, 3], [4, 3]], [[2, 1], [2, 5]]],
  ' ': [],
};
function text(str, x, y, h, { mirror = false } = {}) {
  const s = h / 6, adv = 5.5 * s;
  const strokes = [];
  const total = str.length * adv - 1.5 * s;
  [...str].forEach((ch, i) => {
    for (const stroke of FONT[ch] ?? []) {
      strokes.push(stroke.map(([gx, gy]) => {
        let px = i * adv + gx * s;
        if (mirror) px = total - px;
        return [x + px, y + gy * s];
      }));
    }
  });
  return strokes;
}
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];

// ---------- Gerber writer ----------
function gerber(name, fn) {
  const lines = [
    `G04 ATtiny85 Blinky sample board - ${name}*`,
    '%FSLAX46Y46*%',
    '%MOMM*%',
    '%LPD*%',
  ];
  const apertures = new Map();
  const body = [];
  const ap = (def) => {
    if (!apertures.has(def)) apertures.set(def, 10 + apertures.size);
    return `D${apertures.get(def)}*`;
  };
  fn({
    flash(def, x, y) { body.push(ap(def), `${xy(x, y)}D03*`); },
    path(def, pts) {
      body.push(ap(def), `${xy(...pts[0])}D02*`);
      for (const p of pts.slice(1)) body.push(`${xy(...p)}D01*`);
    },
    raw(...l) { body.push(...l); },
  });
  for (const [def, code] of apertures) lines.push(`%ADD${code}${def}*%`);
  lines.push('G01*', ...body, 'M02*', '');
  writeFileSync(join(out, name), lines.join('\n'));
}
const f = (v) => v.toFixed(3);
const C = (d) => `C,${f(d)}`;
const Rr = (w, h) => `R,${f(w)}X${f(h)}`;

function copper(g, side, grow = 0) {
  for (const p of header) g.flash(p.pin === 1 ? Rr(1.7 + grow, 1.7 + grow) : C(1.7 + grow), p.x, p.y);
  for (const [x, y] of mountHoles) g.flash(C(6 + grow), x, y);
  if (side === 'top') {
    for (const p of soicPads) g.flash(Rr(1.55 + grow, 0.6 + grow), p.x, p.y);
    for (const p of smd0805) g.flash(Rr(1.0 + grow, 1.3 + grow), p.x, p.y);
  }
}

gerber('blinky.GTL', (g) => {
  copper(g, 'top');
  for (const [x, y] of vias) g.flash(C(0.8), x, y);
  for (const t of topSignal) g.path(C(0.25), t);
  for (const t of topPower) g.path(C(0.5), t);
});
gerber('blinky.GBL', (g) => {
  copper(g, 'bottom');
  for (const [x, y] of vias) g.flash(C(0.8), x, y);
  for (const t of bottomPower) g.path(C(0.5), t);
});
gerber('blinky.GTS', (g) => copper(g, 'top', 0.1));
gerber('blinky.GBS', (g) => copper(g, 'bottom', 0.1));
gerber('blinky.GTP', (g) => {
  for (const p of soicPads) g.flash(Rr(1.55, 0.6), p.x, p.y);
  for (const p of smd0805) g.flash(Rr(1.0, 1.3), p.x, p.y);
});
gerber('blinky.GTO', (g) => {
  const pen = C(0.15);
  g.path(pen, rect(soic.cx - 1.9, soic.cy - 2.5, soic.cx + 1.9, soic.cy + 2.5));
  g.flash(C(0.5), soic.cx - 3.9, soic.cy + 2.6);
  g.path(pen, rect(4.6, 9.8, 7.4, 20.2));
  for (const [ref, pads] of Object.entries(parts0805)) {
    const [a, b] = pads;
    g.path(pen, rect(a.x - 0.8, a.y - 0.95, b.x + 0.8, b.y + 0.95));
    if (ref !== 'C1') for (const s of text(ref, a.x - 0.2, a.y + 1.3, 1.0)) g.path(C(0.12), s);
    else for (const s of text(ref, b.x + 1.1, b.y - 0.5, 1.0)) g.path(C(0.12), s);
  }
  for (const [ref, x, y] of [['U1', 20.6, 18.0], ['J1', 4.8, 20.9]]) for (const s of text(ref, x, y, 1.0)) g.path(C(0.12), s);
  const labels = ['+V', 'RST', 'PB3', 'GND'];
  header.forEach((p, i) => { for (const s of text(labels[i], 8.4, p.y + 0.5, 0.8)) g.path(C(0.1), s); });
  for (const s of text('BLINKY', 29, 24.5, 2.4)) g.path(C(0.25), s);
  for (const s of text('REV A', 29, 15.2, 1.2)) g.path(C(0.15), s);
});
gerber('blinky.GBO', (g) => {
  for (const s of text('AKERBALNERD', 12.5, 15, 2.0, { mirror: true })) g.path(C(0.22), s);
  for (const s of text('2026', 21.5, 11, 1.4, { mirror: true })) g.path(C(0.18), s);
});
gerber('blinky.GKO', (g) => {
  g.raw('G75*');
  g.path(C(0.1), [[R, 0], [W - R, 0]]);
  g.raw(`G03*`, `${xy(W, R)}I0J${n(R)}D01*`, 'G01*', `${xy(W, H - R)}D01*`);
  g.raw(`G03*`, `${xy(W - R, H)}I-${n(R)}J0D01*`, 'G01*', `${xy(R, H)}D01*`);
  g.raw(`G03*`, `${xy(0, H - R)}I0J-${n(R)}D01*`, 'G01*', `${xy(0, R)}D01*`);
  g.raw(`G03*`, `${xy(R, 0)}I${n(R)}J0D01*`, 'G01*');
});

// ---------- Excellon drill ----------
const drill = ['M48', '; ATtiny85 Blinky sample board - plated holes', 'METRIC,TZ', 'T1C0.400', 'T2C1.000', 'T3C3.200', '%', 'G90', 'G05'];
const dxy = (x, y) => `X${x.toFixed(3)}Y${y.toFixed(3)}`;
drill.push('T1', ...vias.map(([x, y]) => dxy(x, y)));
drill.push('T2', ...header.map((p) => dxy(p.x, p.y)));
drill.push('T3', ...mountHoles.map(([x, y]) => dxy(x, y)));
drill.push('M30', '');
writeFileSync(join(out, 'blinky.DRL'), drill.join('\n'));

if (geometryOut) {
  writeFileSync(geometryOut, JSON.stringify({ W, H, R, soic, soicPads, header, parts0805, vias, mountHoles }, null, 2));
}
console.log('Gerbers written to', out);
