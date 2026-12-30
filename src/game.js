'use strict';
/* Combat, enemies and stage flow. Fixed 60 Hz step.
   World axes: x along the street, y into the screen, z height. */

/* ----------------------------------------------------------------- input */
const Input = {
  held: {}, buf: {}, any: 0,
  map: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    KeyJ: 'atk', KeyZ: 'atk', KeyK: 'heavy', KeyX: 'heavy', KeyL: 'guard', KeyC: 'guard', Space: 'jump', KeyI: 'virtue', KeyV: 'virtue', Enter: 'start', KeyP: 'pause', Escape: 'pause' },
  down(a) { if (!this.held[a]) { this.held[a] = true; this.buf[a] = 10; this.any = 6; if (a === 'left' || a === 'right') { const n = performance.now(); if (this.tapDir === a && n - this.tapT < 260) this.dash = 8; this.tapDir = a; this.tapT = n; } } },
  up(a) { this.held[a] = false; },
  hit(a) { if (this.buf[a] > 0) { this.buf[a] = 0; return true; } return false; },
  tick() { for (const k in this.buf) if (this.buf[k] > 0) this.buf[k]--; if (this.any) this.any--; if (this.dash) this.dash--; },
  clear() { this.buf = {}; this.any = 0; this.dash = 0; },
};

/* ----------------------------------------------------------------- moves */
// r = reach in front, d = depth tolerance, up = launch speed, brk = opens a guard
const MOVES = {
  fendente: { anim: 'fendente', name: 'FENDENTE', dmg: 8, r: [-6, 54], kb: 1.5, next: 'sottano', sw: 'swish' },
  sottano: { anim: 'sottano', name: 'SOTTANO', dmg: 8, r: [-6, 54], kb: 1.5, next: 'mezzano', sw: 'swish' },
  mezzano: { anim: 'mezzano', name: 'MEZZANO', dmg: 10, r: [-14, 58], d: 15, kb: 1.8, next: 'punta', sw: 'swish' },
  punta: { anim: 'punta', name: 'PUNTA', dmg: 14, r: [0, 66], kd: 1, kb: 3.6, up: 3, step: 2.2, sw: 'heavy' },
  affondo: { anim: 'punta', name: 'POSTA LONGA', dmg: 13, r: [0, 68], d: 9, kb: 3.2, step: 2.6, sw: 'heavy' },
  donna: { anim: 'colpo', name: 'POSTA DI DONNA', dmg: 30, r: [-8, 62], d: 15, kd: 1, kb: 3.4, up: 4, brk: 1, step: 2, sw: 'heavy', big: 1 },
  villano: { anim: 'colpo', name: 'COLPO DI VILLANO', dmg: 38, r: [-10, 66], d: 16, kd: 1, kb: 3.2, up: 4.6, brk: 1, step: 1, sw: 'heavy', big: 1 },
  scambiar: { anim: 'passata', name: 'SCAMBIAR DI PUNTA', dmg: 32, r: [0, 74], d: 12, kd: 1, kb: 5, up: 3, brk: 1, step: 3, sw: 'heavy', big: 1 },
  passata: { anim: 'passata', name: 'PASSATA', dmg: 16, r: [-4, 66], kd: 1, kb: 4.4, up: 3, step: 3.4, sw: 'heavy' },
  jumpatk: { anim: 'jumpatk', name: 'FENDENTE VOLANTE', dmg: 14, r: [-8, 54], d: 14, kd: 1, kb: 2.8, up: 2.6, sw: 'swish' },
  pommel: { anim: 'pommel', name: 'POMO', dmg: 9, r: [0, 34], kb: 0, hold: 1, sw: null },
  volta: { anim: 'volta', name: 'TUTTA VOLTA', dmg: 9, r: [-72, 72], d: 30, kd: 1, kb: 3.4, up: 4, brk: 1, sw: 'swish', both: 1, big: 1 },
};
const ENEMY = {
  bastone: { n: 'BEPI', who: 'bastone', hp: 36, spd: .78, reach: 40, wind: 30, pts: 200, atk: { dmg: 8, r: [-4, 44], kb: 2, step: 1.6 } },
  bastone2: { n: 'TONI', who: 'bastone2', hp: 44, spd: .92, reach: 40, wind: 26, pts: 250, atk: { dmg: 9, r: [-4, 44], kb: 2, step: 1.8 } },
  forcone: { n: 'NANE', who: 'forcone', hp: 40, spd: .72, reach: 66, wind: 32, pts: 300, atk: { dmg: 10, r: [6, 70], d: 8, kb: 2.6, step: 2.2 } },
  forcone2: { n: 'ZUAN', who: 'forcone2', hp: 52, spd: .84, reach: 68, wind: 27, pts: 350, atk: { dmg: 11, r: [6, 72], d: 8, kb: 2.8, step: 2.6 } },
  daga: { n: 'GATTO', who: 'daga', hp: 32, spd: 1.25, reach: 62, wind: 20, pts: 350, flee: 1, atk: { dmg: 9, r: [-4, 34], kb: 1.6, step: 4.6 } },
  correggiato: { n: 'BRUNO', who: 'correggiato', hp: 84, spd: .62, reach: 56, wind: 38, pts: 500, poise: 1, atk: { dmg: 15, r: [-6, 62], d: 13, kb: 3.6, kd: 1, up: 3, step: 1.4 } },
  ortolano: { n: 'PIERO', who: 'ortolano', hp: 30, spd: .85, reach: 150, wind: 28, pts: 300, throws: 1, atk: { dmg: 0, r: [0, 0] } },
  fabbro: { n: 'ORSO IL FABBRO', who: 'fabbro', hp: 260, spd: .66, reach: 58, wind: 44, pts: 3000, poise: 2, heavy: 1, atk: { dmg: 22, r: [-8, 66], d: 16, kb: 4.4, kd: 1, up: 4, step: 1.8, slam: 1 } },
  contrario: { n: 'IL CONTRARIO', who: 'contrario', hp: 450, spd: 1.05, reach: 60, wind: 36, pts: 10000, boss: 1, heavy: 1, atk: {} },
};
const GUARDS = { // the counter-master's plays, each announced by its guard
  donna: { stance: 'donna', wind: 40, anim: 'bossfend', label: 'POSTA DI DONNA', near: 70, atk: { dmg: 20, r: [-8, 68], d: 14, kb: 4, kd: 1, up: 3.4, step: 2.6, big: 1 } },
  finestra: { stance: 'finestra', wind: 36, anim: 'bosspunta', label: 'POSTA DI FINESTRA', near: 170, atk: { dmg: 17, r: [0, 74], d: 10, kb: 4.6, kd: 1, up: 3, step: 6.4 } },
  cinghiaro: { stance: 'cinghiaro', wind: 26, anim: 'bosssott', label: 'DENTE DI CINGHIARO', near: 62, atk: { dmg: 15, r: [-8, 62], d: 13, kb: 2.4, kd: 1, up: 5.4, step: 2.4, tall: 1 } },
  codalonga: { stance: 'codalonga', wind: 50, anim: 'bossvolta', label: 'CODA LONGA', near: 90, atk: { dmg: 21, r: [-70, 70], d: 20, kb: 4.4, kd: 1, up: 4, unblock: 1, both: 1, spin: 1.7 } },
};
const STAGES = [
  { name: 'LA VIGNA', part: 'PARTE PRIMA', song: 'vigna', tint: null,
    waves: [
      { x: 40, g: [['bastone', 'bastone']] },
      { x: 330, g: [['bastone', 'forcone'], ['bastone2']] },
      { x: 720, g: [['forcone', 'bastone2', 'bastone'], ['ortolano', 'bastone', 'bastone2']] },
      { x: 1176, g: [['bastone2', 'forcone', 'daga'], ['correggiato', 'bastone', 'bastone2']] }],
    items: [['barrel', 250, 152, 'bread'], ['crate', 560, 206, 'coin'], ['jar', 590, 154, 'leon'], ['barrel', 860, 200, 'roast'], ['crate', 900, 150, 'flower'], ['barrel', 1150, 204, 'wine'], ['jar', 1210, 152, 'coin']] },
  { name: 'IL BORGO', part: 'PARTE SECONDA', song: 'borgo', tint: null,
    waves: [
      { x: 90, g: [['bastone2', 'bastone2', 'ortolano']] },
      { x: 400, g: [['forcone2', 'daga', 'bastone2'], ['daga', 'bastone2', 'forcone']] },
      { x: 760, g: [['correggiato', 'ortolano', 'bastone2'], ['forcone2', 'forcone2', 'daga']] },
      { x: 1080, g: [['daga', 'daga', 'bastone2'], ['correggiato', 'forcone', 'ortolano']] },
      { x: 1376, song: 'boss', g: [['fabbro'], ['bastone2', 'daga']] }],
    items: [['jar', 200, 152, 'coin'], ['barrel', 380, 202, 'bread'], ['crate', 610, 150, 'tigre'], ['barrel', 700, 206, 'wine'], ['crate', 1000, 204, 'roast'], ['jar', 1040, 152, 'flower'], ['barrel', 1330, 154, 'cervino'], ['barrel', 1440, 206, 'roast']] },
  { name: 'LA PIAZZA', part: 'PARTE TERZA', song: 'piazza', tint: '#ffdcc0',
    waves: [
      { x: 80, g: [['forcone2', 'forcone2', 'bastone2'], ['daga', 'daga', 'bastone2']] },
      { x: 420, g: [['correggiato', 'ortolano', 'ortolano', 'bastone2'], ['bastone2', 'forcone2', 'daga', 'daga']] },
      { x: 780, g: [['correggiato', 'correggiato', 'forcone2'], ['daga', 'daga', 'ortolano', 'bastone2']] },
      { x: 1116, g: [['fabbro', 'forcone2'], ['correggiato', 'bastone2', 'ortolano', 'daga'], ['forcone2', 'forcone2', 'correggiato']] }],
    items: [['crate', 180, 204, 'coin'], ['barrel', 360, 152, 'bread'], ['jar', 620, 206, 'elefante'], ['crate', 700, 152, 'wine'], ['barrel', 1000, 204, 'roast'], ['jar', 1050, 152, 'leon'], ['barrel', 1180, 206, 'roast']] },
  { name: 'CAMPO CHIUSO', part: 'PARTE ULTIMA', song: 'boss', tint: '#c8b8f0', boss: 1, waves: [{ x: 60, g: [['contrario']] }],
    items: [['barrel', 130, 152, 'roast'], ['jar', 300, 150, 'cervino'], ['barrel', 470, 206, 'roast']] },
];
const VIRTUES = {
  cervino: { n: 'CERVINO - PRUDENTIA', d: 'THE LYNX SEES ALL: WIDER PARRY', c: '#8ad06a' },
  tigre: { n: 'TIGRO - CELERITAS', d: 'THE TIGER IS SWIFT', c: '#58b0ff' },
  leon: { n: 'LEON - AUDATIA', d: 'THE LION HITS HARDER', c: '#ff7a4a' },
  elefante: { n: 'ELEFANTE - FORTITUDO', d: 'THE ELEPHANT DOES NOT FALL', c: '#c8b8d8' },
};
const V_TIME = 60 * 16;

