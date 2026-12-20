/* Her books as books: a cover, a spine, a block of pages and a back (assets/css/site.css, .book3d).
   Each one turns toward the pointer; drag it to turn it in your hand; tap it to turn it over and read the back. */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initBooks(scope = document) {
  scope.querySelectorAll('.bk__stage').forEach(stage => {
    const b = stage.querySelector('.book3d');
    if (!b) return;
    const REST = -24;
    let ry = REST, rx = 4, side = 0, drag = null;
    const set = () => {
      b.style.setProperty('--ry', ry.toFixed(1) + 'deg');
      b.style.setProperty('--rx', rx.toFixed(1) + 'deg');
      b.style.setProperty('--sheen', (((ry - side - REST) * 2.4) - 40).toFixed(0) + '%');
    };
    const rest = () => { ry = side + REST; rx = 4; set(); };
    set();
    stage.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect();
      if (drag) {
        const dx = e.clientX - drag.x;
        if (Math.abs(dx) > 6) drag.moved = true;
        ry = drag.ry + dx * 0.7; set();
        return;
      }
      if (e.pointerType !== 'mouse' || reduce) return;
      const u = (e.clientX - r.left) / r.width - .5, v = (e.clientY - r.top) / r.height - .5;
      ry = side + REST + u * 34; rx = 4 - v * 12; set();
    });
    stage.addEventListener('pointerleave', () => { if (!drag) rest(); });
    stage.addEventListener('pointerdown', e => {
      drag = { x: e.clientX, ry, moved: false, id: e.pointerId };
      b.classList.add('is-dragging');
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      b.classList.remove('is-dragging');
      if (!drag.moved) side = side ? 0 : 180;
      else { const a = ((ry % 360) + 360) % 360; side = a > 90 && a < 270 ? 180 : 0; }
      drag = null; rest();
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); side = side ? 0 : 180; rest(); } });
  });
}
