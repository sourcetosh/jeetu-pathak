// The flow engine: sets a chapter's blocks (prose, lists, tables, charts) into two-column pages,
// opening a new page whenever the next piece no longer fits.  Paragraphs split between words, tables between rows,
// and a heading never stays behind on a page without the text it introduces.
import { A, el, strip, drawChart } from './kit.js';


// ---------------------------------------------------------------- blocks -> elements
function table(b) {
  const cols = b.head.length, body = b.rows;
  const longest = Array.from({ length: cols }, (_, c) => Math.max(strip(b.head[c]).length * .62, ...body.map(r => strip(r[c] || '').length)));
  const need = longest.reduce((a, n) => a + Math.min(n, 60) * 3.75 + 7, 0);
  const narrow = cols === 2 || need <= 235;
  const cg = !narrow && b.widths?.length === cols ? `<colgroup>${A(b.widths, w => `<col style="width:${w}%">`)}</colgroup>` : '';
  const t = el(`<table class="t ${b.kind}${narrow ? '' : ' span'}${cols === 2 ? ' two' : ''}">${cg}<thead><tr>${A(b.head, h => `<th>${h}</th>`)}</tr></thead>
    <tbody>${A(body, r => `<tr>${A(r, c => `<td>${c}</td>`)}</tr>`)}</tbody></table>`);
  if (body.length <= 12) t.dataset.whole = '1';
  return t;
}

const figure = (items, cls = '') => {
  const s = items.length >= 3 ? 150 : 172;
  return el(`<figure class="charts span n${items.length} ${cls}">${A(items, c => `<div class="fig">${drawChart(c, s)}${c.title ? `<figcaption><b class="lab">${c.title.toUpperCase()}</b>${c.sub ? `<i>${c.sub}</i>` : ''}</figcaption>` : ''}</div>`)}</figure>`);
};

export function render(b, st) {
  const ol = b.t === 'li' && b.ordered;
  st.n = ol ? (st.n || 0) + 1 : 0;
  switch (b.t) {
    case 'h2': { const e = el(`<h2 class="h2${b.text.length > 31 ? ' long' : ''}">${b.text}</h2>`); e.dataset.keep = '1'; return e; }
    case 'h3': { const e = el(`<h3 class="h3">${b.text}</h3>`); e.dataset.keep = '1'; return e; }
    case 'h4': { const e = el(`<h4 class="h4">${b.text}</h4>`); e.dataset.keep = '1'; return e; }
    case 'p': { const e = el(`<p${b.drop ? ' class="drop"' : ''}>${b.html}</p>`); if (/:\s*$/.test(e.textContent) && e.textContent.length < 220) e.dataset.keep = '1'; return e; }   // a line that introduces what follows goes with it
    case 'li': return el(`<p class="li${ol ? ' ol' : ''}"${ol ? ` data-n="${st.n}"` : ''}>${b.html}</p>`);
    case 'note': return el(`<p class="note">${b.html}</p>`);
    case 'center': return el(`<p class="center">${b.html}</p>`);
    case 'callout': return el(`<aside class="callout">${A(b.lines, l => `<p>${l}</p>`)}</aside>`);
    case 'verse': {
      const cite = b.lines.filter(l => /^\(.*\)$/.test(strip(l))), rest = b.lines.filter(l => !cite.includes(l));
      return el(`<aside class="verse span"><div class="sloka" lang="sa">${A(b.deva, l => `<p>${l}</p>`)}</div>
        <div class="gloss">${A(rest, l => { const m = l.match(/^([^:]{3,22}):\s*(.*)$/s); return m ? `<p><b class="lab">${m[1].toUpperCase()}</b>${m[2]}</p>` : `<p>${l}</p>`; })}
        ${A(cite, l => `<p class="cite">${strip(l).replace(/^\(|\)$/g, '')}</p>`)}</div></aside>`);
    }
    case 'table': return table(b);
    case 'charts': return figure(b.items);
    case 'varga': {
      const e = el(`<section class="varga span"><div class="fig">${drawChart(b.chart, 150)}</div>
        <div class="vhead"><div class="kicker">DIVISIONAL CHART${b.of ? ` · ${b.n} OF ${b.of}` : ''}</div>
        <h2><span>${b.code}</span>${b.title}</h2>
        <table class="t kv two glance"><thead><tr>${A(b.glanceHead, h => `<th>${h}</th>`)}</tr></thead><tbody>${A(b.glance, r => `<tr>${A(r, c => `<td>${c}</td>`)}</tr>`)}</tbody></table></div></section>`);
      e.dataset.keep = '1'; return e;
    }
    case 'image': return el(`<figure class="img"><img src="${st.media}${b.src}" alt=""></figure>`);
  }
  return el(`<p>${b.html || b.text || ''}</p>`);
}