/* ---------------------------------------------------------------- actors */
class Actor {
  constructor(who, x, y, team) {
    Object.assign(this, { who, x, y, z: 0, vx: 0, vy: 0, vz: 0, face: 1, team, state: 'free', t: 0, inv: 0, flash: 0, shake: 0, hp: 1, max: 1, hits: new Map(), jug: 0, dead: false });
    this.play('idle');
  }
  play(name, force) {
    if (this.an === name && !force) return;
    this.an = name; this.a = getAnim(this.who, name); this.fi = 0; this.ft = 0; this.done = false;
  }
  get fr() { return this.a.f[this.fi]; }
  animate(k = 1) {
    this.ft += k;
    while (this.ft >= this.fr.t) {
      if (this.a.hold && this.fi === this.a.f.length - 1) { this.ft = 0; this.done = true; return; }
      this.ft -= this.fr.t; this.fi++;
      if (this.fi >= this.a.f.length) { if (this.a.loop) this.fi = 0; else { this.fi = this.a.f.length - 1; this.ft = 0; this.done = true; return; } }
    }
  }
  go(state, anim) { this.state = state; this.t = 0; if (anim) this.play(anim, true); }
  get ground() { return this.z <= 0; }
}

/* ----------------------------------------------------------------- scene */
let S = null; // running stage
const Run = { score: 0, lives: 3, cont: 0, stage: 0, meter: 40, hp: 120, best: 0, parries: 0, maxCombo: 0, time: 0 };
try { Run.best = +localStorage.getItem('fdb-best') || 0; } catch (e) { /* storage blocked */ }
const rnd = (a, b) => a + Math.random() * (b - a);
const sgn = v => v < 0 ? -1 : 1;

function startStage(n) {
  Run.stage = n;
  const D = STAGES[n], bg = buildStage(n);
  S = { D, n, bg, cam: 0, lock: false, wave: -1, group: 0, acts: [], fx: [], items: [], shots: [], stop: 0, shake: 0, t: 0, go: 0, banner: 150, move: '', moveT: 0, call: null, callT: 0, combo: 0, comboT: 0, hurtHud: Run.hp, target: null, targetT: 0, cut: null, over: 0, clear: 0, slow: 0, flash: 0, virtue: null, virtueT: 0 };
  const p = S.p = new Actor(Run.crowned ? 'maestro' : 'galeazzo', -24, 178, 'p');
  p.max = 120; p.hp = Run.hp; p.name = 'GALEAZZO'; p.rad = 8; p.rip = 0; p.gt = 99; p.state = 'enter';
  S.acts.push(p);
  for (const [k, x, y, c] of D.items) S.items.push({ k, x, y, z: 0, vz: 0, hp: 2, box: 1, c, t: 0 });
  if (D.boss) { spawnBoss(); }
  AudioSys.play(D.boss ? null : D.song);
}
function spawnBoss() {
  const e = spawn('contrario', 400, 178); e.face = -1; e.state = 'wait';
  S.wave = 0; S.group = 1; S.boss = e;
}
function spawn(k, x, y) {
  const d = ENEMY[k], e = new Actor(d.who, x, y, 'e'), hp = Math.round(d.hp * (d.heavy ? 1 : [1, 1.25, 1.45, 1][Run.stage]));
  Object.assign(e, { k, d, name: d.n, hp, max: hp, shown: hp, rad: d.heavy ? 11 : 8, think: rnd(10, 40), goal: 'circle', tx: x, ty: y, side: Math.random() < .5 ? -1 : 1, hitRun: 0, blocks: 0 });
  S.acts.push(e); return e;
}
function spawnGroup(list) {
  list.forEach((k, i) => {
    const right = S.D.waves[S.wave].x < 60 || i % 3 !== 1, e = spawn(k, right ? S.cam + W + 24 + i * 22 : S.cam - 24 - i * 22, rnd(FLOOR_TOP + 6, FLOOR_BOT - 6));
    e.state = 'enter';
  });
}
const foes = () => S.acts.filter(a => a.team === 'e' && !a.dead);

