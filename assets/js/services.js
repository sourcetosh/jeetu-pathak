/* The readings and services page: the night sky (world.js), the slides, the reading finder, as on the other pages.
   And its own pictures: every reading is a plate from a star atlas, engraved in gold line (plates.js), which inks
   itself in when its slide arrives. */
import './core.js';
import { createWorld } from './world.js';
import { initDeck } from './deck.js';
import { initFinder } from './finder.js';
import { mountPlates } from './plates.js';

mountPlates(document);
createWorld({ intro: false, wakeAfter: '' });
const deck = initDeck(); initFinder();
const slides = [...document.querySelectorAll('.slide')];
// each slide's running number, for its folio
slides.forEach((s, i) => s.querySelector('.sv-folio')?.setAttribute('data-n', String(i + 1).padStart(2, '0')));

// the menu rows and "Help me choose" glide to their slide instead of jumping
document.addEventListener('click', e => {
  const a = e.target.closest('[data-goto]');
  if (!a || !deck) return;
  const i = slides.findIndex(s => s.id === a.dataset.goto);
  if (i >= 0) { e.preventDefault(); deck.go(i, i > deck.index ? 1 : -1); }
});
