'use strict';
/* Pixel engine: a tiny software rasteriser that writes hard-edged pixels
   (no anti-aliasing), shades with fixed colour ramps and adds dark outlines,
   which is what gives the sprites their 16-bit look. */

const W = 384, H = 224;           // CPS-1 arcade resolution

const _cc = new Map();
/** '#rrggbb' -> packed ABGR pixel */
function C(s) {
  if (typeof s === 'number') return s;
  let v = _cc.get(s);
  if (v === undefined) {
    const n = parseInt(s.slice(1), 16);
    v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
    _cc.set(s, v);
  }
  return v;
}
function mix(a, b, t) {
  a = C(a); b = C(b);
  const r = (a & 255) + ((b & 255) - (a & 255)) * t;
  const g = (a >> 8 & 255) + ((b >> 8 & 255) - (a >> 8 & 255)) * t;
  const l = (a >> 16 & 255) + ((b >> 16 & 255) - (a >> 16 & 255)) * t;
  return (0xff000000 | (l << 16) | (g << 8) | r) >>> 0;
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const RAD = Math.PI / 180;

/* deterministic noise for painting scenery */
function hash(x, y = 0, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(xi, yi, s), hash(xi + 1, yi, s), fx),
              lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), fx), fy);
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

/* material = 5-step ramp, dark to light */
function mat(ramp, metal = false) { return { r: ramp.map(C), metal }; }
function shade(m, l) {
  const r = m.r;
  if (m.metal) return l > .8 ? r[3] : l > .42 ? r[4] : l > .08 ? r[3] : l > -.25 ? r[2] : l > -.62 ? r[1] : l > -.86 ? r[0] : r[2];
  return l > .6 ? r[4] : l > .15 ? r[3] : l > -.35 ? r[2] : l > -.75 ? r[1] : r[0];
}

