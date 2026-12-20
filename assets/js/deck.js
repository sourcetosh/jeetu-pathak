/* The deck. Every page is a run of slides, one screen each (.slide), and the footer is the last stop.
   A swipe, one turn of the wheel or one arrow key moves exactly one slide: phones get it from CSS scroll snapping
   (assets/css/site.css, "slides"), a wheel or a trackpad from here, so a flick never races past three chapters.
   A slide taller than the screen (the questions, the form) is read to its end before the next one comes.
   The active slide carries .is-active (its words rise in); a thin line under the header and, on a wide screen, a
   rail of stars at the right edge show where you are. While the front-page lamp is unlit (html.is-gate) the deck
   stays still. */
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initDeck() {
  const slides = $$('.slide');
  if (!slides.length) return null;
  const foot = document.querySelector('.foot');
  const stops = foot ? [...slides, foot] : slides;
  root.classList.add('is-deck');

  // where you are: a line under the header, and a rail of points on a wide screen
  const bar = document.createElement('div');
  bar.className = 'progress'; bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<i></i>';
  const rail = document.createElement('nav');
  rail.className = 'rail'; rail.setAttribute('aria-label', 'Slides on this page');
  slides.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', s.dataset.title || `Slide ${i + 1}`);
    b.dataset.title = s.dataset.title || '';
    b.addEventListener('click', () => go(i, i > idx ? 1 : -1));
    rail.appendChild(b);
  });
  document.body.append(bar, rail);
  const dots = [...rail.children];

  const topOf = el => el.getBoundingClientRect().top + scrollY;
  const tall = el => el.offsetHeight > innerHeight + 4;
  let idx = -1;
  function current() {
    if (foot && scrollY + innerHeight >= document.documentElement.scrollHeight - 4 && foot.offsetHeight > innerHeight * 0.3) return stops.length - 1;
    const y = scrollY + innerHeight * 0.45;
    let i = 0;
    stops.forEach((s, k) => { if (topOf(s) <= y) i = k; });
    return i;
  }
  function update() {
    const i = current();
    if (i === idx) return;
    stops[idx]?.classList.remove('is-active');
    idx = i;
    const s = stops[i];
    s.classList.add('is-active', 'was-active');
    dots.forEach((d, k) => d.toggleAttribute('aria-current', k === Math.min(i, slides.length - 1)));
    bar.firstChild.style.transform = `scaleX(${stops.length > 1 ? i / (stops.length - 1) : 1})`;
    root.classList.toggle('at-start', i === 0);
    root.classList.toggle('at-foot', s === foot);
    document.dispatchEvent(new CustomEvent('deck:slide', { detail: { index: i, slide: s } }));
  }
  let queued = false;
  addEventListener('scroll', () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; update(); }); }, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(update));

  let lockUntil = 0, lastTrigger = 0;
  function go(i, dir = 1) {
    i = Math.max(0, Math.min(stops.length - 1, i));
    const s = stops[i];
    let y = topOf(s);
    if (s === foot) y = document.documentElement.scrollHeight - innerHeight;
    else if (dir < 0 && tall(s)) y += s.offsetHeight - innerHeight; // coming back up into a long slide: at its end
    lockUntil = performance.now() + (reduce ? 250 : GLIDE + 350);
    lastTrigger = performance.now();
    if (reduce) { scrollTo({ top: y, behavior: 'auto' }); return; }
    glide(y);
  }
  // one slide to the next at the site's own unhurried pace (the browser's smooth scroll is quick and cannot be
  // slowed): a long, soft ease, with snapping held off while it moves so the snap cannot cut it short
  const GLIDE = 1500;
  let glideRaf = 0;
  const soft = u => (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  function glide(y) {
    cancelAnimationFrame(glideRaf);
    const y0 = scrollY, dy = y - y0, t0 = performance.now();
    if (Math.abs(dy) < 2) return;
    root.style.scrollSnapType = 'none';
    const step = now => {
      const u = Math.min(1, (now - t0) / GLIDE);
      scrollTo(0, y0 + dy * soft(u));
      if (u < 1) glideRaf = requestAnimationFrame(step);
      else { root.style.scrollSnapType = ''; glideRaf = 0; }
    };
    glideRaf = requestAnimationFrame(step);
  }
  // a finger on the screen takes over from a glide at once
  addEventListener('touchstart', () => { if (glideRaf) { cancelAnimationFrame(glideRaf); glideRaf = 0; root.style.scrollSnapType = ''; } }, { passive: true });
  // inside a long slide, the wheel and the keys read it before they leave it
  function inside(dir) {
    const s = stops[idx];
    if (!s || !tall(s)) return false;
    const r = s.getBoundingClientRect();
    return dir > 0 ? r.bottom > innerHeight + 2 : r.top < -2;
  }
  const still = () => root.classList.contains('is-gate') || root.classList.contains('menu-open');

  let lastWheel = 0, lastAbs = 0;
  addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (still()) { e.preventDefault(); return; }
    if (e.target.closest('dialog, .leave, textarea, select')) return;
    const dir = Math.sign(e.deltaY);
    if (!dir || inside(dir)) return;
    e.preventDefault();
    const now = performance.now(), abs = Math.abs(e.deltaY);
    // a new turn of the wheel, not the tail of a trackpad flick
    const fresh = now - lastWheel > 190 || abs > lastAbs * 1.5 + 6 || (now - lastTrigger > GLIDE + 250 && abs >= 30);
    lastWheel = now; lastAbs = abs;
    if (now < lockUntil || !fresh) return;
    go(idx + dir, dir);
  }, { passive: false });

  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || still()) return;
    const t = e.target;
    if (t.closest('input, textarea, select, [contenteditable], dialog, .leave, [data-keys]')) return;
    let dir = 0;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') dir = 1;
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') dir = -1;
    else if (e.key === ' ' && !t.closest('button, a, summary, label')) dir = e.shiftKey ? -1 : 1;
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); go(e.key === 'Home' ? 0 : stops.length - 1, e.key === 'Home' ? -1 : 1); return; }
    if (!dir || inside(dir)) return;
    e.preventDefault();
    if (performance.now() < lockUntil) return;
    go(idx + dir, dir);
  });

  // anything that says "next" moves on one slide
  document.addEventListener('click', e => {
    const n = e.target.closest('[data-next]');
    if (n) { e.preventDefault(); go(idx + 1, 1); }
  });

  update();
  const api = { go, next: () => go(idx + 1, 1), get index() { return idx; }, slides: stops };
  window.__deck = api; // for local testing
  return api;
}
