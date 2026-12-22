'use strict';
/* Scenery: a painted Italian borgo. Everything goes through Pix, so the
   scenery shares the palette discipline and hard pixels of the sprites. */

const HORIZON = 138;   // where walls meet the ground
const FLOOR_TOP = 146, FLOOR_BOT = 214;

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

function stucco(p, x, y, w, h, wall, seed) {
  const c = WALLS[wall].map(C);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const n = vnoise((x + i) * .07, (y + j) * .1, seed) * .7 + vnoise((x + i) * .3, (y + j) * .3, seed) * .3;
    let l = n > .66 + (bayer(i, j) - .5) * .12 ? 3 : n > .3 + (bayer(i, j) - .5) * .12 ? 2 : 1;
    if (j < 9 && bayer(i, j) > (j - 1) / 9) l = Math.max(0, l - 1);          // eave shadow
    if (h - j < 16 && bayer(i, j) > (h - j) / 18 + .2) l = Math.max(0, l - 1); // damp foot
    p.set(x + i, y + j, c[l]);
  }
}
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
/** sloping terracotta roof seen from the front, with a shadow under the eave */
function tileRoof(p, x, y, w, h, inset = 5) {
  for (let j = 0; j < h; j++) {
    const k = Math.round(inset * (1 - j / h)), row = j / 5 | 0, r = j % 5;
    for (let i = k; i < w - k; i++) {
      const u = (i + (row & 1) * 2) % 5, t = hash((i + (row & 1) * 2) / 5 | 0, row, x);
      let l = u === 0 ? 0 : u === 1 ? 2 : u === 2 ? 4 : u === 3 ? 3 : 1;
      if (r === 4) l = Math.max(0, l - 2); else if (r === 0) l = Math.min(4, l + 0);
      if (t > .8) l = Math.max(0, l - 1); else if (t < .08) l = Math.min(4, l + 1);
      p.set(x + i, y + j, TILE[l]);
    }
  }
  p.rect(x + inset, y - 2, w - inset * 2, 2, TILE[3]); p.rect(x + inset, y, w - inset * 2, 1, TILE[0]);
  p.rect(x, y + h, w, 2, WOOD[0]);
  for (let i = 3; i < w - 3; i += 8) { p.rect(x + i, y + h, 3, 4, WOOD[1]); p.rect(x + i, y + h, 3, 1, WOOD[3]); }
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
function door(p, x, y, w, h, frame = WALLS.stone, wood = WOOD) {
  archway(p, x, y, w, h, frame, (i, j) => {
    const pl = i % 6;
    let l = pl === 5 ? 0 : pl === 0 ? 3 : hash(i, j >> 2, x) > .8 ? 1 : 2;
    if (j < 4 || i < 2) l = Math.max(0, l - 1);
    p.set(x + i, y + j, wood[l]);
  });
  for (const j of [Math.round(h * .42), Math.round(h * .8)]) for (let i = 1; i < w - 1; i++) { p.set(x + i, y + j, C(i % 5 === 2 ? '#8a92a8' : '#2b3044')); p.set(x + i, y + j + 1, C('#1f2130')); }
  p.rect(x + w - 5, y + h * .58, 2, 3, '#d19128');
  p.rect(x - 5, y + h - 2, w + 10, 3, frame[3]); p.rect(x - 5, y + h, w + 10, 1, frame[0]);
}
function windowBox(p, x, y, w, h, o = {}) {
  const S = (o.frame || WALLS.stone).map(C), sh = (o.shut || ['#1e3b2a', '#2f5a3a', '#4b7f4c']).map(C);
  if (o.arch) archway(p, x, y, w, h, o.frame || WALLS.stone, (i, j) => p.set(x + i, y + j, C(o.lit ? (j > h * .5 ? '#ffd76a' : '#e89a3a') : i < 3 || j < 4 ? '#140d18' : '#2b1f30')));
  else {
    p.rect(x - 2, y - 3, w + 4, 3, S[3]); p.rect(x - 2, y - 1, w + 4, 1, S[1]);
    p.rect(x, y, w, h, o.lit ? '#e89a3a' : '#22172a'); p.rect(x, y, w, 2, '#140d18');
    if (o.lit) p.rect(x + 2, y + 4, w - 4, h - 6, '#ffd76a');
    p.rect(x + (w >> 1), y, 1, h, WOOD[1]); p.rect(x, y + (h >> 1), w, 1, WOOD[1]);
    if (!o.bare) for (const s of [x - (w >> 1) - 1, x + w + 1]) for (let j = 0; j < h; j++) for (let i = 0; i < w >> 1; i++) p.set(s + i, y + j, sh[i === 0 || j === 0 ? 2 : j % 3 === 2 || i === (w >> 1) - 1 ? 0 : 1]);
  }
  p.rect(x - 3, y + h, w + 6, 2, S[4]); p.rect(x - 3, y + h + 2, w + 6, 1, S[0]);
  if (o.flowers) {
    p.rect(x - 1, y + h - 2, w + 2, 4, TILE[2]); p.rect(x - 1, y + h + 1, w + 2, 1, TILE[0]);
    for (let i = -2; i < w + 3; i++) for (let j = 0; j < 4 + hash(i, x) * 4; j++) p.set(x + i, y + h - 2 - j + (hash(i, 9) > .7 ? 5 : 0), C(hash(i, j, x) > .72 ? o.flowers : hash(i, j, 3) > .5 ? '#6fa749' : '#285530'));
  }
}
function leaves(p, cx, cy, rx, ry, seed, dots) {
  for (let y = Math.floor(cy - ry); y < cy + ry; y++) for (let x = Math.floor(cx - rx); x < cx + rx; x++) {
    const u = (x - cx) / rx, v = (y - cy) / ry, n = vnoise(x * .28, y * .28, seed);
    if (u * u + v * v > .35 + n * .9) continue;
    const l = n * 1.2 - v * .5 + u * .2 + (hash(x, y, seed) - .5) * .5;
    p.set(x, y, C(dots && hash(x >> 1, y >> 1, seed + 1) > .95 ? dots : l > 1.05 ? '#a9d068' : l > .72 ? '#6fa749' : l > .4 ? '#437d3b' : l > .1 ? '#285530' : '#18331f'));
  }
}
function house(p, x, w, h, wall, seed, o = {}) {
  const y = HORIZON - h;
  stucco(p, x, y, w, h, wall, seed);
  brickPatch(p, x + w * hash(seed, 1) * .6, y + 14 + h * .3 * hash(seed, 2), 28, 20, seed);
  if (hash(seed, 5) > .4) brickPatch(p, x + w * .55, HORIZON - 34, 24, 22, seed + 8);
  ashlar(p, x, HORIZON - 11, w, 11, 13, 5, WALLS.stone, seed);
  for (let j = 0; j < h - 11; j += 6) for (const s of [0, 1]) { // quoins
    const k = (j / 6 & 1) ? 8 : 5; ashlar(p, s ? x + w - k : x, y + j, k, 6, 20, 6, WALLS.stone, seed + j);
  }
  if (o.roof !== 0) tileRoof(p, x - 6, y - 20, w + 12, 22, o.gable || 6);
  for (const e of o.items || []) e(x, y);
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
function vineRow(p, x, w, seed) {
  for (let i = 0; i < w; i += 20) { p.rect(x + i, HORIZON - 26, 2, 28, WOOD[2]); leaves(p, x + i + 8, HORIZON - 18, 12, 11, seed + i, hash(i, seed) > .4 ? '#80429a' : null); leaves(p, x + i, HORIZON - 9, 9, 9, seed + i + 3); }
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

/* ----- ground, in rough perspective ----- */
function groundRoad(p) {
  const d = ['#6a4a2e', '#8f6a40', '#b48c56', '#cfaa70', '#e4c792'].map(C), g = ['#285530', '#437d3b', '#6fa749', '#a9d068'].map(C);
  for (let y = HORIZON; y < H; y++) for (let x = 0; x < p.w; x++) {
    const z = 10 / (y - HORIZON + 14), n = vnoise(x * z * .32, y * .28, 3) * .6 + vnoise(x * .11, y * .34, 4) * .4;
    const edge = HORIZON + 9 + vnoise(x * .06, 0, 8) * 7, low = H - 7 - vnoise(x * .05, 3, 9) * 9;
    if (y < edge || y > low) { const k = hash(x, y >> 1, 5) * .5 + n * .6; p.set(x, y, g[k > .75 ? 3 : k > .5 ? 2 : k > .25 ? 1 : 0]); continue; }
    let l = n > .62 + (bayer(x, y) - .5) * .16 ? 3 : n > .34 + (bayer(x, y) - .5) * .16 ? 2 : 1;
    const rut = Math.abs(y - 166 - vnoise(x * .012, 1, 6) * 8) < 2 || Math.abs(y - 194 - vnoise(x * .012, 1, 7) * 8) < 2.6;
    if (rut) l = Math.max(0, l - 1);
    if (hash(x >> 1, y, 12) > .994) l = 4;
    p.set(x, y, d[l]);
    if (y < edge + 2) p.set(x, y, d[0]);
  }
  for (let x = 0; x < p.w; x += 5) { const y = H - 8 - vnoise(x * .05, 3, 9) * 9; for (let k = 0; k < 3; k++) for (let j = 0; j < 4 + hash(x, k) * 5; j++) p.set(x + k * 2 + (j > 3 ? k - 1 : 0), y - j + 2, g[1 + (j > 3 ? 1 : 0) + (k & 1)]); }
}
function groundStones(p, pal, bw, bh, herring) {
  const c = pal.map(C); let y = HORIZON, row = 0;
  while (y < H) {
    const k = (y - HORIZON) / (H - HORIZON), rh = Math.max(3, Math.round(bh * (.45 + k * .75))), rw = bw * (.55 + k * .75);
    for (let x = -rw; x < p.w; ) {
      const id = Math.round(x), w = Math.round(rw * (.75 + hash(id, row, 1) * .5)), tone = hash(id, row, 2) * .6 + vnoise(x * .02, row * .4, 3) * .5;
      const x0 = Math.round(x + (row & 1 ? rw * .4 : 0));
      for (let j = 0; j < rh; j++) for (let i = 0; i < w; i++) {
        let l = tone > .72 ? 3 : tone > .34 ? 2 : 1;
        const corner = !herring && rh > 3 && (i === 0 || i === w - 2) && (j === 0 || j === rh - 2);
        if (j === rh - 1 || i === w - 1 || corner) l = 0; else if (j === 0) l++; else if (j === rh - 2 && rh > 4) l = Math.max(1, l - 1);
        if (hash(x0 + i, y + j, 6) > .95) l = Math.max(0, l - 1);
        p.set(x0 + i, y + j, c[clamp(l, 0, 4)]);
      }
      x += w;
    }
    y += rh; row++;
  }
  for (let x = 0; x < p.w; x++) for (let j = 0; j < 9; j++) if (bayer(x, j) > j / 9) p.tint(x, HORIZON + j, '#1c1024', .45);
}
function contactShadow(p) { for (let x = 0; x < p.w; x++) for (let j = 0; j < 6; j++) if (bayer(x, j) > j / 6) p.tint(x, HORIZON + j, '#1c1024', .4); }

/* ---------------------------------------------------------------- stages */
function skylineTown(p, base, cols, seed) {
  for (let x = -10; x < p.w; ) {
    const w = 14 + hash(x, seed) * 20 | 0, h = 14 + hash(x, seed + 1) * 22 | 0, y = base - h, k = 1 + (hash(x, 4) * 2 | 0);
    p.rect(x, y, w, h + 30, cols[k]); p.rect(x + w - 3, y, 3, h + 30, cols[3]);
    for (let j = 0; j < 6; j++) p.rect(x - 2 + (5 - j), y - 6 + j, w + 4 - (5 - j) * 2, 1, cols[4 + (j & 1)]);
    for (let j = y + 5; j < base; j += 9) for (let i = x + 4; i < x + w - 5; i += 8) p.rect(i, j, 2, 4, cols[0]);
    if (hash(x, seed + 7) > .78) { p.rect(x + 3, y - 34, 10, 34, cols[2]); p.rect(x + 10, y - 34, 3, 34, cols[3]); p.rect(x + 6, y - 29, 3, 6, cols[0]); for (let j = 0; j < 8; j++) p.rect(x + 8 - j * .9, y - 42 + j, j * 1.8 + 1, 1, cols[4]); }
    x += w - 2;
  }
}
const layer = (w, fn, par, h = H) => { const p = new Pix(w, h); fn(p); return { c: p.toCanvas(), par, w }; };

function buildStage(n) {
  const L = [];
  const VW = [1560, 1760, 1500, 520][n];
  const parW = f => Math.ceil(W + (VW - W) * f) + 2;
  if (n === 0) {
    L.push(layer(W, p => { gradient(p, ['#3f86d8', '#66aaec', '#9fd0f6', '#dff0f4', '#fdf3d0'], 0, 130); }, 0));
    L.push(layer(560, p => { for (const [x, y, s] of [[60, 40, .9], [210, 26, 1.2], [350, 52, .8], [480, 32, 1]]) cloud(p, x, y, s, ['#b7cfe8', '#eaf4fb', '#ffffff']); }, 'drift'));
    L.push(layer(parW(.12), p => alps(p, 98, 62, ['#7c97c4', '#93add4', '#c5d8ee', '#ffffff'], 2), .12));
    L.push(layer(parW(.25), p => { const t = hills(p, 104, 28, .012, 5, ['#4d7f6a', '#5f9670', '#7fb27a', '#a4cc88'], { rows: 1 }); for (let x = 8; x < p.w; x += 24 + hash(x, 1) * 60) cypress(p, x | 0, t(x | 0) + 3, 13 + hash(x, 2) * 8 | 0, ['#2d5a4e', '#3d6f58', '#578a64']); }, .25));
    L.push(layer(parW(.48), p => {
      const t = hills(p, 122, 26, .014, 11, ['#2f5f38', '#46803e', '#6ca24a', '#a3c95e'], { rows: 1 });
      for (const x of [150, 520]) { const y = t(x) + 6; p.rect(x, y - 20, 34, 24, '#e6b868'); p.rect(x + 27, y - 20, 7, 24, '#f3d48c'); for (let j = 0; j < 8; j++) p.rect(x - 3 + (7 - j) * .8, y - 27 + j, 40 - (7 - j) * 1.6, 1, TILE[j % 3 + 1]); for (const i of [5, 14, 23]) p.rect(x + i, y - 13, 3, 5, '#5a3828'); }
      for (let x = 20; x < p.w; x += 26 + hash(x, 6) * 56) cypress(p, x | 0, t(x | 0) + 5, 26 + hash(x, 3) * 16 | 0, ['#16382c', '#235038', '#3f7346']);
    }, .48));
    L.push(layer(VW, p => {
      vineRow(p, -6, 190, 1); shrine(p, 208);
      hedgeWall(p, 250, 150, 24, 3); cypress(p, 268, HORIZON - 14, 78, ['#0f2a22', '#1b4230', '#34663c']); cypress(p, 296, HORIZON - 12, 62, ['#0f2a22', '#1b4230', '#34663c']);
      pergola(p, 420, 176); cart(p, 470, HORIZON + 4);
      house(p, 640, 150, 86, 'ochre', 21, { items: [(x, y) => door(p, x + 58, HORIZON - 42, 26, 42), (x, y) => windowBox(p, x + 22, y + 18, 14, 17, { flowers: '#dc4038' }), (x, y) => windowBox(p, x + 108, y + 18, 14, 17, { flowers: '#f7d67c' }), (x, y) => windowBox(p, x + 110, y + 50, 13, 15, {})] });
      leaves(p, 648, 70, 18, 36, 31, '#d8508a'); leaves(p, 640, 112, 14, 28, 33, '#d8508a');
      hedgeWall(p, 790, 90, 24, 7); vineRow(p, 884, 250, 9);
      cypress(p, 1150, HORIZON, 96, ['#0f2a22', '#1b4230', '#34663c']); cypress(p, 1182, HORIZON, 82, ['#0f2a22', '#1b4230', '#34663c']);
      // town gate
      ashlar(p, 1210, 58, 350, 80, 16, 8, WALLS.stone, 6);
      for (let x = 1210; x < 1560; x += 18) { ashlar(p, x, 48, 11, 12, 11, 6, WALLS.stone, x); }
      ashlar(p, 1330, 6, 116, 132, 16, 8, WALLS.stone, 12);
      for (let x = 1326; x < 1450; x += 16) { ashlar(p, x, -6, 10, 14, 10, 7, WALLS.stone, x); for (let k = 0; k < 5; k++) { p.set(x + k, -6 + (4 - k), 0); p.set(x + 9 - k, -6 + (4 - k), 0); } }
      p.rect(1326, 8, 124, 3, WALLS.stone[4]); p.rect(1326, 11, 124, 2, WALLS.stone[0]);
      archway(p, 1362, 66, 52, 74, WALLS.cream, (i, j) => p.set(1362 + i, 66 + j, C(j < 12 && i % 7 < 2 ? '#525c78' : j < 13 && j % 6 < 1 ? '#525c78' : j > 60 ? '#5a4a52' : bayer(i, j) > j / 90 + .1 ? '#1d1420' : '#33243a')));
      banner(p, 1340, 26, 14, 42, RED, 1); banner(p, 1422, 26, 14, 42, RED, 1);
      windowBox(p, 1381, 28, 14, 20, { arch: 1 });
      groundRoad(p); contactShadow(p);
    }, 1));
  } else if (n === 1) {
    L.push(layer(W, p => gradient(p, ['#4d8fd6', '#86b9e8', '#c2dcec', '#f6ecd0', '#fbdca4'], 0, 140), 0));
    L.push(layer(560, p => { for (const [x, y, s] of [[90, 34, 1], [280, 22, .8], [430, 44, 1.1]]) cloud(p, x, y, s, ['#cdbccc', '#f7ead8', '#ffffff']); }, 'drift'));
    L.push(layer(parW(.2), p => { alps(p, 96, 48, ['#93a0c4', '#a7b3d0', '#d5dbe8', '#fff8ec'], 8); hills(p, 112, 24, .013, 3, ['#6a9070', '#7ba278', '#96b984', '#b4cf94']); }, .2));
    L.push(layer(parW(.45), p => skylineTown(p, 124, ['#6b4a50', '#c08d66', '#cc9f74', '#e6c090', '#a0523c', '#bb6a48'].map(C), 3), .45));
    L.push(layer(VW, p => {
      house(p, 0, 128, 96, 'cream', 41, { items: [x => door(p, x + 48, HORIZON - 44, 26, 44), (x, y) => windowBox(p, x + 18, y + 20, 14, 18, { flowers: '#dc4038' }), (x, y) => windowBox(p, x + 92, y + 20, 14, 18, {}), (x, y) => windowBox(p, x + 94, y + 56, 14, 16, { bare: 1 })] });
      house(p, 176, 142, 74, 'rose', 52, { items: [x => door(p, x + 16, HORIZON - 40, 24, 40, WALLS.cream), (x, y) => windowBox(p, x + 66, y + 16, 15, 18, { shut: ['#1a1f4a', '#27367a', '#3a55ac'], flowers: '#ffffff' }), (x, y) => windowBox(p, x + 110, y + 16, 15, 18, { shut: ['#1a1f4a', '#27367a', '#3a55ac'] }), x => stall(p, x + 58, HORIZON + 5, 70, BLUE.r, CREAM.r, [FRUIT.bread, FRUIT.lemon, FRUIT.bread])] });
      laundry(p, 126, 178, 64);
      campanile(p, 336, 46, 34, 'cream');
      house(p, 396, 160, 98, 'ochre', 63, { items: [x => { for (const i of [14, 60, 106]) archway(p, x + i, HORIZON - 48, 36, 50, WALLS.stone, (a, b) => p.set(x + i + a, HORIZON - 48 + b, C(b > 42 ? '#4a3a44' : bayer(a, b) > a / 40 ? '#1d1420' : '#33243a'))); }, (x, y) => { for (const i of [22, 70, 118]) windowBox(p, x + i, y + 14, 14, 18, { arch: 1, flowers: i === 70 ? '#dc4038' : null }); }, x => jarArt(p, x + 50, HORIZON + 3), x => jarArt(p, x + 100, HORIZON + 4)] });
      laundry(p, 552, 616, 44);
      house(p, 612, 132, 90, 'sage', 74, { items: [x => door(p, x + 84, HORIZON - 44, 26, 44), (x, y) => windowBox(p, x + 20, y + 20, 15, 18, { shut: ['#4a0d1c', '#7d1524', '#b32430'], flowers: '#f7d67c' }), (x, y) => windowBox(p, x + 88, y + 16, 15, 18, { shut: ['#4a0d1c', '#7d1524', '#b32430'] }), (x, y) => windowBox(p, x + 22, y + 56, 16, 16, { bare: 1 })] });
      leaves(p, 748, 98, 20, 44, 77); leaves(p, 740, 66, 16, 18, 78, '#d8508a');
      house(p, 764, 150, 108, 'rose', 85, { items: [x => door(p, x + 62, HORIZON - 46, 28, 46), (x, y) => { for (const i of [20, 68, 116]) windowBox(p, x + i, y + 18, 14, 18, i === 68 ? { arch: 1 } : { flowers: '#ffffff' }); }, x => { banner(p, x + 40, 58, 13, 32, BLUE, 1); banner(p, x + 98, 58, 13, 32, BLUE, 1); }] });
      hedgeWall(p, 920, 90, 40, 13); cypress(p, 946, HORIZON - 34, 70, ['#0f2a22', '#1b4230', '#34663c']); cypress(p, 984, HORIZON - 34, 58, ['#0f2a22', '#1b4230', '#34663c']); well(p, 966, HORIZON + 8);
      house(p, 1022, 140, 82, 'cream', 96, { items: [x => door(p, x + 20, HORIZON - 42, 26, 42), (x, y) => windowBox(p, x + 70, y + 18, 15, 18, { flowers: '#dc4038' }), (x, y) => windowBox(p, x + 108, y + 18, 15, 18, {}), x => stall(p, x + 62, HORIZON + 5, 64, GREEN.r, CREAM.r, [FRUIT.apple, FRUIT.cabbage, FRUIT.grape])] });
      laundry(p, 1160, 1222, 58);
      house(p, 1218, 130, 102, 'ochre', 107, { items: [x => door(p, x + 52, HORIZON - 44, 26, 44), (x, y) => { for (const i of [18, 96]) windowBox(p, x + i, y + 22, 14, 18, { flowers: '#f77a58' }); }] });
      // the smithy
      house(p, 1400, 260, 78, 'stone', 118, { gable: 10, items: [x => archway(p, x + 74, HORIZON - 58, 112, 62, WALLS.stone, (i, j) => { const d = Math.hypot(i - 80, (j - 40) * 1.3), g = 1 - d / 60; p.set(x + 74 + i, HORIZON - 58 + j, C(g > .62 + bayer(i, j) * .2 ? '#ffd76a' : g > .4 + bayer(i, j) * .2 ? '#e8702c' : g > .12 + bayer(i, j) * .25 ? '#8a2f24' : '#241620')); }), x => {
        p.group('#120a10', q => { q.poly([[x + 136, HORIZON], [x + 172, HORIZON], [x + 168, HORIZON - 16], [x + 140, HORIZON - 16]], mat(['#1f1a24', '#2f2832', '#4a3f48', '#6a5a60', '#8a7a7c'])); });
        p.group('#120a10', q => { q.bar(x + 104, HORIZON + 2, 0, -1, 0, 12, ['#6d4128', '#4a2a1c', '#4a2a1c', '#4a2a1c', '#2a1712', '#2a1712', '#2a1712']); q.poly([[x + 90, HORIZON - 19], [x + 116, HORIZON - 19], [x + 112, HORIZON - 14], [x + 109, HORIZON - 10], [x + 98, HORIZON - 10], [x + 96, HORIZON - 14]], STEEL); }); },
        (x, y) => windowBox(p, x + 24, y + 26, 15, 18, { lit: 1 }), (x, y) => windowBox(p, x + 214, y + 26, 15, 18, { lit: 1 })] });
      p.rect(1610, 26, 18, 26, WALLS.stone[1]); ashlar(p, 1608, 22, 22, 32, 11, 5, WALLS.stone, 4);
      hedgeWall(p, 1664, 96, 46, 15); archway(p, 1694, HORIZON - 62, 40, 64, WALLS.stone, (i, j) => p.set(1694 + i, HORIZON - 62 + j, C(j > 52 ? '#c99a5e' : j > 30 ? '#e6c090' : '#fbdca4')));
      groundStones(p, ['#3e3440', '#6a5a5c', '#8d7a72', '#aa968a', '#cbb8a6'], 13, 7);
    }, 1));
  } else if (n === 2) {
    L.push(layer(W, p => gradient(p, ['#4a4a92', '#8a62a4', '#d8807e', '#f8a860', '#ffd98a'], 0, 134), 0));
    L.push(layer(560, p => { for (const [x, y, s] of [[70, 46, 1.1], [240, 28, .9], [420, 50, 1.2]]) cloud(p, x, y, s, ['#8a5a8c', '#ec9a84', '#ffe0a8']); }, 'drift'));
    L.push(layer(parW(.2), p => { alps(p, 100, 46, ['#6a5a94', '#7f6aa0', '#d8909c', '#ffd0a8'], 14); hills(p, 116, 22, .013, 4, ['#4a4a62', '#5a586c', '#786a74', '#a07c74']); }, .2));
    L.push(layer(parW(.45), p => skylineTown(p, 126, ['#ffd76a', '#80504e', '#8e5e58', '#d88a62', '#6a3040', '#803c40'].map(C), 9), .45));
    L.push(layer(VW, p => {
      house(p, 0, 140, 92, 'rose', 131, { items: [x => door(p, x + 54, HORIZON - 44, 26, 44), (x, y) => { for (const i of [20, 104]) windowBox(p, x + i, y + 20, 14, 18, { lit: i === 104, flowers: '#ffffff' }); }] });
      house(p, 160, 176, 104, 'cream', 142, { items: [x => { for (const i of [12, 64, 116]) archway(p, x + i, HORIZON - 50, 42, 52, WALLS.stone, (a, b) => p.set(x + i + a, HORIZON - 50 + b, C(b > 44 ? '#4a3a44' : bayer(a, b) > a / 46 ? '#1d1420' : '#33243a'))); }, (x, y) => { for (const i of [26, 78, 130]) windowBox(p, x + i, y + 16, 14, 20, { arch: 1, lit: i === 78 }); }] });
      stall(p, 372, HORIZON + 6, 84, RED.r, CREAM.r, [FRUIT.apple, FRUIT.lemon, FRUIT.cabbage]);
      stall(p, 480, HORIZON + 6, 74, GREEN.r, OCHRE.r, [FRUIT.grape, FRUIT.bread, FRUIT.apple]);
      // church of the piazza: striped marble front, rose window, three portals
      const cx = 590, cw = 236;
      for (let x = 0; x < cw; x++) { const g = Math.abs(x - cw / 2), top = g < 62 ? 14 + g * .42 : 58 + (g - 62) * .3; for (let y = Math.floor(top); y < HORIZON; y++) { const s = ((y + 400) / 9 | 0) & 1, j = y % 9 === 0 || (x + (s ? 9 : 0)) % 18 === 0; let c = s ? ['#50685c', '#6c8a76'] : ['#cdb79a', '#f3e6cc']; p.set(cx + x, y, y - top < 4 ? C(y - top < 1 ? '#fff6dc' : '#a88c70') : mix(c[1], c[0], j ? .8 : hash(x / 18 | 0, y / 9 | 0, 3) * .5)); } }
      for (const i of [54, 180]) for (let y = 44; y < HORIZON; y++) { p.set(cx + i, y, C('#fff6dc')); p.set(cx + i + 1, y, C('#d8c6a4')); p.set(cx + i + 2, y, C('#8a7258')); }
      const R = 19, rx = cx + cw / 2, ry = 58;
      for (let y = -R - 3; y <= R + 3; y++) for (let x = -R - 3; x <= R + 3; x++) { const d = Math.hypot(x, y), a = Math.atan2(y, x), sp = Math.abs(((a / (Math.PI / 6)) % 1 + 1) % 1 - .5); if (d > R + 3) continue; p.set(rx + x, ry + y, C(d > R + 1 ? '#8a7258' : d > R - 2 ? '#fff6dc' : d < 4 ? (d < 2.4 ? '#ffd76a' : '#fff6dc') : sp > .5 - 1 / d ? '#e8d9b4' : Math.abs(d - 11) < .8 ? '#e8d9b4' : ['#d8503a', '#3a55ac', '#e8a03a'][((a + 4) / (Math.PI / 6) | 0) % 3])); }
      door(p, rx - 19, HORIZON - 54, 38, 54, WALLS.cream); door(p, cx + 14, HORIZON - 40, 26, 40, WALLS.cream); door(p, cx + cw - 40, HORIZON - 40, 26, 40, WALLS.cream);
      for (let s = 0; s < 3; s++) { p.rect(cx - 4 - s * 5, HORIZON + s * 3, cw + 8 + s * 10, 3, s & 1 ? '#c7b18a' : '#e8d9b4'); p.rect(cx - 4 - s * 5, HORIZON + 2 + s * 3, cw + 8 + s * 10, 1, '#7a6248'); }
      campanile(p, 848, 52, 30, 'cream');
      well(p, 960, HORIZON + 10); hedgeWall(p, 906, 120, 34, 17);
      house(p, 1036, 150, 94, 'ochre', 153, { items: [x => door(p, x + 60, HORIZON - 44, 28, 44), (x, y) => { for (const i of [22, 114]) windowBox(p, x + i, y + 20, 14, 18, { lit: i === 22, flowers: '#dc4038' }); }, x => { banner(p, x + 46, 74, 12, 30, PLUM, 1); banner(p, x + 92, 74, 12, 30, PLUM, 1); }] });
      // castle barbican
      ashlar(p, 1200, 44, 300, 94, 17, 8, WALLS.stone, 21);
      for (let x = 1200; x < 1500; x += 20) { ashlar(p, x, 32, 12, 14, 12, 7, WALLS.stone, x); for (let k = 0; k < 5; k++) { p.rect(x + k, 32, 1, 5 - k, 0); p.rect(x + 11 - k, 32, 1, 5 - k, 0); } }
      archway(p, 1300, 60, 60, 80, WALLS.cream, (i, j) => p.set(1300 + i, 60 + j, C(j < 16 && (i % 8 < 2 || j % 7 < 1) ? '#525c78' : bayer(i, j) > j / 90 ? '#1d1420' : '#33243a')));
      banner(p, 1270, 60, 15, 50, PLUM, 1); banner(p, 1376, 60, 15, 50, PLUM, 1);
      groundStones(p, ['#5a3434', '#8a5248', '#aa6c58', '#c4886c', '#e2ac88'], 15, 6, true);
    }, 1));
  } else {
    L.push(layer(W, p => {
      gradient(p, ['#120e30', '#241a52', '#4a2a6c', '#8a3c70', '#d8604e'], 0, 140);
      for (let i = 0; i < 80; i++) p.set(hash(i, 1) * W, hash(i, 2) * 80, C(hash(i, 3) > .7 ? '#ffffff' : '#9a8ac8'));
      p.group(null, q => q.ell(306, 34, 14, 14, mat(['#e8d9b4', '#f4e8c8', '#fbf4dc', '#fffdf0', '#ffffff'])));
      for (const [x, y, r] of [[301, 30, 3], [310, 38, 4], [304, 41, 2]]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) p.set(x + i, y + j, C('#e2cfa4'));
    }, 0));
    L.push(layer(560, p => { for (const [x, y, s] of [[90, 60, 1], [320, 70, 1.2]]) cloud(p, x, y, s, ['#2c1c4c', '#54306c', '#a04c74']); }, 'drift'));
    L.push(layer(parW(.3), p => {
      // the castle against the last light
      const c = ['#1a1230', '#271a40', '#35244e', '#4a2f5c'].map(C);
      const tower = (x, w, y) => { ashlar(p, x, y, w, 140 - y, 10, 6, ['#1a1230', '#241838', '#2c1e44', '#35244e', '#54365f'], x); for (let i = -2; i < w; i += 8) p.rect(x + i, y - 7, 5, 8, c[2]); for (let j = y + 14; j < 110; j += 26) p.rect(x + w / 2 - 1, j, 3, 8, hash(x, j) > .35 ? '#ffc65a' : c[0]); };
      p.rect(40, 84, 330, 60, c[1]); for (let x = 40; x < 370; x += 9) p.rect(x, 78, 5, 7, c[1]);
      tower(60, 34, 50); tower(150, 52, 26); tower(236, 30, 58); tower(310, 40, 44);
    }, .3));
    L.push(layer(VW, p => {
      // tribune and the fence of the lists (campo chiuso)
      for (let x = 0; x < VW; x++) for (let y = 92; y < HORIZON; y++) if (y > 96 || (x % 26) < 24) p.set(x, y, WOOD[x % 26 > 22 ? 0 : (y - 92) % 15 === 14 ? 0 : (y - 92) % 15 === 0 ? 3 : hash(x >> 3, y, 4) > .8 ? 1 : 2]);
      const crowd = [RED, BLUE, OCHRE, GREEN, CREAM, PLUM];
      for (let x = 8; x < VW; x += 15) { const y = 91 + hash(x, 1) * 4; p.group('#120a18', q => { q.cap(x, y + 8, 6, x, y + 2, 5, crowd[hash(x, 2) * 6 | 0]); q.ell(x, y - 6, 3.8, 4.3, SKIN); q.cap(x - 2, y - 10, 2, x + 2, y - 10, 2, crowd[hash(x, 3) * 6 | 0]); }); }
      for (let x = 0; x < VW; x++) for (let y = 96; y < HORIZON; y++) { const b = (y - 96) % 21; p.set(x, y, WOOD[x % 22 === 21 ? 0 : b === 20 ? 0 : b < 2 ? 4 : hash(x / 22 | 0, (y - 96) / 21 | 0, 8) > .5 ? 2 : 1]); }
      for (let x = 30; x < VW; x += 92) banner(p, x, 97, 20, 34, (x / 92 | 0) & 1 ? PLUM : RED, 1);
      for (let x = 4; x < VW; x += 92) { p.group('#120a10', q => { q.bar(x + 4, HORIZON + 4, 0, -1, 0, 74, ['#935e38', '#6d4128', '#4a2a1c', '#2a1712']); q.cap(x + 4, 64, 3, x + 4, 59, 5, GREY); }); }
      const d = ['#6a4030', '#93604a', '#b58462', '#d0a27c', '#ecc8a0'].map(C);
      for (let y = HORIZON; y < H; y++) for (let x = 0; x < VW; x++) { const n = vnoise(x * .05, y * .22, 3) * .6 + vnoise(x * .3, y * .5, 4) * .4; p.set(x, y, d[n > .62 + (bayer(x, y) - .5) * .2 ? 3 : n > .36 + (bayer(x, y) - .5) * .2 ? 2 : hash(x, y, 9) > .985 ? 0 : 1]); }
      contactShadow(p);
    }, 1));
  }
  return { layers: L, w: VW, torches: n === 3 ? [8, 100, 192, 284, 376, 468] : [], forge: n === 1 };
}
