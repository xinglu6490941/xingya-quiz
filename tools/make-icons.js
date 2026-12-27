/* 应用图标生成器：纯 Node，无第三方依赖
   用法：node tools/make-icons.js [输出目录，默认 assets/]
   造型：黑板底 + 三支铅笔捆成火箭 + 尾焰 + 一颗五角星（寓意「想飞天，就一笔一笔写出来」）
   原理：4×4 超采样 + 形状判定 → 手写 PNG 编码（zlib + CRC32），同时输出同构 SVG */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const OUT = process.argv[2] || path.join(__dirname, '..', 'assets');

/* ---------- PNG 编码 ---------- */
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body) >>> 0);
  return Buffer.concat([len, body, crc]);
}
function encodePNG(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

/* ---------- 形状判定（坐标归一化 0..1，y 向下） ---------- */
function inRoundRect(x, y, cx, cy, hw, hh, r) {
  const dx = Math.max(Math.abs(x - cx) - (hw - r), 0);
  const dy = Math.max(Math.abs(y - cy) - (hh - r), 0);
  return dx * dx + dy * dy <= r * r;
}
function inCircle(x, y, cx, cy, r) { const dx = x - cx, dy = y - cy; return dx * dx + dy * dy <= r * r; }
function starPts(cx, cy, R, r, rot) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? R : r;
    pts.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]);
  }
  return pts;
}
function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/* ---------- 设计参数（PNG 与 SVG 共用） ---------- */
const D = {
  bgTop: [52, 66, 80], bgBot: [24, 31, 38],
  pencils: [
    { cx: 0.425, top: 0.300, body: [255, 122, 69], lead: [214, 69, 32] },
    { cx: 0.500, top: 0.240, body: [255, 196, 46], lead: [224, 150, 10] },
    { cx: 0.575, top: 0.300, body: [74, 168, 240], lead: [36, 116, 196] }
  ],
  halfW: 0.038,
  tipH: 0.115,
  bot: 0.790,
  wood: [240, 205, 160],
  band: [255, 255, 255],
  bandY: 0.705, bandHW: 0.118, bandHH: 0.020,
  flame: [[255, 138, 46], [255, 214, 92]],
  star: [0.765, 0.235, 0.125, 0.053, 0.18],
  starCol: [255, 214, 74], starEdge: [255, 176, 32]
};

function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

function shade(x, y, scale) {
  const fx = 0.5 + (x - 0.5) / scale, fy = 0.5 + (y - 0.5) / scale;
  let col = mix(D.bgTop, D.bgBot, y);
  const gd = Math.hypot(x - 0.5, y - 0.48);
  if (gd < 0.62) col = mix(col, [255, 255, 255], 0.10 * (1 - gd / 0.62));

  /* 尾焰 */
  const fl = [[0.5 - 0.105, D.bot + 0.005], [0.5 + 0.105, D.bot + 0.005], [0.5, 0.955]];
  const fl2 = [[0.5 - 0.062, D.bot + 0.005], [0.5 + 0.062, D.bot + 0.005], [0.5, 0.895]];
  if (inPoly(fx, fy, fl)) col = inPoly(fx, fy, fl2) ? D.flame[1] : D.flame[0];

  /* 铅笔：笔身 + 削出的木头 + 笔芯 */
  for (let i = 0; i < D.pencils.length; i++) {
    const p = D.pencils[i];
    const woodTop = p.top;
    const bodyTop = p.top + D.tipH;
    if (fx >= p.cx - D.halfW && fx <= p.cx + D.halfW && fy >= bodyTop && fy <= D.bot) {
      col = (fx - p.cx) > D.halfW * 0.45 ? mix(p.body, [0, 0, 0], 0.14) : p.body;
    } else if (inPoly(fx, fy, [[p.cx - D.halfW, bodyTop], [p.cx + D.halfW, bodyTop], [p.cx, woodTop]])) {
      const leadW = D.halfW * 0.42, leadY = woodTop + D.tipH * 0.42;
      col = inPoly(fx, fy, [[p.cx - leadW, leadY], [p.cx + leadW, leadY], [p.cx, woodTop]]) ? p.lead : D.wood;
    }
  }
  /* 束带 */
  if (inRoundRect(fx, fy, 0.5, D.bandY, D.bandHW, D.bandHH, 0.018)) col = D.band;

  /* 五角星 */
  const so = starPts(D.star[0], D.star[1], D.star[2], D.star[3], D.star[4]);
  const si = starPts(D.star[0], D.star[1], D.star[2] * 0.78, D.star[3] * 0.78, D.star[4]);
  if (inPoly(fx, fy, so)) col = inPoly(fx, fy, si) ? D.starCol : D.starEdge;
  if (inCircle(fx, fy, 0.235, 0.845, 0.016)) col = [255, 255, 255];
  if (inCircle(fx, fy, 0.800, 0.640, 0.011)) col = [255, 255, 255];
  return col;
}

