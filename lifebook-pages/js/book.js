// Life Book: builds every page of the book from one data file (made by tools/make_book.py).
//   book.html?d=<data id>          whole book
//   book.html?d=<id>&p=8-9,34      only these pages (numbering is unchanged)
//   &pick=planet:su|varga:D9        only the pages that hold these things
import * as T from './pages.js';

const Q = new URLSearchParams(location.search), id = Q.get('d');
const only = Q.get('p') && new Set(Q.get('p').split(',').flatMap(r => { const [a, b = a] = r.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }));
const root = document.getElementById('book'), picks = Q.get('pick')?.split('|');
if (!id) note('ERROR no book named: open book.html?d=<data id>');
const book = await (await fetch(`data/${id}.json?v=${Date.now()}`)).json();

// every face must be in before anything is measured, or the page breaks would move afterwards
const chars = [...new Set(JSON.stringify(book) + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·')].join('');
await Promise.all(['400 10px "EB Garamond"', 'italic 400 10px "EB Garamond"', '500 10px "EB Garamond"', 'italic 500 10px "EB Garamond"', '400 10px "Instrument Serif"', 'italic 400 10px "Instrument Serif"',
  '400 10px "Inter Tight"', '500 10px "Inter Tight"', '300 10px "Noto Serif Devanagari"', '400 10px "Noto Serif Devanagari"'].map(f => document.fonts.load(f, chars).catch(() => note('ERROR font ' + f))));

const ctx = { root, log: note, toc: [], after: [], section: '' };
for (const item of book.pages) {
  const t = T[item.type];
  if (!t) { note(`ERROR no template for "${item.type}"`); continue; }
  t(item, book, ctx);
}
[...root.children].forEach((pg, i) => { pg.dataset.n = i + 1; const f = pg.querySelector('.folio'); if (f) f.textContent = String(i + 1).padStart(2, '0'); });
ctx.after.forEach(f => f());
document.documentElement.dataset.pages = root.children.length;
if (picks) { // keep the pages asked for, in the order they were asked for
  const find = k => k.startsWith('css:') ? root.querySelector(k.slice(4))?.closest('.page') : k.startsWith('varga:') ? [...root.querySelectorAll('.varga h2 span')].find(e => e.textContent.trim() === k.slice(6))?.closest('.page') : [...root.children].find(pg => pg.dataset.key === k), keep = picks.map(k => find(k) || note('ERROR nothing called ' + k)).filter(Boolean);
  root.replaceChildren(...keep);
}

await document.fonts.ready;
await Promise.all([...document.images].map(im => im.complete ? (im.naturalWidth || note('ERROR image ' + im.getAttribute('src'))) : new Promise(r => { im.onload = r; im.onerror = () => { note('ERROR image ' + im.getAttribute('src')); r(); }; })));
// anything that runs past its frame or the foot of its page is a layout failure the build must know about
for (const pg of root.children) {
  const k = pg.offsetHeight / 842.25, lim = pg.getBoundingClientRect().top + 783 * k, bad = [];
  pg.querySelectorAll('.flow').forEach(f => { if (f.scrollWidth > f.clientWidth + 1 || f.scrollHeight > f.clientHeight + 1 || f.getBoundingClientRect().bottom > lim + 1) bad.push('text frame'); });
  pg.querySelectorAll('.fit').forEach(e => { if (e.getBoundingClientRect().bottom > lim + 1 || e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) bad.push(e.className); });
  if (bad.length) { pg.dataset.overflow = '1'; note(`OVERFLOW page ${pg.dataset.n}: ${bad.join(', ')}`); }
}
if (only) [...root.children].forEach(pg => only.has(+pg.dataset.n) || pg.remove());
document.title = 'ready';
