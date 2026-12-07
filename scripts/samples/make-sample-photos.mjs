// Creates placeholder "photos" for the sample projects (replace them with real photos!).
// Run after `npm run assets`:  node scripts/samples/make-sample-photos.mjs
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const W = 1600, H = 1100;
const label = (t) =>
  `<g font-family="Helvetica, Arial, sans-serif"><rect x="40" y="${H - 96}" rx="10" width="${t.length * 13 + 40}" height="56" fill="rgba(0,0,0,.55)"/>` +
  `<text x="60" y="${H - 60}" font-size="24" fill="#fff">${t}</text></g>`;

async function save(svg, file) {
  await sharp(Buffer.from(svg)).jpeg({ quality: 86, mozjpeg: true }).toFile(file);
  console.log('wrote', file);
}

// 1. Blinky board "product shot"
const boardTop = readFileSync('public/generated/attiny-blinky-board/attiny-blinky-board-top.svg', 'utf8')
  .replace(/ width="[^"]*"/, ' width="1000"').replace(/ height="[^"]*"/, ' height="600"');
const boardPng = await sharp(Buffer.from(boardTop), { density: 300 }).resize(1000, 600).png().toBuffer();
await sharp({ create: { width: W, height: H, channels: 3, background: '#d9d3c7' } })
  .composite([
    { input: Buffer.from(`<svg width="${W}" height="${H}"><defs><radialGradient id="g" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#efe9de"/><stop offset="1" stop-color="#bfb6a6"/></radialGradient><filter id="b"><feGaussianBlur stdDeviation="22"/></filter></defs><rect width="100%" height="100%" fill="url(#g)"/><rect x="330" y="290" width="1000" height="600" rx="40" fill="rgba(0,0,0,.35)" filter="url(#b)"/></svg>`), top: 0, left: 0 },
    { input: boardPng, top: 250, left: 300 },
    { input: Buffer.from(`<svg width="${W}" height="${H}">${label('Sample image — replace with a real photo')}</svg>`), top: 0, left: 0 },
  ])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile('projects/attiny-blinky-board/photos/board-photo.jpg');
console.log('wrote board-photo.jpg');

// 2. Layout review (layer view on a "monitor")
const layers = readFileSync('public/generated/attiny-blinky-board/attiny-blinky-board-layers.svg', 'utf8')
  .replace(/ width="[^"]*"/, ' width="1200"').replace(/ height="[^"]*"/, ' height="760"');
const layersPng = await sharp(Buffer.from(layers), { density: 300 }).resize(1200, 760, { fit: 'contain', background: '#15171c' }).flatten({ background: '#15171c' }).png().toBuffer();
await sharp({ create: { width: W, height: H, channels: 3, background: '#2a2d33' } })
  .composite([
    { input: Buffer.from(`<svg width="${W}" height="${H}"><rect width="100%" height="100%" fill="#22252b"/><rect x="170" y="110" width="1260" height="820" rx="18" fill="#0d0e11"/></svg>`), top: 0, left: 0 },
    { input: layersPng, top: 140, left: 200 },
    { input: Buffer.from(`<svg width="${W}" height="${H}">${label('Sample image — replace with a real photo')}</svg>`), top: 0, left: 0 },
  ])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile('projects/attiny-blinky-board/photos/layout-review.jpg');
console.log('wrote layout-review.jpg');

// 3. Motor mount (stylised illustration)
await save(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3efe8"/><stop offset="1" stop-color="#d8cfc1"/></linearGradient>
<linearGradient id="o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f08a3c"/><stop offset="1" stop-color="#c25f1d"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#bg)"/>
<ellipse cx="800" cy="850" rx="520" ry="60" fill="rgba(0,0,0,.18)"/>
<path d="M420 820 L1180 820 L1260 760 L500 760 Z" fill="#b9561a"/>
<path d="M500 760 L1260 760 L1260 740 L500 740 Z" fill="#d46d2a"/>
<path d="M560 740 L560 300 Q560 250 610 250 L1000 250 Q1050 250 1050 300 L1050 740 Z" fill="url(#o)"/>
<circle cx="805" cy="490" r="130" fill="#e9e2d6"/><circle cx="805" cy="490" r="130" fill="none" stroke="#a54c14" stroke-width="10"/>
${[[680, 365], [930, 365], [680, 615], [930, 615]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26" fill="#7a360c"/><circle cx="${x}" cy="${y}" r="14" fill="#e9e2d6"/>`).join('')}
<path d="M1050 740 L1050 460 L1200 740 Z" fill="#c2611f"/>
${label('Sample image — replace with a real photo')}
</svg>`, 'projects/nema17-motor-mount/photos/printed-bracket.jpg');

// 4. Line follower on track (stylised illustration)
await save(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<rect width="100%" height="100%" fill="#e8e4dc"/>
<path d="M150 900 C 300 300, 700 200, 900 500 S 1400 900, 1500 250" fill="none" stroke="#1d1d1f" stroke-width="46" stroke-linecap="round"/>
<g transform="translate(860 470) rotate(52)">
<rect x="-150" y="-110" width="300" height="220" rx="30" fill="#3d6fd8"/>
<rect x="-120" y="-80" width="160" height="110" rx="8" fill="#1f3f8a"/>
<rect x="-185" y="-130" width="60" height="40" rx="8" fill="#222"/><rect x="-185" y="90" width="60" height="40" rx="8" fill="#222"/>
<rect x="120" y="-70" width="60" height="140" rx="10" fill="#0f2350"/>
${[-48, -24, 0, 24, 48].map((y) => `<circle cx="168" cy="${y}" r="7" fill="#ff4d4d"/>`).join('')}
</g>
${label('Sample image — replace with a real photo')}
</svg>`, 'projects/line-following-robot/photos/robot-on-track.jpg');
