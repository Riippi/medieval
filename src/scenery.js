'use strict';
/* Scenery: a painted Italian borgo. Everything goes through Pix, so the
   scenery shares the palette discipline and hard pixels of the sprites. */

const HORIZON = 138;   // where walls meet the ground
const FLOOR_TOP = 146, FLOOR_BOT = 214; // where fighters walk: keep props above it

function gradient(p, stops, y0, y1) {
  const n = stops.length - 1;
  for (let y = y0; y < y1; y++) {
    const t = (y - y0) / (y1 - y0) * n, i = Math.min(n - 1, Math.floor(t)), f = t - i;
    const a = C(stops[i]), b = C(stops[i + 1]);
    for (let x = 0; x < p.w; x++) p.d[y * p.w + x] = f > bayer(x, y) ? b : a;
  }
}
function cloud(p, cx, cy, s, cols) {
  const blobs = [];
  for (let i = 0; i < 7; i++) blobs.push([cx + (i - 3) * 8 * s + hash(cx | 0, i) * 5, cy - Math.sin((i + .5) / 7 * Math.PI) * 9 * s * (.6 + hash(i, cx | 0) * .6), (5 + 6 * Math.sin((i + .6) / 7.2 * Math.PI)) * s]);
  for (let y = Math.floor(cy - 26 * s); y < cy + 4 * s; y++) for (let x = Math.floor(cx - 42 * s); x < cx + 42 * s; x++) {
    let l = -9;
    for (const [bx, by, r] of blobs) { const d = Math.hypot(x - bx, (y - by) * 1.15); if (d < r) l = Math.max(l, ((x - bx) * .3 - (y - by) * .9) / r + (r - d) / r * .4); }
    if (l > -9) p.set(x, y, C(cols[l > .55 ? 2 : l > .02 + (bayer(x, y) - .5) * .3 ? 1 : 0]));
  }
}
function alps(p, base, h, cols, seed) {
  for (let x = 0; x < p.w; x++) {
    let r = 0; for (let o = 0, a = 1, f = .012; o < 5; o++, a *= .5, f *= 2.1) r += a * Math.abs(vnoise(x * f, o * 9, seed) - .5) * 2;
    const top = base - h * (.35 + r * .55);
    for (let y = Math.floor(top); y < base + 26; y++) {
      const slope = vnoise(x * .09 + (y - top) * .07, (y - top) * .05, seed + 3), snow = y - top < 13 * r + slope * 9 - 3;
      p.set(x, y, C(snow ? (slope > .52 ? cols[3] : cols[2]) : slope > .5 + (bayer(x, y) - .5) * .25 ? cols[1] : cols[0]));
    }
  }
}
function cypress(p, x, y, h, cols) {
  const w = h * .15 + 1.5;
  for (let j = 0; j < h; j++) {
    const t = j / h, r = w * Math.pow(Math.sin(Math.min(1, t * 1.02 + .02) * Math.PI * .62), .8) * (t > .93 ? .6 : 1);
    for (let i = -Math.ceil(r); i <= r; i++) if (Math.abs(i) <= r + hash(j, i, x | 0) * 1.2 - .6) {
      const l = i / r * .7 + (hash(x + i, (j >> 1) + 5, 2) - .5) * 1.1;
      p.set(x + i, y - h + j, C(cols[l > .5 ? 2 : l > -.25 ? 1 : 0]));
    }
  }
}
function hills(p, base, amp, freq, seed, cols, o = {}) {
  const top = x => base - amp * (vnoise(x * freq, 0, seed) * .75 + vnoise(x * freq * 2.7, 7, seed) * .25);
  for (let x = 0; x < p.w; x++) {
    const t = top(x), sl = top(x + 3) - t;
    for (let y = Math.floor(t); y < p.h; y++) {
      const d = y - t, n = vnoise(x * .05, y * .13, seed + 1);
      let i = d < 2 ? 3 : n + sl * .12 > .56 + (bayer(x, y) - .5) * .2 ? 2 : 1;
      if (d > 34 + n * 14) i = 0;
      // vine rows and ploughed strips
      const f = vnoise(x * .02 + 40, y * .05, seed + 5);
      if (o.rows && f > .56 && (Math.floor(y * 1.6 + x * .42 * (sl > 0 ? 1 : -1)) & 3) === 0) i = Math.max(0, i - 1);
      p.set(x, y, C(cols[i]));
    }
  }
  return top;
}

/* ----- masonry ----- */
const WALLS = {
  ochre: ['#7d4a26', '#b0733a', '#d29a52', '#e6b868', '#f3d48c'],
  rose: ['#74362c', '#a5553f', '#c97a5a', '#de9a76', '#efbd99'],
  cream: ['#7a6248', '#ab8f69', '#d2b98b', '#e8d5aa', '#f7eac8'],
  stone: ['#4c4650', '#6f6668', '#948a84', '#b5aba0', '#d3cabb'],
  sage: ['#4d4c38', '#74734f', '#9b9c6e', '#bdbc8c', '#d9d7ae'],
};
const TILE = ['#5e1f1a', '#8d3322', '#b84e2e', '#d8733f', '#f0a062'].map(C);
const WOOD = ['#2a1712', '#4a2a1c', '#6d4128', '#935e38', '#bb8450'].map(C);

function brickPatch(p, x, y, w, h, seed) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = (i / w - .5) * 2, v = (j / h - .5) * 2;
    if (u * u + v * v + vnoise(i * .22, j * .22, seed) * .9 > 1.15) continue;
    const row = j / 4 | 0, m = j % 4 === 3 || (i + (row & 1) * 4) % 8 === 7;
    p.set(x + i, y + j, m ? C('#a98a68') : hash((i + (row & 1) * 4) / 8 | 0, row, seed) > .5 ? C('#a8503a') : C('#8a3c2e'));
  }
}
function ashlar(p, x, y, w, h, bw, bh, pal, seed) {
  const c = pal.map(C);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const row = j / bh | 0, off = (row & 1) * (bw >> 1), col = (i + off) / bw | 0, bi = (i + off) % bw, bj = j % bh;
    const tone = hash(col, row, seed);
    let l = tone > .7 ? 3 : tone > .25 ? 2 : 1;
    if (bi === 0 || bj === bh - 1) l = 0; else if (bj === 0 || bi === bw - 1) l = Math.min(4, l + 1);
    else if (hash(i, j, seed + 2) > .9) l = Math.max(1, l - 1);
    p.set(x + i, y + j, c[l]);
  }
}
const inArch = (i, j, w) => { const r = w / 2; return j >= r || (i + .5 - r) ** 2 + (j - r) ** 2 <= r * r; };
function archway(p, x, y, w, h, frame, fill) {
  const f = 4, F = frame.map(C);
  for (let j = -f; j < h; j++) for (let i = -f; i < w + f; i++) {
    if (j >= 0 && i >= 0 && i < w && inArch(i, j, w)) { fill(i, j); continue; }
    if (inArch(i + f, j + f, w + f * 2)) {
      const r = w / 2, a = j < r ? Math.atan2(r - j, i + .5 - r) * 5.1 : j / 7;
      const k = ((a % 1) + 1) % 1;
      p.set(x + i, y + j, k < .16 ? F[0] : k > .75 ? F[3] : F[2]);
    }
  }
}
function campanile(p, x, w, top, wall = 'stone') {
  ashlar(p, x, top, w, HORIZON - top, 11, 5, WALLS[wall], x);
  for (let j = top; j < HORIZON; j++) for (let i = 0; i < 6; i++) if (bayer(i, j) > i / 6) p.tint(x + i, j, '#2b1f30', .4);
  for (const yy of [top + 4, top + 44, top + 84]) { p.rect(x - 2, yy - 4, w + 4, 3, WALLS[wall][4]); p.rect(x - 2, yy - 1, w + 4, 1, WALLS[wall][0]); }
  const aw = (w - 14) / 2 | 0;
  for (const s of [0, 1]) archway(p, x + 5 + s * (aw + 4), top + 12, aw, 24, WALLS[wall], (i, j) => p.set(x + 5 + s * (aw + 4) + i, top + 12 + j, C('#1d1420')));
  p.group('#3a2410', q => { q.ell(x + w / 2, top + 24, 6, 6, GOLD); q.ell(x + w / 2, top + 29, 8, 2.4, GOLD); });
  // pyramid roof
  for (let j = 0; j < 34; j++) { const k = j / 34 * (w / 2 + 4); for (let i = -k; i <= k; i++) p.set(x + w / 2 + i, top - 36 + j, TILE[(j % 5 === 4 ? 0 : 2) + (i > k * .1 ? 1 : 0) - ((i | 0) % 4 === 0 ? 1 : 0) < 0 ? 0 : (j % 5 === 4 ? 0 : 2) + (i > k * .1 ? 1 : 0) - ((i | 0) % 4 === 0 && j % 5 !== 4 ? 1 : 0)]); }
  p.rect(x + w / 2, top - 46, 1, 11, '#5e6a84'); p.rect(x + w / 2 - 2, top - 43, 5, 1, '#5e6a84');
}

