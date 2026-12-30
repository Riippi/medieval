'use strict';
/* Characters: poses are written as a few joint targets, solved with IK and
   painted as pixel parts. The fighting poses follow Fiore's guards (poste). */

/* ---------------------------------------------------------------- pixels */
const HEADS = {
  // pig-faced bascinet: pointed skull, breathed visor, mail aventail
  bascinet: [
    '......45.........',
    '.....4553........',
    '....455432.......',
    '...45543322......',
    '..4554433322.....',
    '..45444333222....',
    '.445444333322....',
    '.44544ggggg332...',
    '.4444gkkkkkkk33..',
    '.344g3233333445..',
    '.3343g222222334455',
    '.2333232k2k2k3344.',
    '.223332k2k2k2332..',
    '.g2g2g222222222...',
    '.mnmnmnmnmn2......',
    'mnmnmnmnmnmn......',
    'nmnmnmnmnmnm......'],
  // the counter-master: flat-topped great helm under a stolen crown
  crowned: [
    '..g....g....g...',
    '..gg..ggg..gg...',
    '..gyg.gyg.gyg...',
    '..gyyggyyggyg...',
    '..ggrgggrgggg...',
    '..oooooooooooo..',
    '.455443332g222..',
    '.455443332g2222.',
    '.44kkkkkkkgkkk2.',
    '.45544333gg2222.',
    '.44ggggggggggg2.',
    '.3443k3k3gk2k2..',
    '.334k3k33g2k22..',
    '.3333k3k3gk22...',
    '..33333222g2....',
    '...nmnmnmnm.....',
    '..nmnmnmnmnm....'],
  helmless: [
    '..hhhhhhh....',
    '.hhHHHhhhh...',
    '.hHHHhhccc...',
    '.hhHhhcccc...',
    '.hhhhkkckk...',
    '.hhbbcwecc...',
    '.hhbccccddd..',
    '.hhbacccddd..',
    '..hhhhhhcc...',
    '..hhhhhhh....',
    '...hhhhhh....',
    '..nmnmnmnm...',
    '.nmnmnmnmnm..'],
  face: [
    '..hhhhhhh....',
    '.hhHHhhhhh...',
    '.hHhhhcccc...',
    '.hhhhccccc...',
    '.hhhbkkckk...',
    '.hhbbcwecc...',
    '.hacbcccddd..',
    '.hbabccccddd.',
    '..bbbcccccc..',
    '..abbakkkc...',
    '...abbbcc....',
    '....abbb.....'],
  beard: [
    '...bcccd.....',
    '..bccccddd...',
    '.bbccccddd...',
    '.hbccccccc...',
    '.hhbbkkckk...',
    '.hhbbcwecc...',
    '.hacbcccddd..',
    '.hhabccccddd.',
    '.hhhhhhhhhh..',
    '..hHhhkkkhh..',
    '..hHHhhhhh...',
    '...hHhhhh....',
    '....hhhh.....'],
};
const HATS = {
  straw: { ax: .47, ay: .92, r: [
    '......5554......',
    '.....555443.....',
    '....45554432....',
    '....rrrrrrrr....',
    '..445555444332..',
    '4455555544444332',
    '.22222222222222.'] },
  cap: { ax: .55, ay: .86, r: [
    '....4443.....',
    '..44544333...',
    '.4454443332..',
    '4444443333322',
    '3344433333222',
    '.33222222222.'] },
  hood: { ax: .62, ay: .42, r: [
    '......4443.....',
    '....44543333...',
    '...445433333...',
    '...4443...33...',
    '...4433........',
    '...4433........',
    '...4433........',
    '..34433........',
    '.3344332.......',
    '33.443322......',
    '3..34433332....',
    '3...343333222..',
    '2..33333332222.'] },
  coif: { ax: .56, ay: .52, r: [
    '...555554....',
    '..55555444...',
    '.5555544.....',
    '.555544......',
    '.55554.......',
    '.45544.......',
    '..4544.......',
    '...4443......',
    '....3444.....',
    '......33.....'] },
};
const STEEL = mat(['#2b3044', '#525c78', '#8492ac', '#bcc9da', '#ffffff'], true);
const BLACKSTEEL = mat(['#0d0c16', '#24222f', '#403d50', '#6c6a83', '#c4c8e0'], true);
const GOLD = mat(['#5c3210', '#96591a', '#d19128', '#f5c842', '#fff3a8']);
const SKIN = mat(['#7a3f2c', '#a65e3e', '#cf8a5a', '#eab07c', '#fbd3a4']);
const INKW = mat(['#cdb489', '#dcc79c', '#eadab4', '#f4e8c8', '#fbf4dc']);

const cloth = (a, b, c, d, e) => mat([a, b, c, d, e]);
const RED = cloth('#4a0d1c', '#7d1524', '#b32430', '#dc4038', '#f77a58');
const BLUE = cloth('#1a1f4a', '#27367a', '#3a55ac', '#5a82d6', '#94bdf4');
const GREEN = cloth('#18331f', '#285530', '#437d3b', '#6fa749', '#a9d068');
const BROWN = cloth('#2f1b14', '#51301e', '#7a4d2c', '#a3703f', '#c99a5e');
const OCHRE = cloth('#51300f', '#85541a', '#bd8328', '#e0ad46', '#f7d67c');
const CREAM = cloth('#6a563f', '#988160', '#c7b18a', '#e8d9b4', '#fdf6dc');
const PLUM = cloth('#1c1028', '#36194a', '#582a6e', '#80429a', '#b071c6');
const GREY = cloth('#2c2b36', '#484856', '#6d6e7c', '#9697a0', '#c2c3c6');
const LEATHER = cloth('#22120e', '#3e2216', '#633a20', '#8b5a30', '#b58248');

