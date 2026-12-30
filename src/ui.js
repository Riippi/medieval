'use strict';
/* Everything on screen: world rendering, HUD, the manuscript pages and title. */
const screenC = document.getElementById('screen');
screenC.width = W; screenC.height = H;
const g = screenC.getContext('2d');
g.imageSmoothingEnabled = false;

/* --------------------------------------------------------------- pick-ups */
const FACES = {
  leon: ['..ooooooo..', '.oOoOoOoOo.', 'oOyyyyyyyOo', 'ooyyyyyyyoo', 'oOykyyykyOo', 'ooyyyyyyyoo', 'oOyywkwyyOo', 'ooywwkwwyoo', '.oOwkkkwOo.', '..ooowooo..', '...ooooo...'],
  tigre: ['.oo.....oo.', '.oYooooYYo.', '.YYkYkYkYY.', '.YYYkYkYYY.', 'kYYYYYYYYYk', '.YkYYYYYkY.', 'kYYYwkwYYYk', '.YYwwkwwYY.', '..YwkkkwY..', '...wwwww...', '...........'],
  cervino: ['k.........k', 'ko.......ok', '.oo.....oo.', '.oyooooyyo.', '.yyyyyyyyy.', '.ykgyyykgy.', '.yyyyyyyyy.', 'wyywwkwwyyw', '.wywwkwwyw.', '..wwkkkww..', '...wwwww...'],
  elefante: ['...sssss...', '.ssSSSSSss.', 'sSsSSSSSsSs', 'sSsSSSSSsSs', 'sSskSSSksSs', 'sSsSSSSSsSs', '.s.SSSSS.s.', '..wsSSSsw..', '..w.SSS.w..', '....SSs....', '...SSs.....'],
};
const FPAL = { o: '#7a4513', O: '#a8651f', y: '#e8b04a', Y: '#e8883a', w: '#fff6dc', k: '#241018', g: '#6fd04a', s: '#6a6480', S: '#a8a0b8' };
const medal = k => art(24, 24, 12, 22, p => {
  const bg = { leon: ['#5a0d1c', '#96202a', '#c93a34', '#dc5a40', '#f77a58'], tigre: ['#142250', '#1f3a7a', '#2f5cb0', '#4a84d8', '#8ab8f4'], cervino: ['#12301f', '#1f4c2c', '#2f7040', '#4a9a54', '#8ad06a'], elefante: ['#2a1a3c', '#46305e', '#644a84', '#8468a8', '#b09cd0'] }[k];
  p.group('#1c1016', q => q.ell(12, 12, 10, 10, GOLD));
  p.group('#7a4513', q => q.ell(12, 12, 7.6, 7.6, mat(bg)));
  p.group(null, q => q.stamp(FACES[k], FPAL, 12, 12.5));
});
const ICON = {
  barrel: art(40, 40, 20, 34, p => barrelArt(p, 20, 34)), crate: art(40, 40, 20, 34, p => crateArt(p, 20, 34)), jar: art(40, 40, 20, 34, p => jarArt(p, 20, 34)),
  bread: art(24, 20, 12, 16, p => { p.group('#1c1016', q => q.ell(12, 10, 9, 5.5, mat(FRUIT.bread))); p.group(null, q => { for (const x of [7, 11, 15]) q.bar(x, 8, .5, .85, 0, 4, ['#fff0c0']); }); }),
  wine: art(20, 28, 10, 24, p => { p.group('#1c1016', q => { q.cap(10, 18, 5.5, 10, 13, 4, mat(['#1f3a24', '#2f5a34', '#4b8048', '#78b060', '#d8f0b0'])); q.cap(10, 8, 1.8, 10, 5, 2, mat(['#1f3a24', '#2f5a34', '#4b8048', '#78b060', '#d8f0b0'])); q.cap(7, 18, 2.6, 13, 18, 2.6, OCHRE); q.dot(10, 2, '#c99a5e'); q.dot(10, 3, '#c99a5e'); }); }),
  roast: art(34, 26, 17, 20, p => { p.group('#1c1016', q => q.ell(17, 18, 14, 3.4, mat(['#525c78', '#8492ac', '#bcc9da', '#dfe8f2', '#ffffff']))); p.group('#1c1016', q => { q.ell(15, 12, 9, 7, mat(['#5c2410', '#8f4218', '#c06a28', '#e39a48', '#ffd890'])); q.cap(21, 10, 3.6, 27, 6, 2.2, mat(['#5c2410', '#8f4218', '#c06a28', '#e39a48', '#ffd890'])); q.cap(28, 5, 1.2, 30, 3, 1.5, CREAM); }); p.group(null, q => { for (const x of [6, 9, 25, 28]) q.dot(x, 17, '#6fa749'); }); }),
  coin: art(18, 18, 9, 16, p => { p.group('#1c1016', q => q.ell(9, 9, 6, 6, GOLD)); p.group(null, q => { for (const [i, j] of [[0, -3], [0, -2], [0, -1], [0, 0], [0, 1], [0, 2], [-2, -1], [2, -1], [-2, 0], [2, 0], [-1, 1], [1, 1]]) q.dot(9 + i, 9 + j, '#96591a'); }); }),
  flower: art(20, 26, 10, 24, p => { p.group('#1c1016', q => { q.bar(10, 23, 0, -1, 0, 12, ['#6fa749', '#285530']); q.ell(13, 18, 3, 1.6, GREEN); for (let a = 0; a < 6; a++) q.ell(10 + Math.cos(a * 1.047) * 4, 8 + Math.sin(a * 1.047) * 4, 2.6, 2.6, mat(['#8a2038', '#c23a58', '#ec6a86', '#ff9ab0', '#ffe0e8'])); q.ell(10, 8, 2, 2, GOLD); }); }),
  crown: art(26, 22, 13, 19, p => p.group('#1c1016', q => q.stamp(['..g.....g.....g..', '.gyg...gyg...gyg.', '..gg...gyg...gg..', '..gyg.ggygg.gyg..', '..gyyggyyyggyyg..', '..gyyyyyyyyyyyg..', '..grgygbgbgygrg..', '..ggggggggggggg..', '..ooooooooooooo..'], { g: '#d19128', y: '#ffe27a', o: '#7a4513', r: '#d8263c', b: '#3a7ad8' }, 13, 12))),
  turnip: art(20, 22, 10, 12, p => drawTurnip(p, 10, 12)),
};
for (const k in VIRTUES) ICON[k] = medal(k);
const SHADOW = [30, 44].map(w => art(w + 2, 14, (w + 2) / 2, 7, p => { for (let y = 0; y < 14; y++) for (let x = 0; x < w + 2; x++) { const d = ((x - w / 2 - .5) / (w / 2)) ** 2 + ((y - 7) / 5) ** 2; if (d < 1 && (d < .55 || (x + y) & 1)) p.set(x, y, C('#1a1020')); } }));
const HAND = art(34, 20, 17, 10, p => { // the manicule: how scribes said "look here"
  p.group('#2a1410', q => { q.cap(5, 11, 4, 10, 11, 4.5, BLUE); q.cap(11, 11, 4.6, 12, 11, 4.6, CREAM); q.ell(17, 11.5, 5.4, 5, SKIN); q.cap(18, 8, 2, 30, 8, 1.7, SKIN); q.cap(16, 6, 1.7, 21, 4, 1.4, SKIN); });
  p.group(null, q => { for (const y of [11, 13, 15]) q.bar(18, y, 1, 0, 0, 4, ['#a65e3e']); });
});
const GLOW = art(120, 120, 60, 60, p => { for (let y = 0; y < 120; y++) for (let x = 0; x < 120; x++) { const d = Math.hypot(x - 60, y - 60) / 60; if (d < 1 && 1 - d > bayer(x, y)) p.set(x, y, C('#3a1c08')); } });