/* effects */
const FXL = (k, x, y, z, o) => { if (S.fx.length < 220) S.fx.push(Object.assign({ k, x, y, z, t: 0 }, o)); };
function sparks(x, y, z, n, cols, v = 2.6, up = 1.2) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(.4, 1) * v; FXL('p', x, y, z, { vx: Math.cos(a) * s, vz: Math.sin(a) * s + up, life: rnd(12, 26) | 0, c: cols[Math.random() * cols.length | 0], s: Math.random() < .4 ? 2 : 1, g: .16 }); } }
function dust(x, y, n = 4) { for (let i = 0; i < n; i++) FXL('d', x + rnd(-8, 8), y + rnd(-2, 2), 1, { vx: rnd(-.7, .7), vz: rnd(.1, .5), life: rnd(14, 24) | 0, r: rnd(2, 5) }); }
function star(x, y, z, big, col) { FXL('s', x, y, z, { life: big ? 13 : 9, r: big ? 20 : 12, col: col || 0, a: rnd(0, 1) }); }
function popup(x, y, z, s, c = '#ffe27a') { FXL('n', x, y, z, { s, c, life: 44 }); }
function addScore(n, a) { Run.score += n; if (a) popup(a.x, a.y, a.z + 74, String(n)); if (Run.score > Run.best) { Run.best = Run.score; try { localStorage.setItem('fdb-best', Run.best); } catch (e) { /* storage blocked */ } } }
function say(s, c) { S.move = s; S.moveT = 70; S.moveC = c || '#ffe27a'; }
function gainMeter(n) { Run.meter = clamp(Run.meter + n, 0, 100); }

/* --------------------------------------------------------------- striking */
function inReach(a, t, mv) {
  const dx = (t.x - a.x) * a.face, r = t.rad || 8;
  if (mv.both ? Math.abs(dx) > mv.r[1] + r : dx < mv.r[0] - r || dx > mv.r[1] + r) return false;
  if (Math.abs(t.y - a.y) > (mv.d || 11)) return false;
  return Math.abs((t.z || 0) - a.z) < (mv.tall ? 70 : 44);
}
function checkHits(a, mv, id) {
  for (const t of S.acts) {
    if (t.team === a.team || t.dead || t.inv > 0 || !inReach(a, t, mv)) continue;
    if (['down', 'rise', 'dead', 'wait', 'enter', 'kneel', 'win'].includes(t.state) || (t.state === 'air' && t.jug > 2)) continue;
    const key = t; if (a.hits.has(key) && a.hits.get(key) === id) continue;
    a.hits.set(key, id);
    if (t === S.p) hurtPlayer(a, mv); else strike(a, t, mv);
  }
  if (a === S.p) for (const o of S.items) {
    if (!o.box || o.hitId === a.swing || !inReach(a, o, { r: mv.r, d: (mv.d || 11) + 2, both: mv.both })) continue;
    o.hitId = a.swing; o.hp -= mv.kd ? 2 : 1; o.t = 8; star(o.x, o.y + 1, 16); sfx('hit'); S.stop = Math.max(S.stop, 3);
    if (o.hp <= 0) breakBox(o);
  }
}
function breakBox(o) {
  o.box = 0; sfx('break'); S.shake = Math.max(S.shake, 3);
  sparks(o.x, o.y, 12, 14, o.k === 'jar' ? ['#bb5e36', '#dd8a54', '#5e2418'] : ['#935e38', '#c99a5e', '#4a2a1c'], 2.4, 2);
  o.k = o.c; o.vz = 3; o.z = 6; o.item = 1; o.life = 60 * 25;
}
function strike(a, t, mv) {
  let dmg = mv.dmg * (S.virtue === 'leon' ? 1.6 : 1);
  const dir = mv.both ? sgn(t.x - a.x) : a.face, cx = t.x - dir * 6, d = t.d;
  // the counter-master covers everything that comes from the front
  const front = (a.x - t.x) * t.face > -4;
  const stance = t.state === 'boss' && t.stage === 0;
  if (d.boss && (t.state === 'free' || t.state === 'cover' || stance) && front && !mv.brk) {
    sfx('clang'); star(cx, t.y + 1, 44, false, 1); sparks(cx, t.y, 44, 6, ['#ffffff', '#ffe27a', '#ff9a3a']);
    if (!stance) { t.play('guardhit', true); t.state = 'cover'; t.t = 0; t.blocks++; }
    a.vx = -a.face * 1.6; S.stop = 5; showFoe(t); return;
  }
  const armor = d.poise && !mv.kd && !mv.brk && (t.state === 'wind' || t.state === 'atk') || (d.boss && t.state === 'boss' && t.stage === 1 && t.fr.hit && !mv.brk);
  if (t.state === 'air') { t.jug++; dmg *= .7; }
  if (d.boss && (t.state !== 'stagger' || armor)) dmg *= armor ? .5 : .85;
  dmg = Math.round(dmg);
  t.hp -= dmg; t.flash = 5; t.shake = 6; showFoe(t);
  S.combo++; S.comboT = 90; Run.maxCombo = Math.max(Run.maxCombo, S.combo);
  gainMeter(mv === MOVES.volta ? 0 : mv.big ? 6 : 3);
  const big = mv.big || mv.kd;
  star(cx, t.y + 1, 42, big); sparks(cx, t.y, 42, big ? 12 : 6, ['#ffffff', '#ffe27a', '#ffb04a']);
  sfx(mv.big ? 'big' : mv.hold ? 'hit' : 'slash');
  S.stop = Math.max(S.stop, mv.big ? 9 : big ? 6 : 4); if (big) S.shake = Math.max(S.shake, mv.big ? 6 : 3);
  addScore(dmg * 10);
  if (t.hp <= 0) { kill(t, dir, mv); return; }
  if (armor) return;
  if (mv.hold) { t.play('gut', true); return; }
  t.hitRun++;
  if (d.boss && t.hitRun >= 5) { t.hitRun = 0; t.go('back', 'guard'); t.inv = 26; t.vx = dir * 5; t.face = -dir; return; }
  const heavyStand = d.heavy && mv.kd && !mv.big;
  if ((mv.kd && !heavyStand) || t.state === 'air') launch(t, dir, mv.kb * (d.heavy ? .7 : 1), (mv.up || 2.6) * (d.heavy ? .75 : 1));
  else { t.go('hurt', d.boss || t.hitRun % 2 ? 'hurt' : (getAnimSafe(t.who, 'gut') ? 'gut' : 'hurt')); t.vx = dir * mv.kb; t.face = -dir; }
}
const getAnimSafe = (w, n) => { try { return getAnim(w, n); } catch (e) { return null; } };
function launch(t, dir, kb, up) {
  if (t.holder) { t.holder.held = null; if (t.holder.state === 'grab') t.holder.go('free', 'idle'); t.holder = null; }
  t.go('air', 'air'); t.vx = dir * kb; t.vz = up; t.z = Math.max(t.z, 1); t.face = -dir; t.bounced = false;
}
function kill(t, dir, mv) {
  t.hp = 0; addScore(t.d.pts, t); sfx('ko');
  if (t.d.boss) { bossDown(t, dir); return; }
  launch(t, dir, (mv.kb || 2) + .8, Math.max(mv.up || 0, 3.4)); t.dying = true;
  if (t.d.heavy) { S.slow = 40; S.shake = 8; }
}
function showFoe(t) { S.target = t; S.targetT = 200; }

