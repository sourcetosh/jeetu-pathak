/* The chart of light. A North Indian chart, drawn in gold hairlines. Choose what is on your mind and the houses
   that question lives in fill with light; a line in her voice says what we would look at, and the reading that
   fits is offered with its price and a WhatsApp message already written. The same geometry draws the small
   charts on each reading's card (data-minichart). */
import { waLink } from './core.js';
import { READINGS } from './data.js';
export { READINGS };
const metaOf = r => [r.len, r.mode.toLowerCase(), r.notes ? 'written notes' : ''].filter(Boolean).join(' · ');

const NS = 'http://www.w3.org/2000/svg';
const S = 400, A = [0, 0], B = [S, 0], C = [S, S], D = [0, S], T = [S / 2, 0], R = [S, S / 2], BM = [S / 2, S], LM = [0, S / 2], O = [S / 2, S / 2];
const P1 = [S / 4, S / 4], P2 = [S * 3 / 4, S / 4], P3 = [S * 3 / 4, S * 3 / 4], P4 = [S / 4, S * 3 / 4];
export const HOUSES = [null,
  [T, P2, O, P1], [A, T, P1], [A, P1, LM], [P1, O, P4, LM], [LM, P4, D], [D, P4, BM],
  [P4, O, P3, BM], [BM, P3, C], [C, P3, R], [P3, O, P2, R], [R, P2, B], [B, P2, T]];
const WORD = [null, 'Self', 'Wealth', 'Courage', 'Home', 'Love', 'Health', 'Partner', 'Change', 'Dharma', 'Work', 'Gains', 'Release'];
const cen = h => { const p = HOUSES[h]; return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]; };
const pts = h => HOUSES[h].map(p => p.join(',')).join(' ');

export const TOPICS = [
  { k: 'work', label: 'Career and money', houses: [2, 6, 10], r: 'domain', line: 'Work is where the tenth house asks what you are here to build, and Saturn teaches patience. We would look at what this stretch of time is for, and when to move.' },
  { k: 'love', label: 'Love and marriage', houses: [5, 7], r: 'domain', line: 'The seventh house never says yes or no. It shows how you love, what you are learning through another person, and when the ground is ready.' },
  { k: 'two', label: 'The two of us', houses: [7], r: 'two', line: 'Two charts, read side by side: how two lives meet, and what each one brings. Never a compatibility score.' },
  { k: 'home', label: 'Family and home', houses: [2, 4], r: 'domain', line: 'Home is the fourth house: where you come from, and what you still carry. We look at the patterns to understand them, not to blame anyone.' },
  { k: 'health', label: 'Health and energy', houses: [1, 6, 8], r: 'domain', line: 'A chart is not a diagnosis, and I will never treat it as one. It can show the seasons when your body and mind ask for more care: alongside your doctor, never instead.' },
  { k: 'path', label: 'Purpose and direction', houses: [1, 5, 9], r: 'life', line: 'The first, fifth and ninth houses make the triangle of dharma: who you are, what you create, what you believe. If you feel lost, this is where we begin.' },
  { k: 'decide', label: 'A decision in front of me', houses: [1, 9, 10], r: 'domain', line: 'A job or a business, stay or go, now or later. We look at the season you are in and what it favours, so you choose with your eyes open, not out of fear.' },
  { k: 'grief', label: 'Grief or a hard season', houses: [8, 12], r: 'guide', line: 'I have walked through my own loss. This is not a place where you will be hurried through grief or offered solutions: four unhurried conversations, to find the ground beneath your feet again.' },
  { k: 'all', label: 'My whole life', houses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], r: 'life', line: 'Your whole chart, house by house: the lessons you came with, the timing you are in, and what is asking for your attention now.' },
];