/* ----------------------------------------------------------------- world */
function flame(x, y, s, seed) {
  for (let i = 0; i < 7; i++) {
    const t = ((S ? S.t : Game.t) * .05 + i / 7 + seed) % 1, w = (1 - t) * 4 * s, px = Math.round(x + Math.sin(t * 7 + seed * 9 + i) * 1.6 * s), py = Math.round(y - t * 15 * s);
    g.fillStyle = t < .3 ? '#fff3a8' : t < .55 ? '#ffc040' : t < .8 ? '#f0702c' : '#a8302c';
    g.fillRect(px - (w >> 1), py - (w >> 1), Math.max(1, w | 0), Math.max(1, w | 0));
  }
}
function drawStar(f, x, y) {
  const c = [['#ffffff', '#ffe27a', '#ff9a3a'], ['#ffffff', '#cfe6ff', '#86b4f0'], ['#ffffff', '#ffb09a', '#e0402c'], ['#ffffff', '#a8f0ff', '#58a0f0']][f.col], t = f.t / f.life, n = f.r > 15 ? 8 : 6;
  for (let i = 0; i < n; i++) {
    const a = f.a + i / n * 6.283, L = f.r * (i & 1 ? .6 : 1) * (.45 + t * .75), l0 = f.r * t * .8;
    for (let r = l0; r < L; r += .8) { const w = Math.max(1, (1 - r / L) * (1 - t) * 6 | 0); g.fillStyle = c[r < L * .4 ? 0 : r < L * .75 ? 1 : 2]; g.fillRect(Math.round(x + Math.cos(a) * r - w / 2), Math.round(y + Math.sin(a) * r - w / 2), w, w); }
  }
  if (t < .45) { const r = f.r * .42 * (1 - t); g.fillStyle = c[0]; g.fillRect(x - r | 0, y - r * .6 | 0, r * 2 | 0, r * 1.2 | 0); g.fillRect(x - r * .6 | 0, y - r | 0, r * 1.2 | 0, r * 2 | 0); }
}
function drawActor(a) {
  const x = a.x - S.cam + (a.shake > 0 && S.stop > 0 ? (S.t & 1 ? 2 : -2) : 0), y = a.y - a.z;
  if (a === S.p && a.inv > 0 && a.inv < 9000 && !['parry', 'special'].includes(a.state) && a.inv < 160 && (S.t >> 1) % 3 === 0 && a.state !== 'atk') return;
  if (a.dying && a.state === 'down' && a.t > 14 && (S.t >> 1) & 1) return;
  const s = frameSprite(a.a, a.fi), fl = (a.face < 0) !== !!s.flip;
  let au = null;
  if (a === S.p) { if (S.virtue && (S.virtueT > 150 || S.t & 8)) au = VIRTUES[S.virtue].c; if (a.rip > 0) au = S.t & 4 ? '#ffffff' : '#a8f0ff'; if (a.state === 'charge' && a.t >= 22) au = S.t & 4 ? '#fff3a8' : '#ff9a3a'; }
  else if (a.phase === 2) au = S.t & 8 ? '#e0304c' : '#8a1838';
  if (a.state === 'stagger') au = S.t & 4 ? '#a8f0ff' : null;
  if (au) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s.draw(g, x + i, y + j, fl, au);
  s.draw(g, x, y, fl, a.flash > 2 ? '#ffffff' : null);
  if (a.state === 'stagger') for (let i = 0; i < 3; i++) { const t = S.t * .12 + i * 2.1; g.fillStyle = '#ffe27a'; g.fillRect(Math.round(x + Math.cos(t) * 12) - 1, Math.round(y - 70 + Math.sin(t) * 3), 3, 1); g.fillRect(Math.round(x + Math.cos(t) * 12), Math.round(y - 71 + Math.sin(t) * 3), 1, 3); }
}
function drawWorld() {
  const sh = S.shake > 0 ? Math.round((S.t & 1 ? 1 : -1) * Math.min(4, S.shake * .6)) : 0;
  g.save(); g.translate(0, sh);
  if (sh) { g.fillStyle = '#000'; g.fillRect(0, -8, W, H + 16); }
  const cam = Math.round(S.cam);
  for (const l of S.bg.layers) {
    if (l.fg) continue; // drawn last, in front of the fighters
    if (l.par === 'drift') { const o = Math.floor(S.t * .06 + cam * .05) % l.w; g.drawImage(l.c, -o, 0); if (l.w - o < W) g.drawImage(l.c, l.w - o, 0); }
    else g.drawImage(l.c, -Math.round(S.cam * l.par), 0);
  }
  if (S.bg.forge) { const x = 1555 - cam; if (x > -80 && x < W + 80 && (S.t >> 2) % 3) { g.globalCompositeOperation = 'lighter'; GLOW.draw(g, x, 118); g.globalCompositeOperation = 'source-over'; } if (x > -20 && x < W + 20) flame(x, 121, 1.6, .3); }
  S.bg.torches.forEach((x, i) => { flame(x - cam + .5, 60, 1.7, i * .37); });

  const D = [];
  for (const a of S.acts) if (!a.gone) { SHADOW[a.d && a.d.heavy || a.state === 'down' ? 1 : 0].draw(g, a.x - S.cam, a.y); D.push([a.y, 0, a]); }
  for (const o of S.items) { SHADOW[0].draw(g, o.x - S.cam, o.y); D.push([o.y - .2, 1, o]); }
  for (const s of S.shots) { SHADOW[0].draw(g, s.x - S.cam, s.y); D.push([s.y, 2, s]); }
  for (const f of S.fx) if (f.k !== 'n') D.push([f.y + .5, 3, f]);
  D.sort((a, b) => a[0] - b[0]);
  for (const [, k, o] of D) {
    if (k === 0) drawActor(o);
    else if (k === 1) {
      const blink = o.item && o.life < 200 && (S.t >> 2) & 1; if (blink) continue;
      const bob = o.item && o.z === 0 && VIRTUES[o.k] || o.k === 'crown' ? Math.sin(S.t * .08) * 2 - 3 : 0;
      ICON[o.k].draw(g, o.x - S.cam + (o.box && o.t > 0 ? (S.t & 1 ? 1 : -1) : 0), o.y - o.z + bob);
      if (o.item && (S.t + (o.x | 0)) % 50 < 8) { g.fillStyle = '#ffffff'; const q = Math.round(o.x - S.cam + 5), r = Math.round(o.y - o.z - 14 + bob); g.fillRect(q - 2, r, 5, 1); g.fillRect(q, r - 2, 1, 5); }
    } else if (k === 2) ICON.turnip.draw(g, o.x - S.cam, o.y - o.z, (o.t >> 2) & 1);
    else {
      const x = Math.round(o.x - S.cam), y = Math.round(o.y - o.z);
      if (o.k === 'p') { g.fillStyle = o.c; g.fillRect(x, y, o.s, o.s); }
      else if (o.k === 'd') { const r = o.r * (1 - o.t / o.life * .5) | 0; g.fillStyle = o.t < o.life * .5 ? '#e8d9b4' : '#b8a284'; if (o.t < o.life * .7 || o.t & 1) { g.fillRect(x - r, y - (r >> 1), r * 2, r); g.fillRect(x - (r >> 1), y - r, r, r * 2); } }
      else if (o.k === 's') drawStar(o, x, y);
      else if (o.k === 'g') { const t = o.t / o.life, L = Math.round(Math.sin(t * Math.PI) * 13); g.fillStyle = o.red ? '#ff5040' : '#ffffff'; g.fillRect(x - L, y, L * 2 + 1, 1); g.fillRect(x, y - L, 1, L * 2 + 1); g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = o.red ? '#ffd0c0' : '#fff3a8'; g.fillRect(x - 1, y - 1, 3, 3); }
    }
  }
  for (const l of S.bg.layers) if (l.fg) g.drawImage(l.c, -Math.round(S.cam * l.par), 0);
  if (S.D.tint) { g.globalCompositeOperation = 'multiply'; g.fillStyle = S.D.tint; g.fillRect(0, -8, W, H + 16); g.globalCompositeOperation = 'source-over'; }
  if (S.bg.torches.length) { g.globalCompositeOperation = 'lighter'; for (const x of S.bg.torches) if (hash(S.t >> 2, x) > .12) GLOW.draw(g, x - cam, 56); g.globalCompositeOperation = 'source-over'; }
  for (const f of S.fx) if (f.k === 'n') text(g, f.s, f.x - S.cam, f.y - f.z, f.c, '#1a0f14', .5);
  g.restore();
  if (S.flash > 0 && S.flash & 1) { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, 0, W, H); }
}