function hurtPlayer(a, mv) {
  const p = S.p; if (p.inv > 0 || p.state === 'win' || p.state === 'special') return;
  const dir = mv.both ? sgn(p.x - a.x) : a.face;
  const cover = p.state === 'guard' || p.state === 'ghit' || p.state === 'parry';
  const win = S.virtue === 'cervino' ? 22 : 13;
  if (cover && !mv.unblock) {
    p.face = sgn(a.x - p.x);
    if (p.state === 'parry' || p.gt <= win) return parry(a, mv);
    p.hp = Math.max(1, p.hp - Math.max(1, Math.round((mv.dmg || 6) * .15)));
    p.go('ghit', 'guardhit'); p.vx = dir * 2; S.stop = 5; sfx('clang');
    star(p.x + p.face * 14, p.y + 1, 46, false, 1); sparks(p.x + p.face * 14, p.y, 46, 6, ['#ffffff', '#ffe27a']);
    return;
  }
  let dmg = Math.round(mv.dmg * [1, 1.1, 1.25, 1][Run.stage]); const eleph = S.virtue === 'elefante'; if (eleph) dmg = Math.ceil(dmg * .5);
  p.hp -= dmg; p.flash = 5; p.shake = 6; S.combo = 0; S.stop = 6; S.shake = Math.max(S.shake, mv.kd ? 6 : 3);
  star(p.x - dir * 4, p.y + 1, 42, mv.kd, 2); sparks(p.x, p.y, 42, 8, ['#ffffff', '#ff8a5a', '#ffd76a']); sfx(mv.kd ? 'big' : 'hurt');
  release(p);
  if (p.hp <= 0) { p.hp = 0; launch(p, dir, 3, 4); p.dying = true; S.slow = 50; sfx('ko'); return; }
  if (eleph && p.state !== 'jump') { p.vx = dir; return; }
  if (mv.kd || !p.ground) launch(p, dir, mv.kb, mv.up || 3); else { p.go('hurt', 'hurt'); p.vx = dir * mv.kb; }
}
function parry(a, mv) {
  const p = S.p;
  p.go('parry', 'parry'); p.rip = 48; p.ripT = a.d ? a : null; p.inv = 14; S.stop = 11; S.flash = 3; S.shake = 4; Run.parries++;
  gainMeter(14); sfx('parry'); say('REMEDIO!', '#a8f0ff'); addScore(150, p);
  star(p.x + p.face * 16, p.y + 1, 50, true, 3); sparks(p.x + p.face * 16, p.y, 50, 18, ['#ffffff', '#a8f0ff', '#ffe27a'], 3.6);
  if (a.d) { a.go('stagger', 'stagger'); a.vx = -a.face * 1.6; a.stag = a.d.boss ? 84 : 66; a.hitRun = 0; showFoe(a); }
}
function release(p) { if (p.held) { const e = p.held; e.holder = null; if (e.state === 'held') e.go('hurt', 'hurt'); p.held = null; } }