function el(tag, attrs = {}, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

// a whole chart: houses (for light), lines, numbers and words
function chart(g, { words = true, nums = true } = {}) {
  const H = [];
  for (let h = 1; h <= 12; h++) H[h] = el('polygon', { points: pts(h), class: 'lc-house' }, g);
  el('rect', { x: 0, y: 0, width: S, height: S, class: 'lc-line' }, g);
  el('path', { d: `M0 0L${S} ${S}M${S} 0L0 ${S}M${T}L${R}L${BM}L${LM}Z`, class: 'lc-line' }, g);
  for (const p of [A, B, C, D, T, R, BM, LM, O, P1, P2, P3, P4]) el('circle', { cx: p[0], cy: p[1], r: 1.8, class: 'lc-star' }, g);
  const N = [], Wd = [];
  for (let h = 1; h <= 12; h++) {
    const [x, y] = cen(h);
    if (nums) N[h] = Object.assign(el('text', { x, y: words ? y - 9 : y, class: 'lc-num' }, g), { textContent: h });
    if (words) Wd[h] = Object.assign(el('text', { x, y: y + 11, class: 'lc-word' }, g), { textContent: WORD[h] });
  }
  return { H, N, Wd };
}
function light(c, houses) {
  for (let h = 1; h <= 12; h++) {
    const on = houses.includes(h);
    c.H[h].classList.toggle('on', on);
    c.N[h]?.classList.toggle('on', on);
    c.Wd[h]?.classList.toggle('on', on);
  }
}
function defs(svg) {
  const d = el('defs', {}, svg), g = el('radialGradient', { id: 'lcFill', cx: '50%', cy: '55%', r: '65%' }, d);
  el('stop', { offset: '0', 'stop-color': '#ffe3a6', 'stop-opacity': '.55' }, g);
  el('stop', { offset: '.55', 'stop-color': '#d6a24e', 'stop-opacity': '.26' }, g);
  el('stop', { offset: '1', 'stop-color': '#b8782c', 'stop-opacity': '.08' }, g);
}

export function initFinder(scope = document) {
  const box = scope.querySelector('[data-finder]');
  if (!box) return;
  const holder = box.querySelector('.lightchart'), chips = box.querySelector('.chips'), ans = box.querySelector('.answer');
  const svg = el('svg', { viewBox: `-24 -24 ${S + 48} ${S + 48}`, role: 'img', 'aria-label': 'A North Indian birth chart. The houses your question lives in fill with light.' });
  defs(svg);
  const g1 = el('g', { class: 'lc-two' }, svg), g2 = el('g', { class: 'lc-two', opacity: 0 }, svg);
  const c1 = chart(g1), c2 = chart(g2, { words: false });
  holder.appendChild(svg);
  TOPICS.forEach((t, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = t.label; b.setAttribute('aria-pressed', 'false'); b.dataset.k = t.k;
    chips.appendChild(b);
  });
  const lineEl = ans.querySelector('.answer__line'), rec = ans.querySelector('.answer__rec'), btns = ans.querySelector('.btns');
  const book = ans.querySelector('[data-finder-book]');
  function choose(k) {
    const t = TOPICS.find(x => x.k === k), r = READINGS[t.r];
    chips.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.k === k));
    light(c1, t.houses);
    const two = !!r.two;
    g1.setAttribute('transform', two ? `translate(-46 78) scale(.62)` : '');
    g2.setAttribute('transform', two ? `translate(${S * .38 + 46} 78) scale(.62)` : `translate(${S * .38 + 46} 78) scale(.62)`);
    g2.setAttribute('opacity', two ? 1 : 0);
    light(c2, two ? [7] : []);
    lineEl.textContent = t.line;
    rec.hidden = false; btns.hidden = false;
    rec.querySelector('strong').textContent = r.name;
    rec.querySelector('span').textContent = `${metaOf(r)} · ${r.price}`;
    book.href = waLink(`Namaste Dr Pathak, I would like to book ${t.r === 'guide' ? 'Spiritual Guidance (four sessions)' : r.name} (${r.price}). It is about ${t.label.toLowerCase()}.`);
    box.dataset.reading = t.r;
    box.dispatchEvent(new CustomEvent('chosen', { bubbles: true, detail: { topic: t, reading: r } }));
  }
  chips.addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    choose(b.dataset.k);
    if (chips.scrollWidth > chips.clientWidth) chips.scrollTo({ left: b.offsetLeft - (chips.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
  });
  // before anything is chosen, the houses breathe one after another, to show the chart is alive
  let idle = 0, h = 1;
  const tick = () => { if (box.dataset.reading) return; light(c1, [h]); h = h % 12 + 1; idle = setTimeout(tick, 900); };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !box.dataset.reading) { clearTimeout(idle); tick(); } else clearTimeout(idle); }), { threshold: .3 });
  io.observe(holder);
}

export function initMiniCharts(scope = document) {
  scope.querySelectorAll('[data-minichart]').forEach(holder => {
    const r = READINGS[holder.dataset.minichart];
    if (!r) return;
    const svg = el('svg', { viewBox: r.two ? `-8 -8 ${S * 1.7 + 16} ${S + 16}` : `-8 -8 ${S + 16} ${S + 16}`, 'aria-hidden': 'true', class: 'tier__mini' });
    const draw = (dx, houses) => {
      const g = el('g', { transform: `translate(${dx} 0)` }, svg);
      for (let h = 1; h <= 12; h++) el('polygon', { points: pts(h), class: houses.includes(h) ? 'm-on' : '', fill: houses.includes(h) ? '' : 'none' }, g);
      el('rect', { x: 0, y: 0, width: S, height: S, class: 'lc-line' }, g);
      el('path', { d: `M0 0L${S} ${S}M${S} 0L0 ${S}M${T}L${R}L${BM}L${LM}Z`, class: 'lc-line' }, g);
    };
    draw(0, r.houses);
    if (r.two) draw(S * 0.7, [7]);
    if (r.two) svg.style.width = '108px';
    holder.replaceWith(svg);
  });
}