/* ----- props ----- */
function barrelArt(p, x, y) {
  p.group('#1c1016', q => {
    for (let j = 0; j < 25; j++) { const r = 7.5 + Math.sin(j / 24 * Math.PI) * 2.6; for (let i = Math.ceil(-r); i < r; i++) { const l = i / r * .55 + .2; const hoop = j === 4 || j === 5 || j === 19 || j === 20; q._p(x + i, y - 25 + j, hoop ? shade(STEEL, l * 1.4) : (i & 3) === 0 ? WOOD[1] : WOOD[l > .45 ? 4 : l > .05 ? 3 : 2]); } }
    q.ell(x, y - 25, 7, 2, BROWN);
  });
}
function crateArt(p, x, y) {
  p.group('#1c1016', q => {
    for (let j = 0; j < 20; j++) for (let i = 0; i < 24; i++) {
      const e = i < 3 || i > 20 || j < 3 || j > 16, d = Math.abs(i - 2 - (j - 2) * 1.2) < 2;
      q._p(x - 12 + i, y - 20 + j, e || d ? WOOD[i === 0 || j === 0 ? 4 : 3] : WOOD[(j % 5) === 4 ? 0 : 2]);
    }
  });
}
function jarArt(p, x, y) {
  const m = cloth('#5e2418', '#8d3c24', '#bb5e36', '#dd8a54', '#f6bd88');
  p.group('#1c1016', q => { q.cap(x, y - 5, 5, x, y - 14, 7.5, m); q.cap(x, y - 21, 3.4, x, y - 23, 4, m); q.bar(x - 6, y - 12, 1, 0, 0, 12, ['#f6bd88']); q.bar(x - 7, y - 15, 1, 0, 0, 14, ['#5e2418']); });
}
function well(p, x, y) {
  p.group('#1c1016', q => { for (const i of [-15, 14]) q.bar(x + i, y - 16, 0, -1, 0, 30, ['#935e38', '#4a2a1c']); q.bar(x - 16, y - 40, 1, 0, 0, 32, ['#935e38', '#4a2a1c', '#2a1712']); q.bar(x + 2, y - 38, 0, 1, 0, 14, ['#c99a5e']); q.ell(x + 2, y - 23, 3.4, 3.6, BROWN); });
  p.group('#1c1016', q => q.ell(x, y - 17, 20, 5, mat(WALLS.stone)));
  p.group(null, q => q.ell(x, y - 17, 15, 3, mat(['#140d18', '#140d18', '#140d18', '#2b3044', '#525c78'])));
  ashlarRound(p, x, y - 14, 20, 16);
  const rr = 24; for (let j = 0; j < 14; j++) for (let i = -rr; i <= rr; i++) if (Math.abs(i) < 5 + j * 1.5) p.set(x + i, y - 60 + j, TILE[j % 5 === 4 ? 0 : (i & 3) === 0 ? 1 : i > 0 ? 3 : 2]);
}
function ashlarRound(p, x, y, r, h) {
  const c = WALLS.stone.map(C);
  for (let i = -r; i <= r; i++) { const u = i / r, dy = Math.sqrt(1 - u * u) * 5, a = Math.asin(u) * 5; for (let j = 0; j < h; j++) { const row = j / 5 | 0, k = (((a + (row & 1) * .5) % 1) + 1) % 1; p.set(x + i, y + dy + j - 3, c[j % 5 === 4 || k < .1 ? 0 : u > .5 ? 3 : u > -.3 ? (j % 5 === 0 ? 4 : 3) : 1]); } }
}
function stall(p, x, y, w, a, b, goods) {
  p.group('#1c1016', q => { for (const i of [2, w - 4]) q.bar(x + i, y, 0, -1, 0, 58, ['#935e38', '#4a2a1c']); });
  p.group('#1c1016', q => { for (let j = 0; j < 15; j++) for (let i = 0; i < w; i++) q._p(x + i, y - 16 + j, WOOD[j < 2 ? 4 : i % 9 === 8 ? 0 : 2]); });
  for (let i = 4; i < w - 5; i += 7) for (let k = 0; k < 2; k++) {
    const g = goods[(i / 7 | 0) % 3 | 0];
    p.group('#1c1016', q => q.ell(x + i + 2 + k * 3, y - 18 - k * 3, 3.2, 3, mat(g)));
  }
  p.group('#1c1016', q => { for (let j = 0; j < 18; j++) for (let i = -4; i < w + 4; i++) { const s = ((i + 4) / 8 | 0) & 1, sc = j > 13 && ((i + 4) % 8 === 0 || (i + 4) % 8 === 7 || (j > 15 && ((i + 4) % 8 < 2 || (i + 4) % 8 > 5))); if (!sc) q._p(x + i, y - 74 + j, C(j < 2 ? '#fff6dc' : j === 12 ? (s ? a[0] : b[0]) : s ? a[j < 7 ? 2 : 1] : b[j < 7 ? 2 : 1])); } });
}
const FRUIT = { apple: ['#5a0d1c', '#96202a', '#c93a34', '#ea6a4c', '#ffc0a0'], cabbage: ['#18331f', '#3c6a35', '#6fa749', '#a9d068', '#e2f2b0'], lemon: ['#85541a', '#c08a28', '#ecc040', '#fbe26e', '#fffad0'], grape: ['#1c1028', '#3c1c54', '#5e3080', '#8a55ae', '#d0a8e8'], bread: ['#51300f', '#85541a', '#bd8328', '#e0ad46', '#f7dfa0'] };
function banner(p, x, y, w, h, m, emblem) {
  p.group('#1c1016', q => {
    q.bar(x - 3, y, 1, 0, 0, w + 6, ['#d19128', '#7a4513']);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (j < h - 6 || Math.abs(i - w / 2 + .5) > (j - h + 6) * w / 13) q._p(x + i, y + 2 + j, m.r[clamp(2 + Math.round(Math.sin(i * .9 + j * .08) * .9), 1, 3)]);
  });
  if (emblem) p.group(null, q => { const cx = x + w / 2, cy = y + h * .42; for (let a = 0; a < 6; a++) q.ell(cx + Math.cos(a * 1.047) * 3, cy + Math.sin(a * 1.047) * 3, 1.8, 1.8, GOLD); q.ell(cx, cy, 1.5, 1.5, RED); });
}
function laundry(p, x0, x1, y) {
  const cols = [CREAM, BLUE, CREAM, RED, OCHRE];
  let k = 0;
  for (let x = x0; x <= x1; x++) { const t = (x - x0) / (x1 - x0), yy = y + Math.sin(t * Math.PI) * 9; p.set(x, yy, C('#3a2a2e')); }
  for (let x = x0 + 12; x < x1 - 22; x += 20 + hash(x, y) * 8 | 0) {
    const yy = y + Math.sin((x + 7 - x0) / (x1 - x0) * Math.PI) * 9, w = 11 + (hash(x, 3) * 6 | 0), h = 14 + (hash(x, 4) * 9 | 0), m = cols[k++ % 5];
    p.group('#1c1016', q => q.poly([[x, yy], [x + w, yy + 1], [x + w - 1, yy + h], [x + 1, yy + h - 1]], m, { folds: 2 }));
  }
}
function pergola(p, x, w) {
  const y = HORIZON + 2;
  p.group('#1c1016', q => { for (let i = 0; i <= w; i += 44) q.bar(x + i, y, 0, -1, 0, 54, ['#935e38', '#6d4128', '#2a1712']); q.bar(x - 6, y - 54, 1, 0, 0, w + 12, ['#935e38', '#4a2a1c']); });
  for (let i = -4; i < w + 6; i += 9) leaves(p, x + i, y - 54 + hash(i, x) * 5, 10, 8 + hash(i, 2) * 5, x + i);
  for (let i = 14; i < w; i += 22) { const cx = x + i + hash(i, x) * 6, cy = y - 44 + hash(i, 4) * 4; p.group('#1c1028', q => { for (const [a, b] of [[-3, 0], [0, 0], [3, 0], [-1.5, 3], [1.5, 3], [0, 6]]) q.ell(cx + a, cy + b, 1.9, 1.9, mat(FRUIT.grape)); }); }
}
function shrine(p, x) {
  const y = HORIZON;
  ashlar(p, x, y - 44, 26, 44, 9, 5, WALLS.stone, 4);
  archway(p, x + 5, y - 38, 16, 22, WALLS.cream, (i, j) => p.set(x + 5 + i, y - 38 + j, C(j > 17 ? '#c9a24a' : '#27367a')));
  p.group('#1a1430', q => { q.cap(x + 13, y - 18, 4, x + 13, y - 27, 2.6, BLUE); q.ell(x + 13, y - 31, 2.4, 2.6, SKIN); });
  p.group(null, q => { for (let a = 0; a < 12; a++) q.dot(x + 12.6 + Math.cos(a * .524) * 5, y - 31.4 + Math.sin(a * .524) * 5, '#ffe27a'); });
  tileRoof(p, x - 4, y - 56, 34, 11, 9);
}
function cart(p, x, y) {
  leaves(p, x + 26, y - 30, 30, 14, 5);
  for (let j = -44; j < -20; j++) for (let i = 0; i < 54; i++) { const px = p.get(x + i, y + j); if (px) { const u = (i - 26) / 30, v = (j + 30) / 14; if (u * u + v * v < 1) p.set(x + i, y + j, C(hash(i + j, j >> 1, 7) > .6 ? '#f7d67c' : hash(i - j, j, 8) > .45 ? '#e0ad46' : '#bd8328')); } }
  p.group('#1c1016', q => { for (let j = 0; j < 9; j++) for (let i = 0; i < 58; i++) q._p(x - 2 + i, y - 22 + j, WOOD[j === 0 ? 4 : j === 4 ? 0 : i % 14 === 0 ? 1 : 3]); q.bar(x + 54, y - 15, .97, .24, 0, 34, ['#935e38', '#4a2a1c']); });
  p.group('#1c1016', q => { for (let a = 0; a < 44; a++) for (const r of [11, 12, 13]) q.dot(x + 20 + Math.cos(a / 7) * r, y - 11 + Math.sin(a / 7) * r, r === 12 ? '#935e38' : '#4a2a1c'); for (let a = 0; a < 8; a++) q.bar(x + 20, y - 11, Math.cos(a * .785), Math.sin(a * .785), 0, 11, ['#6d4128']); q.ell(x + 20, y - 11, 2.5, 2.5, GREY); });
}
function hedgeWall(p, x, w, h, seed) { ashlar(p, x, HORIZON - h, w, h, 12, 6, WALLS.stone, seed); for (let i = 0; i < w; i += 7) if (vnoise((x + i) * .04, 1, seed) > .42) leaves(p, x + i, HORIZON - h + 1, 8, 6, seed + i, hash(i, 3) > .7 ? '#f77a58' : null); }

/* ----- buildings, light and street life ----- */
let SHADE = '#2a1a4c'; // each stage has its own colour of shadow
const dk = (p, x, y, t) => p.tint(x, y, SHADE, t);
const dith = (x, y, t) => t > bayer(x & 3, y & 3);

/* roof with colour patches, ridge light, moss and a real overhang */
function tileRoof(p, x, y, w, h, inset = 5) {
  for (let j = 0; j < h; j++) {
    const k = Math.round(inset * (1 - j / h)), row = j / 4 | 0, r = j % 4;
    for (let i = k; i < w - k; i++) {
      const a = i + (row & 1) * 2, u = a % 4, id = a / 4 | 0, t = hash(id, row, x), n = vnoise((x + i) * .045, (y + j) * .09, 61);
      let l = u === 0 ? 1 : u === 1 ? 3 : u === 2 ? 3 : 2;
      if (r === 3) l -= 1; if (r === 0 && u === 1) l += 1;
      if (t > .86) l -= 1; else if (t < .1) l += 1;
      if (n > .62) l += dith(i, j, (n - .62) * 6) ? 1 : 0; else if (n < .38) l -= dith(i, j, (.38 - n) * 6) ? 1 : 0;
      p.set(x + i, y + j, TILE[clamp(l, 0, 4)]);
      if (i < w * .3 && dith(i, j, .5 - i / w * 1.6)) dk(p, x + i, y + j, .22);
      if (j > h * .45 && vnoise((x + i) * .16, (y + j) * .2, 77) > .8) p.tint(x + i, y + j, '#8a7a3a', .4);
    }
  }
  for (let i = inset; i < w - inset; i++) { const b = (i % 6) === 0; p.set(x + i, y - 2, b ? TILE[1] : TILE[4]); p.set(x + i, y - 1, b ? TILE[0] : TILE[3]); p.set(x + i, y, TILE[1]); }
  p.rect(x, y + h, w, 1, TILE[0]); p.rect(x + 1, y + h + 1, w - 2, 1, WOOD[0]);
  for (let i = 4; i < w - 5; i += 7) { p.rect(x + i, y + h + 1, 3, 4, WOOD[1]); p.rect(x + i + 2, y + h + 1, 1, 4, WOOD[3]); }
}
/* plaster: broad stains, trowel marks and sun from the upper right */
function stucco(p, x, y, w, h, wall, seed) {
  const c = WALLS[wall].map(C);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = x + i, Y = y + j, n = vnoise(X * .05, Y * .07, seed) * .6 + vnoise(X * .17, Y * .2, seed + 1) * .3 + hash(X >> 1, Y, seed) * .1;
    const lit = (i / w - .5) * .3 - (j / h - .4) * .34;
    const v = n + lit + (bayer(i, j) - .5) * .14;
    let l = v > .74 ? 4 : v > .47 ? 3 : v > .25 ? 2 : 1;
    if (vnoise(X * .5, Y * .035, seed + 9) > .8 && j > 16) l = Math.max(1, l - 1); // rain streaks
    p.set(X, Y, c[l]);
  }
}
/* the shadow a roof throws down a wall, notched by the rafters */
function eaveShadow(p, x, y, w, d = 11) {
  for (let j = 0; j < d + 5; j++) for (let i = 0; i < w; i++) {
    const raf = ((i + j * .8) % 7 + 7) % 7 < 3 ? 4 : 0;
    if (j < d + raf) dk(p, x + i, y + j, j < d - 3 ? .5 : .4);
  }
}
/* soft shadow to the lower left of something standing against the wall */
function castLeft(p, x, y, w, h, len, t = .34) { for (let j = 0; j < h; j++) for (let i = 1; i <= len; i++) if (i <= Math.min(len, j + 1)) dk(p, x - i, y + j, t); for (let i = -len; i < w - 1; i++) for (let k = 0; k < (len >> 1); k++) dk(p, x + i, y + h + k, t); }

