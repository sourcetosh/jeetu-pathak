// The Life Book's page templates.  Each one adds its pages to ctx.root.
import { A, el, rh, rf, strip, miniChart, rasiChart, glyph } from './kit.js';
import * as D from './design.js';
import { Flow, render } from './flow.js';

const ORD = n => n + (n % 100 >= 10 && n % 100 <= 20 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th');
const titleParts = t => { const i = t.indexOf(':'); return i < 0 ? [t, ''] : [t.slice(0, i).trim(), t.slice(i + 1).trim()]; };
const dots = s => s.replace(/\s*\|\s*/g, '<span class="sep">·</span>');
const pageOf = e => e?.closest?.('.page')?.dataset.n || '';

// ---------------------------------------------------------------- front matter
export function cover(item, book, ctx) {
  ctx.root.append(el(`<section class="page cover" data-key="cover"><img src="${item.image}" alt=""></section>`));
}

export function titlepage(item, book, ctx) {
  ctx.root.append(el(`<section class="page titlep" data-key="title"><div class="tp fit">
    <div class="om" lang="sa">${item.om}</div><div class="inv" lang="sa">${item.invocation}</div>
    <h1>${item.title}</h1><div class="lab sub">${item.sub}</div>
    <div class="name">${item.name}</div>
    <p class="birth">${dots(item.lines[0] || '')}</p><p class="birth">${item.lines[1] || ''}</p><p class="lab star">${dots((item.lines[2] || '').toUpperCase())}</p>
    <div class="fig">${rasiChart(item.chart, 176)}<div class="lab cap">${(item.chartLabel || '').toUpperCase()}</div></div>
    ${item.logo ? `<img class="logo" src="${book.media}${item.logo}" alt="">` : ''}
    <div class="by">${item.by}</div><div class="bless">${item.bless}</div><div class="lab date">${(item.date || '').toUpperCase()}</div>
  </div>${rf(book, '')}</section>`));
}

export function contents(item, book, ctx) {
  const pg = el(`<section class="page contents" data-key="contents">${rf(book, '')}<div class="body fit"><div class="chead"><div class="kicker">${book.person.name.toUpperCase()}<span lang="hi">अनुक्रम</span></div><h1>Contents</h1></div><div class="toc"></div></div></section>`);
  ctx.root.append(pg);
  ctx.after.push(() => {
    pg.querySelector('.toc').innerHTML = A(ctx.toc, t => t.kind === 'section'
      ? `<div class="tsec"><span class="lab">SECTION ${t.n}</span><b>${t.title}</b><i>${pageOf(t.el)}</i></div>`
      : `<div class="trow${t.n ? '' : ' plain'}"><span class="num">${t.n ? String(t.n).padStart(2, '0') : ''}</span><span class="tt">${t.bare ? '' : t.title}${t.subs.length ? `<small>${t.subs.map(s => s.title).join('<span class="sep">·</span>')}</small>` : ''}</span><span class="pg">${pageOf(t.el)}</span></div>`);
  });
}

export function section(item, book, ctx) {
  const pg = el(`<section class="page divider" data-key="section:${item.n}">${D.sectionArt(item, book)}<div class="dv fit">
    <div class="kicker">SECTION ${item.n}</div>
    <div class="deva" lang="hi">${item.deva || ''}</div>
    <h1>${item.title}</h1>${item.sub ? `<p class="dek">${item.sub}</p>` : ''}
  </div>${rf(book, '')}</section>`);
  ctx.root.append(pg);
  ctx.section = item.title;
  ctx.toc.push({ kind: 'section', n: item.n, title: item.title + (item.sub ? ': ' + item.sub : ''), el: pg });
}

// ---------------------------------------------------------------- one planet, one page
function planetPage(g, group, book, ctx) {
  const cells = A(g.vargas, v => `<div class="vg ${v.state}"><b>${v.d}</b>${glyph(v.sign)}<em>${v.abbr}</em></div>`);
  const s = g.strength;
  return el(`<section class="page graha" data-key="planet:${g.key}">
    ${D.picture(g.key)}${D.sky(g)}
    ${A(g.captions.map(c => D.caption(c, g.key)), c => `<div class="pcap ${c.align}" style="${c.align === 'right' ? `right:${(595.5 - c.x).toFixed(1)}pt` : `left:${c.x}pt`};top:${c.y}pt"><b>${c.label}</b><i>${c.note}</i></div>`)}
    <div class="gbody fit">
      <div class="main"><div class="kicker">${group.title.split(',')[0].toUpperCase()} · ${g.n} OF ${g.of}<span lang="hi">${g.deva}</span></div>
        <h1>${g.title}</h1><div class="prose">${A(g.intro, (p, i) => i ? `<p>${p}</p>` : D.initial(el(`<p>${p}</p>`)).outerHTML)}</div>
        <dl class="points">${A(g.points, p => `<div><dt>${p.label.toUpperCase()}</dt><dd>${p.html}</dd></div>`)}</dl></div>
      <aside class="side"><div class="gauge">${miniChart(g.house)}
        <div class="strength">${s ? `<div class="lab">VARGA STRENGTH</div><div class="val">${s.value.toFixed(1)}<svg class="bar" viewBox="0 0 34 1" preserveAspectRatio="none"><rect class="b0" width="34" height="1"/><rect class="b1" width="${(34 * s.value / s.of).toFixed(1)}" height="1"/></svg></div><div class="of">of ${s.of} · ${s.level}</div>`
          : `<div class="lab">HOUSE</div><div class="val">${ORD(g.house)}</div><div class="of">from the Lagna</div>`}</div></div>
        <dl class="facts">${A(g.facts, ([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></aside>
      <div class="lower">
        <div class="vargas"><div class="lab">ACROSS THE SIXTEEN CHARTS<i>red: exalted or own sign · dashed: debilitated · tinted: the same sign as the birth chart</i></div><div class="vgrid">${cells}</div></div>
        ${g.care?.length ? `<div class="care">${A(g.care, c => `<div><div class="lab">${c.label.toUpperCase()}</div><p>${c.html}</p></div>`)}</div>` : ''}
      </div>
    </div>${rf(book, ctx.section)}</section>`);
}

// ---------------------------------------------------------------- a chapter: head, then its blocks flowed over as many pages as they need
export function chapter(item, book, ctx) {
  const [t1, t2] = titleParts(item.title), root = ctx.root;
  const entry = { kind: 'chapter', n: item.n, title: item.title, subs: [], el: null, bare: !!item.nohead };
  ctx.toc.push(entry);
  let run = [t1.toUpperCase(), item.deva];

  // the chapter in pieces: each life chapter opens on its own plate, and the nine planets stand between two runs of text
  const segs = []; let cur = { head: true, blocks: [] }, iV = 0, iO = 0;
  const nV = item.blocks.filter(b => b.t === 'varga').length, nO = item.blocks.filter(b => b.t === 'opener').length;
  for (const b of item.blocks) {
    if (b.t === 'planets') { segs.push(cur, { planets: b }); cur = { blocks: [] }; }
    else if (b.t === 'opener') { segs.push(cur); cur = { opener: b, i: ++iO, blocks: [] }; }
    else cur.blocks.push(b.t === 'varga' ? { ...b, n: ++iV, of: nV } : b);
  }
  segs.push(cur);

  const ends = [], made = []; ctx.after.push(() => { made.forEach(pg => pg.isConnected && !ends.includes(pg) && D.enlarge(pg)); ends.forEach(D.tailpiece); });
  const make = (o, level) => {
    const pg = el(`<section class="page flowp${o.plate ? ' opener' : ''}${level ? ' lv' + level : ''}"${o.key ? ` data-key="${o.key}"` : ''}>${o.plate ? D.picture(o.plate.split('/').pop().replace(/\.\w+$/, '')) : o.head ? '' : rh(...run)}${rf(book, ctx.section)}<div class="body">${o.head || ''}<div class="flow"></div></div></section>`);
    root.append(pg); made.push(pg);
    const body = pg.querySelector('.body'), frame = body.lastElementChild;
    frame.style.height = (body.clientHeight - frame.offsetTop) + 'px';
    entry.el ||= pg;
    return frame;
  };

  const set = (seg, level) => {
    const at = root.children.length, subs = entry.subs.length, first = entry.el, st = { media: book.media };
    const flow = new Flow((o = {}) => make(o, level), m => ctx.log(`${m} (${item.title})`));
    const B = seg.blocks, o = seg.opener;
    // a short opening paragraph that a table or chart follows is set as the chapter's lead, across the page
    const lead = !o && seg.head && !item.nohead && B[0]?.t === 'p' && strip(B[0].html).length <= 260 && B[1] && !['p', 'li', 'h3', 'h4', 'note'].includes(B[1].t);
    if (o) {
      run = [`${t1.toUpperCase()} · ${o.title.toUpperCase()}`, o.deva || item.deva];
      const notes = A((o.houseNote || []).slice(0, 2), (n, i) => `<b class="lab">${n}</b><i>${o.houseSub?.[i] || ''}</i>`);
      const f = flow.open({ plate: o.plate, key: 'opener:' + o.title, head: `<div class="ohead"><div><div class="kicker">${t1.toUpperCase()} · ${seg.i} OF ${nO}<span lang="hi">${o.deva || ''}</span></div><h1>${o.title}</h1></div>
        <div class="oside">${miniChart(o.houses || [], 44)}<div class="notes">${notes}</div></div></div>` });
      entry.subs.push({ title: o.title, el: f });
    } else {
      flow.open({ key: seg.head ? 'chapter:' + (item.n || 'numbers') : '', head: seg.head && !item.nohead ? `<div class="chead${t1.length > 30 ? ' long' : ''}"><div class="kicker">CHAPTER ${item.n}<span lang="hi">${item.deva || ''}</span></div><h1>${t1}</h1>${t2 ? `<p class="dek">${t2}</p>` : ''}</div>${lead ? `<p class="dek lead">${B[0].html}</p>` : ''}` : '' });
    }
    const els = B.map((b, i) => lead && !i ? null : b.t === 'p' && i === 0 ? D.initial(render(b, st)) : render(b, st));
    els.forEach((e, i) => { if (B[i].t === 'note' && B[i - 1]?.t === 'charts') e.classList.add('span', 'under'); });     // a note on a chart stands under it
    // a heading that introduces a full-width table or chart sits above it, across the page
    for (let i = els.length - 2; i >= 0; i--) if (els[i]?.matches('.h2, .h3, .h4') && els[i + 1]?.matches('.span')) els[i].classList.add('span');
    // a few lines of text caught between two full-width pieces run the full width too, rather than as two stubs of columns
    for (let i = 0; i < els.length; i++) {
      if (!els[i] || els[i].matches('.span')) continue;
      let j = i; while (j < els.length && els[j] && !els[j].matches('.span')) j++;
      const group = els.slice(i, j);
      if (j < els.length && group.every(e => e.matches('p:not(.li)')) && group.reduce((a, e) => a + e.textContent.length, 0) <= 300) group.forEach(e => e.classList.add('span', 'across'));
      i = j;
    }
    els.forEach((e, i) => {
      if (!e) return;
      flow.add(e);
      if (B[i].t === 'h2') entry.subs.push({ title: B[i].text, el: e });
      if (B[i].t === 'varga') entry.subs.push({ title: B[i].code, el: e, varga: true });
    });
    const pages = [...root.children].slice(at), flows = pages.map(p => p.querySelector('.flow'));
    const fills = flows.map(f => { const top = f.getBoundingClientRect().top; return Math.max(0, ...[...f.children].flatMap(c => [...c.getClientRects()].map(r => r.bottom - top))) / f.clientHeight; }), fill = fills.at(-1), least = Math.min(1, ...fills.slice(0, -1));
    ends.push(pages.at(-1));
    flows.forEach(f => { const h = f.offsetHeight; f.style.height = 'auto'; if (f.offsetHeight > h + 1) f.style.height = h + 'px'; });     // the column rule stops with the text
    return { pages, fill, least, undo: () => { ends.pop(); pages.forEach(p => p.remove()); entry.subs.length = subs; entry.el = first; } };
  };

  for (const seg of segs) {
    if (seg.planets) {
      seg.planets.items.forEach((g, k) => { const pg = planetPage(g, seg.planets, book, ctx); root.append(pg); entry.el ||= pg; if (!k) entry.subs.push({ title: seg.planets.title, el: pg }); });
      continue;
    }
    if (!seg.blocks.length && !seg.opener) continue;
    let r = set(seg, 0);
    // a last page that holds only a few lines is drawn back by setting this piece a little tighter
    if (r.pages.length > 1 && r.fill < .34) {
      const n = r.pages.length;
      for (const level of [1, 2, 3]) { r.undo(); r = set(seg, level); if (r.pages.length < n) break; }
      if (r.pages.length >= n) { r.undo(); r = set(seg, 0); }
    }
    // in a short piece, a page left a quarter empty because the next table was a little too tall is filled the same way
    if (r.pages.length > 1 && r.pages.length < 4 && r.least < .78) {
      const n = r.pages.length, was = r.pages[0].className.match(/lv(\d)/)?.[1] || 0; let best = [r.least + .08, was];
      for (const level of [1, 2, 3]) { r.undo(); r = set(seg, level); if (r.pages.length <= n && r.fill > .4 && r.least > best[0]) best = [r.least, level]; }
      r.undo(); r = set(seg, +best[1]);
    }
  }
  // the sixteen charts are listed in the contents as one run, not sixteen entries
  const vs = entry.subs.filter(s => s.varga);
  if (vs.length) entry.subs = [{ title: `${vs[0].title} to ${vs[vs.length - 1].title}`, el: vs[0].el }, ...entry.subs.filter(s => !s.varga)];
}

// ---------------------------------------------------------------- closing: the portrait and the letter, then the colophon
export function closing(item, book, ctx) {
  const st = { media: book.media }, cut = item.blocks.findIndex(b => b.t === 'callout') + 1 || item.blocks.length;
  const mk = (blocks, cls) => {
    const pg = el(`<section class="page closing ${cls}" data-key="closing:${cls}">${rf(book, '')}<div class="col fit"></div></section>`), col = pg.lastElementChild;
    blocks.forEach(b => col.append(render(b.t === 'center' ? { ...b, html: b.html.replace(/(\s|&nbsp;|\u00a0){3,}/g, '<span class="sep">·</span>') } : b, st)));
    ctx.root.append(pg); return pg;
  };
  const first = mk(item.blocks.slice(0, cut), 'letter');
  if (cut < item.blocks.length) mk(item.blocks.slice(cut), 'colophon');
  ctx.toc.push({ kind: 'chapter', n: 0, title: item.title, subs: item.blocks.filter(b => b.t === 'h3').map(b => ({ title: b.text })), el: first, closing: true });
}