/* ------------------------------------------------------------------- hud */
const helmIcon = art(24, 24, 0, 0, p => { p.rect(0, 0, 24, 24, '#1a0f14'); p.rect(1, 1, 22, 22, '#d19128'); p.rect(2, 2, 20, 20, '#5c3210'); p.rect(3, 3, 18, 18, '#27367a'); const R = STEEL.r; p.group('#170d1c', q => q.stamp(HEADS.bascinet, { 1: R[0], 2: R[1], 3: R[2], 4: R[3], 5: R[4], k: '#140d18', g: '#f5c842', m: R[1], n: R[2] }, 12, 13)); for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) if (i < 1 || j < 1 || i > 22 || j > 22) p.set(i, j, C('#1a0f14')); });
const helmGold = art(24, 24, 0, 0, p => { p.rect(0, 0, 24, 24, '#1a0f14'); p.rect(1, 1, 22, 22, '#b060d8'); p.rect(3, 3, 18, 18, '#4a0d1c'); const R = BLACKSTEEL.r; p.group('#08060d', q => q.stamp(HEADS.crowned, { 2: R[1], 3: R[2], 4: R[3], 5: R[4], k: '#ff5040', g: '#d19128', y: '#fff3a8', o: '#7a4513', r: '#d8263c', m: R[1], n: R[2] }, 12, 12)); });
function bar(x, y, w, v, lag, cols, right) {
  g.fillStyle = '#1a0f14'; g.fillRect(x - 2, y - 2, w + 4, 9); g.fillStyle = '#fff3d0'; g.fillRect(x - 1, y - 1, w + 2, 7); g.fillStyle = '#3a1420'; g.fillRect(x, y, w, 5);
  const p = (f, c, yy, h) => { const l = Math.round(w * clamp(f, 0, 1)); g.fillStyle = c; g.fillRect(right ? x + w - l : x, y + yy, l, h); };
  p(lag, '#e04030', 0, 5); p(v, cols[1], 0, 5); p(v, cols[0], 0, 2); p(v, cols[2], 4, 1);
}
function drawHud() {
  const p = S.p, YEL = ['#fff3a8', '#f5b83a', '#c8781e'];
  g.drawImage(helmIcon.c, 6, 6);
  text(g, 'GALEAZZO', 34, 5, ['#ffffff', '#ffe27a']); text(g, String(Run.score).padStart(7, '0'), 146, 5, '#ffffff', '#1a0f14', 1);
  bar(35, 16, 110, p.hp / p.max, S.hurtHud / p.max, p.hp < 30 && S.t & 8 ? ['#ffd0c0', '#ff6048', '#a82028'] : YEL);
  // meter of the segno
  g.fillStyle = '#1a0f14'; g.fillRect(34, 25, 82, 5); const m = Run.meter, on = m >= 50;
  g.fillStyle = on ? (S.t & 8 ? '#ffffff' : '#86d8ff') : '#4a70c0'; g.fillRect(35, 26, 80 * m / 100 | 0, 3); g.fillStyle = '#1a0f14'; g.fillRect(75, 25, 1, 5);
  for (let i = 0; i < Run.lives - 1; i++) { g.fillStyle = '#1a0f14'; g.fillRect(120 + i * 8, 24, 7, 7); g.fillStyle = '#d8263c'; g.fillRect(121 + i * 8, 25, 5, 5); g.fillStyle = '#ffe27a'; g.fillRect(123 + i * 8, 26, 1, 3); g.fillRect(122 + i * 8, 27, 3, 1); }
  if (S.virtue) { ICON[S.virtue].draw(g, 18, 53); g.fillStyle = '#1a0f14'; g.fillRect(31, 41, 42, 4); g.fillStyle = VIRTUES[S.virtue].c; g.fillRect(32, 42, 40 * S.virtueT / V_TIME, 2); }

  const e = S.boss && !S.ending && S.boss.state !== 'wait' ? S.boss : S.targetT > 0 ? S.target : null;
  if (e && e.d) {
    const boss = e.d.boss, w = boss ? 130 : e.d.heavy ? 110 : 70, x = W - 8 - w - (boss ? 28 : 0);
    if (boss) g.drawImage(helmGold.c, W - 30, 6);
    text(g, e.name, x + w, 5, boss ? ['#ffffff', '#f4a8ff'] : '#ffffff', '#1a0f14', 1);
    bar(x, 16, w, e.hp / e.max, e.shown / e.max, boss ? ['#ffd0ff', '#c060d8', '#70308a'] : ['#ffc8a0', '#f0702c', '#a83c1c'], true);
  }
  if (S.comboT > 0 && S.combo > 1) { const pop = S.comboT > 84 ? 1 : 0; text(g, String(S.combo), W - 44, 38 - pop, ['#ffffff', '#ff9a3a'], '#1a0f14', 1, 2); text(g, 'COLPI', W - 40, 45, '#ffe27a'); }
  if (S.moveT > 0) { const k = clamp((70 - S.moveT) / 5, 0, 1); text(g, S.move, 10 - (1 - k) * 60, H - 14, S.moveC); }
  if (S.callT > 0) { // the enemy's guard, on a ribbon
    const s = S.call, w = textW(s) + 20, x = W / 2 - w / 2 | 0, k = S.callRed; if (!(k && S.t & 4)) { g.fillStyle = '#1a0f14'; g.fillRect(x - 1, 51, w + 2, 15); g.fillStyle = k ? '#a82028' : '#582a6e'; g.fillRect(x, 52, w, 13); g.fillStyle = k ? '#ff9a7a' : '#d19128'; g.fillRect(x, 52, w, 1); g.fillRect(x, 64, w, 1); }
    text(g, s, W / 2, 55, '#ffffff', '#1a0f14', .5);
  }
  if (S.go > 0 && S.go % 40 > 12) { HAND.draw(g, W - 28 + (S.go % 40 > 26 ? 3 : 0), 92); text(g, 'AVANTI!', W - 28, 104, ['#ffffff', '#ffe27a'], '#1a0f14', .5); }
  if (S.banner > 0 && !S.cut) {
    const k = clamp((150 - S.banner) / 14, 0, 1) * clamp(S.banner / 14, 0, 1), y = 88, hh = Math.round(18 * k);
    g.fillStyle = '#1a0f14'; g.fillRect(0, y + 18 - hh, W, hh * 2); g.fillStyle = '#d19128'; g.fillRect(0, y + 18 - hh, W, 1); g.fillRect(0, y + 17 + hh, W, 1);
    if (k > .9) { text(g, S.D.part, W / 2, y + 5, '#e8b04a', null, .5); text(g, S.D.name, W / 2, y + 15, ['#ffffff', '#ffe27a'], '#7a1c1c', .5, 2); }
  }
  if (S.vBan > 0 && S.virtue) { const v = VIRTUES[S.virtue]; text(g, v.n, W / 2, 74, ['#ffffff', v.c], '#1a0f14', .5); text(g, v.d, W / 2, 85, '#ffffff', '#1a0f14', .5); }
  if (S.clear > 70) { text(g, 'VITTORIA', W / 2, 78, ['#ffffff', '#ffe27a'], '#7a1c1c', .5, 2); if (S.clear > 110) text(g, 'BEST CHAIN ' + Run.maxCombo + '   PARRIES ' + Run.parries, W / 2, 102, '#ffffff', '#1a0f14', .5); }
  if (S.cut && S.cut.lines[S.cut.i]) {
    const [who, line] = S.cut.lines[S.cut.i], L = wrap(line, 292), y = 38;
    g.fillStyle = '#1a0f14'; g.fillRect(12, y, W - 24, 46); g.fillStyle = '#d19128'; g.fillRect(13, y + 1, W - 26, 44); g.fillStyle = '#5c3210'; g.fillRect(14, y + 2, W - 28, 42); g.fillStyle = '#f0dfb8'; g.fillRect(15, y + 3, W - 30, 40);
    g.drawImage((who === 'GALEAZZO' ? helmIcon : helmGold).c, 21, y + 11);
    text(g, who, 53, y + 7, '#a8242c', null);
    let n = S.cut.t * 1.4 | 0; L.forEach((s, i) => { const c = s.slice(0, Math.max(0, n)); n -= s.length; if (c) text(g, c, 53, y + 18 + i * 10, '#3a2014', null); });
    if (S.t & 16) text(g, '+', W - 26, y + 34, '#a8242c', null);
  }
}