function windowBox(p, x, y, w, h, o = {}) {
  const S = (o.frame || WALLS.stone).map(C), sh = (o.shut || ['#1e3b2a', '#2f5a3a', '#4b7f4c', '#7aa764']).map(C), sw = w >> 1;
  const glass = (i, j) => {
    if (o.lit) return C(j > h * .5 ? '#ffd76a' : '#e89a3a');
    const d = i + j * .6; let c = j < 4 || i > w - 3 ? '#160e1e' : '#2a2038';
    if (!o.open && d > w * .55 && d < w * .8) c = '#4a5a80'; if (!o.open && d > w * .95 && d < w * 1.05) c = '#3a4468';
    return C(c);
  };
  if (o.arch) { castLeft(p, x - 4, y + 2, w + 8, h, 3, .25); archway(p, x, y, w, h, o.frame || WALLS.stone, (i, j) => p.set(x + i, y + j, glass(i, j))); }
  else {
    p.rect(x - 2, y - 2, w + 4, h + 3, S[1]); p.rect(x - 3, y - 4, w + 6, 3, S[3]); p.rect(x - 3, y - 4, w + 6, 1, S[4]); p.rect(x - 3, y - 1, w + 6, 1, S[0]);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.set(x + i, y + j, glass(i, j));
    if (!o.open) { p.rect(x + (w >> 1), y, 1, h, WOOD[2]); p.rect(x, y + (h >> 1), w, 1, WOOD[2]); }
    if (!o.bare) for (const s of [0, 1]) {
      const sx = s ? x + w + 2 : x - sw - 2;
      castLeft(p, sx, y, sw, h, 2);
      for (let j = 0; j < h; j++) for (let i = 0; i < sw; i++) { const e = i === 0 || i === sw - 1 || j === 0 || j === h - 1 || j === (h >> 1); p.set(sx + i, y + j, sh[e ? (i === sw - 1 || j === 0 ? 3 : 2) : j & 1 ? 0 : 1]); }
      p.set(sx + (s ? 0 : sw - 1), y + 3, C('#140d18')); p.set(sx + (s ? 0 : sw - 1), y + h - 4, C('#140d18'));
    }
  }
  if (o.who) { // someone leaning out to watch
    const m = o.who; p.group('#1c1016', q => { q.cap(x + w / 2 - 2, y + h - 2, 3.4, x + w / 2 + 3, y + h - 2, 3.4, m[0]); q.ell(x + w / 2, y + h - 9, 3.2, 3.7, SKIN); q.cap(x + w / 2 - 2, y + h - 12, 2, x + w / 2 + 1, y + h - 13, 2.2, m[1]); q.cap(x + w / 2 - 4, y + h, 1.5, x + w / 2 + 4, y + h, 1.5, SKIN); });
  }
  p.rect(x - 4, y + h, w + 8, 2, S[4]); p.rect(x - 4, y + h + 2, w + 8, 1, S[1]); for (let i = -6; i < w + 3; i++) for (let k = 0; k < 3; k++) dk(p, x + i, y + h + 3 + k, .38 - k * .06);
  if (o.flowers) {
    p.rect(x - 2, y + h - 2, w + 4, 5, TILE[2]); p.rect(x - 2, y + h - 2, w + 4, 1, TILE[4]); p.rect(x - 2, y + h + 2, w + 4, 1, TILE[0]);
    for (let i = -3; i < w + 4; i++) for (let j = 0; j < 4 + hash(i, x) * 5; j++) { const dn = hash(i, 9) > .6; p.set(x + i, y + h - 2 + (dn ? j - 1 : -j), C(hash(i, j, x) > .7 ? o.flowers : hash(i, j, 3) > .62 ? '#a9d068' : hash(i, j, 3) > .3 ? '#5a9444' : '#285530')); }
  }
}
function door(p, x, y, w, h, frame = WALLS.stone, wood = WOOD) {
  castLeft(p, x - 4, y + 4, w + 8, h - 4, 3, .28);
  archway(p, x, y, w, h, frame, (i, j) => {
    const pl = i % 5; let l = pl === 4 ? 0 : pl === 0 ? 3 : hash(i / 5 | 0, j >> 3, x) > .7 ? 1 : 2;
    if (hash(i, j >> 2, x) > .88) l = Math.max(0, l - 1);
    p.set(x + i, y + j, wood[l]);
    if (i > w - 4 || j < 5 || !inArch(i + 3, Math.max(0, j - 3), w)) dk(p, x + i, y + j, .5); // set back into the wall
  });
  for (const j of [Math.round(h * .36), Math.round(h * .78)]) for (let i = 1; i < w - 3; i++) { p.set(x + i, y + j, C(i % 4 === 1 ? '#aab6c8' : '#3a4056')); p.set(x + i, y + j + 1, C('#1f2130')); }
  p.group('#1c1016', q => q.ell(x + w - 7, y + h * .58, 1.6, 2, GOLD));
  for (let s = 0; s < 2; s++) { p.rect(x - 6 - s * 3, y + h - 3 + s * 3, w + 12 + s * 6, 3, frame[s ? 2 : 3]); p.rect(x - 6 - s * 3, y + h - 3 + s * 3, w + 12 + s * 6, 1, frame[4]); p.rect(x - 6 - s * 3, y + h - 1 + s * 3, w + 12 + s * 6, 1, frame[0]); }
}
function house(p, x, w, h, wall, seed, o = {}) {
  const y = HORIZON - h;
  stucco(p, x, y, w, h, wall, seed);
  brickPatch(p, x + w * hash(seed, 1) * .6, y + 14 + h * .3 * hash(seed, 2), 30, 22, seed);
  brickPatch(p, x + w * (.35 + hash(seed, 3) * .4), HORIZON - 38, 32, 28, seed + 8);
  ashlar(p, x, HORIZON - 14, w, 14, 12, 5, WALLS.stone, seed);
  for (let i = 0; i < w; i++) { p.set(x + i, HORIZON - 15, C(WALLS.stone[4])); if (hash(x + i, 1) > .3) dk(p, x + i, HORIZON - 1, .4); }
  for (let j = 0; j < h - 14; j += 6) for (const s of [0, 1]) { const k = (j / 6 & 1) ? 8 : 5; ashlar(p, s ? x + w - k : x, y + j, k, 6, 20, 6, WALLS.stone, seed + j); }
  if (o.beam) { const by = y + (h * .52 | 0); p.rect(x, by, w, 3, WALLS.stone[3]); p.rect(x, by, w, 1, WALLS.stone[4]); p.rect(x, by + 3, w, 1, WALLS.stone[0]); for (let i = 0; i < w; i++) for (let k = 0; k < 3; k++) dk(p, x + i, by + 4 + k, .3); }
  if (o.timber) { // half-timbered upper floor, jutting out over the street
    const th = o.timber, X = x - 4, w2 = w + 8;
    for (let j = 0; j < th; j++) for (let i = 0; i < w2; i++) { const n = vnoise((X + i) * .1, (y + j) * .12, seed + 4) + (i / w2 - .5) * .3; p.set(X + i, y + j, C(n > .62 + (bayer(i, j) - .5) * .15 ? '#fbf0d0' : n > .32 ? '#ecd9ae' : '#cdb283')); }
    const B = (i, j, bw, bh) => { p.rect(X + i, y + j, bw, bh, WOOD[2]); p.rect(X + i, y + j, bw, 1, WOOD[3]); p.rect(X + i + bw - 1, y + j, 1, bh, WOOD[3]); p.rect(X + i, y + j, 1, bh, WOOD[1]); };
    for (let i = 0; i <= w2; i += (w2 - 4) / 6) B(Math.round(i), 0, 4, th);
    for (const s of [0, 5]) { const bx = Math.round(s * (w2 - 4) / 6) + 4, bw = Math.round((w2 - 4) / 6) - 4; for (let i = 0; i < bw; i++) for (let k = 0; k < 4; k++) p.set(X + bx + i, y + (s ? i / bw : 1 - i / bw) * (th - 8) + 3 + k, WOOD[k === 0 ? 3 : k === 3 ? 1 : 2]); }
    B(0, th - 4, w2, 5); for (let i = 3; i < w2 - 4; i += 12) { p.rect(X + i, y + th + 1, 4, 5, WOOD[1]); p.rect(X + i, y + th + 1, 4, 1, WOOD[3]); }
    eaveShadow(p, x, y + th + 1, w, 7);
  }
  eaveShadow(p, x - (o.timber ? 4 : 0), y + 2, w + (o.timber ? 8 : 0));
  for (const e of o.items || []) e(x, y);
  for (const [cx, ch] of o.chim || []) { ashlar(p, x + cx, y - 24 - ch, 11, ch + 12, 6, 4, WALLS.rose, seed + cx); p.rect(x + cx - 2, y - 26 - ch, 15, 3, WALLS.stone[3]); p.rect(x + cx - 2, y - 24 - ch, 15, 1, WALLS.stone[0]); for (let j = 0; j < ch + 12; j++) for (let i = 0; i < 4; i++) dk(p, x + cx + i, y - 23 - ch + j, .38); }
  if (o.roof !== 0) {
    if (o.chim) for (const [cx] of o.chim) for (let j = 0; j < 9; j++) for (let i = 0; i < 8; i++) dk(p, x + cx - i, y - 14 + j, .3);
    tileRoof(p, x - 7 - (o.timber ? 4 : 0), y - 19, w + 14 + (o.timber ? 8 : 0), 21, o.gable || 7);
  }
}
/* a lane running away between two houses */
function alley(p, x, w, top, seed) {
  const vx = x + w * .52, ey = HORIZON - 13, half = w * .17;
  for (let i = 0; i < w; i++) {
    const X = x + i, left = X < vx - half, right = X > vx + half, d = left ? (vx - half - X) / (vx - half - x) : right ? (X - vx - half) / (x + w - vx - half) : 0;
    const yb = ey + d * 13, yt = top + 26 - d * 26, y0 = left || right ? yt : top + 34;
    for (let y = Math.floor(y0); y < HORIZON; y++) {
      if (y >= yb) { const k = (y - ey) / 13, r = Math.floor(Math.sqrt(k) * 6), q = (X - vx) / (4 + k * 16); p.set(X, y, C(((q * 2.2 + (r & 1) * .5) % 1 + 1) % 1 < .16 || Math.floor(Math.sqrt((y + 1 - ey) / 13) * 6) !== r ? '#4a3c58' : hash(q * 2.2 + (r & 1) * .5 + 40 | 0, r, seed) > .5 ? '#8a7488' : '#74627a')); continue; }
      if (left || right) {
        const v = (y - yt) / (yb - yt), row = v * 15 | 0, m = (v * 15) % 1 < .16, n = vnoise(d * 7 + (left ? 0 : 30), v * 7, seed);
        const c = left ? ['#4a3354', '#6a4a62', '#83606e', '#9c7678'] : ['#3a2a4c', '#523c5c', '#694e68', '#7e6074'];
        p.set(X, y, C(v > .86 ? c[m ? 0 : 1] : n > .62 ? (m || ((d * 9 + (row & 1) * .5) % 1) < .12 ? c[0] : c[1]) : n > .4 ? c[3] : c[2]));
        const wn = v > .2 && v < .42 && d > .42 && d < .66 || v > .52 && v < .84 && d > .3 && d < .52; if (wn) p.set(X, y, C(v < .23 || d < .34 ? '#140d18' : '#231830'));
      } else p.set(X, y, C(y < top + 37 ? '#a8503a' : hash(X >> 2, y >> 2, seed) > .5 ? '#f0cc92' : '#e6bd80')); // sunlit house at the end
    }
  }
  for (let j = 0; j < 7; j++) p.rect(vx - half - 1 - j * .3, top + 29 + j, half * 2 + 2 + j * .6, 1, TILE[j % 3 === 2 ? 1 : 3]);
  p.rect(vx - 2, ey - 14, 5, 14, '#5a3428'); p.rect(vx - 2, ey - 28, 4, 6, '#4a2a34');
  // brace arch between the houses
  const ay = top + 14; for (let i = 0; i < w; i++) { const u = (i / w - .5) * 2, b = Math.round(9 - Math.sqrt(Math.max(0, 1 - u * u)) * 9); for (let j = 0; j < 6 + b; j++) p.set(x + i, ay + j, C(j === 0 ? '#b5aba0' : j < 2 ? '#948a84' : (i + (j >> 2) * 3) % 6 === 0 ? '#4c4650' : '#6f6668')); for (let k = 0; k < 6; k++) if (i / w > .15) dk(p, x + i, ay + 6 + b + k, .3 - k * .04); }
}
/* ----- small things that make a street lived in ----- */
function balcony(p, x, y, w) {
  for (let j = 0; j < 9; j++) for (let i = -4; i < w - 1; i++) dk(p, x + i, y + 4 + j, .42 - j * .025);
  p.group('#1c1016', q => { q.bar(x, y + 1, 1, 0, 0, w, ['#bb8450', '#935e38', '#4a2a1c']); for (let i = 5; i < w; i += Math.max(10, w - 12)) q.bar(x + i, y + 10, .6, -1, 0, 8, ['#6d4128', '#4a2a1c']); q.bar(x, y - 12, 1, 0, 0, w, ['#bb8450', '#6d4128']); });
  p.group(null, q => { for (let i = 1; i < w; i += 4) q.bar(x + i, y - 11, 0, 1, 0, 11, ['#935e38', '#4a2a1c']); });
}
function potted(p, x, y, col, s = 1) { castLeft(p, x - 4, y - 6, 8, 5, 4, .3); p.group('#1c1016', q => q.poly([[x - 5 * s, y - 8 * s], [x + 5 * s, y - 8 * s], [x + 3.4 * s, y], [x - 3.4 * s, y]], cloth('#5e2418', '#8d3c24', '#bb5e36', '#dd8a54', '#f6bd88'))); leaves(p, x, y - 13 * s, 8 * s, 8 * s, x | 0, col); }
function basket(p, x, y, g) { p.group('#1c1016', q => { q.ell(x, y - 8, 7, 3.4, mat(g)); q.ell(x - 3, y - 10, 2.8, 2.6, mat(g)); q.ell(x + 3, y - 10, 2.8, 2.6, mat(g)); }); p.group('#1c1016', q => { for (let j = 0; j < 8; j++) for (let i = -7 + (j >> 1); i <= 7 - (j >> 1); i++) q._p(x + i, y - 7 + j, C((i + j * 2 & 3) < 2 ? '#c99a5e' : '#8b5a30')); }); }
function bench(p, x, y, w) { p.group('#1c1016', q => { q.bar(x, y - 8, 1, 0, 0, w, ['#bb8450', '#935e38', '#4a2a1c']); for (const i of [3, w - 4]) q.bar(x + i, y - 6, 0, 1, 0, 6, ['#6d4128', '#4a2a1c']); }); }
function sack(p, x, y) { p.group('#1c1016', q => { q.cap(x, y - 5, 5.5, x + 1, y - 10, 4, mat(['#5a4430', '#86694a', '#b0926a', '#d2b88e', '#ecdcb8'])); q.cap(x + 1, y - 15, 1.6, x + 1, y - 17, 2.4, mat(['#5a4430', '#86694a', '#b0926a', '#d2b88e', '#ecdcb8'])); }); }
function woodpile(p, x, y, n) { for (let r = 0; r < 3; r++) for (let i = 0; i < n - r; i++) p.group('#1c1016', q => { q.ell(x + i * 7 + r * 3.5, y - 3 - r * 6, 3.4, 3.2, BROWN); q.ell(x + i * 7 + r * 3.5, y - 3 - r * 6, 2.2, 2, OCHRE); }); }
function lantern(p, x, y) { p.group('#1c1016', q => { q.bar(x, y, 1, 0, 0, 8, ['#525c78']); q.bar(x + 7, y, 0, 1, 0, 3, ['#525c78']); q.ell(x + 7, y + 7, 2.6, 3.6, mat(['#96591a', '#d19128', '#f5c842', '#fff3a8', '#ffffff'])); }); }
function sign(p, x, y, kind) { p.group('#1c1016', q => { q.bar(x - 2, y, 1, 0, 0, 22, ['#525c78', '#2b3044']); for (const i of [3, 16]) q.bar(x + i, y + 1, 0, 1, 0, 3, ['#8492ac']); for (let j = 0; j < 15; j++) for (let i = 0; i < 19; i++) q._p(x + i, y + 5 + j, WOOD[j === 0 || i === 18 ? 4 : i === 0 || j === 14 ? 1 : 3]); }); p.group('#3a2010', q => { if (kind === 'bread') q.ell(x + 9, y + 12, 6, 3.6, mat(FRUIT.bread)); else { q.cap(x + 9, y + 15, 3, x + 9, y + 10, 3.4, GOLD); q.bar(x + 13, y + 10, 0, 1, 0, 4, ['#f5c842']); } }); }
function ivy(p, x, y, w, h, seed, dots) { for (let i = 0; i < w; i += 4) { const L = h * (.25 + vnoise(i * .16, 2, seed) * .6) * (.45 + Math.sin((i + 2) / w * Math.PI) * .9); for (let j = 0; j < L; j += 5) leaves(p, x + i + hash(i, j, seed) * 4, y + j, 5.5, 5, seed + i + j, dots); } }
function ladder(p, x, y, h) { for (const o of [0, 9]) for (let j = 0; j < h; j++) { dk(p, x + o + j * .2 - 4, y - j, .3); dk(p, x + o + j * .2 - 3, y - j, .3); } p.group('#1c1016', q => { for (const o of [0, 9]) q.bar(x + o, y, .2, -.98, 0, h, ['#bb8450', '#6d4128']); for (let j = 5; j < h - 2; j += 6) q.bar(x + j * .2, y - j, 1, 0, 0, 9, ['#935e38']); }); }
function cat(p, x, y) { p.group('#120a10', q => { q.ell(x, y - 3.5, 4, 3.5, GREY); q.ell(x + 3, y - 8, 2.6, 2.4, GREY); q.dot(x + 1, y - 11, '#6d6e7c'); q.dot(x + 5, y - 11, '#6d6e7c'); q.cap(x - 4, y - 1, 1, x - 9, y - 3, .8, GREY); }); p.set(x + 4, y - 8, C('#e8d24a')); }
function hen(p, x, y, f = 1) { p.group('#1c1016', q => { q.ell(x, y - 5, 4.4, 3.4, CREAM); q.cap(x + 3 * f, y - 7, 1.8, x + 4 * f, y - 10, 1.5, CREAM); q.cap(x - 4 * f, y - 7, 1.6, x - 6 * f, y - 9, 1, CREAM); q.dot(x + 6 * f, y - 10, '#e8a03a'); q.dot(x + 4 * f, y - 12, '#d8263c'); q.dot(x, y - 1, '#d19128'); q.dot(x + 2, y - 1, '#d19128'); }); }