/* ---------------------------------------------------------------- player */
function startMove(p, k) {
  p.mv = MOVES[k]; p.mk = k; p.hits = new Map(); p.swing = Math.random(); p.queue = null; p.sw = false;
  p.go(k === 'jumpatk' ? 'jatk' : k === 'volta' ? 'special' : 'atk', p.mv.anim);
  if (!['fendente', 'sottano', 'mezzano'].includes(k)) say(p.mv.name); else say(p.mv.name, '#ffffff');
}
function updatePlayer(p) {
  const I = Input, h = I.held, fast = S.virtue === 'tigre' ? 1.35 : 1;
  const mx = (h.right ? 1 : 0) - (h.left ? 1 : 0), my = (h.down ? 1 : 0) - (h.up ? 1 : 0);
  p.t++; if (p.rip > 0) p.rip--; p.gt++; p.gcd = (p.gcd || 0) + 1; // frames since the guard went up, and since the last attempt
  const raise = () => { if (I.buf.guard > 0) { p.gt = p.gcd > 24 ? 0 : 99; p.gcd = 0; I.buf.guard = 0; } else p.gt = 99; };
  let k = fast;
  const riposte = () => {
    if (p.rip <= 0) return false;
    const thr = I.hit('heavy'), cut = !thr && I.hit('atk'); if (!thr && !cut) return false;
    const t = p.ripT; if (t && !t.dead) { p.face = sgn(t.x - p.x); const want = t.x - p.face * 40; if (Math.abs(want - p.x) < 90) { p.x = lerp(p.x, want, .8); p.y = lerp(p.y, t.y, .9); } }
    p.rip = 0; startMove(p, thr ? 'scambiar' : 'villano'); return true;
  };
  switch (p.state) {
    case 'enter': p.play('walk'); p.x += 1.4; p.face = 1; if (p.x > S.cam + 60) { p.go('free', 'idle'); Input.clear(); } break;
    case 'free': {
      if (S.cut) { p.play('idle'); break; }
      if (riposte()) break;
      if (I.hit('virtue')) { if (Run.meter >= 50) { gainMeter(-50); startMove(p, 'volta'); p.inv = 46; sfx('special'); S.flash = 4; break; } sfx('select'); }
      if (h.guard || I.buf.guard > 0) { p.go('guard', 'guard'); raise(); p.run = 0; break; }
      if (I.hit('jump')) { p.go('jump', 'jump'); p.vz = 4.7; p.z = .1; p.vx = mx * (p.run ? 2.7 : 1.5) * fast; p.vy = my * .6; sfx('jump'); dust(p.x, p.y, 3); break; }
      if (I.hit('atk')) { if (mx) p.face = mx; startMove(p, p.run ? 'passata' : 'fendente'); p.run = 0; break; }
      if (I.hit('heavy')) { if (mx) p.face = mx; if (p.run) { startMove(p, 'passata'); p.run = 0; } else p.go('charge', 'donna'); break; }
      if (I.dash && mx) { p.run = mx; I.dash = 0; }
      if (p.run && mx !== p.run) p.run = 0;
      if (mx || my) {
        const sp = (p.run ? 2.7 : 1.45) * fast; if (mx) p.face = mx;
        p.x += mx * sp * (my ? .8 : 1); p.y += my * (p.run ? 1.3 : 1.05) * fast; p.play(p.run ? 'run' : 'walk');
        if (p.run && S.t % 10 === 0) dust(p.x - p.face * 8, p.y, 1);
        tryGrab(p, mx);
      } else { p.play('idle'); p.grabT = 0; }
      break;
    }
    case 'charge':
      if (mx) p.face = mx;
      if (p.t === 22) { sfx('select'); star(p.x + p.face * 12, p.y + 1, 65, false, 3); say('POSTA DI DONNA'); }
      if (h.guard) { p.go('guard', 'guard'); raise(); break; }
      if (!h.heavy) startMove(p, p.t >= 22 ? 'donna' : 'affondo');
      break;
    case 'atk': case 'special': {
      const f = p.fr, mv = p.mv;
      if (f.hit) {
        if (!p.sw || (p.state === 'special' && p.sw !== f.hit)) { p.sw = f.hit; if (mv.sw) sfx(mv.sw); }
        checkHits(p, mv, f.hit);
        if (mv.step && p.ft < 6) p.x += p.face * mv.step;
      }
      if (p.state === 'special') { p.x += mx * 1.3; p.y += my * 1; }
      const rec = p.fi === p.a.f.length - 1 || (p.sw && !f.hit);
      if (I.buf.atk > 0 && p.fi > 0) { I.buf.atk = 0; p.queue = 'atk'; }
      if (I.buf.heavy > 0 && p.fi > 0) { I.buf.heavy = 0; p.queue = 'heavy'; }
      if (rec && p.state === 'atk') {
        if (I.buf.guard > 0) { p.go('guard', 'guard'); raise(); break; }
        if (p.queue === 'atk' && mv.next) { if (mx) p.face = mx; startMove(p, mv.next); break; }
        if (p.queue === 'heavy' && mv.next) { if (mx) p.face = mx; startMove(p, 'affondo'); break; }
      }
      if (p.done) { p.go('free', 'idle'); if (p.queue === 'atk') I.buf.atk = 4; p.queue = null; }
      break;
    }
    case 'guard':
      if (mx) p.face = mx;
      if (I.buf.guard > 0) raise();
      if (riposte()) break;
      if (!h.guard && p.t > 13) p.go('free', 'idle');
      break;
    case 'ghit': if (p.done) p.go(h.guard ? 'guard' : 'free', h.guard ? 'guard' : 'idle'); break;
    case 'parry': if (riposte()) break; if (p.done) p.go(h.guard ? 'guard' : 'free', h.guard ? 'guard' : 'idle'); break;
    case 'jump': case 'jatk':
      p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vz -= .24; p.vx += mx * .03;
      if (p.state === 'jump' && (I.hit('atk') || I.hit('heavy'))) startMove(p, 'jumpatk');
      if (p.state === 'jatk' && p.fr.hit) { if (!p.sw) { p.sw = true; sfx('swish'); } checkHits(p, p.mv, 1); }
      if (p.z <= 0) { p.z = 0; p.vx = p.vy = p.vz = 0; dust(p.x, p.y, 4); p.go('free', 'idle'); }
      break;
    case 'grab': {
      const e = p.held; if (!e || e.dead || e.state !== 'held') { p.held = null; p.go('free', 'idle'); break; }
      e.x = p.x + p.face * 21; e.y = p.y - .5; e.face = -p.face;
      if (I.hit('atk') && p.pom < 3) { p.pom++; startMove(p, 'pommel'); p.state = 'pommel'; break; }
      if (I.hit('heavy') || I.hit('jump')) { p.tdir = mx || -p.face; p.go('throw', 'throw'); say('ABRAZARE'); sfx('throw'); break; }
      if (p.t > 80) { release(p); e.vx = p.face * 2; p.go('free', 'idle'); }
      break;
    }
    case 'pommel': {
      const e = p.held; if (!e || e.dead || e.state !== 'held') { p.held = null; p.go('free', 'idle'); break; }
      if (p.fr.hit) checkHits(p, p.mv, 1);
      if (p.done && p.held) { if (p.pom >= 3) { const t = p.held; p.held = null; t.holder = null; launch(t, p.face, 3, 3); p.go('free', 'idle'); } else { p.state = 'grab'; p.t = 20; p.play('grab', true); } }
      break;
    }
    case 'throw': {
      const e = p.held;
      if (e && p.fr.hit) { p.held = null; e.holder = null; launch(e, p.tdir, 4.6, 4.2); e.z = 26; e.thrown = 14; e.x = p.x + p.tdir * 10; addScore(100, e); if (p.tdir !== p.face) p.face = p.tdir; }
      if (p.done) p.go('free', 'idle'); break;
    }
    case 'hurt': if (p.done) p.go('free', 'idle'); break;
    case 'air': flight(p); break;
    case 'down': if (p.dying) { if (p.t === 70) loseLife(); } else if (p.t > 26) { p.go('rise', 'rise'); p.inv = 70; } break;
    case 'rise': if (p.done) p.go('free', 'idle'); break;
    case 'walkto': p.play('walk'); p.face = sgn(p.tx - p.x); p.x += p.face * 1.3; p.y += clamp(p.ty - p.y, -1, 1); if (Math.abs(p.x - p.tx) < 3) p.go('free', 'idle'); break;
    case 'win': k = 1; break;
  }
  p.animate(p.state === 'atk' || p.state === 'free' ? k : 1);
  if (!['jump', 'jatk', 'air'].includes(p.state)) { p.x += p.vx; p.vx *= .82; if (Math.abs(p.vx) < .05) p.vx = 0; }
  if (p.state !== 'enter') p.x = clamp(p.x, S.cam + 14, S.cam + W - 18);
  p.y = clamp(p.y, FLOOR_TOP, FLOOR_BOT);
}
function tryGrab(p, mx) {
  if (!mx) { p.grabT = 0; return; }
  for (const e of S.acts) {
    if (e.team !== 'e' || e.dead || e.d.heavy || !['free', 'hurt', 'stagger'].includes(e.state)) continue;
    const dx = (e.x - p.x) * mx; if (dx < 4 || dx > 20 || Math.abs(e.y - p.y) > 6) continue;
    p.grabT = (p.grabT || 0) + 1; if (p.grabT < 5) return;
    p.grabT = 0; p.held = e; e.holder = p; p.pom = 0; e.go('held', 'held'); p.go('grab', 'grab'); p.run = 0; sfx('grab'); say('PRESA', '#ffffff'); showFoe(e); return;
  }
}
function flight(a) {
  a.x += a.vx; a.z += a.vz; a.vz -= .27;
  if (a.thrown > 0 || (a.team === 'e' && a.thrown)) for (const o of S.acts) if (o !== a && o.team === 'e' && !o.dead && !['air', 'down', 'wait', 'enter', 'held'].includes(o.state) && Math.abs(o.x - a.x) < 20 && Math.abs(o.y - a.y) < 13 && a.z < 60) { strike({ x: a.x, face: sgn(a.vx), y: a.y }, o, { dmg: 12, kb: 3, kd: 1, up: 3 }); }
  if (a.z <= 0 && a.vz < 0) {
    a.z = 0; sfx('fall'); dust(a.x, a.y, 6);
    if (!a.bounced && a.vz < -2.4) { a.bounced = true; a.vz = -a.vz * .38; a.z = .1; a.vx *= .6; S.shake = Math.max(S.shake, 2); if (a.thrown) { a.thrown = 0; a.hp -= 12; a.flash = 4; if (a.hp <= 0 && !a.dying) { a.dying = true; a.hp = 0; addScore(a.d.pts, a); } } }
    else { a.vx *= .4; a.thrown = 0; a.jug = 0; a.go('down', 'down'); }
  }
}
function loseLife() {
  Run.lives--;
  if (Run.lives <= 0) { S.over = 1; Game.go('continue'); return; }
  respawn();
}
function respawn() {
  const p = S.p; p.dying = false; p.dead = false; p.hp = p.max; p.x = S.cam + 60; p.y = 180; p.z = 130; p.vz = 0; p.vx = 0; p.vy = 0; p.go('jump', 'jump'); p.inv = 150; S.combo = 0;
  Run.meter = Math.max(Run.meter, 50); S.flash = 6; S.shake = 6; sfx('special');
  for (const e of foes()) if (e.state !== 'wait' && e.state !== 'enter' && !e.d.boss) launch(e, sgn(e.x - p.x), 3, 3);
  S.over = 0;
}

