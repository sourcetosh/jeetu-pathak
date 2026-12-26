/* The one night under every page.
   The Journey's star engine (journey/js/sky.js) draws a single sky behind the whole site. Each slide of a page
   names the picture its stars should make (data-scene) and keeps an empty box for it (data-stage): the picture is
   fitted into that box and travels with its slide, so a picture never sits behind words or buttons. Slides of
   words ask for "night", a quiet sky dimmed behind them. Moving to another page, the sky resumes where you left it
   and flows on, so the site never cuts to black.
   On the front page the light is a gate (opts.gate): a single spark, and nothing else until you hold it alight.
   A tap only throws sparks; a hold lights the fire, starts her music and opens the world.
   Two pictures carry a real flame (flame.js, the tapas fire): the light (scene "lamp": the spark, then the fire in a
   ring of nakshatras), and the road of lamps, where your flame waits beside the way to book. Lit once, it stays lit
   from page to page.
   On a first arrival the stars gather into her JP monogram, read from the real logo file, then flow into the page. */
import { createSky } from '../../journey/js/sky.js';
import { build, box, buildSpark, SPARK_BOX, buildMark, MARK_BOX, buildNight } from '../../journey/js/formations.js';
import { Flame, sound, haptic } from './flame.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const wait = ms => new Promise(r => setTimeout(r, ms));
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch {} },
};

const ROAD_BOX = [0.3, -0.11, 1.3, 1.16];
const FULL = [0, 0, 1.6, 1];
let MARK = null; // the logo's pixels, once read
// every picture a page may ask for: the Journey's own (i), or one made here
const REG = {
  mark: { bx: () => MARK_BOX, make: ctx => buildMark(ctx, MARK), place: 'center' },
  lamp: { bx: () => SPARK_BOX, make: ctx => buildSpark(ctx), flame: 'lamp' },
  night: { bx: () => FULL, make: ctx => buildNight(ctx), place: 'full' },
  road: { i: 14, bx: () => ROAD_BOX, flame: 'road', place: 'low' },
  home: { i: 1 }, stars: { i: 2 }, cell: { i: 3 }, stem: { i: 4 }, within: { i: 5 }, lab: { i: 6 },
  book: { i: 7 }, gems: { i: 8 }, sand: { i: 9 }, fire: { i: 10 }, wheel: { i: 11 }, chart: { i: 12 },
};
// on the front page the fire, once lit, blows up and shrinks into a point of light that becomes the North Star
const LEVEL = { lamp: 0, road: 0.62 };
const HOLD = 2; // seconds of holding to catch