/* Cast. h = hair ramp pair, scale = body size */
const CAST = {
  galeazzo: { knight: 1, steel: STEEL, coat: RED, trim: GOLD, head: 'bascinet', out: '#170d1c', garter: 1, wpn: 'sword', scale: 1, emblem: '#ffe27a' },
  maestro: { knight: 1, steel: STEEL, coat: RED, trim: GOLD, head: 'bascinet', out: '#170d1c', garter: 1, crown: 1, wpn: 'sword', scale: 1, emblem: '#ffe27a' },
  contrario: { knight: 1, steel: BLACKSTEEL, coat: PLUM, trim: GOLD, head: 'crowned', out: '#08060d', cloak: RED, garter: 1, wpn: 'sword', scale: 1.13, emblem: '#f5c842', wl: 40 },
  sconfitto: { knight: 1, steel: BLACKSTEEL, coat: PLUM, trim: GOLD, head: 'helmless', hair: ['#1b1418', '#3a2c30'], out: '#08060d', cloak: RED, garter: 0, wpn: 'sword', scale: 1.13, emblem: '#f5c842', wl: 40 },

  bastone: { coat: GREEN, hose: OCHRE, hat: 'straw', hatc: OCHRE, hair: ['#4a2818', '#6f4022'], wpn: 'club', scale: .97 },
  bastone2: { coat: BLUE, hose: CREAM, hat: 'cap', hatc: RED, hair: ['#2c1c18', '#4a3024'], wpn: 'club', scale: .97 },
  forcone: { coat: OCHRE, hose: BROWN, hat: 'hood', hatc: GREEN, hair: ['#3a241c', '#5a3828'], wpn: 'fork', scale: 1 },
  forcone2: { coat: CREAM, hose: RED, hat: 'straw', hatc: OCHRE, hair: ['#5e3014', '#8d4c1e'], wpn: 'fork', scale: 1 },
  daga: { coat: PLUM, hose: GREY, hat: 'hood', hatc: PLUM, hair: ['#1c1418', '#3a2a2e'], wpn: 'dagger', scale: .92 },
  correggiato: { coat: BROWN, hose: GREEN, hat: 'coif', hatc: CREAM, face: 'beard', hair: ['#6a3414', '#9c5522'], wpn: 'flail', scale: 1.08, fat: 1.18 },
  ortolano: { coat: CREAM, hose: BLUE, hat: 'cap', hatc: GREEN, hair: ['#7c7670', '#a8a29a'], wpn: 'turnip', scale: .94, apron: GREEN },
  fabbro: { coat: GREY, hose: BROWN, hat: null, face: 'beard', hair: ['#241310', '#4a261a'], wpn: 'hammer', scale: 1.22, fat: 1.35, apron: LEATHER, bare: 1 },

  // pen-and-parchment figures for the manuscript pages
  inkmaster: { coat: INKW, hose: INKW, hat: null, hair: ['#b98a4a', '#d8b06c'], wpn: 'sword', scale: 1, out: '#5b3218', ink: 1, crown: 1 },
  inkscholar: { coat: INKW, hose: INKW, hat: null, hair: ['#8a5a30', '#b07c44'], wpn: 'sword', scale: 1, out: '#5b3218', ink: 1, garter: 1 },
  inkplayer: { coat: INKW, hose: INKW, hat: null, hair: ['#6b4a34', '#8d6748'], wpn: 'sword', scale: 1, out: '#5b3218', ink: 1 },
  inkvillano: { coat: INKW, hose: INKW, hat: 'cap', hatc: INKW, hair: ['#6b4a34', '#8d6748'], wpn: 'club', scale: 1, out: '#5b3218', ink: 1 },
};

/* ------------------------------------------------------------------- rig */
const BASE = { hip: [0, 29], lean: 4, head: 0, fN: [-9, 0], fF: [9, 0], h: [10, 12], a: 50, h2: null, rot: 0, off: [0, 0], cl: 0, a2: null };
const P = (o, b = BASE) => Object.assign({}, b, o);

function ik(ax, ay, bx, by, l1, l2, bend) {
  const dx = bx - ax, dy = by - ay;
  const d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + .2, l1 + l2 - .15), a = Math.atan2(dy, dx);
  const b = a + bend * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [ax + Math.cos(b) * l1, ay + Math.sin(b) * l1, ax + Math.cos(a) * d, ay + Math.sin(a) * d];
}
function lerpPose(a, b, t) {
  const o = Object.assign({}, b);
  for (const k of ['lean', 'head', 'a', 'rot', 'cl']) o[k] = lerp(a[k], b[k], t);
  for (const k of ['hip', 'fN', 'fF', 'h', 'off']) o[k] = [lerp(a[k][0], b[k][0], t), lerp(a[k][1], b[k][1], t)];
  if (a.h2 && b.h2) o.h2 = [lerp(a.h2[0], b.h2[0], t), lerp(a.h2[1], b.h2[1], t)];
  if (a.a2 != null && b.a2 != null) o.a2 = lerp(a.a2, b.a2, t);
  o.smear = null; o.hit = false;
  return o;
}

const SW = 184, SH = 150, OX = 92, OY = 116;

