'use strict';
/* Sound: a small WebAudio synth. The tunes are original, written in the
   dorian mode and lilting 6/8 of a 14th-century saltarello. */
const AudioSys = (() => {
  let ctx, master, mus, sfx, echo, noiseBuf, song = null, timer = null, muted = false;
  try { muted = localStorage.getItem('fdb-mute') === '1'; } catch (e) { /* storage blocked */ }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : .8;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    master.connect(comp); comp.connect(ctx.destination);
    mus = ctx.createGain(); mus.gain.value = .5; mus.connect(master);
    sfx = ctx.createGain(); sfx.gain.value = .9; sfx.connect(master);
    // the echo that every 16-bit soundtrack had
    echo = ctx.createDelay(1); echo.delayTime.value = .21;
    const fb = ctx.createGain(); fb.gain.value = .34;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    const wet = ctx.createGain(); wet.gain.value = .4;
    echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(wet); wet.connect(mus);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (song) { const s = song.name; song = null; play(s); }
  }

  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const parse = s => s.trim().split(/[\s|]+/).map(t => { const [n, d] = t.split(':'); return [n === '-' ? null : midi(n), +d]; });

  function env(g, t, a, peak, d, sus, len, r) {
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak * sus), t + a + d);
    g.gain.setValueAtTime(Math.max(.0002, peak * sus), Math.max(t + a + d, t + len));
    g.gain.exponentialRampToValueAtTime(.0001, Math.max(t + a + d, t + len) + r);
  }
  function tone(type, f, t, len, vol, o = {}) {
    const os = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    os.type = type; os.frequency.setValueAtTime(f, t);
    if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + (o.tt || len));
    if (o.det) os.detune.value = o.det;
    if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(o.vib, t + Math.min(.25, len)); l.connect(lg); lg.connect(os.detune); l.start(t); l.stop(t + len + .3); }
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(o.lp || 9000, t); if (o.lpTo) fl.frequency.exponentialRampToValueAtTime(o.lpTo, t + len);
    env(g, t, o.a || .005, vol, o.d || .08, o.s == null ? .7 : o.s, len, o.r || .05);
    os.connect(fl); fl.connect(g); g.connect(o.out || sfx); if (o.echo) g.connect(echo);
    os.start(t); os.stop(t + Math.max(len, (o.a || .005) + (o.d || .08)) + (o.r || .05) + .05);
  }
  function noise(t, len, vol, type, f, o = {}) {
    const n = ctx.createBufferSource(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    n.buffer = noiseBuf; n.loop = true; fl.type = type; fl.Q.value = o.q || 1;
    fl.frequency.setValueAtTime(f, t); if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + len);
    g.gain.setValueAtTime(o.a ? .0001 : vol, t); if (o.a) g.gain.linearRampToValueAtTime(vol, t + o.a);
    g.gain.exponentialRampToValueAtTime(.0001, t + len);
    n.connect(fl); fl.connect(g); g.connect(o.out || sfx); n.start(t, Math.random() * .5); n.stop(t + len + .02);
  }

  const INST = {
    shawm: (m, t, l, v) => { tone('sawtooth', hz(m), t, l * .86, v * .34, { lp: 2600, vib: 16, a: .02, d: .1, s: .7, out: mus, echo: 1 }); tone('square', hz(m), t, l * .86, v * .16, { lp: 1800, det: 7, a: .02, out: mus }); },
    flute: (m, t, l, v) => { tone('triangle', hz(m), t, l * .9, v * .62, { vib: 12, a: .03, d: .1, s: .8, out: mus, echo: 1 }); tone('square', hz(m), t, l * .5, v * .05, { lp: 1500, out: mus }); },
    lute: (m, t, l, v) => { tone('triangle', hz(m), t, .05, v * .5, { d: .28, s: .02, r: .05, out: mus, echo: 1 }); tone('sawtooth', hz(m), t, .03, v * .2, { d: .16, s: .02, lp: 3200, lpTo: 600, out: mus }); },
    bass: (m, t, l, v) => { tone('triangle', hz(m), t, l * .8, v * .8, { d: .12, s: .55, out: mus }); tone('square', hz(m), t, l * .4, v * .14, { lp: 500, out: mus }); },
    drone: (m, t, l, v) => { tone('sawtooth', hz(m), t, l, v * .11, { lp: 700, a: .1, out: mus }); tone('sawtooth', hz(m + 7), t, l, v * .08, { lp: 800, det: 5, a: .1, out: mus }); },
  };

  /* The heavy band: snarling horns, driven low strings, chanting, war drums and an
     anvil in a big hall. Built the first time a song asks for it. */
  let hall = null;
  function openHall() {
    if (!hall) {
      const out = ctx.createGain(), dry = ctx.createGain(), send = ctx.createGain(), rev = ctx.createConvolver(), drive = ctx.createWaveShaper(), growl = ctx.createWaveShaper(), cab = ctx.createBiquadFilter();
      const n = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const k = i / n; lp += (Math.random() * 2 - 1 - lp) * (.55 - .45 * k); d[i] = lp * Math.pow(1 - k, 3.2); } }
      rev.buffer = ir; send.gain.value = .3;
      const curve = new Float32Array(1025); for (let i = 0; i < 1025; i++) curve[i] = Math.tanh((i / 512 - 1) * 5) * .5;
      drive.curve = curve; drive.oversample = '2x'; cab.type = 'lowpass'; cab.frequency.value = 2900;
      const bite = new Float32Array(1025); for (let i = 0; i < 1025; i++) bite[i] = Math.tanh((i / 512 - 1) * 2.6) * .62; // the brass is pushed until it snarls
      growl.curve = bite; growl.oversample = '2x'; growl.connect(dry);
      drive.connect(cab); cab.connect(dry); dry.connect(out); dry.connect(send); send.connect(rev); rev.connect(out); out.connect(mus);
      hall = { out, dry, drive, growl };
    }
    hall.out.gain.cancelScheduledValues(ctx.currentTime); hall.out.gain.setValueAtTime(1, ctx.currentTime);
  }
  function stack(voices, t, len, vol, o) { // many oscillators through one filter: a section, not a soloist
    const g = ctx.createGain(), fl = ctx.createBiquadFilter(), end = t + Math.max(len, o.a + o.d) + o.r + .05;
    fl.type = 'lowpass'; fl.Q.value = o.q || .7; fl.frequency.setValueAtTime(o.f0, t); fl.frequency.exponentialRampToValueAtTime(o.f1, t + o.a + .02); fl.frequency.exponentialRampToValueAtTime(o.f2, t + o.a + .02 + Math.max(.05, len * .7));
    env(g, t, o.a, vol, o.d, o.s, len, o.r);
    for (const [m, det, type] of voices) {
      const os = ctx.createOscillator(); os.type = type || 'sawtooth'; os.frequency.setValueAtTime(hz(m), t); os.detune.setValueAtTime(det - (o.scoop || 0), t);
      if (o.scoop) os.detune.linearRampToValueAtTime(det, t + .07);
      os.connect(fl); os.start(t); os.stop(end);
    }
    if (o.formants) for (const [f, q, a] of o.formants) { const b = ctx.createBiquadFilter(), bg = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; bg.gain.value = a; fl.connect(b); b.connect(bg); bg.connect(g); } else fl.connect(g);
    g.connect(o.out || hall.dry);
  }
  Object.assign(INST, {
    horns: (m, t, l, v) => stack([[m, -9], [m, 8], [m - 12, -6], [m - 12, 6], [m - 24, 0, 'square']], t, l * .88, v * .29, { a: .014, d: .12, s: .72, r: .08, f0: 500, f1: 4000, f2: 1700, q: 1.8, scoop: 10, out: hall.growl }),
    trombones: (m, t, l, v) => stack([[m, -8], [m, 8], [m + 7, 3], [m + 12, -5]], t, l * .9, v * .3, { a: .014, d: .18, s: .65, r: .08, f0: 300, f1: 2400, f2: 900, q: 2.2, out: hall.growl }),
    chug: (m, t, l, v) => stack([[m, -5], [m, 6], [m + 7, 0]], t, l * .55, v * .34, { a: .004, d: .07, s: .35, r: .03, f0: 1900, f1: 1500, f2: 420, out: hall.drive }),
    chant: (m, t, l, v) => { stack([[m, -14], [m, 12], [m + .08, 3], [m - 12, -6]], t, l * .85, v * .8, { a: .03, d: .12, s: .7, r: .09, f0: 1200, f1: 3200, f2: 2200, scoop: 60, formants: [[470, 4, 1], [860, 6, .8], [2450, 8, .3]] }); noise(t, .07, v * .1, 'bandpass', 1300, { out: hall.dry }); },
    skin: (m, t, l, v) => { tone('sine', 235, t, .03, v * 1.5, { to: 118, tt: .06, a: .002, d: .13, s: .01, out: hall.dry }); noise(t, .045, v * 1.1, 'bandpass', 1100, { out: hall.dry }); },
    war: (m, t, l, v) => { tone('sine', 128, t, .1, v * 1.25, { to: 41, tt: .13, a: .002, d: .26, s: .01, out: hall.dry }); tone('triangle', 74, t, .06, v * .5, { to: 50, tt: .2, a: .002, d: .3, s: .01, out: hall.dry }); noise(t, .06, v * .5, 'lowpass', 1500, { to: 200, out: hall.dry }); },
    timp: (m, t, l, v) => { tone('sine', hz(m) * 1.1, t, .08, v * 1.05, { to: hz(m), tt: .05, a: .002, d: .5, s: .01, out: hall.dry }); tone('sine', hz(m) * 1.5, t, .04, v * .28, { a: .002, d: .28, s: .01, out: hall.dry }); noise(t, .04, v * .3, 'bandpass', 700, { out: hall.dry }); },
    anvil: (m, t, l, v) => { for (const [k, a, d] of [[1, 1, .5], [1.51, .8, .38], [2.27, .7, .3], [3.13, .5, .2], [4.36, .35, .12]]) tone('sine', 1320 * k, t, .01, v * a * .23, { a: .001, d, s: .001, out: hall.dry }); noise(t, .03, v * .5, 'highpass', 4200, { out: hall.dry }); },
    crash: (m, t, l, v) => { noise(t, 1.9, v * .5, 'highpass', 3600, { out: hall.dry }); noise(t, .5, v * .5, 'lowpass', 900, { to: 90, out: hall.dry }); },
  });

  const DRUM = {
    x: (t, v) => { tone('sine', 130, t, .06, v * .9, { to: 48, tt: .1, d: .12, s: .01, out: mus }); noise(t, .03, v * .14, 'lowpass', 900, { out: mus }); },
    o: (t, v) => { tone('sine', 210, t, .04, v * .5, { to: 120, tt: .07, d: .08, s: .01, out: mus }); noise(t, .05, v * .12, 'bandpass', 1500, { out: mus }); },
    t: (t, v) => noise(t, .07, v * .16, 'highpass', 6500, { out: mus }),
    s: (t, v) => { noise(t, .12, v * .34, 'bandpass', 1900, { out: mus, q: .7 }); tone('sine', 190, t, .03, v * .3, { d: .05, s: .01, out: mus }); },
  };

  const SALT = 'D5:2 E5:1 F5:2 G5:1 | A5:3 A5:2 G5:1 | F5:2 G5:1 F5:1 E5:1 D5:1 | E5:3 C5:3 | D5:2 E5:1 F5:2 G5:1 | A5:2 B5:1 C6:2 B5:1 | A5:1 G5:1 F5:1 E5:2 C5:1 | D5:5 -:1';
  const SALT2 = 'A5:2 D6:1 D6:2 C6:1 | B5:2 C6:1 A5:3 | G5:2 A5:1 B5:1 A5:1 G5:1 | A5:3 E5:3 | F5:2 A5:1 G5:2 F5:1 | E5:2 G5:1 F5:2 E5:1 | D5:1 E5:1 F5:1 E5:2 C5:1 | D5:5 -:1';
  const BORGO = 'G5:2 A5:1 B5:2 A5:1 | G5:1 F5:1 E5:1 D5:3 | E5:2 F5:1 G5:2 E5:1 | F5:3 D5:3 | G5:2 A5:1 B5:2 C6:1 | D6:3 B5:2 G5:1 | A5:1 G5:1 F5:1 A5:2 F5:1 | G5:5 -:1';
  const BORGO2 = 'D6:2 B5:1 D6:2 B5:1 | C6:1 B5:1 A5:1 F5:3 | A5:2 C6:1 B5:2 A5:1 | G5:3 D5:3 | E5:2 G5:1 F5:2 A5:1 | G5:2 B5:1 A5:1 G5:1 F5:1 | E5:1 F5:1 G5:1 F5:2 E5:1 | D5:3 -:3';
  const chord = { D: ['D3', 'A3', 'D4', 'F4'], C: ['C3', 'G3', 'C4', 'E4'], F: ['F2', 'C4', 'F4', 'A4'], G: ['G2', 'D4', 'G4', 'B4'], A: ['A2', 'E4', 'A4', 'C5'], E: ['E3', 'B3', 'E4', 'G4'], Bb: ['Bb2', 'D4', 'F4', 'Bb4'], X: ['A2', 'E4', 'G4', 'C#5'], d: ['D3', 'A3', 'D4', 'F4'], g: ['G2', 'D4', 'G4', 'Bb4'] };
  const six = r => r.split('').flatMap(k => [[0, k, 0], [1, k, 2], [2, k, 3], [3, k, 1], [4, k, 3], [5, k, 2]]);
  const SONGS = {
    title: { u: .24, bar: 6, lead: 'lute', tr: -12, mel: [SALT, SALT2], ch: ['DDDCDFAD', 'DGGAFCAD'], arp: .7, bass: 0, drums: ['t-----'], drone: 38, vol: .9 },
    page: { u: .27, bar: 6, lead: 'flute', tr: -5, mel: [BORGO2, BORGO], ch: ['GFFGCGCG', 'GGCDGGFG'], arp: .8, bass: 0, drums: ['------'], drone: 43, vol: .8 },
    vigna: { u: .152, bar: 6, lead: 'shawm', mel: [SALT, SALT, SALT2, SALT2], ch: ['DDDCDFAD', 'DDDCDFAD', 'DGGAFCAD', 'DGGAFCAD'], arp: .5, bass: 1, drums: ['xtoxto', 'xtoxoo'], drone: 38, vol: 1 },
    borgo: { u: .144, bar: 6, lead: 'shawm', mel: [BORGO, BORGO, BORGO2, BORGO2], ch: ['GGCDGGFG', 'GGCDGGFG', 'GFFGCGCG', 'GFFGCGCG'], arp: .6, bass: 1, drums: ['xttsto', 'xttsoo'], drone: 31, vol: 1 },
    piazza: { u: .134, bar: 6, lead: 'shawm', tr: 3, mel: [SALT2, SALT, SALT2, BORGO], ch: ['DGGAFCAD', 'DDDCDFAD', 'DGGAFCAD', 'GGCDGGFG'], arp: .6, bass: 1, drums: ['xtsxts', 'xotxss'], drone: 38, vol: 1 },
    boss: { u: .126, bar: 8, lead: 'shawm', mel: ['D5:3 Eb5:1 D5:2 A4:2 | Bb4:3 A4:1 G4:2 A4:2 | D5:2 F5:2 Eb5:2 D5:2 | C#5:4 A4:4 | D5:3 F5:1 A5:2 G5:2 | F5:2 Eb5:2 D5:2 C#5:2 | D5:1 Eb5:1 F5:1 G5:1 A5:2 C#5:2 | D5:7 -:1', 'A5:3 Bb5:1 A5:2 F5:2 | G5:3 F5:1 Eb5:2 G5:2 | F5:1 G5:1 F5:1 Eb5:1 D5:2 F5:2 | E5:4 C#5:4 | D5:2 D6:2 C6:2 A5:2 | Bb5:2 A5:2 G5:2 F5:2 | Eb5:1 F5:1 Eb5:1 D5:1 C#5:2 E5:2 | D5:7 -:1'], ch: ['dgdXdgXd', 'dgdXdgXd'], arp: .5, bass: 2, drums: ['x-tss-xo', 'xxtss-ss'], drone: 38, vol: 1.05 },
    // test piece, not used by the game yet: hear it in music-test.html
    ferro: { u: .146, vol: .9, hall: 1, make: forge, mel: [
      'E4:3 E4:1 E4:2 G4:2 A4:6 -:2 | B4:4 A4:2 G4:2 E4:6 -:2 | E4:3 E4:1 E4:2 G4:2 A4:8 | D5:6 A4:2 B4:6 -:2 | D5:3 D5:1 B4:2 D5:2 A4:6 -:2 | B4:3 A4:1 G4:4 E4:6 -:2 | G4:3 G4:1 G4:2 A4:2 B4:4 D5:4 | D5:2 B4:2 E4:10 -:2',
      'E5:6 D5:2 B4:6 -:2 | A4:3 B4:1 D5:4 B4:6 -:2 | E5:6 D5:2 A4:6 -:2 | G4:3 A4:1 B4:4 E4:6 -:2 | G4:3 A4:1 G4:4 B4:8 | A4:3 B4:1 A4:4 D5:8 | E5:4 B4:4 D5:4 G5:4 | E5:4 E5:2 E5:2 E5:6 -:2',
      'E4:2 E4:2 G4:4 E4:4 -:4 | D4:2 D4:2 E4:8 -:4 | E4:2 E4:2 G4:4 A4:4 -:4 | G4:2 D4:2 E4:8 -:4 | A4:2 A4:2 B4:4 G4:4 -:4 | A4:2 G4:2 E4:8 -:4 | B4:2 B4:2 D5:4 B4:4 -:4 | A4:2 G4:2 B4:8 -:4'] },
  };
  /* Sections of FERRO E FUOCO. Sixteen steps to the bar, two chords to the bar.
     Digits in a drum line are loudness, 9 the hardest. */
  function forge(s) {
    const ROOT = { E: 40, G: 43, A: 45, B: 47, D: 50 }; // roots and fifths only: with no third a chord is neither glad nor sad, just hard
    const T1 = 'EA GE EA DB DA GE GG EE', T2 = 'EE DE EA GE GE AD EG EE', T3 = 'EE EE EA EE EG EE GG BB';
    const RIDE = '9.459.459.459.67', FILL = '9.459.4596789789', SKIN = '..7.67....7.6767';
    const ev = [], put = (u, i, m, d, v) => ev.push([u, i, m, d, v]), low = k => ROOT[k] - (ROOT[k] > 45 ? 12 : 0);
    let at = 0;
    const line = (inst, tune, tr, v) => { let u = at; for (const [n, d] of tune) { if (n != null) put(u, inst, n + tr, d, v); u += d; } };
    const hits = (u, inst, pat, m, v) => [...pat].forEach((c, i) => { if (c !== '.') put(u + i, inst, m, 1, v * c / 9); });
    const each = (ch, fn) => { ch.split(' ').forEach((c, b) => fn(at + b * 16, c, b)); at += ch.split(' ').length * 16; };
    const gallop = (u, c, v) => [...c].forEach((k, h) => [0, 2, 3, 4, 6, 7].forEach(i => put(u + h * 8 + i, 'chug', low(k), i % 4 ? 1 : 2, v * (i % 4 ? .75 : 1))));
    const growl = (u, c, v) => { if (c[0] === c[1]) put(u, 'trombones', low(c[0]), 14, v); else [...c].forEach((k, h) => put(u + h * 8, 'trombones', low(k), 7, v)); };
    const shout = (u, c, v) => [...c].forEach((k, h) => { put(u + h * 8, 'chant', low(k) + 12, 3, v); put(u + h * 8, 'chant', low(k) + 19, 3, v * .7); });
    const drums = (u, c, b, v) => { hits(u, 'war', b % 4 === 3 ? FILL : RIDE, 0, v); hits(u, 'timp', b % 2 ? '9.......9...7.7.' : '9.......7.......', low(c[0]), v * .7); hits(u, 'anvil', '....9.......9...', 0, v); };

    put(0, 'crash', 0, 1, 1);                                              // the drums come first
    each('EE EE EE EE', (u, c, b) => { hits(u, 'war', b === 3 ? FILL : RIDE, 0, 1); hits(u, 'timp', '9.......9...7.7.', 40, .7); if (b > 1) { gallop(u, c, .8); hits(u, 'anvil', '....9.......9...', 0, .9); } });
    line('horns', s.m[0], 0, 1); put(at, 'crash', 0, 1, 1);                // horns in unison, low and blunt
    each(T1, (u, c, b) => { drums(u, c, b, 1.2); gallop(u, c, .9); growl(u, c, .7); });
    line('horns', s.m[0], 0, .9); line('horns', s.m[0], -5, .6); put(at, 'crash', 0, 1, 1); // again in bare parallel fourths, with shouts
    each(T1, (u, c, b) => { drums(u, c, b, 1.2); hits(u, 'skin', SKIN, 0, .8); gallop(u, c, .9); growl(u, c, .8); shout(u, c, .9); });
    line('chant', s.m[2], -12, 1.25); line('chant', s.m[2], -17, .8); put(at, 'crash', 0, 1, .8); // the war chant: voices, and drums that answer
    each(T3, (u, c, b) => {
      hits(u, 'war', '9...9...9...9.99', 0, 1.25); hits(u, 'skin', b % 2 ? '..6.66..6.6.9999' : '..6.66..6.6.9.99', 0, .9); hits(u, 'timp', '9.......9...9.9.', low(c[0]), .7); hits(u, 'anvil', '............9...', 0, .9);
      if (b > 3) { gallop(u, c, .8); growl(u, c, .7); put(u + 12, 'horns', ROOT[c[1]] + 12, 1, .8); put(u + 14, 'horns', ROOT[c[1]] + 12, 2, .9); }
    });
    ['9...9...9...9...', '9...9...9...9...', '9.9.9.9.9.9.9.9.', '99999999........'].forEach((pat, b) => { // stamping, faster and faster, then a held breath
      const k = 'EGAB'[b], u = at + b * 16; hits(u, 'war', pat, 0, 1 + b * .1); hits(u, 'timp', pat, low(k), .6); hits(u, 'skin', b === 3 ? '99999999........' : '..7...7...7...77', 0, .8);
      const d = b < 2 ? 4 : 2; for (let i = 0; i < (b === 3 ? 8 : 16); i += d) { put(u + i, 'trombones', low(k), d * .7, .9); put(u + i, 'chug', low(k), d, 1); put(u + i, 'horns', ROOT[k] + 12, d * .6, .6 + b * .1); put(u + i, 'chant', low(k) + 12, d * .7, .9); }
    });
    at += 64; hits(at - 4, 'anvil', '9...', 0, 1.2);
    line('horns', s.m[1], 0, 1); line('horns', s.m[1], -5, .65); line('chant', s.m[1], -12, .8); put(at, 'crash', 0, 1, 1.2); // everything at once
    each(T2, (u, c, b) => { drums(u, c, b, 1.3); hits(u, 'skin', SKIN, 0, .95); hits(u, 'anvil', '........7.....7.', 0, .9); gallop(u, c, 1); growl(u, c, 1); if (b % 4 === 0) put(u, 'crash', 0, 1, .8); });
    ev.sort((a, b) => a[0] - b[0]);
    return { ev, len: at };
  }
  for (const s of Object.values(SONGS)) { s.m = s.mel.map(parse); }

  function build(s) { // flatten one full pass into timed events
    const ev = []; let base = 0;
    s.m.forEach((mel, sec) => {
      let u = base;
      for (const [n, d] of mel) { if (n != null) ev.push([u, s.lead, n + (s.tr || 0), d, 1]); u += d; }
      s.ch[sec].split('').forEach((c, b) => {
        const at = base + b * s.bar, ch = chord[c].map(midi), tr = s.tr || 0, low = tr % 12 ? tr : 0;
        if (s.arp) for (let i = 0; i < s.bar; i++) ev.push([at + i, 'lute', ch[[0, 2, 3, 1, 3, 2, 1, 2][i]] + low + (i ? 0 : 0), 1, s.arp * .62]);
        if (s.bass === 1) for (const [i, k, d] of [[0, 0, 2], [3, 1, 2], [5, 0, 1]]) ev.push([at + i, 'bass', ch[k] + low - 12, d, .75]);
        if (s.bass === 2) for (let i = 0; i < 8; i++) ev.push([at + i, 'bass', ch[0] + low - 12 + (i === 3 ? 1 : i === 6 ? 12 : 0), 1, .7]);
        ev.push([at, 'drone', s.drone + low, s.bar, 1]);
        const dr = s.drums[(b & 3) === 3 && s.drums[1] ? 1 : 0];
        for (let i = 0; i < s.bar; i++) if (DRUM[dr[i]]) ev.push([at + i, 'drum', dr[i], 1, i % 3 ? .55 : .9]);
      });
      base += s.ch[sec].length * s.bar;
    });
    ev.sort((a, b) => a[0] - b[0]);
    return { ev, len: base };
  }
  function play(name) {
    if (song && song.name === name) return;
    stop(); song = { name };
    if (!ctx || !name) return;
    const s = SONGS[name], b = s.make ? s.make(s) : build(s);
    if (s.hall) openHall();
    Object.assign(song, { s, ev: b.ev, len: b.len, i: 0, t0: ctx.currentTime + .08, rate: 1 });
    mus.gain.cancelScheduledValues(ctx.currentTime); mus.gain.setValueAtTime(.5, ctx.currentTime);
    timer = setInterval(sched, 40); sched();
  }
  function sched() {
    if (!song || !song.ev || ctx.state !== 'running') return;
    const u = song.s.u;
    if (song.t0 + song.ev[Math.min(song.i, song.ev.length - 1)][0] * u < ctx.currentTime - .5) song.t0 = ctx.currentTime + .05 - song.ev[Math.min(song.i, song.ev.length - 1)][0] * u; // tab was asleep
    for (;;) {
      if (song.i >= song.ev.length) { song.i = 0; song.t0 += song.len * u; }
      const e = song.ev[song.i], t = song.t0 + e[0] * u;
      if (t > ctx.currentTime + .16) break;
      const v = e[4] * song.s.vol;
      if (e[1] === 'drum') DRUM[e[2]](Math.max(t, ctx.currentTime), v); else INST[e[1]](e[2], Math.max(t, ctx.currentTime), e[3] * u, v * .5);
      song.i++;
    }
  }
  function stop(fade) {
    clearInterval(timer); timer = null; song = null;
    if (hall) hall.out.gain.setTargetAtTime(0, ctx.currentTime, fade || .06);
    if (ctx && fade) mus.gain.linearRampToValueAtTime(.0001, ctx.currentTime + fade);
  }

  const bell = (t, f, v, l) => { for (const [k, a] of [[1, 1], [2.76, .6], [5.4, .35], [8.9, .2]]) tone('sine', f * k, t, .01, v * a, { d: l / Math.sqrt(k), s: .001 }); };
  const FX = {
    swish: t => noise(t, .13, .3, 'bandpass', 900, { to: 3800, q: 1.4, a: .03 }),
    heavy: t => { noise(t, .24, .42, 'bandpass', 400, { to: 2600, q: 1.1, a: .06 }); },
    hit: t => { noise(t, .07, .5, 'lowpass', 2600, { to: 500 }); tone('square', 190, t, .03, .28, { to: 60, tt: .08, d: .07, s: .01, lp: 1400 }); },
    slash: t => { noise(t, .09, .34, 'highpass', 2600); noise(t, .1, .45, 'lowpass', 1800, { to: 300 }); tone('sine', 150, t, .03, .45, { to: 45, tt: .1, d: .1, s: .01 }); },
    big: t => { noise(t, .22, .55, 'lowpass', 1500, { to: 120 }); tone('sine', 120, t, .06, .8, { to: 32, tt: .2, d: .2, s: .01 }); noise(t, .06, .3, 'highpass', 3000); },
    clang: t => { bell(t, 620, .16, .22); noise(t, .05, .3, 'highpass', 3500); },
    parry: t => { bell(t, 1180, .24, .8); bell(t + .02, 1770, .12, .7); noise(t, .08, .4, 'highpass', 4000); },
    hurt: t => { tone('sawtooth', 260, t, .1, .26, { to: 120, tt: .16, lp: 1200, d: .1, s: .3 }); noise(t, .08, .4, 'lowpass', 1400); },
    ko: t => { tone('sawtooth', 330, t, .24, .2, { to: 90, tt: .36, lp: 1500, d: .2, s: .4 }); },
    fall: t => { noise(t, .16, .5, 'lowpass', 500, { to: 90 }); tone('sine', 85, t, .04, .6, { to: 36, tt: .12, d: .12, s: .01 }); },
    jump: t => tone('triangle', 210, t, .06, .2, { to: 420, tt: .1, d: .07, s: .1 }),
    grab: t => noise(t, .07, .36, 'bandpass', 700),
    throw: t => noise(t, .2, .34, 'bandpass', 500, { to: 1500, a: .04 }),
    break: t => { for (let i = 0; i < 4; i++) noise(t + i * .035, .08, .4 - i * .07, 'bandpass', 900 + i * 400, { q: 2.5 }); tone('square', 120, t, .03, .2, { to: 50, tt: .08, d: .05, s: .01, lp: 900 }); },
    coin: t => { tone('square', 988, t, .05, .12, { d: .04 }); tone('square', 1319, t + .06, .1, .12, { d: .14, s: .05 }); },
    eat: t => { for (let i = 0; i < 3; i++) tone('square', 440 * Math.pow(1.26, i), t + i * .06, .05, .12, { d: .05 }); },
    virtue: t => { [0, 4, 7, 12, 16].forEach((n, i) => tone('square', hz(69 + n), t + i * .06, .1, .1, { d: .1, s: .3, lp: 4000 })); bell(t + .3, 1400, .12, .9); },
    special: t => { tone('sawtooth', 110, t, .4, .22, { to: 880, tt: .4, lp: 2400, d: .3, s: .7 }); noise(t, .6, .3, 'bandpass', 500, { to: 4000, a: .2 }); },
    select: t => tone('square', 660, t, .04, .12, { d: .06, s: .1 }),
    start: t => { [62, 69, 74].forEach((n, i) => tone('square', hz(n), t + i * .08, .12, .14, { d: .14, s: .3, lp: 3000 })); noise(t + .16, .3, .2, 'highpass', 4000); },
    go: t => { tone('square', 784, t, .05, .1); tone('square', 1046, t + .09, .08, .1); },
    danger: t => { tone('square', 233, t, .1, .16, { lp: 1600 }); tone('square', 220, t + .1, .14, .16, { lp: 1600 }); },
    slam: t => { noise(t, .4, .7, 'lowpass', 700, { to: 60 }); tone('sine', 90, t, .1, .9, { to: 26, tt: .35, d: .3, s: .01 }); },
    crowd: t => { noise(t, 1.6, .16, 'bandpass', 900, { to: 1300, a: .5, q: .6 }); noise(t, 1.4, .1, 'bandpass', 2200, { a: .4, q: .8 }); },
    fanfare: t => { [[62, 0, .14], [62, .16, .14], [69, .32, .14], [74, .48, .3], [72, .82, .14], [74, .98, .7]].forEach(([n, d, l]) => { for (const o of [0, -5, -12]) tone('sawtooth', hz(n + o), t + d, l, .11, { lp: 2400, a: .015, d: .1, s: .7 }); }); },
    over: t => { [69, 65, 62, 57, 50].forEach((n, i) => tone('triangle', hz(n), t + i * .26, .24, .3, { d: .2, s: .5, r: .2 })); },
    page: t => noise(t, .28, .22, 'highpass', 1800, { to: 5000, a: .1 }),
  };
  return {
    init, play, stop,
    sfx(n) { if (ctx && !muted && ctx.state === 'running') FX[n](ctx.currentTime + .001); },
    toggle() { muted = !muted; try { localStorage.setItem('fdb-mute', muted ? '1' : '0'); } catch (e) { /* storage blocked */ } if (master) master.gain.value = muted ? 0 : .8; return muted; },
    get muted() { return muted; },
    duck(on) { if (ctx) mus.gain.setTargetAtTime(on ? .14 : .5, ctx.currentTime, .05); },
  };
})();
const sfx = n => AudioSys.sfx(n);
