import './core.js'; import { createWorld } from './world.js'; import { initDeck } from './deck.js'; import { initFinder, initMiniCharts } from './finder.js';
import { initBooks } from './books3d.js'; import { initVoices } from './voices.js'; import { initCompose } from './compose.js'; import { initCalendar } from './calendar.js';
createWorld({ intro: false, wakeAfter: document.querySelector('[data-scene="lamp"]') ? 'lamp' : '' });
initDeck(); initFinder(); initMiniCharts(); initBooks(); initVoices(); initCompose(); initCalendar();
