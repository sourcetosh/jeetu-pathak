/* Her music under every page: the felt-piano piece from the Journey (journey/audio/piano.aac).
   A browser lets sound begin only from a touch, a click or a key, so it starts with the first one: on the front
   page that is the hold that lights the fire (a tap there only throws sparks, and plays nothing). It is on unless you turn it off (the bars in the header, or the
   menu on a phone); the choice, and where the piece had reached, carry from page to page, and on the next page
   it picks up at once if the browser allows, or at the first touch if not.
   Two audio elements take turns and crossfade at the end, so the piece never stops; one gain fades it in and out. */
const SRC = new URL('../../journey/audio/piano.aac', import.meta.url).href;
const KEY = 'jp:music', TKEY = 'jp:music-t', XF = 5, LEVEL = 0.8;
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch {} },
};

export function initMusic() {
  const btns = [...document.querySelectorAll('[data-music]')], root = document.documentElement;
  let want = store.get(KEY) !== 'off';
  let ac = null, master = null, els = null, cur = 0, playing = false, timer = 0;

  const ramp = (param, v, sec) => { if (!ac) return; const now = ac.currentTime; param.cancelScheduledValues(now); param.setValueAtTime(param.value, now); param.linearRampToValueAtTime(v, now + sec); };
  function make() {
    els = [0, 1].map(() => { const a = new Audio(); a.preload = 'auto'; a.src = SRC; a.setAttribute('playsinline', ''); return { a, g: null }; });
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      ac = new AC(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      els.forEach((e, i) => { e.g = ac.createGain(); e.g.gain.value = i === 0 ? 1 : 0; ac.createMediaElementSource(e.a).connect(e.g); e.g.connect(master); });
    }
    // pick up where the last page left off
    const t = parseFloat(store.get(TKEY));
    if (t > 0) els[0].a.addEventListener('loadedmetadata', () => { if (t < els[0].a.duration - XF - 1) els[0].a.currentTime = t; }, { once: true });
  }
  function tick() {
    const A = els[cur], B = els[cur ^ 1], d = A.a.duration;
    if (!playing || !d || A.a.paused) return;
    if (A.a.currentTime > d - XF) {
      B.a.currentTime = 0; B.a.play().catch(() => {});
      if (ac) { ramp(B.g.gain, 1, XF); ramp(A.g.gain, 0, XF); }
      cur ^= 1;
      setTimeout(() => { if (els[cur] !== A) A.a.pause(); }, (XF + .5) * 1000);
    }
  }
  function ui() {
    btns.forEach(b => { b.classList.toggle('is-on', playing); b.setAttribute('aria-pressed', String(want)); b.setAttribute('aria-label', want ? 'Music on. Turn it off' : 'Music off. Turn it on'); const t = b.querySelector('[data-music-label]'); if (t) t.textContent = want ? 'Music on' : 'Music off'; });
  }
  // play() and resume() are both called at once, inside the touch when there is one (a phone allows sound only
  // there); it counts as playing only when both have gone through, so it can never play silently
  function start() {
    if (!want || playing) return;
    if (!els) make();
    const A = els[cur].a, B = els[cur ^ 1].a;
    Promise.all([ac ? ac.resume() : null, A.play()]).then(() => {
      if (!want || (ac && ac.state !== 'running')) { if (!playing) A.pause(); return; }
      playing = true; ui();
      if (ac) ramp(master.gain, LEVEL, 3); else A.volume = LEVEL;
      clearInterval(timer); timer = setInterval(tick, 250);
    }).catch(() => { if (!playing) A.pause(); });
    // the other one is touched inside the same gesture, so a phone lets it play at the crossfade
    if (B.paused && B.currentTime === 0) B.play().then(() => { if (els[cur].a !== B) B.pause(); }).catch(() => {});
  }
  function stop() {
    playing = false; ui();
    if (!els) return;
    if (ac) ramp(master.gain, 0, 1.2);
    setTimeout(() => { if (!playing) els.forEach(e => e.a.pause()); }, 1300);
  }
  // at the front page's gate a tap only throws sparks: the music waits for the fire (the page calls start() when it
  // catches, and the touch that lit it, once it lifts, lets a phone begin)
  const waiting = () => root.classList.contains('is-gate') && !root.classList.contains('is-lit');
  const gesture = e => { if (want && !playing && !waiting() && !(e.target.closest && e.target.closest('[data-music]'))) start(); };
  ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'].forEach(ev => addEventListener(ev, gesture, { capture: true, passive: true }));
  btns.forEach(b => b.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    // silent only because nothing has been touched yet: the first press is for sound
    if (want && !playing) { start(); return; }
    want = !want; store.set(KEY, want ? 'on' : 'off');
    if (want) start(); else stop();
    ui();
  }));
  addEventListener('pagehide', () => { if (els && playing) store.set(TKEY, String(els[cur].a.currentTime)); });
  document.addEventListener('visibilitychange', () => {
    if (!els || !playing) return;
    if (document.hidden) { els.forEach(e => e.a.pause()); ac && ac.suspend(); }
    else { ac && ac.resume(); els[cur].a.play().catch(() => {}); }
  });
  // it was playing on the last page: carry on now if the browser allows it
  if (want && store.get(TKEY) && !waiting()) start();
  ui();
  window.__music = { start, stop, playing: () => playing };
  return window.__music;
}