export function createWorld(opts = {}) {
  const cv = $('#sky'), ink = $('#ink');
  if (!cv || !ink) return null;
  const small = Math.min(innerWidth, innerHeight) < 560 || innerWidth < 700;
  const secs = $$('[data-scene]');
  const intro = !!opts.intro && !reduce && store.get('jp:arrived') !== '1';
  // the pictures of this page, in order; the one you arrive from comes first
  const keys = [];
  const add = k => { if (REG[k] && !keys.includes(k)) keys.push(k); };
  let saved = null;
  try { saved = JSON.parse(store.get('jp:sky') || 'null'); } catch {}
  if (saved && (Date.now() - saved.at > 20000 || !REG[saved.key])) saved = null;
  if (intro) add('mark'); else if (saved) add(saved.key);
  secs.forEach(s => add(s.dataset.scene));
  if (!keys.length) add('night');
  const IDX = Object.fromEntries(keys.map((k, i) => [k, i]));
  const placeOf = {};
  secs.forEach(s => { if (!placeOf[s.dataset.scene]) placeOf[s.dataset.scene] = s.dataset.place || ''; });
  if (saved && !intro && placeOf[saved.key] === undefined) placeOf[saved.key] = saved.place || '';

  const sky = createSky(cv, ink, {
    reduce, N: small ? 1600 : 2400, count: keys.length, sweep: true,
    fonts: { label: 'Jost, "Helvetica Neue", Arial, sans-serif', labelW: '500', track: .3, it: '"Cormorant Garamond", Georgia, serif', deva: '"Tiro Devanagari Hindi", "Noto Serif Devanagari", serif' },
  });
  const hasFlame = keys.some(k => REG[k].flame);
  const flame = hasFlame ? new Flame({ level: 0, ember: 0, smoke: 0.06, width: 0.54, bed: 0.14, calm: 0.52, purity: 0.42, sparks: 0.4, reduced: reduce }) : null;
  if (flame) { document.body.appendChild(flame.host); flame.show(false); }

  // ---- where each picture sits: beside the words on a wide screen, above them on a phone
  let L = null, built = false, cur = 0;
  const frames = [], forms = [];
  const hdrH = () => (innerWidth < 620 ? 64 : 76);
  const wide = () => innerWidth >= 900;
  function frameIn(R, bx, cap = Infinity) {
    const bw = bx[2] - bx[0], bh = bx[3] - bx[1], w = Math.max(60, R.x1 - R.x0), h = Math.max(60, R.y1 - R.y0);
    const U = Math.max(90, Math.min(w / bw, h / bh, cap));
    return { vw: innerWidth, vh: innerHeight, U, ox: (R.x0 + R.x1) / 2 - (bx[0] + bx[2]) / 2 * U, oy: (R.y0 + R.y1) / 2 - (bx[1] + bx[3]) / 2 * U, narrow: innerWidth < 700 };
  }
  function region(key) {
    const vw = innerWidth, vh = innerHeight, top = hdrH(), place = placeOf[key] || REG[key].place || 'right';
    // a slide's own box for its picture, measured as if the slide stood at the top of the screen
    const sec = secOf(key), stage = sec && sec.querySelector('[data-stage]');
    if (stage && stage.offsetHeight > 24 && stage.offsetWidth > 24) {
      const r = stage.getBoundingClientRect(), s = sec.getBoundingClientRect();
      // a box that spans the slide may use the whole width of the screen: nothing stands beside it
      const full = r.width > vw * 0.7;
      return { x0: full ? 0 : r.left, y0: r.top - s.top, x1: full ? vw : r.right, y1: r.bottom - s.top, sec };
    }
    if (place === 'low') return { x0: 0, y0: vh * (wide() ? 0.57 : 0.56), x1: vw, y1: vh };
    if (place === 'full') return { x0: 0, y0: 0, x1: vw, y1: vh };
    if (place === 'center') return wide() ? { x0: vw * 0.22, y0: top + 10, x1: vw * 0.78, y1: vh - 30 } : { x0: 12, y0: vh * 0.16, x1: vw - 12, y1: vh * 0.8 };
    if (wide()) {
      if (key === 'lamp') return place === 'left' ? { x0: 20, y0: top + 8, x1: vw * 0.5, y1: vh - 16 } : { x0: vw * 0.5, y0: top + 8, x1: vw - 20, y1: vh - 16 };
      return place === 'left' ? { x0: 24, y0: top + 24, x1: vw * 0.47, y1: vh - 24 } : { x0: vw * 0.53, y0: top + 24, x1: vw - 24, y1: vh - 24 };
    }
    if (key === 'lamp') {
      // a phone hero can hold a space for the lamp ([data-lamp-box]); the prompt goes under it
      const lb = $('[data-lamp-box]'), sec = secOf('lamp');
      if (lb && sec && lb.offsetHeight > 0) {
        const r = lb.getBoundingClientRect(), s = sec.getBoundingClientRect();
        return { x0: 0, y0: r.top - s.top, x1: vw, y1: r.bottom - s.top - 62 };
      }
      const b = $('[data-lamp-after]');
      const y0 = b ? b.getBoundingClientRect().bottom + scrollY - (secOf('lamp')?.offsetTop || 0) - 16 : vh * 0.42;
      return { x0: 0, y0: Math.max(vh * 0.4, Math.min(vh * 0.62, y0)), x1: vw, y1: vh - 40 };
    }
    return { x0: 4, y0: top + 4, x1: vw - 4, y1: vh * (place === 'tall' ? 0.62 : 0.5) };
  }
  const secOf = key => secs.find(s => s.dataset.scene === key);
  const bounds = F => ({ x0: -F.ox / F.U - 0.06, x1: (F.vw - F.ox) / F.U + 0.06, y0: -F.oy / F.U - 0.06, y1: (F.vh - F.oy) / F.U + 0.06 });
  // vb: the whole screen, for the sky around a picture; box: the picture's own place, which its lines keep to
  const ctxOf = (F, R) => ({ N: sky.N, vb: bounds(F), box: R ? { x0: (R.x0 - F.ox) / F.U, x1: (R.x1 - F.ox) / F.U, y0: (R.y0 - F.oy) / F.U, y1: (R.y1 - F.oy) / F.U } : null, narrow: F.narrow, q: n => Math.max(1, Math.round(n * sky.N / 2400)) });
  function make(k) {
    const key = keys[k], S = REG[key], bx = S.bx ? S.bx() : box(S.i, innerWidth < 700);
    const cap = key === 'lamp' ? Math.min(innerHeight * (wide() ? 1.02 : 0.8), innerWidth * (wide() ? 0.62 : 1.3)) : key === 'mark' ? Math.min(innerHeight * 0.95, innerWidth * 1.25) : Infinity;
    const R = region(key), Fi = frameIn(R, bx, cap), F = S.make ? S.make(ctxOf(Fi, R)) : build(S.i, ctxOf(Fi, R));
    F.xf = { k: Fi.U / L.U, dx: (Fi.ox - L.ox) / L.U, dy: (Fi.oy - L.oy) / L.U };
    Fi.R = R; Fi.sec = R.sec || null; Fi.dy0 = F.xf.dy;
    frames[k] = Fi; forms[k] = F;
    return F;
  }
  // a picture in a slide's box moves with its slide: as the slide leaves, its stars leave with it
  function glue(k) {
    const Fi = frames[k], F = forms[k];
    if (!Fi || !F || !Fi.sec || !L) return;
    F.xf.dy = Fi.dy0 + Fi.sec.getBoundingClientRect().top / L.U;
  }
  async function buildAll(first) {
    L = frameIn({ x0: 0, y0: 0, x1: innerWidth, y1: innerHeight }, FULL);
    sky.resize(L);
    const order = [cur, ...keys.map((_, k) => k).filter(k => k !== cur)];
    for (const k of order) {
      sky.setForm(k, make(k));
      if (first && k === order[0]) { sky.jump(k); sky.start(); }
      await wait(0);
    }
    built = true;
  }
  const fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(2500)]).catch(() => {});

  // ---- which picture is in front: the section crossing the middle of the screen
  function pick() {
    const mid = innerHeight * (wide() ? 0.5 : 0.42);
    for (const s of secs) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) return IDX[s.dataset.scene]; }
    return -1;
  }
  let want = -1, held = intro, scrollQueued = false;
  function follow(force) {
    if (held) return;
    const k = pick();
    if (!woke && opts.wakeAfter && k >= 0 && keys[k] !== opts.wakeAfter) wake();
    if (k >= 0 && (k !== want || force === true)) {
      const d = sky.dest();
      want = k;
      if (built && k !== d) sky.go(k, reduce ? 900 : 3000);
      // behind words the sky goes quiet; a picture shines at full
      if (woke || !opts.wakeAfter) sky.bright(keys[k] === 'night' ? 0.55 : 1);
    }
    emit('scroll');
  }
  addEventListener('scroll', () => { if (scrollQueued) return; scrollQueued = true; requestAnimationFrame(() => { scrollQueued = false; follow(); }); }, { passive: true });
  document.addEventListener('visibilitychange', () => sky.pause(document.hidden));
  addEventListener('jp:rest', e => sky.pause(e.detail || document.hidden)); // the sky rests while the calendar is open over it

  let woke = false;
  function wake() { if (woke) return; woke = true; sky.wake(); }

  // ---- remember where the sky was, for the next page
  function remember() {
    const k = sky.dest(), key = keys[k];
    if (key && key !== 'mark') store.set('jp:sky', JSON.stringify({ key, place: placeOf[key] || '', at: Date.now() }));
  }
  addEventListener('pagehide', remember);
  document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (a && a.origin === location.origin) remember(); }, true);

  // ---- the flame: at the lamp's wick, or on the road where you stand
  let lit = store.get('jp:lamp') === '1', litNow = lit ? 1 : 0, anchor = -1, lastT = performance.now();
  if (lit) root.classList.add('is-lit');
  const ask = $('[data-ask]'), askBox = $('.lightme'), note = $('.lit-note'), ring = $('.ring');
  const ASK = ask?.dataset.idle ?? (coarse ? 'Touch and hold to light it' : 'Press and hold to light it');
  const setAsk = (s, warm) => { if (!ask) return; ask.textContent = s; askBox.classList.toggle('is-warm', !!warm); };
  setAsk(ASK);
  const G = (k, p) => { const { k: s, dx, dy } = forms[k].xf; return sky.screen(p[0] * s + dx, p[1] * s + dy, (p[2] || 0) * s); };
  // the same, as if the picture's slide stood at the top of the screen
  const G0 = (k, p) => { const { k: s, dx } = forms[k].xf, dy = frames[k].dy0 ?? forms[k].xf.dy; return sky.screen(p[0] * s + dx, p[1] * s + dy, (p[2] || 0) * s); };
  const ROAD = IDX.road;
  function roadAt(s) {
    const vb = bounds(frames[ROAD]), e = Math.pow(s, 1.6), yV = 0.868, yB = vb.y1 + 0.03;
    return [0.8 + (0.1 * Math.sin(s * 3.4 + 0.2) - 0.03) * s, yV + (yB - yV) * e, 0.42 * e];
  }
  let roadS = { at: null, s: 0.6 };
  function roadPoint() {
    if (roadS.at !== frames[ROAD]) {
      const R = frames[ROAD].R;
      let a = 0.05, b = 1; const goal = (R && R.sec ? R.y1 : innerHeight) - (wide() ? 40 : 52);
      for (let j = 0; j < 22; j++) { const m = (a + b) / 2; if (G0(ROAD, roadAt(m))[1] < goal) a = m; else b = m; }
      roadS = { at: frames[ROAD], s: (a + b) / 2 };
    }
    return roadAt(roadS.s);
  }
  const isFlame = k => k >= 0 && !!REG[keys[k]]?.flame;
  function anchorOf(st) {
    if (!st.moving) return isFlame(st.cur) ? st.cur : -1;
    if (isFlame(st.b) && st.f > 0.62) return st.b;
    if (isFlame(st.a) && st.f < 0.3) return st.a;
    return -1;
  }
  let shownAt = -1, place = null;
  sky.onFrame(st => {
    const now = performance.now(), dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    litNow += ((lit ? 1 : 0) - litNow) * (1 - Math.exp(-dt * (lit ? 0.9 : 3)));
    if (IDX.lamp !== undefined && forms[IDX.lamp]) forms[IDX.lamp].lit = litNow;
    if (built) { if (st.moving) { glue(st.a); glue(st.b); } else glue(st.cur); }
    emit('frame', st);
    if (!flame || (!built && !forms[st.cur])) return;
    const a = anchorOf(st);
    if (a !== anchor) {
      anchor = a;
      if (a >= 0) { const fl = REG[keys[a]].flame; flame.set({ level: lit ? LEVEL[fl] : 0.02, ember: lit ? (fl === 'lamp' ? 0 : 0.22) : 0.55 }); if (!holding) setAsk(ASK); }
      else { flame.set({ level: 0, ember: 0 }); endHold(false); }
    }
    const k = a >= 0 ? a : shownAt;
    if (k >= 0 && forms[k]) {
      let p, mw, below, bx;
      if (REG[keys[k]].flame === 'lamp') {
        const F = forms[k], s = G(k, F.wick), w = G(k, [0.8, F.water + 0.045, 0]);
        p = s; mw = 0.1 * frames[k].U * s[3]; below = w[1]; bx = w[0];
      } else {
        const s = G(k, roadPoint()); p = s; mw = 0.075 * frames[k].U * s[3]; below = s[1] + Math.max(30, mw * 1.6); bx = s[0];
      }
      flame.place(p[0], p[1], mw); shownAt = k;
      place = { x: p[0], y: p[1], mw, below, bx };
    }
    const visible = !document.hidden && (a >= 0 || flame.height > 0.012);
    flame.show(visible);
    if (!visible) shownAt = -1;
    if (askBox) askBox.classList.toggle('is-on', a >= 0 && !lit && REG[keys[a]].flame === 'lamp');
    root.classList.toggle('flame-here', a >= 0);
  });

  // ---- holding to light it (the tapas strike: a tap only strikes, and says to hold)
  let holding = false, hT0 = 0, hTimer = 0, hBeat = 0, ptr = null, x0s = 0, y0s = 0;
  function startHold(x, y) {
    sound.wake(); holding = true; hT0 = performance.now(); x0s = x; y0s = y;
    if (ring) ring.style.transform = `translate3d(${x}px,${y}px,0)`;
    root.classList.add('is-holding');
    setAsk('Keep holding…', true);
    flame.strike(x, y); flame.breathe(0.42, HOLD); flame.pointer(x, y, true, true);
    const pulse = () => { haptic.beat(); hBeat = setTimeout(pulse, 380); };
    pulse();
    hTimer = setTimeout(kindle, HOLD * 1000);
  }
  function endHold(early) {
    if (!holding) return;
    holding = false; clearTimeout(hTimer); clearTimeout(hBeat);
    root.classList.remove('is-holding');
    if (anchor >= 0) flame.breathe(0.02, 1.2); else flame.stopBreath();
    const heldFor = performance.now() - hT0;
    if (early) flame.strike(x0s, y0s);
    if (early && heldFor < 350) setAsk(ask?.dataset.tap || 'Hold, don’t tap. Keep your finger down.', true); else setAsk(ASK);
  }
  function kindle() {
    holding = false; clearTimeout(hBeat); clearTimeout(hTimer);
    root.classList.remove('is-holding');
    const was = lit;
    lit = true; store.set('jp:lamp', '1');
    root.classList.add('is-lit', 'just-lit');
    setTimeout(() => root.classList.remove('just-lit'), 6000);
    const sp = anchor >= 0 && REG[keys[anchor]].flame === 'lamp';
    if (flame && sp) {
      // the fire, caught, blows up, throws its embers out, and shrinks into one point of light: the North Star
      flame.breathe(0, reduce ? 0.3 : 4.5); flame.set({ level: 0, ember: 0 }); flame.flare(1.1, 90);
    } else if (flame) { flame.stopBreath(); flame.set({ level: anchor >= 0 ? LEVEL[REG[keys[anchor]].flame] : 0, ember: 0.22 }); flame.flare(1.2, 90); }
    sound.whoosh(sp ? 1 : 1.1); haptic.seal();
    window.__music?.start(); // her music begins with the fire (on a phone, when the finger lifts)
    wake();
    if (!was) emit('lit');
    if (gated()) setTimeout(openGate, reduce ? 200 : 3200);
  }
  // the gate: the front page waits on its spark, then opens on the same light, now a fire
  const gated = () => root.classList.contains('is-gate');
  function openGate() {
    if (!gated()) return;
    root.classList.remove('is-gate'); root.classList.add('gate-open');
    sky.bright(1);
    window.__music?.start();
    emit('open');
    document.dispatchEvent(new CustomEvent('jp:open'));
  }
  $$('[data-gate-skip]').forEach(b => b.addEventListener('click', () => { wake(); openGate(); }));

  // ---- once it burns: hold to stoke it, slide to sway it and throw sparks, tap to strike, tap twice to flare
  let stokeT = 0, lastTap = 0, dragging = false, px0 = 0, py0 = 0, lastX = 0, lastMoveT = 0, vx = 0;
  const holdable = e => {
    if (!flame || anchor < 0 || !place || e.button > 0) return false;
    const t = e.target;
    if (t.closest('a, button, input, label, textarea, select, form, summary, .hdr, .menu, dialog, [data-nohold]')) return false;
    if (t.closest('[data-holdzone]')) return true; // the whole slide: its words cannot be selected (site.css)
    return Math.hypot(e.clientX - place.x, e.clientY - (place.y - place.mw)) < Math.max(110, place.mw * 4);
  };
  // holding must never turn into selecting text or a long-press menu
  document.addEventListener('selectstart', e => { if (holding || (e.target.closest && e.target.closest('[data-holdzone]'))) e.preventDefault(); });
  addEventListener('pointerdown', e => {
    if (!holdable(e)) return;
    if (e.pointerType === 'mouse') e.preventDefault();
    ptr = e.pointerId; px0 = lastX = e.clientX; py0 = e.clientY; lastMoveT = performance.now(); vx = 0; dragging = false;
    if (!lit) { startHold(e.clientX, e.clientY); return; }
    sound.wake();
    flame.pointer(e.clientX, e.clientY, true, true);
    stokeT = setTimeout(() => { flame.stoke(true); sound.whoosh(0.5); haptic.beat(); }, 380);
  });
  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') sky.pointer(e.clientX, e.clientY);
    if (!flame) return;
    if (place) flame.pointer(e.clientX, e.clientY, Math.hypot(e.clientX - place.x, e.clientY - place.y) < place.mw * 7, ptr === e.pointerId);
    if (ptr !== e.pointerId) return;
    const dx = e.clientX - px0, dy = e.clientY - py0;
    if (!lit) { if (holding && Math.hypot(dx, dy) > 16) { endHold(false); ptr = null; } return; }
    const now = performance.now();
    vx = (e.clientX - lastX) / Math.max(1, now - lastMoveT) * 1000; lastX = e.clientX; lastMoveT = now;
    if (!dragging && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) { dragging = true; clearTimeout(stokeT); }
    if (dragging) flame.setDrag(dx / 110);
  });
  function release(e, cancel) {
    if (ptr !== e.pointerId) return;
    ptr = null;
    if (flame) flame.pointer(e.clientX, e.clientY, false, false); // the finger is up: no more sparks under it
    if (!lit) { endHold(!cancel); return; }
    clearTimeout(stokeT); flame.stoke(false);
    if (dragging) { flame.setDrag(null); if (Math.abs(vx) > 300) flame.fling(clamp(vx, -1400, 1400) * 0.5, -120, 26); }
    else if (!cancel && performance.now() - (lastMoveT || 0) < 600) {
      const now = performance.now();
      if (now - lastTap < 320) { flame.flare(1.2, 90); sound.whoosh(0.8); lastTap = 0; } else { flame.strike(e.clientX, e.clientY); lastTap = now; }
    }
    dragging = false;
  }
  addEventListener('pointerup', e => release(e, false));
  addEventListener('pointercancel', e => release(e, true));
  addEventListener('contextmenu', e => { if (holding || (anchor >= 0 && e.target.closest('[data-holdzone]'))) e.preventDefault(); });
  // the same with a key, for anyone not using a pointer
  $$('[data-lightkey]').forEach(key => {
    let down = false;
    key.addEventListener('keydown', e => {
      if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat) return;
      e.preventDefault();
      if (lit) { flame && flame.flare(1, 60); sound.whoosh(0.7); return; }
      if (!place || anchor < 0) return;
      down = true; startHold(place.x, place.y - place.mw);
    });
    key.addEventListener('keyup', e => { if (down && (e.key === ' ' || e.key === 'Enter')) { down = false; endHold(true); } });
    key.addEventListener('blur', () => { if (down) { down = false; endHold(false); } });
  });

  // ---- events for the page's own pieces
  const subs = {};
  function emit(ev, d) { (subs[ev] || []).forEach(f => f(d)); if (ev === 'lit') document.dispatchEvent(new CustomEvent('jp:lit')); }

  // ---- start, and rebuild on a real resize (not a phone's address bar sliding away)
  let rw = innerWidth, rh = innerHeight, rt = 0;
  addEventListener('resize', () => {
    if (Math.abs(innerWidth - rw) < 2 && Math.abs(innerHeight - rh) < 140) return;
    clearTimeout(rt);
    rt = setTimeout(() => { rw = innerWidth; rh = innerHeight; cur = sky.dest(); if (built) { built = false; buildAll(false).then(() => follow(true)); } }, 260);
  });

  async function begin() {
    if (keys.includes('mark')) {
      try {
        const img = new Image(); img.src = new URL('../img/jp-mark-192.png', import.meta.url).href; await img.decode();
        const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
        MARK = { w: c.width, h: c.height, data: g.getImageData(0, 0, c.width, c.height).data };
      } catch { MARK = { w: 1, h: 1, data: new Uint8ClampedArray(4) }; }
    }
    if (intro) { root.classList.add('is-intro'); cur = 0; }
    else if (saved) cur = IDX[saved.key];
    else { const k = pick(); cur = k >= 0 ? k : 0; }
    await buildAll(true);
    sky.gather(); // the first picture gathers in from left and right
    if (lit && opts.wakeAfter) wake();
    else if (!opts.wakeAfter || intro) sky.bright(1);
    if (intro) {
      // her mark gathers out of the dark in full gold, holds a breath, then the stars flow into the lamp and the
      // night settles back to wait for it
      store.set('jp:arrived', '1');
      let done = false;
      const finish = () => {
        if (done) return; done = true;
        ['pointerdown', 'wheel', 'keydown', 'touchmove'].forEach(ev => removeEventListener(ev, finish));
        root.classList.remove('is-intro'); root.classList.add('intro-done');
        if (opts.wakeAfter && !lit) sky.bright(0.62);
        held = false; follow(true);
      };
      ['pointerdown', 'wheel', 'keydown', 'touchmove'].forEach(ev => addEventListener(ev, finish, { passive: true }));
      await fontsReady; await wait(2900); finish();
    } else {
      await wait(saved ? 380 : 0);
      follow(true);
    }
    await fontsReady;
    // the letters have arrived and may have moved the boxes: fit the pictures again
    built = false; cur = sky.dest(); await buildAll(false); roadS.at = null; follow(true);
  }
  begin();

  const api = {
    sky, flame, keys, forms, frames,
    lit: () => lit,
    kindle,
    flare() { if (!lit) kindle(); else if (flame) { flame.flare(1.3, 110); sound.whoosh(1); haptic.seal(); } },
    on(ev, f) { (subs[ev] = subs[ev] || []).push(f); },
    wake,
  };
  window.__world = api; // for local testing
  return api;
}