/* paving: soft and pale far away, crisp near, with worn paths, moss, puddles
   and the shadow of the roofs across the street */
function streetStones(p) {
  const c = ['#5f5058', '#75645f', '#8d7b70', '#a39081', '#b8a690', '#cfbea2'].map(C), w = p.w; let y = HORIZON, row = 0;
  while (y < H) {
    const k = (y - HORIZON) / (H - HORIZON), rh = Math.max(2, Math.round(2.2 + k * 4.6)), rw = 9 + k * 15;
    for (let x = -rw - hash(row, 7) * rw; x < w;) {
      const id = Math.round(x), sw = Math.round(rw * (.6 + hash(id, row, 1) * .9)), tone = hash(id, row, 2) * .42 + vnoise(x * .01, y * .03, 5) * .8;
      for (let j = 0; j < rh; j++) for (let i = 0; i < sw; i++) {
        const X = Math.round(x) + i, Y = y + j; let l = tone > .86 ? 4 : tone > .5 ? 3 : 2;
        const side = i === sw - 1, low = j === rh - 1;
        if (side || low) l = Math.max(low && side ? 0 : 1, l - (k < .3 ? 1 : 2)); // joints stay soft so fighters stand out
        else if (j === 0 && rh > 3 && i > 0 && i < sw - 2) l++;
        if (rh > 4 && hash(id + i, Y, 6) > .97) l--;
        p.set(X, Y, c[clamp(l, 0, 5)]);
        if ((side || low) && vnoise(X * .03, Y * .06, 15) > .66 && hash(X, Y, 3) > .45) p.set(X, Y, C(hash(X, Y, 4) > .5 ? '#74884e' : '#586c40'));
      }
      x += sw;
    }
    y += rh; row++;
  }
  // two smooth tracks for cart wheels, as in old Italian streets
  for (const [ty, th, sl] of [[164, 5, 44], [193, 8, 62]]) for (let x = 0; x < w; x++) { const id = (x + th * 7) / sl | 0, e = (x + th * 7) % sl; for (let j = 0; j < th; j++) { let l = hash(id, th) > .5 ? 5 : 4; if (e === 0 || j === th - 1) l = 1; else if (j && vnoise(x * .06, j * .4, th) > .6) l--; p.set(x, ty + j, c[l]); } }
  // gutter along the houses
  for (let x = 0; x < w; x++) { for (let j = 0; j < 3; j++) p.set(x, HORIZON + 9 + j, C(j === 2 ? '#bdab98' : (x % 23) === 0 ? '#3e3244' : j ? '#5a4a58' : '#483a4a')); for (let j = 0; j < 9; j++) if (dith(x, j, 1 - j / 10)) dk(p, x, HORIZON + j, .42); }
  // puddles hold a piece of the sky
  for (const [cx, cy, rx, ry] of [[250, 178, 24, 3], [282, 181, 13, 2], [716, 183, 30, 4], [1130, 178, 26, 3], [1490, 182, 22, 3]]) for (let j = -ry - 1; j <= ry + 1; j++) for (let i = -rx - 2; i <= rx + 2; i++) {
    const d = (i / rx) ** 2 + (j / ry) ** 2 + (vnoise((cx + i) * .12, j * .3, 9) - .5) * 1.5; if (d > 1.12) continue;
    p.set(cx + i, cy + j, C(d > .9 ? '#75645f' : vnoise((cx + i) * .07, j * .8, 4) > .6 ? '#c4d2dc' : j < 0 ? '#7c8cae' : '#97abc6'));
  }
  // roofs across the street throw their outline on the paving
  throwShadow(p, [[0, 150, 17], [150, 60, 4], [210, 170, 24], [380, 46, 2], [426, 150, 15], [576, 70, 3], [646, 180, 22], [826, 130, 13], [956, 60, 2], [1016, 170, 20], [1186, 60, 4], [1246, 150, 17], [1396, 70, 3], [1466, 180, 21], [1646, 130, 10]]);
  for (let x = 0; x < w; x++) for (let j = 0; j < 26; j++) if (hash(x, j, 31) > .985) p.set(x, HORIZON + 18 + j * 2.6, C(hash(x, j) > .5 ? '#e0c070' : '#b8924a')); // straw
}
function farTown(p, base, pal, seed, k) {
  const cols = pal.map(C);
  for (let x = -12; x < p.w;) {
    const w = (16 + hash(x, seed) * 22) * k | 0, h = (16 + hash(x, seed + 1) * 26) * k | 0, y = base - h, gable = hash(x, 5) > .55;
    for (let j = 0; j < h + 40; j++) for (let i = 0; i < w; i++) p.set(x + i, y + j, cols[i > w * .66 ? 2 : i < w * .12 ? 0 : 1]);
    const rh = gable ? w * .3 | 0 : 6 * k | 0;
    for (let j = 0; j < rh; j++) { const ins = gable ? (rh - j) * w * .5 / rh : (rh - j) * .8; for (let i = Math.round(ins) - 2; i < w - ins + 2; i++) p.set(x + i, y - rh + j, cols[(gable ? i > w / 2 : i > w * .6) ? 5 : j % 3 === 2 ? 3 : 4]); }
    for (let i = 0; i < w; i++) p.set(x + i, y, cols[0]);
    for (let j = y + 6 * k; j < base + 4; j += 9 * k) for (let i = x + 4; i < x + w - 4; i += 7 * k) p.rect(i, j, 2, 3 * k | 0, cols[6]);
    if (hash(x, seed + 7) > .72) { const tw = 9 * k | 0, th = 34 * k | 0; for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) p.set(x + 4 + i, y - th + j, cols[i > tw * .6 ? 2 : 1]); for (let j = 0; j < 9 * k; j++) for (let i = -j * .6; i <= j * .6; i++) p.set(x + 4 + tw / 2 + i, y - th - 9 * k + j, cols[i > 0 ? 5 : 4]); p.rect(x + 3 + tw / 2, y - th + 4, 2, 5 * k, cols[6]); }
    if (hash(x, seed + 9) > .8) cypress(p, x + w, base + 2, 26 * k + hash(x, 3) * 12, ['#4a6a5c', '#5e8068', '#7c9a74']);
    x += w - 1;
  }
}

const layer = (w, fn, par, h = H) => { const p = new Pix(w, h); fn(p); return { c: p.toCanvas(), par, w }; };