/* --------------------------------------------------------------- enemies */
function attackers() { let n = 0; for (const e of S.acts) if (e.team === 'e' && !e.dead && (e.goal === 'attack' || e.state === 'wind' || e.state === 'atk')) n++; return n; }
function updateEnemy(e) {
  const p = S.p, d = e.d; e.t++;
  if (e.shown > e.hp) e.shown = Math.max(e.hp, e.shown - .6);
  const pdown = p.dying || p.state === 'down' || p.state === 'air' || p.state === 'win';
  switch (e.state) {
    case 'enter': { e.play('walk'); const c = clamp(e.x, S.cam + 26, S.cam + W - 26); e.face = sgn(c - e.x) || e.face; e.x += sgn(c - e.x) * d.spd * 1.5; if (Math.abs(c - e.x) < 3) { e.go('free', 'idle'); e.think = rnd(5, 40); } break; }
    case 'wait': e.play('idle'); break;
    case 'free': case 'cover': if (d.boss) bossThink(e, pdown); else enemyThink(e, pdown); break;
    case 'wind': {
      if (e.t < d.wind * .6) { e.y += clamp(p.y - e.y, -.35, .35); if (!d.throws) e.face = sgn(p.x - e.x); }
      const g = e.wt - 9; if (e.t === g) FXL('g', e.x - e.face * 6, e.y + 1, 72 * (d.heavy ? 1.2 : 1), { life: 12, red: 0 });
      if (e.t >= e.wt) { e.hits = new Map(); e.go('atk', 'atk'); e.goal = 'circle'; sfx(d.poise ? 'heavy' : 'swish'); e.slammed = 0; }
      break;
    }
    case 'atk': {
      const mv = d.atk;
      if (e.fr.hit) {
        if (d.throws) { if (!e.slammed) { e.slammed = 1; S.shots.push({ x: e.x + e.face * 18, y: e.y, z: 46, vx: e.face * 2.9, vz: 1.5, t: 0, own: 'e' }); sfx('throw'); } }
        else { checkHits(e, mv, 1); if (mv.step && e.fi === 0) e.x += e.face * mv.step; }
      } else if (mv.slam && !e.slammed) { e.slammed = 1; sfx('slam'); S.shake = 9; dust(e.x + e.face * 48, e.y, 12); sparks(e.x + e.face * 48, e.y, 4, 14, ['#ffd76a', '#ff9a3a', '#aa968a'], 2.6, 2.4); }
      if (e.done) { e.go('free', 'idle'); e.think = Run.stage ? rnd(20, 50) : rnd(30, 70); e.goal = d.flee ? 'flee' : 'circle'; pickSpot(e, 90); }
      break;
    }
    case 'boss': bossAct(e); break;
    case 'back': e.x += e.vx; e.vx *= .9; if (e.t > 20) { e.go('free', 'idle'); e.think = 6; } break;
    case 'hurt': if (e.done) { e.go('free', 'idle'); e.think = Math.min(e.think, rnd(12, 40)); if (d.boss) e.think = 10; } break;
    case 'stagger': if (e.t > (e.stag || 60)) { e.go('free', 'idle'); e.think = 20; } break;
    case 'held': if (!e.holder) e.go('free', 'idle'); break;
    case 'air': flight(e); break;
    case 'down':
      if (e.dying) { if (e.t > 46) { e.dead = true; e.gone = true; dropFrom(e); } }
      else if (e.t > (d.heavy ? 18 : 34)) { e.go('rise', 'rise'); e.inv = 24; e.hitRun = 0; }
      break;
    case 'rise': if (e.done) { e.go('free', 'idle'); e.think = d.boss ? 8 : rnd(10, 40); if (d.boss && e.phase !== 2 && e.hp < e.max * .5) bossPhase2(e); } break;
    case 'kneel': break;
    case 'taunt': if (e.done) { e.go('free', 'idle'); e.think = 8; e.inv = 0; } break;
  }
  e.animate();
  if (!['air', 'back', 'enter'].includes(e.state)) { e.x += e.vx; e.vx *= .84; if (Math.abs(e.vx) < .05) e.vx = 0; }
  e.y = clamp(e.y, FLOOR_TOP, FLOOR_BOT);
  if (e.state !== 'enter') e.x = clamp(e.x, S.cam + 10, S.cam + W - 10);
}
function pickSpot(e, r) { e.side = e.x < S.p.x ? -1 : 1; if (Math.random() < .28) e.side *= -1; e.tx = e.side * rnd(r * .75, r * 1.3); e.ty = clamp(S.p.y + rnd(-34, 34), FLOOR_TOP, FLOOR_BOT); }
function walkTo(e, x, y, sp) {
  const dx = x - e.x, dy = y - e.y; let moved = false;
  if (Math.abs(dx) > 2) { e.x += clamp(dx, -sp, sp); moved = true; }
  if (Math.abs(dy) > 1.5) { e.y += clamp(dy, -sp * .7, sp * .7); moved = true; }
  for (const o of S.acts) if (o !== e && o.team === 'e' && !o.dead && Math.abs(o.x - e.x) < 18 && Math.abs(o.y - e.y) < 9 && o.state !== 'down') { e.y += (e.y >= o.y ? .4 : -.4); e.x += (e.x >= o.x ? .25 : -.25); }
  return moved;
}
function enemyThink(e, pdown) {
  const p = S.p, d = e.d, dx = p.x - e.x; e.face = sgn(dx); e.think--;
  if (S.cut) { e.play('idle'); return; }
  if (e.think <= 0) {
    const n = Run.stage; e.think = n ? rnd(22, 60) : rnd(40, 90); const max = n === 0 ? (S.wave < 2 ? 1 : 2) : n === 1 ? 2 : 3;
    if (!pdown && attackers() < max && Math.random() < .8) { e.goal = 'attack'; e.side = e.x < p.x ? -1 : 1; e.think = 150; }
    else if (e.goal !== 'attack' || pdown) { e.goal = 'circle'; pickSpot(e, d.throws ? 130 : 84); }
    else e.goal = 'circle';
  }
  let moved = false;
  if (e.goal === 'attack' && !pdown) {
    const want = d.throws ? 118 : d.reach * .86;
    moved = walkTo(e, clamp(p.x + e.side * want, S.cam + 14, S.cam + W - 14), p.y, d.spd * 1.15);
    const ax = Math.abs(dx), ok = d.throws ? ax > 50 && ax < 230 : ax < d.reach;
    if (ok && Math.abs(p.y - e.y) < 5) { e.go('wind', 'wind'); e.wt = Math.round(d.wind * rnd(.9, 1.25)); return; }
  } else moved = walkTo(e, clamp(p.x + e.tx, S.cam + 16, S.cam + W - 16), e.ty, d.spd * (e.goal === 'flee' ? 1.5 : .8));
  e.play(moved ? (e.goal === 'flee' ? 'run' : 'walk') : 'idle');
}
function dropFrom(e) { if (Math.random() < (e.d.heavy ? 1 : .16)) S.items.push({ k: e.d.heavy ? 'roast' : Math.random() < .5 ? 'coin' : 'bread', x: e.x, y: e.y, z: 6, vz: 2.4, item: 1, t: 0, life: 60 * 18 }); }