/* ------------------------------------------------------------ manuscript */
function parchment(p, x0 = 0, x1 = W) {
  const c = ['#b9935c', '#cfae78', '#e2c898', '#eedbb2', '#f5e8c8'].map(C);
  for (let y = 0; y < H; y++) for (let x = x0; x < x1; x++) {
    const n = vnoise(x * .03, y * .035, 5) * .6 + vnoise(x * .17, y * .17, 6) * .25 + hash(x, y, 7) * .1, e = Math.min(x - x0, x1 - 1 - x, y, H - 1 - y);
    let v = n * 1.5 + 2.2; if (e < 16) v -= (16 - e) / 9;
    p.set(x, y, c[clamp(Math.floor(v + (bayer(x, y) - .5) * .5), 0, 4)]);
  }
}
/** vine-scroll border with leaves and gold buds */
function vineBorder(p, x, y0, y1, dir = 1) {
  for (let y = y0; y < y1; y++) { const s = Math.sin(y * .11) * 4; p.set(x + s, y, C('#5b3218')); p.set(x + s + 1, y, C('#8a5a30')); }
  for (let y = y0 + 6, i = 0; y < y1 - 5; y += 14, i++) {
    const side = i & 1 ? 1 : -1, cx = x + Math.sin(y * .11) * 4 + side * 6, m = [RED, BLUE, GREEN][i % 3];
    p.group('#5b3218', q => { q.ell(cx, y, 4, 3, m); q.ell(cx + side * 3, y - 3, 2.6, 2.6, m); }); p.group('#7a4513', q => q.ell(cx - side * 2, y + 6, 1.8, 1.8, GOLD));
  }
}
function segnoSword(p, cx, cy, a, r0, r1) {
  const dx = Math.cos(a), dy = Math.sin(a);
  p.group('#5b3218', q => q.bar(cx, cy, dx, dy, r0, r1 - 13, ['#fbf4dc', '#d8ccac'], 6));
}
function beast(p, k, x, y) { // the four virtues, in coloured ink
  const f = { leon: OCHRE, tigre: mat(['#7a3410', '#b0561c', '#e08a34', '#f4b05a', '#ffd89a']), cervino: mat(['#6a5030', '#96764a', '#c4a26a', '#e0c890', '#f6e8c0']), elefante: GREY }[k], O = '#4a2814';
  const leg = (q, a, b, r, bend = 0) => { q.cap(a, y + 4, r + .6, a + bend, y + 9, r, f); q.cap(a + bend, y + 9, r, b, y + 14, r * .9, f); q.ell(b + 1, y + 14.5, r + 1, 1.6, f); };
  if (k === 'elefante') {
    p.group(O, q => { leg(q, x - 8, x - 8, 2.8); leg(q, x + 6, x + 6, 2.8); });
    p.group(O, q => { q.ell(x - 1, y, 14, 9, f); leg(q, x - 11, x - 11, 3); leg(q, x + 3, x + 3, 3); });
    p.group(O, q => { q.cap(x + 18, y, 3, x + 23, y + 8, 2, f); q.cap(x + 23, y + 8, 2, x + 27, y + 9, 1.4, f); q.ell(x + 15, y - 3, 7, 7, f); });
    p.group(O, q => q.ell(x + 11, y - 1, 4, 6, f)); p.group(O, q => q.cap(x + 18, y + 3, 1.3, x + 23, y + 2, .8, CREAM)); p.set(x + 18, y - 5, C(O));
    p.group(O, q => { for (let j = 0; j < 15; j++) for (let i = 0; i < 15; i++) if (j > 3 || i % 5 < 3) q._p(x - 9 + i, y - 23 + j, C(j > 6 && j < 11 && i > 5 && i < 9 ? O : j % 4 === 3 || (i + (j >> 2) * 3) % 6 === 0 ? '#a65e3e' : '#d88a62')); });
    return;
  }
  const slim = k === 'cervino' ? .82 : 1, bl = 12 * slim;
  p.group(O, q => { leg(q, x - bl + 4, x - bl + 2, 1.8, -1.5); leg(q, x + bl - 1, x + bl + 4, 1.7, 2); });
  p.group(O, q => { q.cap(x - bl + 2, y + 1, 5.4 * slim, x + bl - 2, y - 1, 5.8 * slim, f); leg(q, x - bl, x - bl - 3, 2.1, -2.5); leg(q, x + bl - 3, x + bl - 3, 1.9, .5);
    if (k === 'cervino') q.cap(x - bl - 3, y - 2, 1.8, x - bl - 6, y - 5, 1.4, f); else { q.cap(x - bl - 4, y - 1, 1.3, x - bl - 9, y - 7, 1.2, f); q.cap(x - bl - 9, y - 7, 1.2, x - bl - 6, y - 13, 1.2, f); if (k === 'leon') q.ell(x - bl - 6, y - 14, 2.6, 2.6, LEATHER); } });
  const hx = x + bl + 4, hy = y - 8;
  if (k === 'leon') p.group(O, q => { for (let a = 0; a < 9; a++) q.ell(hx - 1.5 + Math.cos(a * .7) * 5, hy + 1 + Math.sin(a * .7) * 5.5, 3.4, 3.4, mat(['#4a2210', '#7a3a18', '#a85a22', '#c87a30', '#e8a050'])); });
  p.group(O, q => { q.ell(hx, hy, 4.8, 4.4, f); q.cap(hx + 2, hy + 1.5, 2.6, hx + 5, hy + 2, 2, f); if (k !== 'leon') { q.cap(hx - 3, hy - 3, 1.4, hx - 4, hy - 7, .8, f); q.cap(hx + 1, hy - 4, 1.4, hx + 1, hy - 7, .8, f); } });
  p.set(hx + 2, hy - 1, C(O)); p.set(hx + 6, hy + 1, C(O)); p.set(hx + 7, hy + 1, C(O));
  if (k === 'tigre') for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) p.tint(x - bl + 1 + i * 3.4 + (j >> 1), y - 5 + j, '#4a1a0c', .8);
  if (k === 'cervino') { for (let i = 0; i < 13; i++) p.tint(x - bl + hash(i, 1) * bl * 2, y - 3 + hash(i, 2) * 7, '#5a3410', .7); p.set(hx - 4, hy - 9, C(O)); p.set(hx + 1, hy - 9, C(O)); }
}
const _pages = {};
function inkFig(p, who, pose, x, y, flip) {
  const s = bakePose(who, P(Object.assign({}, pose, { thrust: 0 }))), c = s.c.getContext('2d').getImageData(0, 0, s.w, s.h), d = new Uint32Array(c.data.buffer);
  for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const v = d[j * s.w + i]; if (v) p.set(flip ? x - s.x - i - 1 : x + s.x + i, y + s.y + j, v); }
}
CAST.segno = { coat: INKW, hose: INKW, hat: null, hair: ['#b98a4a', '#d8b06c'], wpn: 'none', scale: 1.12, out: '#5b3218', ink: 1, crown: 1 };