// ---------------------------------------------------------------- pagination
export class Flow {
  /** make(first) must add a page to the document and return its frame element (a fixed-height, two-column box). */
  constructor(make, log) { this.make = make; this.log = log; this.frame = null; this.pages = 0; }
  open(...a) { this.frame = this.make(...a); this.pages++; return this.frame; }
  fits() { const f = this.frame; return f.scrollWidth <= f.clientWidth + 1 && f.scrollHeight <= f.clientHeight + 1; }
  keeps() { const out = []; while (this.frame.lastElementChild?.dataset.keep) { out.unshift(this.frame.lastElementChild); this.frame.lastElementChild.remove(); } return out; }

  add(e) {
    const f = this.frame;
    f.append(e);
    if (this.fits()) return;
    e.remove();
    const bare = [...f.children].every(c => c.dataset.keep);     // nothing on the page yet but headings
    const rest = this.split(e, bare);
    if (rest) { this.open(); this.add(rest); return; }
    if (bare) {                                     // it has a page to itself and still does not fit: set it anyway and say so
      f.append(e); f.closest('.page').dataset.overflow = '1'; this.log(`OVERFLOW ${e.className || e.tagName} is taller than a page`); return;
    }
    const carry = this.keeps();
    this.open(); this.frame.append(...carry); this.add(e);
  }

  split(e, bare) {
    if (e.matches('table.t')) return e.dataset.whole && !bare ? null : this.splitRows(e);
    if (e.matches('p:not(.center)')) return this.splitWords(e);
    return null;
  }

  // the piece of e up to the k-th word break, and the piece after it
  cut(e, k, pts) {
    const head = e.cloneNode(true), tail = e.cloneNode(true), at = pts[k];
    const find = root => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n, c = 0; while ((n = w.nextNode())) { if (c + n.data.length >= at) return [n, at - c]; c += n.data.length; } };
    let [n, o] = find(head); const r = document.createRange(); r.setStart(n, o); r.setEndAfter(head.lastChild); r.deleteContents();
    [n, o] = find(tail); r.setStartBefore(tail.firstChild); r.setEnd(n, o); r.deleteContents();
    head.classList.add('cut-a'); tail.classList.add('cut-b'); tail.classList.remove('drop');
    return [head, tail];
  }
  splitWords(e) {
    const text = e.textContent, pts = []; const re = /\s+/g; let m;
    while ((m = re.exec(text))) if (m.index > 0 && re.lastIndex < text.length) pts.push(re.lastIndex);
    if (pts.length < 24) return null;
    const f = this.frame, lh = parseFloat(getComputedStyle(e).lineHeight);
    const lines = x => Math.round([...x.getClientRects()].reduce((a, r) => a + r.height, 0) / lh);
    const test = k => { const [h] = this.cut(e, k, pts); f.append(h); const ok = this.fits() && lines(h); h.remove(); return ok; };
    let lo = -1, hi = pts.length - 12;                // keep at least a dozen words for the next page
    if (hi < 0 || !test(0)) return null;
    lo = 0;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (test(mid)) lo = mid; else hi = mid - 1; }
    const [head, tail] = this.cut(e, lo, pts);
    f.append(head);
    if (lines(head) < 2) { head.remove(); return null; }
    return tail;
  }
  splitRows(e) {
    const rows = [...e.tBodies[0].rows], n = rows.length, f = this.frame;
    if (n < 4) return null;
    const part = (a, b) => { const t = e.cloneNode(false); for (const c of e.children) if (c.tagName !== 'TBODY') t.append(c.cloneNode(true)); const tb = document.createElement('tbody'); rows.slice(a, b).forEach(r => tb.append(r.cloneNode(true))); t.append(tb); return t; };
    const test = k => { const t = part(0, k); f.append(t); const ok = this.fits(); t.remove(); return ok; };
    let lo = 2, hi = n - 2;
    if (!test(lo)) return null;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (test(mid)) lo = mid; else hi = mid - 1; }
    const head = part(0, lo), tail = part(lo, n);
    head.classList.add('cut-a'); tail.classList.add('cut-b'); delete tail.dataset.whole;
    f.append(head);
    return tail;
  }
}
