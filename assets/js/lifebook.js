/* The Life Book page. One book, drawn once (lifebook/book3d.js) on a canvas fixed behind the slides; each slide says
   which edition and which view it wants (data-edition, data-view) and where on the screen the book should sit
   (its [data-bookstage] box). As the slides move, the book turns, opens and changes its cloth to match.
   A close view is seen through a round window, so the cover's detail never sits under the words. */
import { waLink } from './core.js';
import { initDeck } from './deck.js';

const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const body = document.body, canvas = document.getElementById('lb-book');
const slides = $$('.slide');
const deck = initDeck();
let book = null, current = slides[0];

// where the book should sit for a slide, measured as if the slide were at the top of the screen (it will be, once the
// glide settles), so the book can start moving there at once
function stageOf(slide) {
  const st = slide.querySelector('[data-bookstage]');
  if (!st) return null;
  const r = st.getBoundingClientRect(), s = slide.getBoundingClientRect();
  let box = { left: r.left, top: r.top - s.top, width: r.width, height: r.height };
  if (slide.dataset.view === 'detail') { // the round window: a square in the middle of the stage
    const side = Math.min(box.width, box.height) * .94;
    box = { left: box.left + (box.width - side) / 2, top: box.top + (box.height - side) / 2, width: side, height: side };
  }
  return box;
}
function frame(slide, box) {
  const W = innerWidth, H = innerHeight;
  if (slide.dataset.view === 'detail' && box) {
    canvas.style.clipPath = `inset(${box.top}px ${W - box.left - box.width}px ${H - box.top - box.height}px ${box.left}px round ${box.width / 2}px)`;
  } else canvas.style.clipPath = `inset(0px 0px 0px 0px round 0px)`;
  if (box) { body.style.setProperty('--pool-x', `${box.left + box.width / 2}px`); body.style.setProperty('--pool-y', `${box.top + box.height * .56}px`); }
}

function show(slide) {
  current = slide;
  const ed = slide.dataset.edition, view = slide.dataset.view;
  if (ed) body.dataset.edition = ed;
  const away = !view || view === 'none';
  body.classList.toggle('lb-away', away);
  if (!book) return;
  book.pause(away);
  if (away) return;
  const box = stageOf(slide);
  if (ed) book.setEdition(ed);
  if (slide.dataset.pages) book.setPages(slide.dataset.pages.split(','));
  book.setView(view, box);
  frame(slide, box);
}

document.addEventListener('deck:slide', e => {
  const s = e.detail.slide;
  if (s.classList.contains('slide')) show(s);
  else { body.classList.add('lb-away'); book?.pause(true); } // the footer
});
addEventListener('resize', () => { clearTimeout(show._t); show._t = setTimeout(() => { if (!book || body.classList.contains('lb-away')) return; const box = stageOf(current); book.setBox(box); frame(current, box); }, 200); });

// the edition names on the first slide go to that edition
document.addEventListener('click', e => {
  const a = e.target.closest('[data-goto]');
  if (!a || !deck) return;
  const i = slides.findIndex(s => s.id === a.dataset.goto);
  if (i >= 0) { e.preventDefault(); deck.go(i, i > deck.index ? 1 : -1); }
});

// the last slide: choose an edition, and the message and the book follow
const NAMES = { dhruva: 'Dhruva', agni: 'Agni', chandra: 'Chandra' };
$$('[data-pick]').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.pick, slide = b.closest('.slide');
  $$('[data-pick]', slide).forEach(x => x.setAttribute('aria-checked', String(x === b)));
  slide.dataset.edition = k;
  const order = slide.querySelector('[data-order]');
  if (order) order.href = waLink(`Namaste Dr Pathak, I would like a Life Book in the ${NAMES[k]} edition. Could you tell me the price and how long it takes?`);
  if (current === slide) show(slide);
}));

// the book itself, once the page has settled: three.js is large, so it comes after the words
const start = slides[0];
import('./lifebook/book3d.js').then(({ createBook }) => createBook({ canvas, edition: start.dataset.edition, view: start.dataset.view }))
  .then(b => {
    book = b; window.__book = b;
    body.classList.add('lb-ready'); canvas.classList.add('is-ready');
    show(slides[deck ? Math.max(0, Math.min(slides.length - 1, deck.index)) : 0]);
  })
  .catch(err => { body.classList.add('lb-failed'); console.warn('The 3D book could not start:', err); });