function initial(p, ch, x, y) { // illuminated capital
  p.rect(x, y, 26, 26, '#5b3218'); p.rect(x + 1, y + 1, 24, 24, '#f5c842'); p.rect(x + 3, y + 3, 20, 20, '#27367a');
  for (let j = 3; j < 23; j++) for (let i = 3; i < 23; i++) if ((i + j) % 6 === 0 || (i - j + 60) % 6 === 0) p.set(x + i, y + j, C('#3a55ac'));
  const f = FONT[ch], k = 2.4; p.group('#5c3210', q => { for (let j = 0; j < 17; j++) for (let i = 0; i < 12; i++) if (f.g[Math.floor(j / k)] & (16 >> Math.floor(i / k))) q._p(x + 7 + i, y + 5 + j, C(j < 8 ? '#fff3a8' : '#f5c842')); });
}
const PAGES = [
  { head: 'PROLOGO', cap: 'F', text: 'riuli, 1409. Master Fiore dei Liberi has set down forty years of fighting in one book: Fior di Battaglia, the Flower of Battle. / / A false master has stolen it. He calls himself Il Contrario, wears a crown he did not earn, and has paid the villagers to keep you from him. / / You are Galeazzo, Fiore\'s scholar. The gold garter at your knee says so. Go and take the book back.', figs: [['inkmaster', K0, 262, 116, 0], ['inkscholar', P({ hip: [-4, 13], lean: 20, head: 8, fN: [-16, 0, 40], fF: [9, 0], h: [12, 10], a: 85 }), 330, 116, 1], ['inkplayer', DONNA, 262, 204, 0], ['inkplayer', LUNGE, 338, 204, 1]] },
  { stage: 0, head: 'COLPO DI VILLANO', cap: 'W', text: 'ait for the peasant to swing. Raise your GUARD just as his blow falls and his staff will slide off your sword. / / This is the Remedy. Now STRIKE at once and you pay him with the Peasant\'s Blow. Or go HEAVY and exchange the thrust. / / Hold GUARD too early and you only stop the blow.', keys: [['STRIKE', 'J or Z'], ['HEAVY', 'K or X'], ['GUARD', 'L or C'], ['JUMP', 'SPACE'], ['MOVE', 'ARROWS, twice to run']], figs: [['inkscholar', KNIGHT.parry.s[0][0], 262, 96, 0], ['inkvillano', VANIM.club.wind.s[0][0], 318, 96, 1], ['inkscholar', KNIGHT.colpo.s[1][0], 258, 200, 0], ['inkvillano', VANIM.club.gut.s[0][0], 326, 200, 1]] },
  { stage: 1, head: 'ABRAZARE', cap: 'B', text: 'efore the sword comes wrestling. Walk into a villager to take the Grip. STRIKE gives him the pommel. HEAVY throws him, and thrown men knock down others. / / When they surround you, call the Whole Turn: press I or V when the blue meter is half full. / / The smith of this town does not flinch. Let him swing, then answer.', keys: [['WHOLE TURN', 'I or V']], figs: [['inkvillano', VANIM.club.held.s[0][0], 306, 95, 1], ['inkscholar', KNIGHT.grab.s[0][0], 274, 96, 0], ['inkvillano', VANIM.club.air.s[0][0], 316, 184, 1], ['inkmaster', KNIGHT.throw.s[0][0], 270, 200, 0]] },
  { stage: 2, head: 'POSTA DI DONNA', cap: 'H', text: 'old HEAVY to stand in the Lady\'s Guard, sword on the shoulder. When it gleams, let go: the blow breaks every cover. / / Four beasts carry the virtues of a fighter. Break jars and barrels to find them. / / The Lynx sees, the Tiger is quick, the Lion dares, and the Elephant never falls.', figs: [['inkmaster', DONNA, 262, 100, 0]], beasts: 1 },
  { stage: 3, head: 'IL CONTRARIO', cap: 'C', text: 'rown and garter both: the Counter-master undoes the Remedy. Cuts to his front will ring on steel. / / Read his guards. DONNA cuts down, FINESTRA thrusts from afar, CINGHIARO rises from below. All three can be parried, and then he is yours. / / But when CODA LONGA gleams red, no cover will hold. Get away.', figs: [['inkcontra', DONNA, 262, 100, 0], ['inkcontra', KNIGHT.finestra.s[0][0], 330, 100, 1], ['inkcontra', KNIGHT.cinghiaro.s[0][0], 262, 200, 0], ['inkcontra', KNIGHT.codalonga.s[0][0], 324, 200, 1]] },
  { end: 1, head: 'FINIS', cap: 'T', text: 'he false master kneels, and the crown goes to the one who earned it. / / That night Galeazzo carries the book home through the vineyards. The villagers, richer by a florin each, wave from the walls. / / Master Fiore turns the pages, finds them all, and says only: again tomorrow, at dawn.', figs: [['inkmasterG', KNIGHT.victory.s[1][0], 268, 118, 0], ['inkmaster', K0, 334, 118, 1]] },
];
CAST.inkcontra = Object.assign({}, CAST.inkmaster, { garter: 1, hair: ['#3a2014', '#5b3218'] });
CAST.inkmasterG = Object.assign({}, CAST.inkscholar, { crown: 1 });