/* ----- country, piazza and night, then the four stages ----- */
/* leaves lit from the upper right; pal runs dark to light */
const LEAF = ['#18331f', '#285530', '#437d3b', '#6fa749', '#a9d068'], OLIVE = ['#2c3a30', '#4c5c44', '#74845e', '#9caa80', '#c6cfa4'], PINE = ['#12281f', '#1f4430', '#33643a', '#558a48', '#86b45c'];
function leaves(p, cx, cy, rx, ry, seed, dots, pal = LEAF) {
  for (let y = Math.floor(cy - ry); y < cy + ry; y++) for (let x = Math.floor(cx - rx); x < cx + rx; x++) {
    const u = (x - cx) / rx, v = (y - cy) / ry, n = vnoise(x * .28, y * .28, seed);
    if (u * u + v * v > .35 + n * .9) continue;
    const l = n * 1.2 - v * .5 + u * .25 + (hash(x, y, seed) - .5) * .5;
    p.set(x, y, C(dots && hash(x >> 1, y >> 1, seed + 1) > .95 ? dots : pal[l > 1.05 ? 4 : l > .72 ? 3 : l > .4 ? 2 : l > .1 ? 1 : 0]));
  }
}
/* light and age over plain masonry: dark left side, damp foot, streaks */
function weather(p, x, y, w, h, seed, edge = 14) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = x + i, Y = y + j; if (!p.get(X, Y)) continue;
    if (i < edge && dith(i, j, 1 - i / edge)) dk(p, X, Y, .36);
    if (h - j < 14 && dith(i, j, 1 - (h - j) / 15)) dk(p, X, Y, .32);
    const n = vnoise(X * .03, Y * .05, seed); if (n > .6) p.tint(X, Y, '#ffe8c0', (n - .6) * .7); else if (n < .36) dk(p, X, Y, (.36 - n) * .9);
    if (vnoise(X * .4, Y * .02, seed + 2) > .82) dk(p, X, Y, .16);
    if (h - j < 22 && vnoise(X * .14, Y * .16, seed + 3) > .68) p.tint(X, Y, '#5f7a3c', .5);
  }
}
/* umbrella pine and olive: the two trees that say Italy */
function pine(p, x, y, h) {
  p.group('#1c1016', q => { q.cap(x, y, 4, x + 4, y - h * .62, 2.6, BROWN); for (const [dx, dy] of [[-22, .78], [-10, .84], [12, .84], [26, .76]]) q.cap(x + 3, y - h * .56, 2, x + 4 + dx, y - h * dy, 1, BROWN); });
  for (const [dx, dy, rx, ry] of [[-26, .78, 24, 9], [32, .77, 24, 9], [4, .82, 34, 11], [-12, .9, 26, 10], [18, .91, 26, 10], [4, .97, 20, 8]]) leaves(p, x + dx, y - h * dy, rx, ry, x + dx, null, PINE);
}
function olive(p, x, y, h, s = 1) {
  p.group('#1c1016', q => { q.cap(x - 2, y, 5 * s, x + 2, y - h * .3, 3.4 * s, GREY); q.cap(x + 2, y - h * .3, 3 * s, x - 10 * s, y - h * .62, 1.6, GREY); q.cap(x + 2, y - h * .3, 3 * s, x + 13 * s, y - h * .66, 1.6, GREY); });
  for (const [dx, dy, r] of [[-15, .62, 15], [16, .64, 15], [-6, .8, 17], [9, .84, 16], [0, .62, 12]]) leaves(p, x + dx * s, y - h * dy, r * s, r * .72 * s, x + dx, null, OLIVE);
}
function vineRow(p, x, w, seed) {
  for (let i = 0; i < w; i += 3) leaves(p, x + i, HORIZON - 25 + hash(i, seed) * 4, 6, 5, seed + i, null, ['#1c3a34', '#2a5242', '#3d6c4c', '#588658', '#7ca468']); // the row behind
  for (let i = 0; i < w; i += 26) p.group('#1c1016', q => q.bar(x + i + 3, HORIZON + 4, 0, -1, 0, 36, ['#bb8450', '#6d4128', '#4a2a1c']));
  p.rect(x, HORIZON - 24, w, 1, WOOD[1]);
  for (let i = 0; i < w; i += 13) {
    leaves(p, x + i + 6, HORIZON - 16, 10, 10, seed + i); leaves(p, x + i + 2, HORIZON - 5, 7, 8, seed + i + 3);
    if (hash(i, seed) > .42) { const cx = x + i + 5, cy = HORIZON - 13 + hash(i, 2) * 5; p.group('#1c1028', q => { for (const [a, b] of [[-2, 0], [2, 0], [0, 1], [-1, 3], [1.4, 3], [0, 5.5]]) q.ell(cx + a, cy + b, 1.7, 1.7, mat(FRUIT.grape)); }); }
  }
  for (let i = -3; i < w + 4; i++) for (let j = 0; j < 7; j++) if (dith(x + i, j, 1 - j / 8)) dk(p, x + i, HORIZON - 1 + j, .4);
}
function grassEdge(p, x0, x1, yAt, g, seed, tall = 5) { for (let x = x0; x < x1; x++) { const n = 2 + hash(x, seed) * tall; for (let j = 0; j < n; j++) p.set(x + (j > 3 ? (hash(x, 2) > .5 ? 1 : -1) : 0), yAt(x) - j, C(g[j > n - 2 ? 3 : j > 1 ? 2 : 1])); } }
function poppy(p, x, y, c = '#dc4038') { p.set(x, y + 1, C('#437d3b')); p.set(x, y + 2, C('#437d3b')); p.set(x, y, C(c)); p.set(x + 1, y, C(c)); p.set(x, y - 1, C('#f77a58')); }
/* shapes of whatever stands behind the viewer, thrown on the ground */
function throwShadow(p, shapes, t = .36) {
  for (const [rx, rw, rh, kind] of shapes) for (let x = rx; x < rx + rw; x++) {
    const i = x - rx, e = Math.min(i, rw - i); if (x < 0 || x >= p.w) continue;
    const top = H - 6 - rh - (kind === 'wall' ? (i % 22 < 13 ? 6 : 0) : kind === 'tree' ? Math.sqrt(Math.max(0, 1 - (2 * i / rw - 1) ** 2)) * rh * .7 + vnoise(x * .2, 1, rx) * 7 - 8 : Math.min(9, e * .5) + (i > rw * .6 && i < rw * .6 + 9 ? 7 : 0));
    for (let y = Math.floor(top); y < H; y++) if ((y > top + 1 || dith(x, y, .5)) && !(kind === 'tree' && vnoise(x * .16, y * .3, 41) > .74)) dk(p, x, y, t);
  }
}
/* country road: ruts, a grassy crown, stones and flowers on the verge */
function groundRoad(p) {
  const d = ['#7d5c3e', '#9c764c', '#b78f5e', '#cba673', '#dfc08e'].map(C), g = ['#285530', '#437d3b', '#6fa749', '#a9d068'], G = g.map(C), w = p.w;
  const edge = x => HORIZON + 9 + vnoise(x * .05, 0, 8) * 6 + vnoise(x * .3, 1, 8) * 2, low = x => H - 6 - vnoise(x * .04, 3, 9) * 9;
  const r1 = x => 164 + vnoise(x * .012, 1, 6) * 5, r2 = x => 190 + vnoise(x * .012, 1, 7) * 6;
  for (let x = 0; x < w; x++) { const e = edge(x), lo = low(x), a = r1(x), b = r2(x), m = (a + b) / 2;
    for (let y = HORIZON; y < H; y++) {
      const n = vnoise(x * .035, y * .16, 3) * .65 + vnoise(x * .16, y * .5, 4) * .35;
      if (y < e || y > lo) { const k = hash(x, y >> 1, 5) * .4 + n * .75; p.set(x, y, G[k > .76 ? 3 : k > .5 ? 2 : k > .28 ? 1 : 0]); continue; }
      let l = n > .6 + (bayer(x, y) - .5) * .16 ? 3 : n > .3 + (bayer(x, y) - .5) * .16 ? 2 : 1;
      for (const [r, hw] of [[a, 3], [b, 4]]) { const q = y - r; if (Math.abs(q) < hw) l = q < -hw + 1.4 ? 0 : 1; else if (q >= hw && q < hw + 1.6) l = 4; }
      p.set(x, y, d[l]);
      if (Math.abs(y - m) < 4 + vnoise(x * .06, 5, 2) * 4 && vnoise(x * .07, y * .25, 12) > .56 && hash(x, y, 3) > .3) p.set(x, y, C(hash(x, y, 4) > .6 ? '#9aa65a' : hash(x, y, 4) > .25 ? '#7a8f4a' : '#5e7a3e'));
      if (y < e + 2) dk(p, x, y, .3);
    }
  }
  for (let k = 0; k < w / 7; k++) { const x = hash(k, 1) * w | 0, y = 156 + hash(k, 2) * 56 | 0, s = 1 + (y > 180 ? 1 : 0) + (hash(k, 3) > .8 ? 1 : 0); if (y > low(x) - 3) continue; p.rect(x, y, s + 1, s, '#a8957c'); p.rect(x, y, s + 1, 1, '#d6c6a6'); for (let i = -2; i < s + 1; i++) dk(p, x + i, y + s, .35); }
  grassEdge(p, 0, w, x => edge(x) | 0, g, 4, 4); grassEdge(p, 0, w, x => (low(x) | 0) + 3, g, 6, 6);
  for (let k = 0; k < w / 9; k++) { const x = hash(k, 7) * w | 0; if (vnoise(x * .02, 1, 21) > .45) poppy(p, x, edge(x) - 4 - hash(k, 8) * 4 | 0, hash(k, 9) > .4 ? '#dc4038' : '#fff6dc'); }
}
/* the piazza: brick laid between bands of pale stone, seen at a slant */
function groundPiazza(p) {
  const c = ['#6e4440', '#8a564c', '#a0675a', '#b27a68', '#c48f78'].map(C), s = ['#75504a', '#9c7468', '#b48a78', '#c49c86'].map(C), w = p.w;
  for (let y = HORIZON; y < H; y++) { const v = y - HORIZON, k = v / (H - HORIZON), rh = 2.4 + k * 3.4, z = Math.pow(k, .8) * 18, row = z | 0, lo = z % 1 > .74;
    for (let x = 0; x < w; x++) {
      const u = x + v * .8 + 400, bw = 150, e = ((u % bw) + bw) % bw, band = e < 8 + k * 12 || (v > 17 && v < 23) || (v > 50 && v < 58);
      const n = vnoise(x * .02, y * .07, 5);
      if (band) { const id = v > 18 && v < 57 && e > 12 ? (u / 26 | 0) : row >> 1, l = e === 0 || v === 22 || v === 55 ? 0 : hash(id, row >> 1, 3) + n * .7 > .95 ? 3 : 2; p.set(x, y, s[l]); if ((v > 18 && v < 57 && e > 12) ? (u | 0) % 26 === 0 : false) p.set(x, y, s[1]); continue; }
      const bl = 9 + k * 8, q = (u + (row & 1) * bl * .5) / bl, joint = (q % 1) * bl < 1 || lo && rh > 2.6;
      let l = hash(q | 0, row, 2) * .5 + n * .8; l = l > .86 ? 3 : l > .46 ? 2 : 1;
      p.set(x, y, c[joint ? Math.max(0, l - 1) : l]);
    } }
  for (let x = 0; x < w; x++) for (let j = 0; j < 10; j++) if (dith(x, j, 1 - j / 11)) dk(p, x, HORIZON + j, .42);
}
function glowOver(p, x, y, r, t, col = '#ffb054', y0 = 0, sq = 1) { for (let j = Math.floor(Math.max(y0, y - r * sq)); j < y + r * sq; j++) for (let i = Math.floor(x - r); i < x + r; i++) { const d = Math.hypot(i - x, (j - y) / sq) / r; if (d < 1) { const k = (1 - d) * t, q = Math.round((k + (bayer(i, j) - .5) * .09) * 10) / 10; if (q > 0) p.tint(i, j, col, q); } } }
function pavilion(p, x, y, w, h, a, b) { // a knight's tent
  p.group('#120a18', q => { for (let j = 0; j < h; j++) { const top = j < h * .45, r = top ? 1 + (j / (h * .45)) ** 1.4 * w * .5 : w * .5 * (1 + (j / h - .45) * .16); for (let i = -Math.ceil(r); i <= r; i++) { const u = i / r, st = Math.floor((Math.asin(clamp(u, -1, 1)) / 3.1416 + .5) * 7) & 1, m = st ? a : b, l = 2 + (u > .35 ? 1 : u < -.4 ? -1 : 0) - (j > h * .45 && j < h * .45 + 3 ? 1 : 0); q._p(Math.round(x + i), y + j, m.r[clamp(l, 0, 4)]); } } });
  p.group('#120a18', q => { for (let i = -w * .5; i <= w * .5; i++) q._p(Math.round(x + i), Math.round(y + h * .45 + ((i | 0) % 6 < 3 ? 2 : 0)), GOLD.r[2]); q.bar(x, y, 0, -1, 0, 8, ['#d19128']); q.poly([[x + 1, y - 8], [x + 11, y - 6], [x + 1, y - 3]], a); });
}
function bunting(p, x0, x1, y, cols) { for (let x = x0; x <= x1; x++) { const t = (x - x0) / (x1 - x0), yy = Math.round(y + Math.sin(t * Math.PI) * 10); p.set(x, yy, C('#3a2030')); if ((x - x0) % 9 < 6) { const i = (x - x0) % 9, m = cols[((x - x0) / 9 | 0) % cols.length]; for (let j = 1; j < 9 - Math.abs(i - 2.5) * 2.4; j++) p.set(x, yy + j, m.r[i > 2 ? 3 : 2]); } } }
function battlement(p, x, y, w, seed, step = 20, mw = 12, swallow) { for (let i = 0; i < w - 4; i += step) { ashlar(p, x + i, y, mw, 14, mw, 7, WALLS.stone, x + i); if (swallow) for (let k = 0; k < 4; k++) for (let j = 0; j < 5 - k; j++) p.d[(y + j) * p.w + x + i + mw / 2 - 1 - k] = p.d[(y + j) * p.w + x + i + mw / 2 + k] = 0; for (let j = 0; j < 14; j++) for (let k = 0; k < 3; k++) if (p.get(x + i + k, y + j)) dk(p, x + i + k, y + j, .35); p.rect(x + i + mw - 1, y + 6, 1, 8, WALLS.stone[4]); } }
function gateArch(p, x, y, w, h, frame) {
  castLeft(p, x - 4, y + 8, w + 8, h - 8, 4, .3);
  archway(p, x, y, w, h, frame, (i, j) => {
    const far = i > 14 && i < w - 6 && j > h * .34 && inArch(i - 14, j - h * .34, w - 20); // the street beyond
    p.set(x + i, y + j, C(j < 15 && inArch(i, j, w) && (i % 7 < 2 || j % 6 < 1) ? (i % 7 === 1 ? '#8492ac' : '#4a5470') : far ? (j > h - 8 ? '#8a7488' : i < w * .52 ? (j < h * .56 + 3 ? (j < h * .56 ? '#f4dcae' : '#a8503a') : (i % 7 === 3 && j % 11 < 4) ? '#6a4450' : '#c89468') : j < h * .66 + 3 ? (j < h * .66 ? '#f4dcae' : '#bb6a48') : (i % 6 === 2 && j % 10 < 4) ? '#7a5460' : '#e0b080') : i > w - 8 ? '#5a4860' : (j % 6 === 0 || (i + (j / 6 & 1) * 4) % 9 === 0) ? '#241a34' : '#33264a'));
  });
}
const FAR_DAY = ['#a88a8c', '#cfae98', '#e8ccaa', '#a87468', '#bc8472', '#d09c80', '#94747c'], NEAR_DAY = ['#7a5460', '#b88468', '#e4b680', '#8a4438', '#a85644', '#cc7c56', '#5c3c4c'];
const FAR_DUSK = ['#74506c', '#a06a74', '#e09a80', '#7a4460', '#985468', '#d07868', '#ffc870'], NEAR_DUSK = ['#4c3050', '#80485a', '#d88058', '#54283e', '#74384a', '#b85a4c', '#ffd070'];
const haze = (p, y0, y1, col, t) => { for (let y = y0; y < y1; y++) for (let x = 0; x < p.w; x++) if (p.get(x, y) && dith(x, y, (y - y0) / (y1 - y0))) p.tint(x, y, col, t); };
const DARK_CYP = ['#0f2a22', '#1b4230', '#34663c'];
/** things standing on the ground in front of the walls, each with its shadow */
function setOut(p, list) { for (const [f, ...a] of list) { for (let j = -2; j < 3; j++) for (let i = -16; i < 7; i++) if (Math.abs(j) < 2.6 - Math.abs(i + 5) * .16) dk(p, a[0] + i, a[1] + j, .4); f(p, ...a); } }
/** the layer nearest the viewer: it slides faster than the street, in shade */
function foreground(VW, F, paint, t = .58) { return Object.assign(layer(Math.ceil(W + (VW - W) * F) + 2, p => { paint(p); for (let i = 0; i < p.d.length; i++) if (p.d[i]) p.d[i] = mix(p.d[i], SHADE, t); }, F), { fg: 1 }); }
const rail = (p, x, w = 62) => p.group('#120a10', q => { for (const o of [0, w]) q.bar(x + o, H, 0, -1, 0, 20, ['#935e38', '#935e38', '#6d4128', '#4a2a1c', '#4a2a1c', '#2a1712']); q.bar(x, H - 13, 1, 0, 0, w, ['#935e38', '#6d4128', '#4a2a1c', '#2a1712']); });