class Pix {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.d = new Uint32Array(w * h);
    this.s = null;
  }
  set(x, y, c) {
    x = Math.floor(x); y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
  }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  rect(x, y, w, h, c) {
    c = C(c); x = Math.floor(x); y = Math.floor(y);
    const x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h);
    for (let j = Math.max(0, y); j < y1; j++) for (let i = Math.max(0, x); i < x1; i++) this.d[j * this.w + i] = c;
  }
  /** darken (t<0) or lighten (t>0) what is already there */
  tint(x, y, c, t) {
    x = Math.floor(x); y = Math.floor(y);
    const p = this.get(x, y);
    if (p) this.d[y * this.w + x] = mix(p, c, t);
  }

  /* ---- grouped shapes: everything drawn inside fn shares one outline ---- */
  group(out, fn) {
    if (!this.s) this.s = new Uint32Array(this.w * this.h);
    this.bx0 = this.by0 = 1e9; this.bx1 = this.by1 = -1e9;
    fn(this);
    const { w, h, s, d } = this;
    const x0 = Math.max(0, this.bx0 - 1), y0 = Math.max(0, this.by0 - 1);
    const x1 = Math.min(w - 1, this.bx1 + 1), y1 = Math.min(h - 1, this.by1 + 1);
    const o = out ? C(out) : 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * w + x;
      if (s[i]) d[i] = s[i];
      else if (o && ((x > 0 && s[i - 1]) || (x < w - 1 && s[i + 1]) || (y > 0 && s[i - w]) || (y < h - 1 && s[i + w]))) d[i] = o;
    }
    for (let y = y0; y <= y1; y++) s.fill(0, y * w + x0, y * w + x1 + 1);
  }
  _p(x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.s[y * this.w + x] = c;
    if (x < this.bx0) this.bx0 = x; if (x > this.bx1) this.bx1 = x;
    if (y < this.by0) this.by0 = y; if (y > this.by1) this.by1 = y;
  }
  dot(x, y, c) { this._p(Math.round(x), Math.round(y), C(c)); }
  /** tapered, cylinder-shaded limb */
  cap(x1, y1, r1, x2, y2, r2, m) {
    const R = Math.max(r1, r2) + 1, dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy || 1e-6;
    for (let y = Math.floor(Math.min(y1, y2) - R); y <= Math.max(y1, y2) + R; y++)
      for (let x = Math.floor(Math.min(x1, x2) - R); x <= Math.max(x1, x2) + R; x++) {
        const t = clamp(((x - x1) * dx + (y - y1) * dy) / L, 0, 1), r = r1 + (r2 - r1) * t;
        const ox = x - x1 - dx * t, oy = y - y1 - dy * t;
        if (ox * ox + oy * oy <= r * r) this._p(x, y, shade(m, (ox * .62 - oy * .78) / r));
      }
  }
  ell(cx, cy, rx, ry, m) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x - cx) / rx, v = (y - cy) / ry;
      if (u * u + v * v <= 1) this._p(x, y, shade(m, u * .6 - v * .8));
    }
  }
  /** polygon, shaded across its width, with optional cloth folds */
  poly(pts, m, o = {}) {
    let y0 = 1e9, y1 = -1e9;
    for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= y + .01) !== (b[1] <= y + .01)) xs.push(a[0] + (y + .01 - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const a = Math.round(xs[k]), b = Math.round(xs[k + 1]);
        for (let x = a; x < b; x++) {
          if (o.flat) { this._p(x, y, C(o.flat)); continue; }
          const u = b - a > 1 ? (x - a) / (b - a - 1) : .5, v = (y - y0) / (y1 - y0 || 1);
          let l = 1.25 * Math.sin((u * .8 + .12) * Math.PI) - .75 + (o.lit || 0) - v * (o.fall || .35) + (u - .5) * .5;
          if (o.folds && v > (o.from || 0)) {
            const f = (u * o.folds + (o.ph || 0)) % 1;
            if (f < .22) l -= .75; else if (f > .55 && f < .8) l += .3;
          }
          this._p(x, y, shade(m, l));
        }
      }
    }
  }
  /** straight bar with one colour per pixel of thickness (blades, poles) */
  bar(x, y, dx, dy, from, to, cols, taper = 0) {
    const n = cols.length, nx = -dy, ny = dx, cc = cols.map(C);
    for (let t = from; t <= to; t += .4) {
      const cut = taper && t > to - taper ? (t - (to - taper)) / taper : 0;
      for (let i = 0; i < n; i++) {
        const off = i - (n - 1) / 2;
        if (cut && Math.abs(off) > (n / 2) * (1 - cut) + .1) continue;
        this._p(Math.round(x + dx * t + nx * off), Math.round(y + dy * t + ny * off), cc[i]);
      }
    }
  }
  /** hand-drawn pixels, optionally rotated around their centre */
  stamp(rows, pal, cx, cy, ang = 0, ax = .5, ay = .5) {
    const h = rows.length, w = Math.max(...rows.map(r => r.length));
    const px = w * ax, py = h * ay;
    if (Math.abs(ang) < .02) {
      const x0 = Math.round(cx - px), y0 = Math.round(cy - py);
      for (let j = 0; j < h; j++) for (let i = 0; i < rows[j].length; i++) {
        const c = pal[rows[j][i]];
        if (c) this._p(x0 + i, y0 + j, C(c));
      }
      return;
    }
    const cs = Math.cos(ang), sn = Math.sin(ang), R = Math.hypot(w, h);
    for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const u = x - cx, v = y - cy, i = Math.floor(u * cs + v * sn + px), j = Math.floor(-u * sn + v * cs + py);
      const c = j >= 0 && j < h && i >= 0 && pal[rows[j][i]];
      if (c) this._p(x, y, C(c));
    }
  }

  toCanvas(x = 0, y = 0, w = this.w, h = this.h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d'), im = new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h);
    g.putImageData(im, -x, -y);
    return c;
  }
  bounds() {
    let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1;
    for (let y = 0, i = 0; y < this.h; y++) for (let x = 0; x < this.w; x++, i++) if (this.d[i]) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return x1 < 0 ? [0, 0, 1, 1] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  }
}