function render(size, opt) {
  opt = opt || {};
  const scale = opt.scale || 1;
  const SS = 4;
  const buf = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = (px + (sx + 0.5) / SS) / size;
          const y = (py + (sy + 0.5) / SS) / size;
          const col = shade(x, y, scale);
          const alpha = opt.round ? (inRoundRect(x, y, 0.5, 0.5, 0.5, 0.5, opt.round) ? 1 : 0) : 1;
          r += col[0] * alpha; g += col[1] * alpha; b += col[2] * alpha; a += alpha;
        }
      }
      const n = SS * SS, i = (py * size + px) * 4;
      buf[i] = Math.round(r / n); buf[i + 1] = Math.round(g / n);
      buf[i + 2] = Math.round(b / n); buf[i + 3] = Math.round((a / n) * 255);
    }
  }
  return encodePNG(size, size, buf);
}

const jobs = [
  ['icon-1024.png', 1024, {}],
  ['icon-512.png', 512, {}],
  ['icon-192.png', 192, {}],
  ['apple-touch-icon.png', 180, {}],
  ['icon-maskable-512.png', 512, { scale: 0.72 }],
  ['icon-round-512.png', 512, { round: 0.22 }]
];

fs.mkdirSync(OUT, { recursive: true });
jobs.forEach(function (j) {
  const t0 = Date.now();
  const png = render(j[1], j[2]);
  fs.writeFileSync(path.join(OUT, j[0]), png);
  console.log(j[0], j[1] + 'px', (png.length / 1024).toFixed(1) + 'KB', (Date.now() - t0) + 'ms');
});

/* ---------- SVG 源文件（坐标与 PNG 一致） ---------- */
const S = 1024, f = v => (v * S).toFixed(1);
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
let svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">\n' +
  '  <defs>\n' +
  '    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + hex(D.bgTop) + '"/><stop offset="1" stop-color="' + hex(D.bgBot) + '"/></linearGradient>\n' +
  '    <radialGradient id="glow" cx="0.5" cy="0.48" r="0.62"><stop offset="0" stop-color="#fff" stop-opacity="0.10"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>\n' +
  '  </defs>\n' +
  '  <rect width="1024" height="1024" rx="225" fill="url(#bg)"/>\n' +
  '  <rect width="1024" height="1024" rx="225" fill="url(#glow)"/>\n';
svg += '  <polygon points="' + [[0.395, D.bot + 0.005], [0.605, D.bot + 0.005], [0.5, 0.955]].map(p => f(p[0]) + ',' + f(p[1])).join(' ') + '" fill="' + hex(D.flame[0]) + '"/>\n';
svg += '  <polygon points="' + [[0.438, D.bot + 0.005], [0.562, D.bot + 0.005], [0.5, 0.895]].map(p => f(p[0]) + ',' + f(p[1])).join(' ') + '" fill="' + hex(D.flame[1]) + '"/>\n';
D.pencils.forEach(function (p) {
  const bodyTop = p.top + D.tipH;
  svg += '  <rect x="' + f(p.cx - D.halfW) + '" y="' + f(bodyTop) + '" width="' + f(D.halfW * 2) + '" height="' + f(D.bot - bodyTop) + '" fill="' + hex(p.body) + '"/>\n';
  svg += '  <polygon points="' + [[p.cx - D.halfW, bodyTop], [p.cx + D.halfW, bodyTop], [p.cx, p.top]].map(q => f(q[0]) + ',' + f(q[1])).join(' ') + '" fill="' + hex(D.wood) + '"/>\n';
  const lw = D.halfW * 0.42, ly = p.top + D.tipH * 0.42;
  svg += '  <polygon points="' + [[p.cx - lw, ly], [p.cx + lw, ly], [p.cx, p.top]].map(q => f(q[0]) + ',' + f(q[1])).join(' ') + '" fill="' + hex(p.lead) + '"/>\n';
});
svg += '  <rect x="' + f(0.5 - D.bandHW) + '" y="' + f(D.bandY - D.bandHH) + '" width="' + f(D.bandHW * 2) + '" height="' + f(D.bandHH * 2) + '" rx="' + f(0.018) + '" fill="' + hex(D.band) + '"/>\n';
svg += '  <polygon points="' + starPts(D.star[0], D.star[1], D.star[2], D.star[3], D.star[4]).map(p => f(p[0]) + ',' + f(p[1])).join(' ') + '" fill="' + hex(D.starEdge) + '"/>\n';
svg += '  <polygon points="' + starPts(D.star[0], D.star[1], D.star[2] * 0.78, D.star[3] * 0.78, D.star[4]).map(p => f(p[0]) + ',' + f(p[1])).join(' ') + '" fill="' + hex(D.starCol) + '"/>\n';
svg += '  <circle cx="' + f(0.235) + '" cy="' + f(0.845) + '" r="' + f(0.016) + '" fill="#fff"/>\n';
svg += '  <circle cx="' + f(0.800) + '" cy="' + f(0.640) + '" r="' + f(0.011) + '" fill="#fff"/>\n';
svg += '</svg>\n';
fs.writeFileSync(path.join(OUT, 'icon.svg'), svg);
console.log('icon.svg 已更新');