function drawChar(p, who, pose, fr = 0) {
  const D = CAST[who], s = D.scale, fat = D.fat || 1, out = D.out || '#1c1016';
  const crot = Math.cos(pose.rot * RAD), srot = Math.sin(pose.rot * RAD);
  // positive rot = falling backwards
  const T = (x, y) => [OX + (x * crot + y * srot) * s + pose.off[0] * s, OY + (-x * srot + y * crot) * s + pose.off[1] * s];
  const [hx, hh] = pose.hip, hy = -hh, ln = pose.lean * RAD, ux = Math.sin(ln), uy = -Math.cos(ln);
  const along = (d, o = 0) => [hx + ux * d - uy * o, hy + uy * d + ux * o]; // o = forward of the spine
  const neck = along(19), sc = along(16.5);
  const hang = (pose.lean * .45 + pose.head) * RAD;
  const hc = [neck[0] + Math.sin(hang) * 7 + 1, neck[1] - Math.cos(hang) * 7];
  const shN = [sc[0] - 3.2 * fat, sc[1] + 1], shF = [sc[0] + 4.5 * fat, sc[1] + .5];

  // hands and weapon
  let H1 = [sc[0] + pose.h[0], sc[1] + pose.h[1]];
  const A = pose.a * RAD, dx = Math.cos(A), dy = -Math.sin(A);
  const kind = D.wpn, two = !pose.h2 && (kind === 'sword' || kind === 'fork' || kind === 'flail' || kind === 'hammer');
  // over: hands at the right shoulder, weapon passing behind the head
  const eb = pose.over ? -1 : 1, n = ik(...shN, ...H1, 11.5, 11.5, eb); H1 = [n[2], n[3]];
  const gap = kind === 'sword' ? 6 : 13;
  let H2 = two ? [H1[0] - dx * gap, H1[1] - dy * gap] : pose.h2 ? [sc[0] + pose.h2[0], sc[1] + pose.h2[1]] : [sc[0] + 5 - pose.h[0] * .35, sc[1] + 14];
  const f = ik(...shF, ...H2, 11.5, 11.5, eb); H2 = [f[2], f[3]];

  // legs
  const leg = (off, ft, out) => { // out: knee and foot turned to the rear
    const h0 = [hx + off * fat, hy + 1], an = [ft[0], -ft[1] - 3.5];
    const k = ik(...h0, ...an, 15, 14.5, out ? 1 : -1);
    return { h0, k: [k[0], k[1]], a: [k[2], k[3]], tip: ft[2] || 0, dir: out ? -1 : 1 };
  };
  const LN = leg(-2, pose.fN, pose.open), LF = leg(2.2, pose.fF);

  const cap = (q, a, r1, b, r2, m) => { const u = T(...a), v = T(...b); q.cap(u[0], u[1], r1 * s, v[0], v[1], r2 * s, m); };
  const ell = (q, a, rx, ry, m) => { const u = T(...a); q.ell(u[0], u[1], rx * s, ry * s, m); };
  const poly = (q, pts, m, o) => q.poly(pts.map(v => T(...v)), m, o);
  const dark = m => ({ r: [m.r[0], m.r[0], m.r[1], m.r[2], m.r[3]], metal: m.metal });
  const at = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

  const drawLeg = (L, far) => {
    const K = D.knight, m0 = K ? D.steel : D.hose, m = far && !D.ink ? dark(m0) : m0, tw = K ? 1 : fat * .94;
    p.group(out, q => {
      // shoe: Fiore's figures wear long pointed ones
      const t = L.tip * RAD, fx = Math.cos(t), fy = Math.sin(t), a = L.a;
      const pt = (x, y) => [a[0] + (x * fx - y * fy) * L.dir, a[1] + x * fy + y * fx];
      poly(q, [pt(-3.4, -1), pt(2, -2), pt(6, 1), pt(11, 2.8), pt(11, 3.6), pt(-3.6, 3.6)], K || D.ink ? m : far ? dark(LEATHER) : LEATHER);
      cap(q, L.k, 3.5 * tw, L.a, 2.5 * tw, m);
      cap(q, L.h0, 4.9 * tw, L.k, 3.7 * tw, m);
    });
    if (K) p.group(out, q => { ell(q, L.k, 3.5, 3.7, m); });
    if (D.garter) p.group(null, q => {
      const c = at(L.k, L.a, .36), dd = Math.hypot(L.a[0] - L.k[0], L.a[1] - L.k[1]) || 1, px = -(L.a[1] - L.k[1]) / dd, py = (L.a[0] - L.k[0]) / dd;
      cap(q, [c[0] - px * 2.6, c[1] - py * 2.6], .95, [c[0] + px * 2.6, c[1] + py * 2.6], .95, far ? dark(GOLD) : GOLD);
    });
  };
  const drawArm = (sh, el, ha, far) => {
    const m0 = D.knight ? D.steel : D.coat, m = far ? dark(m0) : m0, b = D.knight ? 1 : fat * .98;
    p.group(out, q => {
      if (D.knight || D.ink) { cap(q, el, 2.9 * b, ha, 2.4 * b, m); cap(q, sh, 3.6 * b, el, 3 * b, m); }
      else if (D.bare) { cap(q, el, 3.4 * b, ha, 2.6 * b, far ? dark(SKIN) : SKIN); cap(q, sh, 3.8 * b, el, 3.3 * b, far ? dark(SKIN) : SKIN); cap(q, sh, 4 * b, at(sh, el, .3), 3.8 * b, m); }
      else { cap(q, el, 2.6 * b, ha, 2 * b, far ? dark(SKIN) : SKIN); cap(q, sh, 3.6 * b, at(el, ha, .2), 3.4 * b, m); }
    });
    if (D.knight) { p.group(out, q => ell(q, el, 2.7, 2.7, m)); p.group(out, q => ell(q, [sh[0] - (far ? 0 : .5), sh[1] - .5], 4.4, 4.2, m)); }
  };
  const drawHand = (h, far) => p.group(out, q => ell(q, h, 2.7, 2.7, D.knight ? (far ? dark(D.steel) : D.steel) : D.ink ? D.coat : far ? dark(SKIN) : SKIN));

  const drawWeapon = () => {
    const h = T(...H1), a = A + pose.rot * RAD, wx = Math.cos(a), wy = -Math.sin(a), L = (D.wl || 36);
    const B = (q, from, to, cols, tp) => q.bar(h[0], h[1], wx, wy, from * s, to * s, cols, (tp || 0) * s);
    const wood = D.ink ? ['#eadab4', '#dcc79c'] : ['#c08a4c', '#6b3f22'];
    if (kind === 'sword') {
      const bl = D.ink ? ['#fbf4dc', '#e4dcc4', '#cbbf9f'] : ['#ffffff', '#b9c9de', '#7284a6'];
      p.group(D.ink ? out : '#1d2036', q => B(q, 3, L, bl, 9));
      p.group(out, q => {
        B(q, -7, 2, D.ink ? wood : ['#8a4a34', '#4f2422']);
        const g = D.ink ? INKW : GOLD, c = [h[0] + wx * 2.6 * s, h[1] + wy * 2.6 * s];
        q.cap(c[0] - wy * -5.2 * s, c[1] - wx * 5.2 * s, 1.1, c[0] + wy * -5.2 * s, c[1] + wx * 5.2 * s, 1.1, g);
        q.ell(h[0] - wx * 9 * s, h[1] - wy * 9 * s, 2.1, 2.1, g);
      });
    } else if (kind === 'club') {
      p.group(out, q => { q.cap(h[0] - wx * 4, h[1] - wy * 4, 1.2, h[0] + wx * 24 * s, h[1] + wy * 24 * s, 3.2, D.ink ? INKW : BROWN); if (!D.ink) { q.dot(h[0] + wx * 17 - wy * 2, h[1] + wy * 17 + wx * 2, '#2f1b14'); q.dot(h[0] + wx * 21 + wy, h[1] + wy * 21 - wx, '#51301e'); } });
    } else if (kind === 'fork') {
      p.group(out, q => {
        B(q, -22, 27, wood);
        for (const o of [-5, 0, 5]) q.bar(h[0] + wx * 27 * s - wy * o, h[1] + wy * 27 * s + wx * o, wx, wy, 0, o ? 13 : 14, ['#d6dfea']);
        q.bar(h[0] + wx * 27 * s, h[1] + wy * 27 * s, -wy, wx, -5, 5, ['#aab6c8', '#5e6a84']);
      });
    } else if (kind === 'dagger') {
      p.group(out, q => { B(q, 2, 15, ['#ffffff', '#8fa0bd'], 5); q.ell(h[0] + wx * 2, h[1] + wy * 2, 2, 2, LEATHER); q.ell(h[0] - wx * 4, h[1] - wy * 4, 1.8, 1.8, LEATHER); });
    } else if (kind === 'hammer') {
      p.group(out, q => {
        B(q, -16, 25, wood);
        const c = [h[0] + wx * 26 * s, h[1] + wy * 26 * s];
        q.cap(c[0] + wy * 6 * s, c[1] - wx * 6 * s, 4.6, c[0] - wy * 6 * s, c[1] + wx * 6 * s, 4.6, mat(['#1f2130', '#3a3e52', '#5c6278', '#8a92a8', '#c9d2e0'], true));
      });
    } else if (kind === 'flail') {
      const a2 = (pose.a2 == null ? -80 : pose.a2) * RAD, tx = h[0] + wx * 25 * s, ty = h[1] + wy * 25 * s;
      p.group(out, q => {
        B(q, -18, 24, wood);
        const c2 = Math.cos(a2), s2 = -Math.sin(a2);
        q.bar(tx, ty, c2, s2, 0, 4, ['#aab6c8']);
        q.cap(tx + c2 * 5, ty + s2 * 5, 2.3, tx + c2 * 22, ty + s2 * 22, 2.9, LEATHER);
      });
    } else if (kind === 'turnip' && !pose.empty) drawTurnip(p, h[0] + 1, h[1] - 3);
  };

  const drawSmear = () => {
    const m = pose.smear; if (!m) return;
    const c = T(sc[0] + (m.c ? m.c[0] : 4), sc[1] + (m.c ? m.c[1] : 6)), fl = m.flat || 1, r1 = m.r * s, a0 = m.from, sw = m.to - m.from;
    const col = (m.col || ['#ffffff', '#cfe6ff', '#86b4f0']).map(C);
    for (let y = Math.floor(c[1] - r1); y <= c[1] + r1; y++) for (let x = Math.floor(c[0] - r1); x <= c[0] + r1; x++) {
      const u = x - c[0], v = (y - c[1]) / fl, r = Math.hypot(u, v);
      if (r > r1 || r < 8) continue;
      let ang = Math.atan2(-v, u) / RAD, t = (ang - a0) / sw;
      const per = 360 / Math.abs(sw); t = ((t % per) + per) % per;
      if (t > 1) continue;
      const inner = r1 * (1 - .52 * Math.pow(t, .8));
      if (r < inner) continue;
      const e = (r - inner) / (r1 - inner), k = t * .75 + e * .35;
      if (fl < 1 && v < 0 && p.get(x, y)) continue; // far side of a flat cut passes behind the body
      if (t < .35 && bayer(x, y) > t * 2.6) continue;
      p.set(x, y, k > .82 ? col[0] : k > .5 ? col[1] : col[2]);
    }
  };

  /* ---- paint back to front ---- */
  if (D.cloak) p.group(out, q => {
    const sway = pose.cl * 5 + Math.sin(fr * 1.3) * 1.5, b = along(17, -4), e = along(17, 3);
    poly(q, [e, b, [b[0] - 7 - sway * .4, b[1] + 16], [b[0] - 13 - sway, Math.min(b[1] + 39, -3)], [b[0] - 5 - sway, Math.min(b[1] + 41, -2)], [hx + 3, Math.min(hy + 16, -4)]], dark(D.cloak), { folds: 3, ph: .1 });
  });
  if (pose.behind) { drawArm(shF, [f[0], f[1]], H2, true); drawWeapon(); drawHand(H2, true); }
  else if (!pose.over) drawArm(shF, [f[0], f[1]], H2, true);
  drawLeg(LF, true);
  drawLeg(LN, false);

  // torso and skirt in one piece, like a fitted jupon or a belted tunic
  const wb = along(3, -5.6 * fat), wf = along(3, 5.6 * fat), hemY = D.knight ? 7 : D.ink ? 6 : 9;
  const spanB = Math.min(LN.k[0], LF.k[0]) * .5 + hx * .5, spanF = Math.max(LN.k[0], LF.k[0]) * .5 + hx * .5;
  const hb = [Math.min(spanB - 4.5 * fat, hx - 6 * fat), hy + hemY], hf = [Math.max(spanF + 3.5, hx + 6 * fat), hy + hemY - 1];
  p.group(out, q => {
    poly(q, [along(3.5, -5.4 * fat), along(3.5, 5.4 * fat), hf, hb], D.coat, { folds: 4, ph: .15 + (pose.cl || 0) * .1 });
    poly(q, [along(18, -4.5 * fat), along(19, 1), along(17, 5.5 * fat), along(12, 8 * fat), along(7, 7 * fat), along(2.5, 5.4 * fat), along(2.5, -5.4 * fat), along(9, -6.6 * fat), along(15, -6.6 * fat)], D.coat, D.knight ? {} : { folds: 3, ph: .4, from: .3, lit: -.1 });
  });
  if (D.apron) p.group(out, q => poly(q, [along(14, 1), along(12, 8.4 * fat), along(2, 6.6 * fat), [hf[0] + .5, hf[1] + 4], [lerp(hb[0], hf[0], .42), hf[1] + 4], along(3, -1)], D.apron, { folds: 2, ph: .3, from: .45 }));
  p.group(null, q => {
    if (D.knight) {
      // low gold belt and hem, and Fiore's flower on the chest
      const a = along(-.5, -6.2), b = along(-.5, 6.8);
      cap(q, a, 1.5, b, 1.5, GOLD);
      for (let i = 0; i < 4; i++) { const c = T(...at(a, b, .1 + i * .27)); q.dot(c[0], c[1], '#96591a'); }
      cap(q, [hb[0] + 1, hb[1] - 1], .7, [hf[0] - 1, hf[1] - 1], .7, GOLD);
      const e = T(...along(12, 3.4)), c = D.emblem;
      for (const [i, j] of [[0, -2], [-2, 0], [2, 0], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) q.dot(e[0] + i, e[1] + j, c);
      q.dot(e[0], e[1], '#7a3b10');
    } else {
      const m = D.ink ? mat(['#5b3218', '#7a4a26', '#9a6636', '#9a6636', '#9a6636']) : LEATHER;
      if (!D.apron) cap(q, along(3, -5.8 * fat), 1, along(3, 5.8 * fat), 1, m);
      if (D.ink) for (const i of [7, 10, 13, 16]) { const c = T(...along(i, 5.4)); q.dot(c[0], c[1], '#7a4a26'); }
      else if (D.apron) cap(q, along(3, -5.8 * fat), .8, along(3, 0), .8, D.apron);
    }
  });

  if (pose.over) drawWeapon();

  // head
  // on whole pixels: a tilted head resampled at a new fraction each frame changes shape
  const hp = T(...hc).map(Math.round), ha = (pose.rot * -1 + pose.lean * .45 + pose.head) * RAD;
  const R = (D.steel || STEEL).r, hr = D.hair || ['#4a2818', '#6f4022'], S = D.ink ? INKW.r : SKIN.r;
  const pal = { 0: R[0], 1: R[0], 2: R[1], 3: R[2], 4: R[3], 5: R[4], k: D.ink ? '#6b3f22' : '#140d18', g: '#d19128', y: '#fff3a8', o: '#7a4513', r: '#d8263c', m: R[1], n: R[2],
    a: S[0], b: S[1], c: S[3], d: S[4], h: hr[0], H: hr[1], w: '#ffffff', e: D.ink ? '#6b3f22' : '#140d18' };
  p.group(out, q => {
    if (!D.knight) cap(q, along(17, 0), 2.8 * fat, hc, 2.8 * fat, D.ink ? INKW : SKIN);
    q.stamp(HEADS[D.knight ? D.head : D.face || 'face'], pal, hp[0], hp[1] - (D.head === 'crowned' ? 1.5 : 0), ha, .46, .54);
  });
  const hatAt = (ox, oy) => [hp[0] + (ox * Math.cos(ha) - oy * Math.sin(ha)), hp[1] + (ox * Math.sin(ha) + oy * Math.cos(ha))];
  if (D.hat) {
    const h = HATS[D.hat], r = D.hatc.r, c = hatAt(0, D.hat === 'hood' || D.hat === 'coif' ? 0 : -1.5);
    p.group(out, q => q.stamp(h.r, { 1: r[0], 2: r[1], 3: r[2], 4: r[3], 5: r[4], r: '#a02430' }, c[0], c[1], ha, h.ax, h.ay));
  }
  if (D.crown) {
    const c = hatAt(D.knight ? .5 : -.5, D.knight ? -2.5 : -4.5);
    p.group(out, q => q.stamp(['g..g..g..g', 'gg.gg.gg.g', 'gyggyggygg', 'ggrggrggrg', 'oooooooooo'], pal, c[0], c[1], ha, .5, .8));
  }

  drawSmear();
  if (pose.over) { drawArm(shN, [n[0], n[1]], H1, false); drawArm(shF, [f[0], f[1]], H2, false); drawHand(H2, false); drawHand(H1, false); return; }
  if (!pose.behind) { drawWeapon(); if (two || pose.h2) drawHand(H2, true); }
  drawArm(shN, [n[0], n[1]], H1, false);
  drawHand(H1, false);
}
function drawTurnip(p, x, y) {
  p.group('#1c1016', q => {
    q.bar(x, y - 3, -.3, -1, 0, 5, ['#a9d068', '#437d3b']); q.bar(x + 1, y - 3, .5, -.9, 0, 4, ['#6fa749', '#285530']);
    q.ell(x, y, 4, 3.8, mat(['#6e2a5c', '#a8488a', '#d88ab4', '#f7e3ea', '#ffffff']));
    q.dot(x, y + 4, '#f7e3ea');
  });
}

/* ------------------------------------------------------------ animations */
const walkCycle = (base, n, stride, lift, bob, t, armSwing = 1) => Array.from({ length: n }, (_, i) => {
  const foot = ph => { ph = ((ph % 1) + 1) % 1; return ph < .5 ? [lerp(stride, -stride, ph * 2), 0, 0] : [lerp(-stride, stride, ph * 2 - 1), Math.sin((ph * 2 - 1) * Math.PI) * lift, ph < .75 ? 25 : -12]; };
  const ph = i / n, b = Math.abs(Math.cos(ph * Math.PI * 2));
  return [P({ hip: [base.hip[0], base.hip[1] - b * bob], fN: foot(ph), fF: foot(ph + .5), h: [base.h[0] + Math.sin(ph * 6.283) * armSwing, base.h[1] + b], cl: 1 }, base), t];
});

// ready stance: posta breve, point toward the enemy's face
const K0 = P({ hip: [0, 28], lean: 5, fN: [-10, 0], fF: [10, 0], h: [9, 13], a: 52 });
// posta di donna, after the Getty manuscript: weight back, front leg long
const DONNA = P({ hip: [-3, 25], lean: -4, head: 3, fN: [-13, 0], fF: [21, 0], h: [-12, -1], a: 39, over: true, open: true, cl: .4 });
const LUNGE = P({ hip: [7, 24], lean: 16, fN: [-17, 0, 10], fF: [21, 0], h: [20, 4], a: 1, cl: 1.6 });

/* step = [pose, ticks, {hit, tw(in-betweens)}] */
const KNIGHT = {
  idle: { loop: 1, s: [[K0, 14], [P({ hip: [0, 27.6], h: [9, 13.6], a: 51, cl: .2 }, K0), 12], [P({ hip: [0, 27.2], h: [9, 14.2], a: 50, cl: .4 }, K0), 14], [P({ hip: [0, 27.6], h: [9, 13.6], a: 51, cl: .2 }, K0), 12]] },
  walk: { loop: 1, s: walkCycle(P({ hip: [1, 29], lean: 6, h: [9, 13], a: 58 }), 8, 11, 5, 1.6, 5) },
  run: { loop: 1, s: walkCycle(P({ hip: [2, 27.5], lean: 19, h: [3, 15], a: -158, head: -8, cl: 2, behind: true }), 8, 16, 9, 2.4, 4, 3) },
  // 1. fendente: down from the shoulder through the teeth to the knee
  fendente: { s: [[P({ hip: [-3, 28], lean: -5, fN: [-11, 0], h: [-8, -2], a: 122, over: true, cl: .4 }), 4], [P({ hip: [3, 27], lean: 11, fF: [13, 0], h: [16, 3], a: 18, smear: { from: 135, to: 18, r: 47 }, cl: 1 }), 3, { hit: 1 }], [P({ hip: [4, 26], lean: 14, fF: [14, 0], h: [13, 14], a: -38, smear: { from: 70, to: -38, r: 47 }, cl: 1.4 }), 5, { hit: 1 }], [P({ hip: [4, 26], lean: 13, fF: [14, 0], h: [11, 16], a: -48, cl: .8 }), 7]] },
  // 2. sottano: back up the same line
  sottano: { s: [[P({ hip: [1, 26], lean: 8, h: [0, 18], a: -150, fF: [12, 0], behind: true }), 4], [P({ hip: [4, 26], lean: 8, fF: [14, 0], h: [16, 9], a: -8, smear: { from: -130, to: -5, r: 46 }, cl: 1 }), 3, { hit: 1 }], [P({ hip: [4, 28], lean: 2, fF: [13, 0], h: [14, -3], a: 58, smear: { from: -50, to: 60, r: 47 }, cl: 1.4 }), 5, { hit: 1 }], [P({ hip: [3, 28], lean: 0, fF: [13, 0], h: [11, -6], a: 80 }), 7]] },
  // 3. mezzano: flat, with the true edge
  mezzano: { s: [[P({ hip: [-1, 28], lean: -3, h: [-6, 7], a: 176, behind: true }), 5], [P({ hip: [5, 26], lean: 8, fF: [15, 0], h: [17, 8], a: 8, smear: { from: 200, to: 5, r: 52, flat: .36, c: [3, 8] }, cl: 1.6 }), 4, { hit: 1 }], [P({ hip: [5, 26], lean: 10, fF: [15, 0], h: [17, 9], a: -10, smear: { from: 120, to: -20, r: 52, flat: .36, c: [3, 8] }, cl: 1.6 }), 4, { hit: 1 }], [P({ hip: [4, 27], lean: 6, fF: [14, 0], h: [8, 11], a: -30, cl: .6 }), 8]] },
  // 4. punta: into posta longa
  punta: { s: [[P({ hip: [-3, 27], lean: -2, h: [-2, 4], a: 4, fF: [9, 0] }), 6], [P({ hip: [4, 25], lean: 10, fF: [17, 3], fN: [-14, 0], h: [14, 4], a: 2, cl: 1 }), 2], [P({ thrust: 1 }, LUNGE), 7, { hit: 1 }], [LUNGE, 6], [P({ hip: [3, 27], lean: 8, h: [11, 10], a: 25 }), 5]] },
  donna: { loop: 1, s: [[DONNA, 8], [P({ hip: [-3, 24.5], a: 38 }, DONNA), 8]] },
  colpo: { s: [[P({ hip: [0, 31], lean: -4, h: [2, -12], a: 108, fF: [10, 4] }), 4], [P({ hip: [7, 24], lean: 16, fF: [20, 0], fN: [-14, 0], h: [18, 4], a: 5, smear: { from: 150, to: 5, r: 54 }, cl: 2 }), 3, { hit: 1 }], [P({ hip: [9, 21], lean: 24, fF: [21, 0], fN: [-14, 0], h: [14, 16], a: -48, smear: { from: 90, to: -48, r: 54 }, cl: 2 }), 6, { hit: 1 }], [P({ hip: [9, 21], lean: 24, fF: [21, 0], fN: [-14, 0], h: [13, 17], a: -52, cl: 1 }), 13]] },
  passata: { s: [[P({ hip: [4, 26], lean: 16, h: [2, 8], a: 2, fF: [14, 4] }), 4], [P({ hip: [9, 23], lean: 22, fF: [24, 0], thrust: 1 }, LUNGE), 12, { hit: 1 }], [LUNGE, 9]] },
  jump: { hold: 1, s: [[P({ hip: [0, 25], fN: [-7, 0], fF: [7, 0], lean: 10, h: [6, 14], a: 60 }), 3], [P({ hip: [0, 31], fN: [-9, 6, 30], fF: [6, 10, 10], lean: 6, h: [6, 6], a: 80, cl: -1 }), 40]] },
  jumpatk: { hold: 1, s: [[P({ hip: [0, 31], fN: [-10, 9, 30], fF: [6, 12, 10], lean: -8, h: [0, -10], a: 125, cl: -1 }), 4], [P({ hip: [2, 30], fN: [-11, 8, 30], fF: [7, 12, 10], lean: 16, h: [15, 8], a: -20, smear: { from: 130, to: -20, r: 50 }, cl: -1 }), 5, { hit: 1 }], [P({ hip: [2, 30], fN: [-11, 8, 30], fF: [7, 12, 10], lean: 18, h: [12, 14], a: -50, cl: -1 }), 40, { hit: 1 }]] },
  // posta frontale / crown guard: hilt forward, point high
  guard: { loop: 1, s: [[P({ hip: [-1, 27], lean: 2, h: [13, 3], a: 86 }), 10], [P({ hip: [-1, 26.6], lean: 2, h: [13, 3.6], a: 85 }), 10]] },
  guardhit: { s: [[P({ hip: [-5, 26], lean: -7, h: [8, 3], a: 98, fF: [8, 0] }), 7], [P({ hip: [-3, 27], lean: -2, h: [11, 3], a: 90 }), 5]] },
  parry: { s: [[P({ hip: [3, 27], lean: 6, fF: [13, 0], h: [16, -4], a: 112, smear: { from: 40, to: 118, r: 42, col: ['#fff8c8', '#ffd84a', '#f09a28'] }, cl: 1 }), 8], [P({ hip: [2, 27], lean: 4, fF: [12, 0], h: [12, -5], a: 122 }), 10]] },
  grab: { loop: 1, s: [[P({ hip: [2, 27], lean: 8, fF: [11, 0], h: [-6, 13], a: 168, h2: [17, 1], behind: true }), 10], [P({ hip: [2, 26.5], lean: 9, fF: [11, 0], h: [-6, 13.5], a: 166, h2: [17, 1.5], behind: true }), 10]] },
  pommel: { s: [[P({ hip: [0, 28], lean: -3, h: [-2, -5], a: 150, h2: [16, 2], behind: true }), 5], [P({ hip: [5, 26], lean: 14, h: [16, -2], a: 176, h2: [13, 6], cl: 1 }), 6, { hit: 1 }], [P({ hip: [3, 27], lean: 9, h: [9, 2], a: 165, h2: [16, 3] }), 5]] },
  throw: { s: [[P({ hip: [2, 25], lean: 18, h: [-4, 14], a: 175, h2: [17, 5], behind: true }), 5], [P({ hip: [-1, 28], lean: -14, h: [-8, 8], a: 190, h2: [4, -12], fF: [8, 3], behind: true, cl: -2 }), 6, { hit: 1 }], [P({ hip: [-4, 26], lean: -10, h: [-10, 8], a: 195, h2: [-8, -2], behind: true, cl: -2 }), 12]] },
  volta: { s: [
    [P({ hip: [0, 24], lean: 4, h: [-6, 9], a: 180, behind: true }), 5],
    ...[0, 1, 2, 3, 4, 5].map(i => [P({ hip: [2, 26], lean: 6, fN: [-12, 0], fF: [13, 0], h: [17, 7], a: 6, flip: i % 2 === 1, smear: { from: 340, to: 5, r: 62, flat: .38, c: [0, 8], col: [['#fff8c8', '#ffd84a', '#f0702c'], ['#ffffff', '#a8f0ff', '#58a0f0']][i % 2] }, cl: 2 }), 5, { hit: 1 + i }]),
    [P({ hip: [2, 25], lean: 10, h: [14, 12], a: -20 }), 10]] },
  hurt: { s: [[P({ hip: [-3, 27], lean: -16, head: -14, h: [4, 14], a: 20, fF: [9, 0], fN: [-12, 0], cl: -1 }), 9], [P({ hip: [-2, 27.5], lean: -8, head: -6, h: [7, 14], a: 35 }), 7]] },
  stagger: { loop: 1, s: [[P({ hip: [-4, 26], lean: -14, head: -12, h: [2, 16], a: -30, fN: [-13, 0], fF: [8, 0] }), 9], [P({ hip: [-2, 25.5], lean: -8, head: 8, h: [4, 17], a: -36, fN: [-13, 0], fF: [8, 0] }), 9]] },
  air: { hold: 1, s: [[P({ rot: 38, off: [4, -6], hip: [0, 28], lean: -14, head: -12, h: [6, -6], a: 80, fN: [-2, 4, 20], fF: [12, 8, 0], cl: -2 }), 9], [P({ rot: 68, off: [14, -6], hip: [0, 28], lean: -10, head: -8, h: [2, -10], a: 60, fN: [-2, 2, 20], fF: [9, 5, 0], cl: -2 }), 60]] },
  down: { hold: 1, s: [[P({ rot: 88, off: [26, -5], hip: [0, 29], lean: 0, head: 0, h: [-4, 6], a: 100, h2: [8, 8], fN: [-1, 0, 20], fF: [5, 1, 10] }), 60]] },
  rise: { s: [[P({ hip: [-4, 12], lean: 26, fN: [-14, 0, 0], fF: [10, 0], h: [14, 14], a: -62, h2: [12, 6] }), 11], [P({ hip: [-2, 20], lean: 18, fN: [-11, 0], fF: [10, 0], h: [11, 14], a: 10 }), 9]] },
  kneel: { loop: 1, s: [[P({ hip: [-4, 12], lean: 22, head: 14, fN: [-16, 0, 40], fF: [9, 0], h: [16, 8], a: -88 }), 20], [P({ hip: [-4, 11.6], lean: 24, head: 16, fN: [-16, 0, 40], fF: [9, 0], h: [16, 8.4], a: -88 }), 20]] },
  victory: { hold: 1, s: [[P({ hip: [0, 27], lean: 0, h: [6, 8], a: 80 }), 10], [P({ hip: [0, 30], lean: -4, head: -6, fN: [-7, 0], fF: [7, 0], h: [8, -16], a: 88, h2: [8, 16], cl: .6 }), 60]] },

  /* the counter-master's stances */
  finestra: { loop: 1, s: [[P({ hip: [-4, 27], lean: -4, fN: [-13, 0], fF: [8, 0], h: [-1, -5], a: -6, cl: .5 }), 7], [P({ hip: [-4, 26.5], lean: -4, fN: [-13, 0], fF: [8, 0], h: [-1.6, -5], a: -7, cl: .7 }), 7]] },
  cinghiaro: { loop: 1, s: [[P({ hip: [0, 24], lean: 14, fN: [-12, 0], fF: [13, 0], h: [1, 18], a: -34, cl: .5 }), 7], [P({ hip: [0, 23.5], lean: 15, fN: [-12, 0], fF: [13, 0], h: [0, 18.5], a: -36, cl: .5 }), 7]] },
  codalonga: { loop: 1, s: [[P({ hip: [0, 25], lean: 12, fN: [-13, 0], fF: [13, 0], h: [-9, 13], a: 192, behind: true, cl: .6 }), 6], [P({ hip: [0, 24.4], lean: 13, fN: [-13, 0], fF: [13, 0], h: [-10, 13], a: 194, behind: true, cl: .8 }), 6]] },
  bossfend: { s: [[P({ hip: [1, 28], lean: 2, h: [2, -10], a: 110 }), 4], [P({ hip: [7, 25], lean: 15, fF: [20, 0], fN: [-14, 0], h: [18, 4], a: 6, smear: { from: 150, to: 6, r: 54, col: ['#ffffff', '#f4c8ff', '#b060d8'] }, cl: 2 }), 4, { hit: 1 }], [P({ hip: [8, 22], lean: 22, fF: [20, 0], fN: [-14, 0], h: [14, 16], a: -46, smear: { from: 90, to: -46, r: 54, col: ['#ffffff', '#f4c8ff', '#b060d8'] }, cl: 2 }), 5, { hit: 1 }], [P({ hip: [8, 22], lean: 22, fF: [20, 0], fN: [-14, 0], h: [13, 17], a: -50, cl: .8 }), 34]] },
  bosspunta: { s: [[P({ hip: [4, 25], lean: 12, fF: [17, 3], fN: [-14, 0], h: [12, 2], a: 0, cl: 1.5 }), 3], [P({ thrust: 1, cl: 3 }, LUNGE), 17, { hit: 1 }], [LUNGE, 28]] },
  bosssott: { s: [[P({ hip: [4, 25], lean: 10, fF: [15, 0], h: [16, 8], a: -4, smear: { from: -120, to: -4, r: 52, col: ['#ffffff', '#f4c8ff', '#b060d8'] }, cl: 1.4 }), 4, { hit: 1 }], [P({ hip: [4, 30], lean: -6, fF: [13, 0], h: [13, -10], a: 74, smear: { from: -40, to: 82, r: 54, col: ['#ffffff', '#f4c8ff', '#b060d8'] }, cl: 1 }), 7, { hit: 1 }], [P({ hip: [3, 30], lean: -8, fF: [12, 0], h: [10, -12], a: 88 }), 30]] },
  bossvolta: { s: [
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [P({ hip: [2, 26], lean: 8, fN: [-12, 0], fF: [13, 0], h: [17, 7], a: 6, flip: i % 2 === 1, smear: { from: 330, to: 5, r: 60, flat: .38, c: [0, 8], col: ['#ffe0c0', '#ff6048', '#a01838'] }, cl: 3 }), 5, { hit: 1 + (i >> 2) }]),
    [P({ hip: [0, 23], lean: 24, head: 12, h: [12, 18], a: -58 }), 46]] },
  taunt: { s: [[P({ hip: [0, 29], lean: -4, h: [-4, 16], a: -120, h2: [18, 2], cl: .6 }), 16], [P({ hip: [0, 29], lean: -6, head: -8, h: [-4, 16], a: -120, h2: [20, -3], cl: .9 }), 26]] },
};