function buildPage(i) {
  if (_pages[i]) return _pages[i];
  const d = PAGES[i], p = new Pix(W, H); parchment(p);
  vineBorder(p, 15, 10, H - 10); vineBorder(p, W - 15, 10, H - 10);
  for (let y = 12; y < H - 12; y++) if (y % 3) p.set(221, y, C('#cfae78'));
  initial(p, d.cap, 30, 34);
  // ground tufts under each figure, as in the manuscripts
  for (const [who, pose, x, y, fl] of d.figs) { for (let k = -20; k < 24; k++) if (hash(k, x) > .3) p.set(x + k * (fl ? -1 : 1), y + (hash(k, y) * 2 | 0), C('#b9935c')); inkFig(p, who, pose, x, y, fl); }
  if (d.beasts) { beast(p, 'cervino', 316, 62); beast(p, 'tigre', 316, 104); beast(p, 'leon', 260, 160); beast(p, 'elefante', 316, 164); }
  return _pages[i] = p.toCanvas();
}
function drawPage(i, t) {
  const d = PAGES[i]; g.drawImage(buildPage(i), 0, 0);
  text(g, d.head, 30, 18, '#a8242c', null);
  // text wraps round the capital
  let y = 36, line = 0, n = t * 1.6 | 0, x, w;
  const put = s => { x = line < 3 ? 62 : 30; const c = s.slice(0, Math.max(0, n)); n -= s.length; if (c) text(g, c, x, y, '#3a2014', null); y += 10; line++; };
  let cur = '';
  for (const word of d.text.split(' ')) {
    if (word === '/') { if (cur) put(cur); else if (line >= 3) y += 3; cur = ''; continue; }
    w = line < 3 ? 152 : 184; const nx = cur ? cur + ' ' + word : word;
    if (textW(nx) > w) { put(cur); cur = word; } else cur = nx;
  }
  put(cur);
  const all = n > 0;
  if (d.keys && all) { y = Math.max(y + 4, H - 20 - d.keys.length * 9); for (const [a, b] of d.keys) { text(g, a, 30, y, '#a8242c', null); text(g, b, d.keys.length > 1 ? 76 : 96, y, '#27367a', null); y += 9; } }
  if (d.end && all) {
    const mins = Run.time / 3600 | 0, sec = String((Run.time / 60 | 0) % 60).padStart(2, '0');
    const r = Run.cont === 0 && Run.parries >= 15 ? 'MAGISTRO' : Run.cont === 0 ? 'MAESTRO' : Run.cont < 3 ? 'ZUGADORE' : 'SCOLARO';
    [['SCORE', String(Run.score)], ['TIME', mins + ':' + sec], ['PARRIES', String(Run.parries)], ['BEST CHAIN', String(Run.maxCombo)], ['RANK', r]].forEach(([a, b], k) => { text(g, a, 234, 136 + k * 12, '#a8242c', null); text(g, b, 344, 136 + k * 12, '#27367a', null, 1); });
  }
  if (all && Game.t & 32) text(g, 'ENTER', 344, H - 18, '#a8242c', null, 1);
  return all;
}