function buildVigna(VW, parW) {
  const L = []; SHADE = '#2a1a4c';
  L.push(layer(W, p => gradient(p, ['#3478cc', '#589ce0', '#90c6f0', '#cfe8f0', '#fbf0d0'], 0, 126), 0));
  L.push(layer(560, p => { for (const [x, y, s] of [[56, 34, .8], [128, 50, 1.3], [262, 22, .8], [344, 58, .7], [450, 36, 1.3]]) cloud(p, x, y, s, ['#b9cbe6', '#eef4fa', '#ffffff']); }, 'drift'));
  L.push(layer(parW(.1), p => { alps(p, 100, 66, ['#7a94c4', '#94add6', '#cfdff0', '#ffffff'], 2); haze(p, 62, 126, '#dfeaf0', .5); }, .1));
  L.push(layer(parW(.2), p => {
    const t = hills(p, 108, 30, .011, 5, ['#6a9c88', '#78aa8a', '#94c092', '#b6d6a0'], { rows: 1 });
    // a walled town on its hill
    for (let x = 250; x < 372; x++) { const y = Math.round(100 - Math.sin((x - 250) / 122 * Math.PI) * 26); for (let j = y; j < 124; j++) p.set(x, j, C(j - y < 2 ? '#b6d6a0' : vnoise(x * .1, j * .14, 4) > .5 ? '#94c092' : '#78aa8a')); }
    const q = new Pix(p.w, H); farTown(q, 92, FAR_DAY, 15, .56); for (let x = 276; x < 348; x++) { const cut = Math.round(100 - Math.sin((x - 250) / 122 * Math.PI) * 26) + 3; for (let y = 0; y < cut; y++) { const c = q.get(x, y); if (c) p.set(x, y, c); } p.rect(x, cut - 6, 1, 7, x % 5 < 3 ? '#d8c2a4' : '#c0a890'); }
    for (let x = 8; x < p.w; x += 24 + hash(x, 1) * 60) if (x < 262 || x > 356) cypress(p, x | 0, t(x | 0) + 3, 13 + hash(x, 2) * 8 | 0, ['#4a7c70', '#5c9078', '#7caa84']);
    haze(p, 84, 140, '#e6ecc8', .28);
  }, .2));
  L.push(layer(parW(.45), p => {
    const t = hills(p, 124, 28, .013, 11, ['#34683c', '#4c8842', '#72a84e', '#a6cc62'], { rows: 1 });
    for (const [x, s] of [[150, 1], [420, .8], [690, 1]]) { const y = t(x) + 7, w = 38 * s | 0, h = 22 * s | 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.set(x + i, y - h + j, C(j < 3 ? '#9c6a48' : i > w * .7 ? '#f8dc9c' : i < 4 ? '#c08c50' : '#e2b468')); for (let j = 0; j < 8; j++) for (let i = -3 + Math.round((7 - j) * .8); i < w + 3 - (7 - j) * .8; i++) p.set(x + i, y - h - 7 + j, TILE[j % 3 === 2 ? 1 : i > w * .6 ? 4 : 3]); for (const i of [6, 15, 24]) if (i < w - 6) p.rect(x + i, y - h + 8, 3, 5, '#5a3828'); p.rect(x + w - 9, y - 9, 5, 9, '#5a3828'); for (let i = -10; i < w; i++) for (let j = 0; j < 3; j++) dk(p, x + i, y + j, .3); }
    for (let x = 20; x < p.w; x += 30 + hash(x, 6) * 60) { const y = t(x | 0) + 5; for (let i = -14; i < 2; i++) dk(p, x + i | 0, y - 1, .35); if (hash(x, 9) > .72) { p.rect(x | 0, y - 9, 2, 9, '#5c5450'); leaves(p, x | 0, y - 15, 10, 7, x | 0, null, OLIVE); } else cypress(p, x | 0, y, 26 + hash(x, 3) * 18 | 0, ['#1c4232', '#2a5a3e', '#4a804c']); }
  }, .45));
  L.push(layer(VW, p => {
    vineRow(p, -6, 200, 1); shrine(p, 212); weather(p, 212, HORIZON - 44, 26, 44, 3, 7); potted(p, 206, HORIZON + 3, '#dc4038', .9); potted(p, 246, HORIZON + 3, '#f7d67c', .9);
    cypress(p, 276, HORIZON - 14, 80, DARK_CYP); cypress(p, 304, HORIZON - 12, 62, DARK_CYP); hedgeWall(p, 258, 150, 24, 3); weather(p, 258, HORIZON - 24, 150, 24, 5, 0); olive(p, 372, HORIZON + 3, 82, 1.35);
    for (let i = 0; i < 170; i++) for (let j = 0; j < 48; j++) if (dith(i, j, .75)) dk(p, 424 + i, HORIZON - 48 + j, .2);
    pergola(p, 420, 176); cart(p, 470, HORIZON + 4);
    house(p, 640, 150, 86, 'ochre', 21, { chim: [[118, 8]], items: [(x, y) => ivy(p, x, y + 6, 24, 66, 33, '#d8508a'), x => door(p, x + 58, HORIZON - 40, 24, 40), (x, y) => { windowBox(p, x + 38, y + 18, 14, 16, { flowers: '#dc4038' }); windowBox(p, x + 84, y + 16, 14, 18, { arch: 1 }); windowBox(p, x + 120, y + 18, 14, 16, { open: 1, who: [GREEN, CREAM] }); windowBox(p, x + 120, y + 52, 13, 14, { bare: 1 }); }, x => { potted(p, x + 50, HORIZON + 3, '#f7d67c'); potted(p, x + 92, HORIZON + 3, '#dc4038'); woodpile(p, x + 112, HORIZON + 4, 5); }] });
    hedgeWall(p, 790, 90, 24, 7); weather(p, 790, HORIZON - 24, 90, 24, 6, 20); vineRow(p, 884, 250, 9); pine(p, 842, HORIZON + 2, 128);
    cypress(p, 1150, HORIZON, 96, DARK_CYP); cypress(p, 1182, HORIZON, 82, DARK_CYP); leaves(p, 1166, HORIZON - 6, 26, 11, 12);
    // the town gate
    ashlar(p, 1210, 58, 350, 80, 16, 8, WALLS.stone, 6); battlement(p, 1210, 46, 350, 6, 18, 11); weather(p, 1210, 58, 350, 80, 8, 10);
    p.rect(1210, 62, 350, 2, WALLS.stone[4]); p.rect(1210, 64, 350, 1, WALLS.stone[0]); for (let x = 1210; x < 1560; x++) for (let j = 0; j < 4; j++) dk(p, x, 65 + j, .4 - j * .08);
    for (const x of [1262, 1500]) { p.rect(x, 86, 3, 16, '#1d1420'); p.rect(x - 2, 93, 7, 2, '#1d1420'); p.rect(x + 3, 86, 1, 16, WALLS.stone[4]); }
    for (let j = 0; j < 124; j++) for (let i = 1; i < 26 - j * .06; i++) dk(p, 1330 - i, 14 + j, p.get(1330 - i, 14 + j) ? .36 : 0);
    ashlar(p, 1330, 6, 116, 132, 16, 8, WALLS.stone, 12); weather(p, 1330, 6, 116, 132, 9, 34);
    battlement(p, 1326, -6, 124, 7, 16, 10, 1); p.rect(1326, 8, 124, 3, WALLS.stone[4]); p.rect(1326, 11, 124, 2, WALLS.stone[0]); for (let i = 2; i < 122; i += 9) { p.rect(1326 + i, 13, 4, 5, WALLS.stone[2]); p.rect(1326 + i, 13, 1, 5, WALLS.stone[0]); } for (let i = 0; i < 116; i++) for (let j = 0; j < 8; j++) dk(p, 1330 + i, 13 + j, .3);
    gateArch(p, 1362, 66, 52, 74, WALLS.cream);
    for (const x of [1340, 1422]) { castLeft(p, x, 28, 14, 38, 4, .3); banner(p, x, 26, 14, 42, RED, 1); }
    windowBox(p, 1381, 28, 14, 20, { arch: 1 }); lantern(p, 1418, 88); ivy(p, 1218, 70, 40, 46, 51); ivy(p, 1520, 62, 40, 60, 53);
    groundRoad(p); throwShadow(p, [[90, 120, 15, 'tree'], [330, 190, 20, 'tree'], [600, 90, 11, 'tree'], [760, 200, 21, 'tree'], [1050, 130, 14, 'tree'], [1230, 330, 13, 'wall']], .32);
    for (let x = 0; x < VW; x++) for (let j = 0; j < 7; j++) if (dith(x, j, 1 - j / 8)) dk(p, x, HORIZON + j, .36);
    setOut(p, [[basket, 612, 146, FRUIT.grape], [basket, 626, 148, FRUIT.grape], [hen, 716, 147, 1], [hen, 740, 149, -1], [sack, 800, 146], [basket, 1010, 146, FRUIT.grape], [bench, 1254, 146, 34], [sack, 1330, 146], [basket, 1452, 146, FRUIT.cabbage]]);
  }, 1));
  L.push(foreground(VW, 1.4, p => { for (let x = 30, k = 0; x < p.w; x += 210 + hash(x, 4) * 170 | 0, k++) { if (k % 3 === 2) { rail(p, x); leaves(p, x + 5, H, 15, 9, x); continue; } for (let i = 0; i < 4; i++) leaves(p, x + i * 14, H + 3 - hash(i, x) * 5, 13, 11, x + i); for (let i = 0; i < 60; i += 7) { const h = 10 + hash(i, x) * 11; for (let j = 0; j < h; j++) p.set(x - 4 + i + (j > h * .6 ? 1 : 0), H - j, C('#6fa749')); if (hash(i, x, 2) > .45) p.group(null, q => q.ell(x - 3 + i, H - h, 2, 1.8, RED)); } } }, .5));
  return L;
}

function buildBorgo(VW, parW) {
  const L = []; SHADE = '#2a1a4c';
  L.push(layer(W, p => { gradient(p, ['#3a78c8', '#5a9ade', '#8cc0ec', '#c4e0ee', '#f4ecd2', '#fcdca8'], 0, 134);
    }, 0));
  L.push(layer(560, p => { for (const [x, y, s] of [[60, 30, .7], [118, 44, 1.25], [250, 24, .8], [330, 60, .7], [440, 40, 1.4]]) cloud(p, x, y, s, ['#c3b8d2', '#f4e6dc', '#fffaf0']); }, 'drift'));
  L.push(layer(parW(.14), p => { alps(p, 100, 58, ['#8c9cc8', '#a2b2d6', '#d8deee', '#fffaf2'], 8); for (let y = 70; y < 130; y++) for (let x = 0; x < p.w; x++) if (dith(x, y, (y - 70) / 70)) p.tint(x, y, '#f0dcc0', .4); }, .14));
  L.push(layer(parW(.26), p => { const t = hills(p, 112, 30, .012, 3, ['#6d9478', '#7fa780', '#9cbd8a', '#bcd49a'], { rows: 1 }); farTown(p, 112, ['#a88a8c', '#cfae98', '#e8ccaa', '#a87468', '#bc8472', '#d09c80', '#94747c'], 5, .62); for (let x = 20; x < p.w; x += 40 + hash(x, 1) * 50) cypress(p, x | 0, 118, 15 + hash(x, 2) * 9 | 0, ['#54786a', '#688c74', '#88a880']); }, .26));
  L.push(layer(parW(.5), p => farTown(p, 126, ['#7a5460', '#b88468', '#e4b680', '#8a4438', '#a85644', '#cc7c56', '#5c3c4c'], 3, 1.05), .5));
  L.push(layer(VW, p => {
    const blue = ['#1a1f4a', '#27367a', '#3a55ac', '#6a8ee0'], red = ['#4a0d1c', '#7d1524', '#b32430', '#dc5a48'];
    alley(p, 128, 48, 40, 3); alley(p, 556, 56, 34, 5); alley(p, 1162, 56, 38, 7); alley(p, 1348, 52, 36, 9); alley(p, 318, 18, 60, 11); alley(p, 382, 14, 60, 12);
    house(p, 0, 128, 96, 'cream', 41, { beam: 1, chim: [[92, 8]], items: [(x, y) => ivy(p, x - 2, y + 4, 26, 74, 21, null), x => door(p, x + 48, HORIZON - 40, 24, 40), (x, y) => windowBox(p, x + 34, y + 18, 14, 18, { flowers: '#dc4038' }), (x, y) => windowBox(p, x + 88, y + 18, 14, 18, { open: 1, who: [BLUE, CREAM] }), (x, y) => windowBox(p, x + 94, y + 59, 13, 14, { bare: 1 }), x => lantern(p, x + 80, HORIZON - 40), x => { potted(p, x + 40, HORIZON + 2, '#f7d67c'); potted(p, x + 116, HORIZON + 3, '#dc4038', 1.2); }] });
    house(p, 176, 142, 74, 'rose', 52, { chim: [[24, 5]], items: [x => door(p, x + 14, HORIZON - 38, 22, 38, WALLS.cream), (x, y) => windowBox(p, x + 64, y + 15, 14, 15, { shut: blue }), (x, y) => windowBox(p, x + 108, y + 15, 14, 15, { shut: blue }), x => sign(p, x + 40, HORIZON - 50, 'bread'), x => { for (let j = 0; j < 56; j++) for (let i = 0; i < 74; i++) if (i + j * .3 > 8) dk(p, x + 48 + i, HORIZON - 54 + j, .3); stall(p, x + 58, HORIZON + 5, 70, BLUE.r, CREAM.r, [FRUIT.bread, FRUIT.lemon, FRUIT.bread]); sack(p, x + 134, HORIZON + 6); }] });
    laundry(p, 126, 178, 58);
    campanile(p, 336, 46, 34, 'cream'); for (let j = 40; j < HORIZON; j++) for (let i = 0; i < 16; i++) if (dith(i, j, 1 - i / 16)) dk(p, 336 + i, j, .35); ivy(p, 338, 104, 20, 30, 8);
    house(p, 396, 160, 98, 'ochre', 63, { beam: 1, chim: [[126, 10]], items: [x => { for (const i of [14, 60, 106]) { archway(p, x + i, HORIZON - 44, 36, 46, WALLS.stone, (a, b) => { const back = a > 8 + b * .1 && b > 10; p.set(x + i + a, HORIZON - 44 + b, C(b > 39 ? '#6a586a' : back ? (vnoise(a * .3, b * .3, i) > .5 ? '#5e4458' : '#523a50') : '#2a1c34')); if (b < 14) dk(p, x + i + a, HORIZON - 44 + b, .5); }); castLeft(p, x + i - 4, HORIZON - 40, 4, 38, 2, .25); } }, (x, y) => { for (const i of [22, 70, 118]) windowBox(p, x + i, y + 15, 14, 18, { arch: 1 }); }, (x, y) => { balcony(p, x + 58, y + 36, 40); potted(p, x + 66, y + 35, '#dc4038', .7); potted(p, x + 90, y + 35, '#ff9ab0', .7); }, x => { sack(p, x + 118, HORIZON + 3); sack(p, x + 129, HORIZON + 5); }, x => cat(p, x + 103, HORIZON + 4)] });
    laundry(p, 552, 616, 42);
    house(p, 612, 132, 90, 'sage', 74, { timber: 40, chim: [[18, 7]], items: [x => door(p, x + 84, HORIZON - 40, 24, 40), (x, y) => windowBox(p, x + 26, y + 15, 15, 17, { shut: red, flowers: '#f7d67c' }), (x, y) => windowBox(p, x + 88, y + 15, 15, 17, { shut: red, open: 1, who: [RED, BROWN] }), (x, y) => windowBox(p, x + 20, y + 55, 16, 14, { bare: 1 }), x => lantern(p, x + 114, HORIZON - 40), x => { woodpile(p, x + 12, HORIZON + 3, 6); ladder(p, x + 62, HORIZON + 3, 52); }] });
    leaves(p, 752, 96, 17, 46, 77); leaves(p, 746, 62, 15, 18, 78, '#d8508a'); leaves(p, 756, 126, 13, 14, 79, '#d8508a');
    house(p, 764, 150, 108, 'rose', 85, { beam: 1, chim: [[116, 9]], items: [x => door(p, x + 62, HORIZON - 42, 26, 42, WALLS.cream), (x, y) => { windowBox(p, x + 18, y + 20, 14, 18, { flowers: '#ffffff' }); windowBox(p, x + 66, y + 18, 16, 21, { arch: 1 }); windowBox(p, x + 116, y + 20, 14, 18, { flowers: '#ffffff' }); }, (x, y) => balcony(p, x + 54, y + 41, 42), x => { banner(p, x + 41, 74, 12, 30, BLUE, 1); banner(p, x + 98, 74, 12, 30, BLUE, 1); windowBox(p, x + 18, HORIZON - 40, 14, 15, { bare: 1 }); windowBox(p, x + 118, HORIZON - 40, 14, 15, { bare: 1 }); potted(p, x + 52, HORIZON + 3, '#ff9ab0', 1.1); potted(p, x + 98, HORIZON + 3, '#ff9ab0', 1.1); bench(p, x + 108, HORIZON + 4, 32); }] });
    cypress(p, 938, HORIZON - 34, 74, DARK_CYP); cypress(p, 992, HORIZON - 34, 60, DARK_CYP); hedgeWall(p, 914, 110, 42, 13); weather(p, 914, HORIZON - 42, 110, 42, 13, 20); castLeft(p, 946, HORIZON - 6, 36, 14, 10, .35); well(p, 966, HORIZON + 8);
    house(p, 1022, 140, 82, 'cream', 96, { chim: [[60, 6]], items: [x => door(p, x + 18, HORIZON - 40, 24, 40), (x, y) => windowBox(p, x + 68, y + 16, 14, 15, { flowers: '#dc4038' }), (x, y) => windowBox(p, x + 108, y + 16, 14, 15, {}), x => sign(p, x + 42, HORIZON - 52, 'cup'), x => { for (let j = 0; j < 54; j++) for (let i = 0; i < 66; i++) dk(p, x + 54 + i, HORIZON - 52 + j, .3); stall(p, x + 62, HORIZON + 5, 64, GREEN.r, CREAM.r, [FRUIT.apple, FRUIT.cabbage, FRUIT.grape]); }] });
    laundry(p, 1160, 1222, 52);
    house(p, 1218, 130, 102, 'ochre', 107, { timber: 44, chim: [[94, 8]], items: [x => door(p, x + 50, HORIZON - 42, 26, 42), (x, y) => { windowBox(p, x + 24, y + 17, 14, 18, { flowers: '#f77a58' }); windowBox(p, x + 88, y + 17, 14, 18, { flowers: '#f77a58' }); windowBox(p, x + 14, y + 62, 14, 14, { bare: 1 }); windowBox(p, x + 98, y + 62, 14, 14, { bare: 1 }); }, x => { potted(p, x + 38, HORIZON + 3, '#f7d67c'); }] });
    house(p, 1400, 260, 78, 'stone', 118, { gable: 10, items: [x => archway(p, x + 74, HORIZON - 58, 112, 62, WALLS.stone, (i, j) => { const d = Math.hypot(i - 80, (j - 40) * 1.3), g = 1 - d / 60; p.set(x + 74 + i, HORIZON - 58 + j, C(g > .62 + bayer(i, j) * .2 ? '#ffd76a' : g > .4 + bayer(i, j) * .2 ? '#e8702c' : g > .12 + bayer(i, j) * .25 ? '#8a2f24' : '#241620')); }), x => {
      p.group('#120a10', q => { q.poly([[x + 136, HORIZON], [x + 172, HORIZON], [x + 168, HORIZON - 16], [x + 140, HORIZON - 16]], mat(['#1f1a24', '#2f2832', '#4a3f48', '#6a5a60', '#8a7a7c'])); });
      p.group('#120a10', q => { q.bar(x + 104, HORIZON + 2, 0, -1, 0, 12, ['#6d4128', '#4a2a1c', '#4a2a1c', '#4a2a1c', '#2a1712', '#2a1712', '#2a1712']); q.poly([[x + 90, HORIZON - 19], [x + 116, HORIZON - 19], [x + 112, HORIZON - 14], [x + 109, HORIZON - 10], [x + 98, HORIZON - 10], [x + 96, HORIZON - 14]], STEEL); }); },
      (x, y) => windowBox(p, x + 24, y + 24, 15, 18, { lit: 1 }), (x, y) => windowBox(p, x + 214, y + 24, 15, 18, { lit: 1 }), x => { woodpile(p, x + 14, HORIZON + 3, 7); woodpile(p, x + 204, HORIZON + 3, 6); }] });
    ashlar(p, 1608, 20, 22, 32, 11, 5, WALLS.stone, 4);
    hedgeWall(p, 1660, 100, 46, 15); weather(p, 1660, HORIZON - 46, 100, 46, 15, 10); gateArch(p, 1694, HORIZON - 62, 40, 64, WALLS.stone);
    streetStones(p);
    // things standing on the kerb are painted again over the paving
    setOut(p, [[basket, 428, 141, FRUIT.apple], [basket, 444, 142, FRUIT.lemon], [bench, 456, 141, 34], [sack, 514, 141], [sack, 525, 143], [cat, 499, 142], [sack, 310, 144], [basket, 1318, 142, FRUIT.cabbage], [basket, 1334, 143, FRUIT.grape], [sack, 1652, 143], [hen, 724, 146, 1], [hen, 744, 148, -1], [hen, 1180, 147, 1]]);
  }, 1));
  // foreground: leaves, pots and posts close to the viewer, moving faster than the street
  L.push(foreground(VW, 1.4, p => {
    for (const [x, k] of [[30, 0], [330, 1], [640, 2], [1010, 0], [1330, 1], [1690, 2], [1960, 0], [2200, 1]]) {
      if (k === 0) for (let i = 0; i < 5; i++) leaves(p, x + i * 13, H + 2 - hash(i, x) * 5, 13, 13, x + i, i & 1 ? '#dc4038' : null);
      else if (k === 1) { leaves(p, x + 44, H + 1, 22, 13, x); leaves(p, x + 18, H + 3, 17, 11, x + 5, '#f7d67c'); }
      else { rail(p, x); leaves(p, x + 6, H - 2, 15, 9, x); }
    }
  }));
  return L;
}

