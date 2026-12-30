'use strict';
/* Wiring: keyboard, gamepad, touch, scaling and the fixed-step loop. */
(() => {
  const crt = document.getElementById('crt'), stageEl = document.getElementById('stage');
  const wake = () => { AudioSys.init(); if (Game.state === 'title' && Game.t < 5) AudioSys.play('title'); };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyM' && !e.repeat) { AudioSys.init(); AudioSys.toggle(); return; }
    if (e.code === 'KeyT' && !e.repeat) { crt.hidden = !crt.hidden; try { localStorage.setItem('fdb-crt', crt.hidden ? '0' : '1'); } catch (x) { /* storage blocked */ } return; }
    const a = Input.map[e.code]; if (!a) return;
    e.preventDefault(); wake(); if (!e.repeat) Input.down(a);
  });
  addEventListener('keyup', e => { const a = Input.map[e.code]; if (a) Input.up(a); });
  addEventListener('blur', () => { Input.held = {}; if (Game.state === 'play' && !Game.paused && S && !S.ending) { Game.paused = true; AudioSys.duck(true); } });
  addEventListener('pointerdown', wake);
  screenC.addEventListener('pointerdown', () => { if (Game.state !== 'play') { Input.down('start'); Input.up('start'); } });
  try { crt.hidden = localStorage.getItem('fdb-crt') !== '1'; } catch (e) { /* storage blocked */ }

  // touch: a stick on the left, five buttons on the right
  const pad = document.getElementById('touch');
  if (matchMedia('(pointer: coarse)').matches) {
    pad.hidden = false; document.body.classList.add('touch');
    const stick = document.getElementById('stick'), knob = stick.firstElementChild; let id = null;
    const set = (k, on) => { if (on && !Input.held[k]) Input.down(k); else if (!on && Input.held[k]) Input.up(k); };
    const move = e => { const r = stick.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; set('left', x < -.3); set('right', x > .3); set('up', y < -.3); set('down', y > .3); knob.style.transform = `translate(${clamp(x, -1, 1) * 34}px,${clamp(y, -1, 1) * 34}px)`; };
    stick.addEventListener('pointerdown', e => { id = e.pointerId; stick.setPointerCapture(id); move(e); });
    stick.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
    const end = () => { id = null; for (const k of ['left', 'right', 'up', 'down']) set(k, false); knob.style.transform = ''; };
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    for (const b of pad.querySelectorAll('button')) { b.addEventListener('pointerdown', e => { e.preventDefault(); wake(); Input.down(b.dataset.k); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => Input.up(b.dataset.k)); }
  }

  const gpPrev = {}; // standard mapping
  function pollPad() {
    const gp = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!gp) return;
    const b = i => gp.buttons[i] && gp.buttons[i].pressed, ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    const st = { left: b(14) || ax < -.4, right: b(15) || ax > .4, up: b(12) || ay < -.4, down: b(13) || ay > .4, atk: b(2), heavy: b(3), jump: b(0), guard: b(1) || b(5) || b(7), virtue: b(4) || b(6), start: b(9), pause: b(8) };
    for (const k in st) { if (st[k] && !gpPrev[k]) Input.down(k); else if (!st[k] && gpPrev[k]) Input.up(k); gpPrev[k] = st[k]; }
  }

  function fit() { // whole-number scaling in device pixels keeps every pixel square
    const dpr = devicePixelRatio || 1, vw = innerWidth * dpr, vh = innerHeight * dpr, raw = Math.min(vw / W, vh / H), k = raw >= 2 ? Math.floor(raw) : raw;
    stageEl.style.width = W * k / dpr + 'px'; stageEl.style.height = H * k / dpr + 'px'; stageEl.style.setProperty('--px', k / dpr + 'px');
  }
  addEventListener('resize', fit); fit();

  let last = 0, acc = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    acc += Math.min(100, t - last); last = t; pollPad();
    let n = 0; while (acc >= 1000 / 60 && n < 5) { Game.step(); acc -= 1000 / 60; n++; }
    if (n) Game.draw();
  }
  const level = +new URLSearchParams(location.search).get('level');
  if (STAGES[level - 1]) { Game.level = level; Game.newRun(); Game.enter('play', level - 1); } else Game.enter('title');
  requestAnimationFrame(t => { last = t; frame(t); });
})();
