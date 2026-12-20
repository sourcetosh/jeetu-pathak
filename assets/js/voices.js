// Their words: a row of reviews you swipe on a phone, or step through with the arrows; the count follows.
export function initVoices(scope = document) {
  scope.querySelectorAll('[data-voices]').forEach(row => {
    const items = [...row.children], wrap = row.parentElement;
    const count = wrap.querySelector('[data-voices-count]');
    const at = () => { const x = row.scrollLeft; let best = 0, d = Infinity; items.forEach((el, i) => { const dd = Math.abs(el.offsetLeft - row.offsetLeft - x); if (dd < d) { d = dd; best = i; } }); return best; };
    const go = i => { i = (i + items.length) % items.length; row.scrollTo({ left: items[i].offsetLeft - row.offsetLeft, behavior: 'smooth' }); };
    const upd = () => { if (count) count.textContent = `${at() + 1} / ${items.length}`; };
    row.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true });
    wrap.querySelector('[data-voices-prev]')?.addEventListener('click', () => go(at() - 1));
    wrap.querySelector('[data-voices-next]')?.addEventListener('click', () => go(at() + 1));
    row.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(at() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(at() - 1); } });
    upd();
  });
}