/* ---- peasants share legs and falls; each weapon has its own blow ---- */
const V0 = { hip: [0, 27], lean: 9, fN: [-8, 0], fF: [8, 0] };
const WSM = ['#fff8dc', '#e6c890', '#b98a54'];
function villano(ready, wind, blow, o = {}) {
  const r = P(Object.assign({}, V0, ready)), d = x => P(Object.assign({}, V0, x));
  const lo = { h: ready.h, a: ready.a, h2: ready.h2 };
  const limp = o.two ? { h: [8, 12], a: 10 } : { h: [8, 8], a: 60, h2: [10, 6] };
  return {
    idle: { loop: 1, s: [[r, 12], [P({ hip: [0, 26.4], h: [r.h[0], r.h[1] + .8] }, r), 12]] },
    walk: { loop: 1, s: walkCycle(P({ hip: [0, 27.5] }, r), 8, 9, 5, 1.6, 6, o.two ? .6 : 2) },
    run: { loop: 1, s: walkCycle(P({ hip: [1, 27], lean: 18 }, r), 8, 14, 8, 2, 4, 2) },
    wind: { hold: 1, s: [[d(Object.assign({ tw: 1 }, wind)), 60]] },
    atk: { s: blow.map(b => [d(b[0]), b[1], b[2]]) },
    hurt: { s: [[d({ hip: [-3, 26], lean: -18, head: -16, ...limp }), 10], [d({ hip: [-2, 26.5], lean: -8, head: -4, ...lo }), 7]] },
    gut: { s: [[d({ hip: [-4, 25], lean: 34, head: 10, ...limp }), 11], [d({ hip: [-2, 26], lean: 20, ...lo }), 7]] },
    stagger: { loop: 1, s: [[d({ hip: [-4, 25.5], lean: -14, head: -14, ...limp, fN: [-12, 0] }), 9], [d({ hip: [-2, 25], lean: -6, head: 12, ...limp, fN: [-12, 0] }), 9]] },
    held: { loop: 1, s: [[d({ hip: [2, 28], lean: -10, head: -12, ...limp, fN: [-4, 1, 15], fF: [7, 1, 10] }), 6], [d({ hip: [2, 28.6], lean: -12, head: -8, ...limp, fN: [-6, 2, 15], fF: [9, 1, 10] }), 6]] },
    air: { hold: 1, s: [[d({ rot: 40, off: [4, -6], hip: [0, 28], lean: -14, head: -12, h: [4, -8], a: 90, h2: [12, -4], fN: [-3, 4, 20], fF: [12, 9, 0] }), 8], [d({ rot: 72, off: [14, -6], hip: [0, 28], lean: -8, head: -8, h: [0, -10], a: 70, h2: [12, -2], fN: [-3, 2, 20], fF: [10, 6, 0] }), 60]] },
    down: { hold: 1, s: [[d({ rot: 88, off: [26, -4], hip: [0, 29], lean: 0, h: [-5, 4], a: 95, h2: [9, 8], fN: [-2, 0, 20], fF: [6, 1, 10] }), 60]] },
    rise: { s: [[d({ hip: [-3, 13], lean: 34, fN: [-12, 0], fF: [9, 0], ...limp }), 11], [d({ hip: [-1, 21], lean: 22, ...lo }), 9]] },
  };
}
const VANIM = {
  club: villano({ h: [8, 12], a: 62, h2: [11, 8] }, { hip: [-3, 27], lean: -8, h: [-6, -7], a: 128, h2: [13, 4], fF: [10, 0] },
    [[{ hip: [5, 25], lean: 18, fF: [15, 0], h: [17, 3], a: 6, h2: [-4, 12], smear: { from: 130, to: 6, r: 37, col: WSM } }, 4, { hit: 1 }], [{ hip: [6, 23], lean: 26, fF: [15, 0], h: [15, 13], a: -40, h2: [-6, 12], smear: { from: 70, to: -40, r: 37, col: WSM } }, 5, { hit: 1 }], [{ hip: [5, 24], lean: 22, fF: [15, 0], h: [13, 15], a: -46, h2: [-4, 14] }, 15]]),
  dagger: villano({ h: [6, 9], a: 20, h2: [13, 5], hip: [0, 24], lean: 16 }, { hip: [-4, 23], lean: -2, h: [-3, -9], a: 70, h2: [14, 2], fF: [9, 0] },
    [[{ hip: [7, 24], lean: 24, fF: [18, 0], fN: [-14, 0], h: [20, 2], a: -14, h2: [-6, 10], smear: { from: 100, to: -20, r: 30, col: ['#ffffff', '#cfe6ff', '#86b4f0'] } }, 8, { hit: 1 }], [{ hip: [6, 23], lean: 26, fF: [18, 0], fN: [-14, 0], h: [16, 12], a: -50, h2: [-4, 12] }, 12]]),
  fork: villano({ h: [10, 13], a: 16 }, { hip: [-6, 26], lean: -4, h: [-1, 9], a: 3, fF: [8, 0] },
    [[{ hip: [7, 24], lean: 18, fN: [-15, 0], fF: [18, 0], h: [20, 6], a: 0, thrust: 1 }, 9, { hit: 1 }], [{ hip: [5, 25], lean: 14, fN: [-13, 0], fF: [16, 0], h: [16, 9], a: -4 }, 14]], { two: 1 }),
  hammer: villano({ h: [8, 11], a: 70, hip: [0, 26] }, { hip: [-2, 28], lean: -14, h: [-3, -13], a: 125, fF: [10, 0], fN: [-10, 0] },
    [[{ hip: [5, 25], lean: 18, fF: [16, 0], h: [17, 0], a: 12, smear: { from: 135, to: 12, r: 46, col: WSM } }, 4, { hit: 1 }], [{ hip: [7, 21], lean: 34, fF: [17, 0], h: [16, 14], a: -34, smear: { from: 80, to: -34, r: 46, col: WSM } }, 6, { hit: 1 }], [{ hip: [7, 21], lean: 34, fF: [17, 0], h: [16, 15], a: -36 }, 30]], { two: 1 }),
  flail: villano({ h: [8, 12], a: 66, a2: -84 }, { hip: [-3, 27], lean: -8, h: [-2, -8], a: 118, a2: 200, fF: [10, 0] },
    [[{ hip: [5, 25], lean: 16, fF: [15, 0], h: [16, 2], a: 24, a2: 70, smear: { from: 130, to: 10, r: 54, col: WSM } }, 5, { hit: 1 }], [{ hip: [6, 23], lean: 26, fF: [15, 0], h: [15, 12], a: -14, a2: -22, smear: { from: 60, to: -28, r: 56, col: WSM } }, 6, { hit: 1 }], [{ hip: [6, 23], lean: 24, fF: [15, 0], h: [13, 14], a: -22, a2: -40 }, 20]], { two: 1 }),
  turnip: villano({ h: [7, 8], a: 0, h2: [6, 13] }, { hip: [-4, 27], lean: -14, h: [-9, -6], a: 0, h2: [13, 0], fF: [10, 1, -14] },
    [[{ hip: [5, 26], lean: 16, fF: [13, 0], h: [19, -1], a: 0, h2: [-5, 10], empty: 1 }, 6, { hit: 1 }], [{ hip: [4, 25], lean: 22, fF: [13, 0], h: [13, 13], a: 0, h2: [-4, 12], empty: 1 }, 16]]),
};