/** A drawable sprite with an origin; white() gives the hit-flash version. */
class Sprite {
  constructor(pix, ox, oy) {
    const [x, y, w, h] = pix.bounds();
    this.c = pix.toCanvas(x, y, w, h);
    this.x = x - ox; this.y = y - oy; this.w = w; this.h = h;
  }
  sil(col) {
    this._s = this._s || {};
    if (!this._s[col]) {
      const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
      const g = c.getContext('2d');
      g.drawImage(this.c, 0, 0);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, this.w, this.h);
      this._s[col] = c;
    }
    return this._s[col];
  }
  draw(g, x, y, flip = false, col = null) {
    const c = col ? this.sil(col) : this.c;
    x = Math.round(x); y = Math.round(y);
    if (flip) {
      g.save(); g.translate(x, 0); g.scale(-1, 1);
      g.drawImage(c, this.x, y + this.y); g.restore();
    } else g.drawImage(c, x + this.x, y + this.y);
  }
}
/** paint once, get a sprite: art(w,h,ox,oy, pix => ...) */
function art(w, h, ox, oy, fn) { const p = new Pix(w, h); fn(p); return new Sprite(p, ox, oy); }

/* ------------------------------------------------------------------ font */
const FONT = {};
(() => {
  const src = 'A0E11111F111111B1E11111E11111EC0E11101010110ED1E11111111111EE1F10101E10101FF1F10101E101010G0E11101711110FH1111111F111111I0E04040404040EJ0702020202120CK11121418141211L1010101010101FM111B1515111111N11191513111111O0E11111111110EP1E11111E101010Q0E11111115120DR1E11111E141211S0F10100E01011ET1F040404040404U1111111111110EV11111111110A04W1111111515' +
    '1B11X11110A040A1111Y11110A04040404Z1F01020408101F00E11131519110E1040C040404040E20E11010608101F30E11010601110E402060A121F020251F101E0101110E60608101E11110E71F01020408080880E11110E11110E90E11110F01020C.00000000000C0C,000000000C0408!04040404040004?0E110102040004\'04040800000000-0000001F000000:000C0C000C0C00/01010204081010(02040808080402)08040202020408+0004041F040400"0A0A0000000000' +
    'a00000E010F110Fb1010161911111Ec00000E1010110Ed01010D1311110Fe00000E111F100Ef0609081C080808g000F11110F010Eh10101619111111i04000C0404040Ej0200060202120Ck10101214181412l0C04040404040Em00001A15151111n00001619111111o00000E1111110Ep00001E111E1010q00000D130F0101r00001619101010s00000E100E011Et08081C08080906u0000111111130Dv00001111110A04w0000111115150Ax0000110A040A11y000011110F010Ez00001F0204081F';
  for (let i = 0; i < src.length; i += 15) {
    const g = [], ch = src[i];
    let lo = 5, hi = 0;
    for (let r = 0; r < 7; r++) {
      const b = parseInt(src.substr(i + 1 + r * 2, 2), 16);
      g.push(b);
      for (let x = 0; x < 5; x++) if (b & (16 >> x)) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
    }
    FONT[ch] = { g, lo, w: hi - lo + 1 };
  }
})();
// proper descenders for running text
for (const [ch, rows] of Object.entries({ p: '00001E1111111E1010', q: '00000F1111110F0101', g: '00000F1111110F010E', y: '0000111111110F010E', j: '02000602020202120C' })) FONT[ch].g = rows.match(/../g).map(h => parseInt(h, 16));
const _tc = new Map();
function textW(s) { let w = 0; for (const ch of s) w += ch === ' ' ? 4 : (FONT[ch] ? FONT[ch].w : 3) + 1; return Math.max(1, w - 1); }
/** col may be [top,bottom] for an arcade two-tone fill; out = outline colour or null */
function textSprite(s, col, out) {
  const key = s + '|' + col + '|' + out;
  let c = _tc.get(key);
  if (!c) {
    const top = C(Array.isArray(col) ? col[0] : col), bot = C(Array.isArray(col) ? col[1] : col);
    const p = new Pix(textW(s) + 4, 14);
    p.group(out, q => {
      let x = 2;
      for (const ch of s) {
        const f = FONT[ch];
        if (ch === ' ' || !f) { x += 4; continue; }
        for (let r = 0; r < f.g.length; r++) for (let i = 0; i < 5; i++) if (f.g[r] & (16 >> i)) q._p(x + i - f.lo, 2 + r, r < 4 ? top : bot);
        x += f.w + 1;
      }
    });
    if (out) for (let x = p.w - 1; x >= 0; x--) for (let y = 12; y > 0; y--) if (!p.get(x, y) && p.get(x, y - 1) === C(out)) p.set(x, y, C(out));
    c = p.toCanvas();
    if (_tc.size > 600) _tc.clear();
    _tc.set(key, c);
  }
  return c;
}
function text(g, s, x, y, col = '#ffffff', out = '#1a0f14', align = 0, scale = 1) {
  const c = textSprite(s, col, out);
  g.drawImage(c, Math.round(x - 2 * scale - (c.width - 4) * scale * align), Math.round(y - 2 * scale), c.width * scale, c.height * scale);
}
function wrap(s, w) {
  const out = []; let l = '';
  for (const word of s.split(' ')) {
    if (word === '/') { out.push(l); l = ''; continue; }
    const n = l ? l + ' ' + word : word;
    if (textW(n) > w && l) { out.push(l); l = word; } else l = n;
  }
  out.push(l); return out;
}