/* ---- the counter-master ---- */
function bossThink(e, pdown) {
  const p = S.p, dx = p.x - e.x, ax = Math.abs(dx); e.think--;
  if (e.state === 'cover') { if (!e.done) return; e.state = 'free'; if (e.blocks >= 3) { e.blocks = 0; say('CONTRARIO!', '#f4a8ff'); bossGuard(e, 'cinghiaro', .7); return; } }
  e.face = sgn(dx);
  if (S.cut || e.state === 'wait') { e.play('idle'); return; }
  if (e.think <= 0 && !pdown) {
    const near = ax < 74, r = Math.random();
    const k = near ? (r < .4 ? 'donna' : r < .72 ? 'cinghiaro' : 'codalonga') : ax < 175 ? (r < .62 ? 'finestra' : r < .85 ? 'donna' : 'codalonga') : 'finestra';
    if (Math.abs(p.y - e.y) < (k === 'codalonga' ? 30 : 9) && (ax < GUARDS[k].near + 6)) { bossGuard(e, k, e.phase === 2 ? .76 : 1); return; }
    e.think = 0; const m = walkTo(e, p.x - e.face * 58, p.y, e.d.spd * 1.35); e.play(m ? 'walk' : 'idle'); return;
  }
  const want = clamp(p.x - e.face * 96, S.cam + 20, S.cam + W - 20);
  e.play(walkTo(e, want, clamp(p.y + Math.sin(S.t * .02) * 20, FLOOR_TOP, FLOOR_BOT), e.d.spd * .7) ? 'walk' : 'guard');
}
function bossGuard(e, k, f) {
  const g = GUARDS[k]; e.g = g; e.gk = k; e.go('boss', g.stance); e.stage = 0; e.wt = Math.round(g.wind * f); e.hits = new Map();
  S.call = g.label; S.callT = 80; S.callRed = !!g.atk.unblock; if (g.atk.unblock) sfx('danger');
}
function bossAct(e) {
  const p = S.p, g = e.g, mv = g.atk;
  if (e.stage === 0) {
    if (e.t < e.wt * .7) { e.face = sgn(p.x - e.x); e.y += clamp(p.y - e.y, -.7, .7); }
    if (e.t === e.wt - 11 || (mv.unblock && e.t % 12 === 6)) FXL('g', e.x + (e.gk === 'finestra' ? e.face * 34 : e.gk === 'donna' ? e.face * 17 : -e.face * 14), e.y + 1, e.gk === 'cinghiaro' ? 24 : e.gk === 'codalonga' ? 40 : e.gk === 'donna' ? 76 : 78, { life: 12, red: mv.unblock });
    if (e.t >= e.wt) { e.stage = 1; e.t = 0; e.play(g.anim, true); sfx('heavy'); }
    return;
  }
  const f = e.fr;
  if (f.hit) {
    if (mv.spin) { const s = sgn(p.x - e.x); e.x += s * mv.spin; e.y += clamp(p.y - e.y, -.6, .6); if (e.ft === 0 && e.fi % 2 === 0) sfx('swish'); }
    else if (mv.step && (e.gk !== 'finestra' || (e.x - S.cam > 14 && e.x - S.cam < W - 14))) e.x += e.face * mv.step * (e.gk === 'finestra' ? Math.max(.2, 1 - e.t / 20) : 1);
    checkHits(e, mv, f.hit);
  } else if (e.phase === 2 && !mv.unblock && e.fi === e.a.f.length - 1 && !e.chain && Math.random() < .035 && !p.dying) { e.chain = 1; bossGuard(e, ['donna', 'cinghiaro', 'finestra'][Math.random() * 3 | 0], .55); return; }
  if (e.done) { e.chain = 0; e.go('free', 'idle'); e.think = e.phase === 2 ? rnd(14, 36) : rnd(30, 64); }
}
function bossPhase2(e) {
  e.phase = 2; e.inv = 60; e.go('taunt', 'taunt'); sfx('special'); S.flash = 5; S.shake = 8;
  S.cut = { lines: [['IL CONTRARIO', 'Enough! Villagers, a florin for his garter!']], i: 0, t: 0, foe: 1 };
  for (const [k, x] of [['bastone2', S.cam - 20], ['forcone2', S.cam + W + 20]]) spawn(k, x, rnd(160, 205)).state = 'enter';
}
function bossDown(e, dir) {
  S.slow = 70; S.flash = 8; S.shake = 12; S.stop = 16; S.combo = 0; AudioSys.stop(.4); sfx('big'); sfx('crowd');
  e.who = 'sconfitto'; launch(e, dir, 2.4, 4.4); e.state = 'fallen'; e.dead = true; e.inv = 1e9;
  for (const o of foes()) if (!o.dying) { o.hp = 0; launch(o, sgn(o.x - S.p.x), 3, 4); o.dying = true; }
  S.items.push({ k: 'crown', x: e.x, y: Math.min(FLOOR_BOT - 6, e.y + 14), z: 60, vz: 4.4, vx: -dir * 1.1, item: 1, t: 0, life: 1e9 });
  S.ending = 1;
}