/* ---- baking: frames are painted the first time they are needed ---- */
const _anims = new Map();
function getAnim(who, name) {
  const key = who + ':' + name;
  let a = _anims.get(key);
  if (a) return a;
  const D = CAST[who], src = (D.knight || (D.ink && D.wpn === 'sword') ? KNIGHT : VANIM[D.wpn])[name];
  if (!src) throw new Error('no animation ' + key);
  a = { loop: !!src.loop, hold: !!src.hold, f: src.s.map(([pose, t, o], i) => ({ pose, t, hit: o ? o.hit : 0, i, spr: null })), len: 0 };
  a.len = a.f.reduce((s, f) => s + f.t, 0);
  a.who = who;
  _anims.set(key, a);
  return a;
}
function frameSprite(a, i) {
  const f = a.f[i];
  if (!f.spr) f.spr = bakePose(a.who, f.pose, i);
  return f.spr;
}
function bakePose(who, pose, i = 0) {
  const p = new Pix(SW, SH);
  drawChar(p, who, pose, i);
  if (pose.thrust) { // speed lines behind a thrust
    const s = CAST[who].scale;
    for (let k = 0; k < 5; k++) {
      const y = OY - Math.round((38 + k * 2.4 - 4) * s), x0 = OX - 26 - (hash(k, i) * 18 | 0);
      for (let x = x0; x < OX - 4 + k * 3; x++) if (!p.get(x, y) && ((x ^ y) & 1 || x > x0 + 12)) p.set(x, y, C(k & 1 ? '#cfe6ff' : '#ffffff'));
    }
  }
  const sp = new Sprite(p, OX, OY);
  sp.flip = !!pose.flip;
  return sp;
}