function buildPiazza(VW, parW) {
  const L = []; SHADE = '#34123e';
  L.push(layer(W, p => { gradient(p, ['#3c3c88', '#74529c', '#c06c88', '#f29468', '#ffc878', '#ffe2a0'], 0, 132); }, 0));
  L.push(layer(560, p => { for (const [x, y, s] of [[60, 34, .8], [130, 56, 1.4], [270, 26, .9], [340, 66, .8], [450, 46, 1.4]]) cloud(p, x, y, s, ['#94608e', '#f09c80', '#ffe4ac']); }, 'drift'));
  L.push(layer(parW(.14), p => { alps(p, 104, 54, ['#74609a', '#8c70a6', '#e09c9c', '#ffdcb0'], 14); haze(p, 70, 128, '#ffb878', .45); }, .14));
  L.push(layer(parW(.26), p => { hills(p, 114, 24, .013, 4, ['#5a4c6a', '#6c5a74', '#8c6c78', '#c08c7c']); farTown(p, 114, FAR_DUSK, 25, .62); haze(p, 70, 130, '#ffa870', .25); }, .26));
  L.push(layer(parW(.5), p => farTown(p, 128, NEAR_DUSK, 9, 1.05), .5));
  L.push(layer(VW, p => {
    const plum = ['#1c1028', '#36194a', '#582a6e', '#9a5cb4'];
    alley(p, 140, 20, 60, 3); alley(p, 336, 34, 46, 5); alley(p, 826, 22, 58, 7); alley(p, 1186, 14, 60, 9);
    house(p, 0, 140, 92, 'rose', 131, { timber: 40, chim: [[104, 8]], items: [x => door(p, x + 54, HORIZON - 40, 24, 40), (x, y) => { windowBox(p, x + 28, y + 15, 14, 17, { flowers: '#ffffff', shut: plum }); windowBox(p, x + 96, y + 15, 14, 17, { lit: 1, shut: plum }); windowBox(p, x + 16, y + 56, 14, 14, { bare: 1, lit: 1 }); windowBox(p, x + 104, y + 56, 14, 14, { bare: 1 }); }, x => { potted(p, x + 44, HORIZON + 3, '#ff9ab0'); lantern(p, x + 88, HORIZON - 40); }] });
    house(p, 160, 176, 104, 'cream', 142, { beam: 1, chim: [[30, 7], [136, 9]], items: [x => { for (const i of [12, 64, 116]) { archway(p, x + i, HORIZON - 46, 42, 48, WALLS.stone, (a, b) => { const back = a > 9 + b * .1 && b > 11; p.set(x + i + a, HORIZON - 46 + b, C(b > 41 ? '#7a5660' : back ? (vnoise(a * .3, b * .3, i) > .5 ? '#6e4258' : '#5e3850') : '#2a1530')); if (b < 14) dk(p, x + i + a, HORIZON - 46 + b, .5); }); castLeft(p, x + i - 4, HORIZON - 42, 4, 40, 2, .25); lantern(p, x + i + 14, HORIZON - 40); glowOver(p, x + i + 21, HORIZON - 33, 20, .45); } }, (x, y) => { for (const i of [26, 78, 130]) windowBox(p, x + i, y + 16, 14, 20, { arch: 1, lit: i === 78 }); balcony(p, x + 62, y + 40, 46); }] });
    for (const [x, w, ww, a, b, gs] of [[372, 84, 102, RED, CREAM, [FRUIT.apple, FRUIT.lemon, FRUIT.cabbage]], [480, 74, 114, GREEN, OCHRE, [FRUIT.grape, FRUIT.bread, FRUIT.apple]]]) { hedgeWall(p, x - 4, ww, 40, x); weather(p, x - 4, HORIZON - 40, ww, 40, x, 12); for (let j = 0; j < 52; j++) for (let i = -8; i < w; i++) if (p.get(x + i, HORIZON - 50 + j)) dk(p, x + i, HORIZON - 50 + j, .3); stall(p, x, HORIZON + 6, w, a.r, b.r, gs); }
    bunting(p, 330, 592, 46, [RED, CREAM, PLUM, OCHRE]);
    // the church: striped marble, rose window, three deep portals
    const cx = 590, cw = 236, mid = cw / 2;
    for (let x = 0; x < cw; x++) { const e = Math.abs(x - mid), nave = e < 62, top = nave ? 14 + e * .42 : 58 + (e - 62) * .3;
      for (let y = Math.floor(top); y < HORIZON; y++) {
        const s = ((y + 400) / 9 | 0) & 1, j = y % 9 === 0 || (x + (s ? 9 : 0)) % 18 === 0, n = hash(x / 18 | 0, y / 9 | 0, 3) * .5 + vnoise(x * .05, y * .06, 8) * .35, c = s ? ['#46605a', '#789880'] : ['#c8a888', '#fbecce'];
        p.set(cx + x, y, y - top < 5 ? C(y - top < 1 ? '#fff6dc' : y - top < 3 ? '#e8d2ae' : '#8a6a58') : mix(c[1], c[0], j ? .85 : n)); if (y - top >= 5 && y - top < 10) dk(p, cx + x, y, .36);
        if (!nave) { const d = x < mid ? mid - 62 - x : 99; if (d < 24 && y > 40 + d) dk(p, cx + x, y, .34); } // the nave stands forward
        if (nave && x - (mid - 62) < 16 && dith(x, y, 1 - (x - mid + 62) / 16)) dk(p, cx + x, y, .26);
      } }
    for (const i of [mid - 63, mid + 59]) for (let y = 40; y < HORIZON; y++) { p.set(cx + i, y, C('#a88c70')); p.set(cx + i + 1, y, C('#f0dcb8')); p.set(cx + i + 2, y, C('#fff6dc')); p.set(cx + i + 3, y, C('#fff6dc')); p.set(cx + i + 4, y, C('#8a7258')); }
    for (const i of [0, mid - 61, mid + 61, cw]) { const e = Math.abs(i - mid), t = Math.floor(e < 63 ? 14 + e * .42 : 58 + (e - 62) * .3); p.group('#4a3040', q => { q.poly([[cx + i - 3, t], [cx + i + 3, t], [cx + i, t - 14]], CREAM); q.ell(cx + i, t - 15, 1.6, 1.6, GOLD); }); }
    p.group('#4a3040', q => { q.bar(cx + mid, 14, 0, -1, 0, 13, ['#f5c842', '#96591a']); q.bar(cx + mid - 4, 5, 1, 0, 0, 9, ['#f5c842', '#96591a']); });
    for (let i = -50; i < 51; i += 10) archway(p, cx + mid + i - 3, 84 - 4, 6, 10, WALLS.cream, (a, b) => p.set(cx + mid + i - 3 + a, 80 + b, C('#3a2440'))); // blind gallery
    const R = 19, rx = cx + mid, ry = 54;
    for (let y = -R - 5; y <= R + 5; y++) for (let x = -R - 5; x <= R + 5; x++) { const d = Math.hypot(x, y), a = Math.atan2(y, x), sp = Math.abs(((a / (Math.PI / 6)) % 1 + 1) % 1 - .5); if (d > R + 4) continue; p.set(rx + x, ry + y, C(d > R + 3 ? '#8a6a58' : d > R + 1 ? '#fff6dc' : d > R - 1 ? (x - y > 0 ? '#8a6a58' : '#f0dcb8') : d < 4 ? (d < 2.4 ? '#ffd76a' : '#fff6dc') : sp > .5 - 1 / d ? '#ead6b0' : Math.abs(d - 11) < .8 ? '#ead6b0' : [d < 11 ? '#f07050' : '#c83c38', d < 11 ? '#6a90e0' : '#3a55ac', d < 11 ? '#ffd76a' : '#e89030'][((a + 4) / (Math.PI / 6) | 0) % 3])); }
    glowOver(p, rx, ry, 34, .3);
    for (const [x, w, h] of [[rx - 19, 38, 48], [cx + 14, 26, 36], [cx + cw - 40, 26, 36]]) { for (const [o, c] of [[7, WALLS.rose], [3, WALLS.cream]]) archway(p, x - o, HORIZON - h - o - 4, w + o * 2, h + o + 4, c, (a, b) => p.set(x - o + a, HORIZON - h - o - 4 + b, C('#3a2030'))); door(p, x, HORIZON - h - 4, w, h + 4, WALLS.cream); }
    campanile(p, 848, 52, 30, 'cream'); weather(p, 848, 30, 52, 108, 19, 20);
    cypress(p, 924, HORIZON - 30, 70, DARK_CYP); cypress(p, 1016, HORIZON - 30, 58, DARK_CYP); olive(p, 988, HORIZON - 20, 58, .9); hedgeWall(p, 900, 136, 34, 17); weather(p, 900, HORIZON - 34, 136, 34, 18, 24);
    house(p, 1036, 150, 94, 'ochre', 153, { beam: 1, chim: [[108, 9]], items: [x => door(p, x + 60, HORIZON - 40, 26, 40), (x, y) => { windowBox(p, x + 22, y + 18, 14, 17, { lit: 1, flowers: '#dc4038' }); windowBox(p, x + 66, y + 18, 14, 17, { open: 1, who: [OCHRE, PLUM] }); windowBox(p, x + 112, y + 18, 14, 17, { flowers: '#dc4038' }); windowBox(p, x + 20, y + 58, 14, 14, { bare: 1 }); windowBox(p, x + 114, y + 58, 14, 14, { bare: 1, lit: 1 }); }, x => { banner(p, x + 42, 84, 12, 30, PLUM, 1); banner(p, x + 92, 84, 12, 30, PLUM, 1); potted(p, x + 50, HORIZON + 3, '#ff9ab0'); potted(p, x + 98, HORIZON + 3, '#ff9ab0'); }] });
    // the castle barbican
    ashlar(p, 1200, 44, 300, 94, 17, 8, WALLS.stone, 21); battlement(p, 1200, 32, 300, 21, 20, 12, 1); weather(p, 1200, 44, 300, 94, 23, 12);
    for (const y of [48, 100]) { p.rect(1200, y, 300, 2, WALLS.stone[4]); p.rect(1200, y + 2, 300, 1, WALLS.stone[0]); for (let x = 1200; x < 1500; x++) for (let j = 0; j < 4; j++) dk(p, x, y + 3 + j, .36 - j * .07); }
    for (const x of [1228, 1440, 1474]) { p.rect(x, 68, 3, 16, '#1d1420'); p.rect(x - 2, 75, 7, 2, '#1d1420'); p.rect(x + 3, 68, 1, 16, WALLS.stone[4]); }
    gateArch(p, 1300, 60, 60, 80, WALLS.cream);
    for (const x of [1270, 1376]) { castLeft(p, x, 62, 15, 46, 4, .3); banner(p, x, 60, 15, 50, PLUM, 1); } for (const x of [1284, 1366]) glowOver(p, x + 7, 96, 26, .5); lantern(p, 1284, 116); lantern(p, 1366, 116); ivy(p, 1410, 52, 30, 60, 61);
    // last light: everything that faces the sun goes warm
    for (let y = 0; y < HORIZON; y++) for (let x = 0; x < VW; x++) if (p.get(x, y)) p.tint(x, y, y < 96 ? '#ff9048' : '#a03c5c', y < 96 ? .1 + (96 - y) * .0012 : .08);
    groundPiazza(p);
    for (let s = 0; s < 3; s++) { p.rect(cx - 4 - s * 5, HORIZON + s * 3, cw + 8 + s * 10, 3, s & 1 ? '#c4a486' : '#e4caa4'); p.rect(cx - 4 - s * 5, HORIZON + s * 3, cw + 8 + s * 10, 1, '#fff0cc'); p.rect(cx - 4 - s * 5, HORIZON + 2 + s * 3, cw + 8 + s * 10, 1, '#6a4a50'); }
    well(p, 960, HORIZON + 10);
    throwShadow(p, [[0, 130, 20], [150, 70, 9], [230, 190, 30], [430, 60, 8], [500, 170, 24], [690, 34, 46], [740, 170, 20], [930, 150, 27], [1090, 80, 10], [1180, 330, 24, 'wall']], .4);
    setOut(p, [[basket, 460, 148, FRUIT.apple], [basket, 566, 148, FRUIT.lemon], [sack, 474, 149], [bench, 906, 147, 36], [hen, 1018, 148, -1], [cat, 834, 146], [sack, 1258, 147], [sack, 1246, 149], [basket, 1392, 147, FRUIT.bread]]);
  }, 1));
  L.push(foreground(VW, 1.4, p => { for (let x = 60, k = 0; x < p.w; x += 250 + hash(x, 4) * 170 | 0, k++) { if (k % 2) { rail(p, x); leaves(p, x + 4, H, 15, 9, x); } else for (let i = 0; i < 5; i++) leaves(p, x + i * 13, H + 3 - hash(i, x) * 5, 13, 12, x + i, '#dc4038'); } }, .66));
  return L;
}