/* ----------------------------------------------------------------- title */
let _title;
function buildTitle() {
  if (_title) return _title;
  const p = new Pix(W, H); p.rect(0, 0, W, H, '#24100e');
  parchment(p, 6, 192); parchment(p, 192, 378);
  for (let y = 0; y < H; y++) { if (y < 5 || y > H - 6) for (let x = 0; x < W; x++) p.set(x, y, C(hash(x >> 2, y, 1) > .7 ? '#4a1c16' : '#36140f')); for (let k = 0; k < 22; k++) if (bayer(k, y) > k / 22) { p.tint(192 + k, y, '#5b3218', .55); if (k < 12) p.tint(191 - k, y, '#5b3218', .5); } }
  vineBorder(p, 18, 14, H - 14); vineBorder(p, 366, 14, H - 14);
  // logo
  const row = (s, x, y, k, nib) => p.group('#4a0d14', q => penText(q, s, x, y, k, nib, (px, py) => { const v = (py - y) / (10 * k) + (bayer(px, py) - .5) * .25; return C(v < .05 ? '#f77a58' : v < .5 ? '#dc4038' : v < .95 ? '#b32430' : '#7d1524'); }));
  row('Fior di', 108 - penWidth('Fior di', 2.5) / 2, 38, 2.5, 6.6); row('Battaglia', 108 - penWidth('Battaglia', 2.35) / 2, 82, 2.35, 6.2);
  // the segno: a crowned master, seven swords and the four virtues
  const cx = 284, cy = 106;
  for (let a = 0; a < 200; a++) { const t = a / 200 * 6.283; p.set(cx + Math.cos(t) * 52, cy + Math.sin(t) * 52, C(a & 1 ? '#a8242c' : '#cf8a5a')); }
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i + .5) * 6.283 / 7, dx = Math.cos(a), dy = Math.sin(a); p.group('#5b3218', q => { q.bar(cx, cy, -dx * -1, dy, 19, 56, ['#ffffff', '#d8ccac', '#b9a57c']); }); p.group('#5b3218', q => { q.bar(cx, cy, dx, dy, 58, 65, ['#8a4a34', '#4f2422']); q.cap(cx + dx * 57 - dy * 5, cy + dy * 57 + dx * 5, 1.1, cx + dx * 57 + dy * 5, cy + dy * 57 - dx * 5, 1.1, GOLD); q.ell(cx + dx * 67, cy + dy * 67, 2, 2, GOLD); }); }
  inkFig(p, 'segno', { hip: [0, 31], lean: 0, fN: [-6, 0], fF: [6, 0], h: [-6, 20], a: 0, h2: [10, 20] }, cx - 1, cy + 37, false);
  beast(p, 'cervino', cx - 4, 27); beast(p, 'elefante', cx - 6, 199); beast(p, 'leon', 232, 176); beast(p, 'tigre', 330, 176);
  return _title = p.toCanvas();
}
function drawTitle(t) {
  g.drawImage(buildTitle(), 0, 0);
  text(g, 'The Flower of Battle', 108, 118, '#5b3218', null, .5);
  text(g, 'after Fiore dei Liberi, 1409', 108, 130, '#8a5a30', null, .5);
  if (t % 64 < 44) text(g, 'PRESS ENTER', 108, 156, ['#dc4038', '#a8242c'], null, .5);
  text(g, 'BEST ' + String(Run.best).padStart(7, '0'), 108, 176, '#27367a', null, .5);
  text(g, 'M sound  T scanlines', 108, 194, '#8a5a30', null, .5);
}
const MOVELIST = [['STRIKE x4', 'Fendente, Sottano, Mezzano, Punta'], ['HEAVY', 'Posta longa, a long thrust'], ['HOLD HEAVY', 'Posta di donna, breaks guards'], ['GUARD in time', 'Remedio, stuns the attacker'], ['then STRIKE', 'Colpo di villano'], ['then HEAVY', 'Scambiar di punta'], ['Walk into foe', 'Presa: STRIKE pommel, HEAVY throw'], ['Run + STRIKE', 'Passata'], ['Jump + STRIKE', 'Fendente volante'], ['I or V', 'Tutta volta, costs half the meter']];
function drawPause() {
  g.fillStyle = 'rgba(20,10,16,.82)'; g.fillRect(0, 0, W, H);
  text(g, 'PAUSA', W / 2, 18, ['#ffffff', '#ffe27a'], '#7a1c1c', .5, 2);
  MOVELIST.forEach(([a, b], i) => { text(g, a, 142, 48 + i * 14, '#ffe27a', '#1a0f14', 1); text(g, b, 154, 48 + i * 14, '#ffffff', '#1a0f14'); });
  text(g, 'STRIKE J/Z    HEAVY K/X    GUARD L/C    JUMP SPACE', W / 2, 198, '#a8f0ff', '#1a0f14', .5);
}