/* ------------------------------------------------------------- the stage */
function updateItems() {
  const p = S.p;
  for (const o of S.items) {
    if (o.t > 0 && o.box) o.t--;
    if (!o.item) continue;
    o.z += o.vz; o.vz -= .2; if (o.vx) { o.x = clamp(o.x + o.vx, S.cam + 30, S.cam + W - 30); }
    if (o.z <= 0) { o.z = 0; if (o.vz < -1.4) o.vz *= -.45; else { o.vz = 0; } if (o.vx) o.vx *= .5; }
    if (o.life-- <= 0) { o.off = 1; continue; }
    const can = p.ground && !p.dying && !['air', 'down', 'win', 'hurt'].includes(p.state);
    if (can && o.z < 4 && Math.abs(o.x - p.x) < 15 && Math.abs(o.y - p.y) < 11) { o.off = 1; collect(o); }
  }
  S.items = S.items.filter(o => !o.off);
}
function collect(o) {
  const p = S.p, food = { bread: [30, 'PANE'], wine: [45, 'VINO'], roast: [120, 'ARROSTO'] }[o.k];
  if (food) { p.hp = Math.min(p.max, p.hp + food[0]); sfx('eat'); popup(p.x, p.y, 74, food[1], '#a8f07a'); addScore(50); }
  else if (o.k === 'coin') { addScore(500, p); sfx('coin'); }
  else if (o.k === 'flower') { addScore(1000, p); gainMeter(50); sfx('coin'); }
  else if (VIRTUES[o.k]) { S.virtue = o.k; S.virtueT = V_TIME; S.vBan = 130; sfx('virtue'); S.flash = 3; if (o.k === 'elefante') p.hp = Math.min(p.max, p.hp + 40); addScore(300); }
  else if (o.k === 'crown') { sfx('fanfare'); Run.crowned = true; p.who = 'maestro'; p.go('win', 'victory'); S.ending = 2; S.endT = 0; S.flash = 6; }
}
function updateShots() {
  const p = S.p;
  for (const s of S.shots) {
    s.x += s.vx; s.z += s.vz; s.vz -= .055; s.t++;
    if (s.z <= 0) { s.off = 1; sparks(s.x, s.y, 3, 7, ['#d88ab4', '#f7e3ea', '#6fa749'], 1.6, 1.4); sfx('hit'); continue; }
    if (s.own === 'e' && Math.abs(s.y - p.y) < 10 && !p.dying) {
      const rx = (s.x - p.x) * p.face;
      if ((p.state === 'atk' || p.state === 'jatk' || p.state === 'special') && p.fr.hit && rx > -6 && rx < 52) { s.off = 1; sfx('slash'); addScore(200, p); say('TAGLIATO!', '#a8f07a'); sparks(s.x, s.y, s.z, 12, ['#d88ab4', '#f7e3ea', '#ffffff'], 2.4); continue; }
      if (Math.abs(s.x - p.x) < 10 && s.z > p.z && s.z < p.z + 62 && p.inv <= 0 && !['down', 'air', 'rise', 'win'].includes(p.state)) {
        const par = p.state === 'guard' && p.gt <= (S.virtue === 'cervino' ? 22 : 13);
        hurtPlayer({ x: s.x - s.vx * 4, y: s.y, face: sgn(s.vx), z: p.z }, { dmg: 7, kb: 1.4 });
        if (par) { s.own = 'p'; s.vx *= -1.5; s.vz = 1; } else { s.off = 1; sparks(s.x, s.y, s.z, 9, ['#d88ab4', '#f7e3ea', '#6fa749']); }
      }
    } else if (s.own === 'p') for (const e of foes()) if (Math.abs(s.x - e.x) < 12 && Math.abs(s.y - e.y) < 14 && !['down', 'air', 'enter'].includes(e.state)) { s.off = 1; strike({ x: s.x, y: s.y, face: sgn(s.vx) }, e, { dmg: 20, kb: 2.4, kd: 1, up: 3 }); break; }
    if (s.x < S.cam - 40 || s.x > S.cam + W + 40) s.off = 1;
  }
  S.shots = S.shots.filter(s => !s.off);
}
function updateWaves() {
  const w = S.D.waves, max = S.bg.w - W;
  if (S.D.boss) {
    if (S.boss.state === 'wait' && S.p.state === 'free' && !S.cut) { S.cut = { lines: [['IL CONTRARIO', 'So the old man sends a scholar. I have undone every play in his book.'], ['GALEAZZO', 'You read the plays, messere. You never read the last page.'], ['IL CONTRARIO', 'Then take your guard. Let the lists decide who wears the crown.']], i: 0, t: 0, then: () => { S.boss.state = 'free'; S.boss.think = 40; S.lock = true; AudioSys.play('boss'); sfx('crowd'); say('A OLTRANZA!', '#ff9a5a'); } }; }
    return;
  }
  const alive = foes().length;
  if (S.lock) {
    const W0 = w[S.wave];
    if (S.group < W0.g.length && alive <= (S.group === 0 ? 0 : 1) && S.gap-- <= 0) { spawnGroup(W0.g[S.group++]); S.gap = 40; if (W0.song) AudioSys.play(W0.song); }
    else if (S.group >= W0.g.length && alive === 0) {
      S.lock = false; S.shots = [];
      if (S.wave === w.length - 1) { S.clear = 1; S.p.inv = 9999; AudioSys.play(null); sfx('fanfare'); } else { S.go = 200; }
    }
  } else if (!S.clear && S.wave + 1 < w.length && S.cam >= Math.min(max, w[S.wave + 1].x)) { S.wave++; S.group = 0; S.gap = 10; S.lock = true; S.go = 0; }
}
function updateCam() {
  if (S.lock || S.clear) return;
  const next = S.D.waves[S.wave + 1], lim = Math.min(S.bg.w - W, next && !S.D.boss ? next.x : 1e9);
  const want = clamp(S.p.x - 158, S.cam, S.D.boss ? 68 : lim);
  S.cam += Math.min(want - S.cam, Math.max(2.4, (want - S.cam) * .1));
}
function stepWorld() {
  S.t++;
  if (S.shake > 0) S.shake -= .5; if (S.flash > 0) S.flash--;
  if (S.cut) {
    const c = S.cut; c.t++;
    if (c.t > 12 && (Input.hit('atk') || Input.hit('start') || Input.hit('jump') || Input.hit('heavy') || (c.foe && c.t > 130) || c.t > 420)) { c.i++; c.t = 0; sfx('select'); if (c.i >= c.lines.length) { S.cut = null; if (c.then) c.then(); Input.clear(); } }
  }
  for (const f of S.fx) { f.t++; if (f.vx) f.x += f.vx; if (f.vz != null) { f.z += f.vz; if (f.g) f.vz -= f.g; if (f.z < 0) { f.z = 0; f.vz *= -.4; } } if (f.k === 'n') f.z += .45; }
  S.fx = S.fx.filter(f => f.t < f.life);
  if (S.stop > 0) { S.stop--; return; }
  if (S.slow > 0) { S.slow--; if (S.slow % 3) return; }
  if (S.banner > 0) S.banner--; if (S.moveT > 0) S.moveT--; if (S.callT > 0) S.callT--; if (S.comboT > 0 && --S.comboT === 0) { if (S.combo >= 5) addScore(S.combo * 50, S.p); S.combo = 0; }
  if (S.targetT > 0) S.targetT--; if (S.go > 0) { S.go--; if (S.go % 40 === 39) sfx('go'); if (S.go === 1) S.go = 200; } if (S.vBan > 0) S.vBan--;
  if (S.virtue && --S.virtueT <= 0) S.virtue = null;
  if (S.hurtHud > S.p.hp) S.hurtHud = Math.max(S.p.hp, S.hurtHud - .7); else S.hurtHud = S.p.hp;
  for (const a of S.acts) { if (a.inv > 0) a.inv--; if (a.flash > 0) a.flash--; if (a.shake > 0) a.shake--; }
  updatePlayer(S.p);
  for (const e of S.acts) if (e.team === 'e' && !e.gone) {
    if (e.state === 'fallen') { e.x = clamp(e.x + e.vx, S.cam + 40, S.cam + W - 40); e.z += e.vz; e.vz -= .27; e.t++; if (e.z <= 0) { e.z = 0; if (!e.bounced) { e.bounced = true; e.vz = 1.6; sfx('fall'); dust(e.x, e.y, 8); } else { e.vx = 0; e.vz = 0; if (e.an === 'air') { e.play('down'); e.t = 0; } } } if (e.an === 'down' && e.t > 80) { e.state = 'kneel'; e.face = sgn(S.p.x - e.x); e.play('kneel'); } e.animate(); continue; }
    updateEnemy(e);
  }
  S.acts = S.acts.filter(a => !a.gone);
  updateItems(); updateShots(); updateWaves(); updateCam();
  if (S.clear) { S.clear++; if (S.clear === 60 && S.p.state === 'free') { S.p.go('win', 'victory'); } if (S.clear > 60 && S.p.state === 'free') S.p.go('win', 'victory'); if (S.clear > 260) { Run.hp = Math.min(S.p.max, S.p.hp + 40); Game.go('page', S.n + 2); S.clear = -1e9; } }
  if (S.ending === 2 && ++S.endT > 300) { S.ending = 3; Game.go('end'); }
  Run.time++;
}