function buildCampo(VW, parW) {
  const L = []; SHADE = '#150c34';
  L.push(layer(W, p => {
    gradient(p, ['#0e0c2c', '#1c1848', '#382566', '#6c3474', '#b44c68', '#e8785a'], 0, 142);
    for (let i = 0; i < 130; i++) { const b = hash(i, 3); p.set(hash(i, 1) * W, hash(i, 2) * hash(i, 5) * 96, C(b > .85 ? '#ffffff' : b > .5 ? '#a89cd8' : '#645a9c')); }
    glowOver(p, 306, 34, 52, .34, '#d8c8f0');
    p.group(null, q => q.ell(306, 34, 14, 14, mat(['#cdbb9c', '#ece0c0', '#fbf4dc', '#fffdf0', '#ffffff'])));
    for (const [x, y, r] of [[301, 30, 3], [310, 38, 4], [304, 41, 2], [312, 28, 2]]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) p.set(x + i, y + j, C(i + j < -r * .5 ? '#c4b290' : '#e0d0ac'));
  }, 0));
  L.push(layer(560, p => { for (const [x, y, s] of [[90, 62, 1.1], [230, 46, .7], [340, 72, 1.3], [480, 54, .8]]) cloud(p, x, y, s, ['#281a48', '#4e2e6c', '#a85478']); }, 'drift'));
  L.push(layer(parW(.12), p => { alps(p, 112, 50, ['#2a2050', '#342858', '#4a3a70', '#7c5a88'], 8); haze(p, 80, 130, '#8a3c68', .4); }, .12));
  L.push(layer(parW(.3), p => { // the castle against the last light
    const st = ['#120c26', '#1c1434', '#261c42', '#322450', '#5a3c68'], c = st.map(C);
    const tower = (x, w, y) => { ashlar(p, x, y, w, 140 - y, 10, 6, st, x); for (let j = y; j < 140; j++) { for (let i = 0; i < w * .35; i++) if (dith(i, j, 1 - i / (w * .35))) dk(p, x + i, j, .5); p.set(x + w - 1, j, C('#c07088')); p.set(x + w - 2, j, C('#7c4a74')); } p.rect(x - 3, y - 2, w + 6, 3, c[3]); for (let i = -3; i < w; i += 8) { p.rect(x + i, y - 9, 5, 8, c[2]); p.rect(x + i + 4, y - 9, 1, 8, '#a05c80'); } for (let j = y + 14; j < 112; j += 22) for (const k of w > 40 ? [.3, .7] : [.5]) { const on = hash(x + k * 9, j) > .4; p.rect(x + w * k - 1, j, 3, 8, on ? '#ffc65a' : c[0]); if (on) glowOver(p, x + w * k, j + 4, 10, .5); } };
    ashlar(p, 30, 84, 350, 60, 12, 6, st, 4); for (let x = 30; x < 380; x += 9) { p.rect(x, 77, 5, 8, c[2]); p.rect(x + 4, 77, 1, 8, '#7c4a74'); }
    tower(60, 34, 50); tower(236, 30, 58); tower(310, 40, 44); tower(150, 52, 26);
    for (let j = 0; j < 22; j++) for (let i = -j * .75; i <= j * .75; i++) p.set(176 + i, -5 + j, C(i > j * .4 ? '#a05c80' : i > 0 ? '#4a2c5c' : '#2c1c44'));
    p.rect(176, 0, 1, 6, '#0c0820'); p.group(null, q => q.poly([[177, 0], [192, 2], [177, 6]], RED));
  }, .3));
  L.push(layer(parW(.6), p => { for (const [x, y, w, h, a, b] of [[34, 62, 46, 50, RED, CREAM], [128, 70, 38, 42, BLUE, OCHRE], [222, 60, 48, 52, PLUM, CREAM], [330, 68, 42, 44, GREEN, CREAM], [430, 62, 46, 50, RED, OCHRE]]) pavilion(p, x, y, w, h, a, b); for (let i = 0; i < p.d.length; i++) if (p.d[i]) p.d[i] = mix(p.d[i], '#1c1040', .46); for (const x of [34, 222, 430]) glowOver(p, x, 104, 26, .7, '#ffa850'); }, .6));
  L.push(layer(VW, p => {
    const crowd = [RED, BLUE, OCHRE, GREEN, CREAM, PLUM], torches = [8, 100, 192, 284, 376, 468];
    // the tribune: two rows of townsfolk, the back one lost in the dark
    for (const [step, y0, seed, t] of [[13, 84, 5, .55], [15, 91, 1, .12]]) for (let x = seed; x < VW; x += step) {
      const y = y0 + hash(x, seed) * 4, m = crowd[hash(x, seed + 1) * 6 | 0], hat = crowd[hash(x, seed + 2) * 6 | 0], up = hash(x, seed + 4);
      p.group('#120a18', q => { q.cap(x, y + 8, 6, x, y + 2, 5, m); if (up > .74) { q.cap(x - 4, y + 2, 1.8, x - 6, y - 11, 1.4, m); q.ell(x - 6, y - 12, 1.7, 1.7, SKIN); } if (up > .86) { q.cap(x + 4, y + 2, 1.8, x + 6, y - 10, 1.4, m); q.ell(x + 6, y - 11, 1.7, 1.7, SKIN); } q.ell(x, y - 6, 3.8, 4.3, SKIN); const k = hash(x, seed + 6); if (k > .35) q.cap(x - 2.4, y - 9.6, 2, x + 2.4, y - 9.6, 2, hat); if (k > .7) q.cap(x - 3, y - 9, 1.6, x - 4, y - 2, 1.8, hat); if (k <= .35) q.cap(x - 2, y - 9, 2, x + 2, y - 9.4, 1.8, BROWN); });
      for (const [i, c] of [[-1, '#3a1c18'], [2, '#3a1c18']]) p.set(x + i, y - 6, C(c)); if (up > .5) p.rect(x, y - 4, 2, 2, '#5a1c20');
      for (let j = -14; j < 14; j++) for (let i = -8; i < 9; i++) if (p.get(x + i, y + j)) dk(p, x + i, y + j, t);
    }
    for (const [x, m] of [[58, RED], [246, OCHRE], [330, BLUE], [436, RED]]) p.group('#120a10', q => { q.bar(x, 96, 0, -1, 0, 44, ['#935e38']); q.poly([[x + 1, 52], [x + 17, 55], [x + 11, 59], [x + 17, 63], [x + 1, 66]], m, { folds: 2 }); });
    // boards of the lists, then banners and shields
    for (let x = 0; x < VW; x++) for (let y = 96; y < HORIZON; y++) { const b = (y - 96) % 21, id = x / 22 | 0, r = (y - 96) / 21 | 0, gr = vnoise(x * .08, y * .9, id + r * 7); p.set(x, y, WOOD[x % 22 === 21 || b === 20 ? 0 : b < 2 ? 4 : gr > .66 ? 1 : hash(id, r, 8) > .5 ? 2 : gr > .4 ? 2 : 1]); if (b === 5 && (x % 22 === 3 || x % 22 === 18)) p.set(x, y, C('#8492ac')); }
    for (let x = 0; x < VW; x++) for (let j = 0; j < 5; j++) dk(p, x, 98 + j, .36 - j * .05);
    for (let x = 30; x < VW; x += 92) { castLeft(p, x, 99, 20, 32, 4, .34); banner(p, x, 97, 20, 34, (x / 92 | 0) & 1 ? PLUM : RED, 1); }
    for (let x = 64; x < VW; x += 92) { const m = crowd[(x / 92 | 0) % 6], m2 = crowd[((x / 92 | 0) + 3) % 6]; castLeft(p, x, 106, 15, 14, 3, .34); p.group('#120a10', q => q.poly([[x, 104], [x + 16, 104], [x + 16, 114], [x + 8, 124], [x, 114]], m)); p.group(null, q => q.poly([[x + 1, 105], [x + 8, 105], [x + 8, 122], [x + 1, 113]], m2)); }
    for (let x = 0; x < VW; x++) for (let y = 70; y < HORIZON; y++) if (p.get(x, y)) p.tint(x, y, '#1c1044', .08);
    for (const x of torches) glowOver(p, x, 74, 44, .36, '#ff9c40', 0, 1.25);
    for (const x of torches) p.group('#120a10', q => { q.bar(x, HORIZON + 4, 0, -1, 0, 74, ['#c08048', '#8a5230', '#4a2a1c', '#2a1712']); q.cap(x, 64, 3, x, 59, 5, GREY); });
    // raked sand, hoof marks, and pools of torchlight
    const d = ['#70483f', '#94664f', '#b08064', '#c69678', '#dcb08e'].map(C); // pale: the night tint is laid over it
    for (let y = HORIZON; y < H; y++) for (let x = 0; x < VW; x++) { const n = vnoise(x * .022, y * .11, 3) * .5 + vnoise(x * .12, y * .45, 4) * .3 + hash(x, y, 5) * .2, rk = vnoise(x * .018, y * .9, 7) > .78; let l = n > .64 + (bayer(x, y) - .5) * .18 ? 3 : n > .32 + (bayer(x, y) - .5) * .18 ? 2 : 1; if (rk) l = Math.max(0, l - 1); p.set(x, y, d[l]); }
    for (let k = 0; k < 90; k++) { const x = hash(k, 11) * VW | 0, y = 152 + hash(k, 12) * 62 | 0, s = y > 184 ? 3 : 2; for (let i = -s; i <= s; i++) { const v = Math.round(Math.sqrt(1 - (i / (s + .5)) ** 2) * s * .7); dk(p, x + i, y - v, .4); p.tint(x + i, y - v + 2, '#e0b48c', .3); } }
    for (let y = HORIZON; y < H; y++) for (let x = 0; x < VW; x++) p.tint(x, y, '#2c1650', .06);
    for (const x of torches) glowOver(p, x, 158, 62, .6, '#ffc078', HORIZON, .55);
    for (let x = 0; x < VW; x++) for (let j = 0; j < 8; j++) if (dith(x, j, 1 - j / 9)) dk(p, x, HORIZON + j, .5);
  }, 1));
  // heads of the crowd on the near side of the lists
  L.push(foreground(VW, 1.35, p => { for (let x = 6; x < p.w; x += 15 + hash(x, 3) * 16 | 0) { if (hash(x >> 6, 9) > .62) continue; const y = H + 1 - hash(x, 1) * 4, m = [RED, BLUE, OCHRE, GREEN, PLUM][hash(x, 2) * 5 | 0]; p.group('#0c0618', q => { q.cap(x, y + 8, 7, x, y + 4, 6, m); q.ell(x, y - 3, 4.4, 4.6, BROWN); if (hash(x, 5) > .4) q.cap(x - 3, y - 6, 2.4, x + 3, y - 6, 2.4, m); }); } }, .74));
  return L;
}
const BUILD = [buildVigna, buildBorgo, buildPiazza, buildCampo];
function buildStage(n) {
  const VW = [1560, 1760, 1500, 520][n];
  return { layers: BUILD[n](VW, f => Math.ceil(W + (VW - W) * f) + 2), w: VW, torches: n === 3 ? [8, 100, 192, 284, 376, 468] : [], forge: n === 1 };
}