/* ------------------------------------------------------------------ flow */
const Game = {
  level: 0, // for testing: ?level=1 to 4 in the address skips to that stage
  state: 'title', arg: 0, t: 0, fade: 16, next: null, paused: false,
  go(s, arg) { if (this.next) return; this.next = [s, arg]; this.fade = 0; },
  enter(s, arg) {
    this.state = s; this.arg = arg; this.t = 0; this.paused = false; AudioSys.duck(false); Input.clear();
    if (s === 'title') { S = null; AudioSys.play('title'); }
    else if (s === 'page') { S = null; AudioSys.play('page'); sfx('page'); }
    else if (s === 'play') startStage(arg);
    else if (s === 'continue') { this.count = 9; AudioSys.play(null); sfx('over'); }
    else if (s === 'end') { S = null; AudioSys.play('page'); }
  },
  newRun() { Object.assign(Run, { score: 0, lives: 3, cont: 0, stage: 0, meter: 50, hp: 120, parries: 0, maxCombo: 0, time: 0, crowned: false }); },
  step() {
    if (this.next) { if (++this.fade >= 16) { const [s, a] = this.next; this.next = null; this.enter(s, a); this.fade = -16; } return; }
    if (this.fade < 0) this.fade++;
    this.t++;
    const ok = () => Input.hit('start') || Input.hit('atk') || Input.hit('jump');
    if (this.state === 'title') { if (ok()) { this.newRun(); sfx('start'); if (this.level) this.go('play', this.level - 1); else this.go('page', 0); } }
    else if (this.state === 'page') { if (ok()) { if (!this.full) this.t = 9999; else { const d = PAGES[this.arg]; sfx('page'); if (d.stage == null) this.go('page', 1); else this.go('play', d.stage); } } }
    else if (this.state === 'play') {
      if (Input.hit('pause') || (!S.cut && Input.hit('start'))) { this.paused = !this.paused; sfx('select'); AudioSys.duck(this.paused); }
      if (!this.paused) stepWorld();
    } else if (this.state === 'continue') {
      if (this.t % 70 === 0) { this.count--; sfx('select'); if (this.count < 0) this.go('title'); }
      if (Input.hit('start')) { Run.lives = 3; Run.cont++; Run.score = 0; this.state = 'play'; respawn(); AudioSys.play(S.D.boss || S.D.waves[S.wave] && S.D.waves[S.wave].song ? 'boss' : S.D.song); }
    } else if (this.state === 'end') { if (this.full && this.t > 60 && ok()) this.go('title'); else if (!this.full && ok()) this.t = 9999; }
    if (!(this.state === 'play' && S && S.stop > 0)) Input.tick(); // presses made during a hit-stop still count
  },
  draw() {
    this.full = false;
    if (this.state === 'title') drawTitle(this.t);
    else if (this.state === 'page') this.full = drawPage(this.arg, this.t);
    else if (this.state === 'end') this.full = drawPage(5, this.t);
    else {
      drawWorld(); drawHud();
      if (this.paused) drawPause();
      if (this.state === 'continue') { g.fillStyle = 'rgba(20,10,16,.72)'; g.fillRect(0, 0, W, H); text(g, 'CONTINUA?', W / 2, 78, ['#ffffff', '#ffe27a'], '#7a1c1c', .5, 2); text(g, String(Math.max(0, this.count)), W / 2, 104, ['#ffffff', '#ff9a3a'], '#7a1c1c', .5, 3); text(g, 'PRESS ENTER', W / 2, 140, '#ffffff', '#1a0f14', .5); }
    }
    const f = Math.abs(this.fade); // mosaic-style wipe: columns closing like shutters
    if ((this.next || this.fade < 0) && f > 0) { g.fillStyle = '#120a10'; const k = Math.min(16, f); for (let x = 0; x < W; x += 16) g.fillRect(x, 0, k, H); }
  },
};
