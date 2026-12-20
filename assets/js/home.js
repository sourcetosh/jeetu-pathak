// The home page: the spark at the gate, then one slide at a time: the fears that burn, her story in stars, their
// words, the chart of light, her books, the road.
import './core.js';
import { createWorld } from './world.js';
import { initDeck } from './deck.js';
import { initBurns } from './burn.js';
import { initFinder, initMiniCharts } from './finder.js';
import { initBooks } from './books3d.js';
import { initVoices } from './voices.js';

createWorld({ intro: false, gate: true, wakeAfter: 'lamp' });
initDeck();
initBurns();
initFinder();
initMiniCharts();
initBooks();
initVoices();