/* Rotunda lettering for the title, written the way a scribe would:
   each letter is a few strokes swept with a broad nib held at 40 degrees. */
const PEN = (() => {
  const arc = (cx, cy, rx, ry, a0, a1) => { const r = []; for (let i = 0; i <= 14; i++) { const a = (a0 + (a1 - a0) * i / 14) * RAD; r.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return r; };
  return {
    F: { w: 9.5, s: [[[3, -5], [3, 9], [1, 10.3]], [[.5, -4], [4, -5.4], [7, -4.6], [9, -5.6]], [[3, 2.3], [5, 1.6], [8, 2.2]]] },
    B: { w: 10.5, s: [[[2.6, -5], [2.6, 9.5]], [[.6, -4], [5, -5.4], [8, -3.6], [8, -.4], [4.4, 1.8]], [[4.4, 1.8], [8.6, 2.8], [9.4, 6.4], [7, 9.6], [3, 10], [.6, 9.4]]] },
    i: { w: 4.6, s: [[[.6, 1.2], [2, 0], [2, 9], [3.8, 10]], [[1.8, -3.6], [2.4, -3.2]]] },
    o: { w: 8, s: [arc(3.8, 5, 3, 5, -90, 270)] },
    r: { w: 6.8, s: [[[.6, 1.2], [2, 0], [2, 9.6]], [[2, 2.4], [4.6, .2], [6, 1.2]]] },
    d: { w: 8.4, s: [arc(3.8, 5.4, 3, 4.6, 200, -80), [[.4, -4.6], [2.4, -4.8], [6.6, 1.4], [6.8, 6]]] },
    a: { w: 8, s: [[[1.2, 1.8], [3.6, 0], [5.6, 1.2], [5.6, 8.8], [7.2, 10]], [[5.6, 4], [2.4, 5.2], [1.2, 7.6], [2.6, 10], [5.6, 8]]] },
    t: { w: 6.2, s: [[[2.4, -2.4], [2.4, 8.2], [3.8, 10], [5.6, 9]], [[.2, .4], [5.6, .4]]] },
    g: { w: 8, s: [arc(3.6, 3.6, 2.8, 3.6, -90, 270), [[6.4, 0], [6.6, 10], [4.4, 13], [1.4, 12.4], [.8, 11]]] },
    l: { w: 4.6, s: [[[.8, -4.2], [2, -5.2], [2, 9], [3.8, 10]]] },
    ' ': { w: 4.6, s: [] },
  };
})();
function penWidth(s, k) { let w = 0; for (const c of s) w += (PEN[c] || PEN[' ']).w * k; return w; }
function penText(p, s, x, y, k, nib, colAt) {
  const a = -42 * RAD, nx = Math.cos(a) * nib, ny = Math.sin(a) * nib;
  for (const ch of s) {
    const L = PEN[ch] || PEN[' '];
    for (const st of L.s) for (let i = 0; i + 1 < st.length; i++) {
      const [x1, y1] = st[i], [x2, y2] = st[i + 1], n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * k * 2) + 1;
      for (let j = 0; j <= n; j++) for (let t = -.5; t <= .5; t += .08) {
        const px = Math.round(x + lerp(x1, x2, j / n) * k + nx * t), py = Math.round(y + lerp(y1, y2, j / n) * k + ny * t);
        const c = colAt(px, py, t);
        p._p(px, py, c); p._p(px, py + 1, c);
      }
    }
    x += L.w * k;
  }
}
