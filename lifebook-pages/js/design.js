// The page design: ivory leaf in a crimson and gold border.  The ornament and pictures it places are made by tools/patrika.py; its colours and type are in css/design.css.
import { nakshatra } from './stars.js';
import { rasiChart } from './kit.js';

const I = 'img/patrika/', LEFT = ['mo', 'me', 've', 'ra'];
const at = (x, y, w, h) => `style="left:${x}pt;top:${y}pt;width:${w}pt;height:${h}pt"`;

/** The picture at the head of a planet page or a life chapter, in its carved window. */
export const picture = key => `<img class="win" ${at(51, 34, 493.5, 250)} src="${I}${key}.jpg" alt="">`;

/** The stars of the planet's own nakshatra, in the open sky of its window. */
export function sky(g) {
  const n = g.facts.find(([k]) => k === 'NAKSHATRA')?.[1] || '';
  return `<svg class="sky" viewBox="0 0 595.5 842.25">${nakshatra(n, LEFT.includes(g.key) ? 455 : 136, 168, 40)}</svg>`;
}
export const caption = (c, key) => c.align === 'right' ? { ...c, x: Math.min(c.x, 322), y: c.y + 11 } : { ...c, x: Math.max(c.x, 266), y: c.y + 11 };

/** The picture of a section page: the beads for numerology, the person's own birth chart in gold for the kundli. */
export function sectionArt(item, book) {
  const chart = book.pages.find(p => p.chart)?.chart;
  return `<img class="win" ${at(82.25, 42, 431, 566)} src="${I}${item.art === 'numerology' ? 'numbers' : 'chart'}.jpg" alt="">` +
    (item.art === 'numerology' || !chart ? '' : `<div class="struck" ${at(190.75, 253, 214, 214)}>${rasiChart(chart, 214, true)}</div>`);
}

/** The first letter of a chapter, set in a jewelled square. */
export function initial(p) {
  const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let t = w.nextNode(); while (t && !t.data.trim()) t = w.nextNode();
  const m = t?.data.match(/^\s*([“"‘']?\p{L})/u); if (!m) return p;
  t.data = t.data.slice(m[0].length); const s = document.createElement('span'); s.className = 'ini'; s.textContent = m[1]; p.prepend(s); return p;
}

/** A chart grows into the room a page has left over under it, where the next piece was too tall to follow. */
export function enlarge(pg) {
  const fl = pg.querySelector('.flow'), body = pg.querySelector('.body'), figs = fl?.querySelectorAll('figure.charts'); if (figs?.length !== 1) return;
  const svgs = [...figs[0].querySelectorAll('svg.big')], k = pg.offsetHeight / 842.25, top = body.getBoundingClientRect().top; if (!svgs.length) return;
  const room = () => (body.clientHeight - Math.max(...[...fl.children].flatMap(c => [...c.getClientRects()].map(r => r.bottom))) + top) / k, size = s => svgs.forEach(v => { v.setAttribute('width', s + 'pt'); v.setAttribute('height', s + 'pt'); });
  const was = parseFloat(svgs[0].getAttribute('width')), most = [0, 262, 226, 158][svgs.length] || was, want = Math.min(most, was + room() - 46);
  if (want < was + 12) return;
  size(want.toFixed(1)); if (room() < 0 || fl.scrollWidth > fl.clientWidth + 1) size(was);
}

/** A lotus spray to close a page whose text ends early. */
export function tailpiece(pg) {
  const fl = pg.querySelector('.flow'), body = pg.querySelector('.body'); if (!fl) return;
  const k = pg.offsetHeight / 842.25, top = body.getBoundingClientRect().top, end = Math.max(...[...fl.children].flatMap(c => [...c.getClientRects()].map(r => r.bottom))) - top, room = body.clientHeight - end;
  if (room / k > 96) body.insertAdjacentHTML('beforeend', `<img class="tail" style="top:${(end / k + Math.min(30, (room / k - 54) / 2)).toFixed(1)}pt" src="${I}tail.png" alt="">`);
}
