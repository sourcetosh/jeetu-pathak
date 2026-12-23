// Builds every page of the site from _build/pages/*.html and the shared parts below, so the header, menu, footer,
// dock and dialogs are the same everywhere. Run: node _build/build.mjs   (output is plain static HTML, committed)
// A page source starts with a JSON comment: <!--{"title":"…","desc":"…","nav":"readings","js":"readings","lamp":true}-->
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = { name: 'Dr Jeetu Pathak', wa: '917022467381', phone: '+91 70224 67381', email: 'connect@drjeetupathak.com', socials: [] };
try { Object.assign(SITE, JSON.parse(fs.readFileSync(path.join(ROOT, '_build', 'site.json'), 'utf8'))); } catch {}

const NAV = [
  ['journey', 'journey/', 'My Journey'],
  ['readings', 'readings/', 'Readings'],
  ['books', 'books/', 'Books'],
  ['reflections', 'reflections/', 'Reflections'],
];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const WA_ICON = '<svg class="wa" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>';

function header(b, nav) {
  const links = NAV.map(([k, u, t]) => `<a href="${b}${u}"${k === nav ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  return `<header class="hdr">
  <a class="brand" href="${b || './'}" aria-label="Dr Jeetu Pathak, home"><img src="${b}assets/img/jp-mark-96.png" alt="" width="40" height="40"><span class="brand__name">Dr Jeetu Pathak</span></a>
  <nav class="nav" aria-label="Main">${links}</nav>
  <button class="music" type="button" data-music aria-pressed="true" aria-label="Music"><i></i><i></i><i></i><i></i></button>
  <a class="btn btn--gold btn--sm hdr__cta" href="${b}book/"${nav === 'book' ? ' aria-current="page"' : ''}><span class="ember" aria-hidden="true"></span>Book a reading</a>
  <a class="hdr__book" href="${b}book/"><span class="ember" aria-hidden="true"></span>Book</a>
  <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu"><i aria-hidden="true"></i><em>Menu</em></button>
</header>
<div class="menu" id="menu">
  <nav aria-label="Menu">
    <a href="${b || './'}"${nav === 'home' ? ' aria-current="page"' : ''}><small>00</small>Home</a>
    ${NAV.map(([k, u, t], i) => `<a href="${b}${u}"${k === nav ? ' aria-current="page"' : ''}><small>0${i + 1}</small>${t}</a>`).join('\n    ')}
    ${SITE.lifeBook ? `<a href="${b}life-book/"${nav === 'lifebook' ? ' aria-current="page"' : ''}><small>0${NAV.length + 1}</small>The Life Book</a>` : ''}
  </nav>
  <div class="menu__foot">
    <a class="btn btn--gold" href="${b}book/"><span class="ember" aria-hidden="true"></span>Book a reading</a>
    <button class="menu__music" type="button" data-music aria-pressed="true"><span class="music music--inline" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span data-music-label>Music on</span></button>
    <div class="menu__reach"><a href="#" data-wa="Namaste Dr Pathak, I have a question before I book.">WhatsApp</a><a href="mailto:${SITE.email}">${SITE.email}</a></div>
  </div>
</div>`;
}

function footer(b) {
  const soc = (SITE.socials || []).map(s => `<a href="${esc(s.url)}" data-leave-name="${esc(s.name)}">${esc(s.name)}</a>`).join('');
  return `<footer class="foot" data-nodock>
  <div class="wrap">
    <div class="foot__grid">
      <div class="foot__brand"><img src="${b}assets/img/jp-mark-192.png" alt="JP, the mark of Dr Jeetu Pathak" width="64" height="64"><p>Perspective, not prediction. When you are ready to understand your life instead of fearing it, I am here.</p></div>
      <div><h4>Begin</h4><ul><li><a href="${b}book/">Book a reading</a></li><li><a href="#" data-wa="Namaste Dr Pathak, I have a question before I book.">Ask a question first</a></li><li><a href="${b}readings/">Readings and prices</a></li>${SITE.lifeBook ? `<li><a href="${b}life-book/">The Life Book</a></li>` : ''}<li><a href="${b}readings/#questions">Questions people ask</a></li></ul></div>
      <div><h4>Read and reach</h4><ul><li><a href="${b}journey/">My Journey</a></li><li><a href="${b}books/">Books</a></li><li><a href="${b}reflections/">Reflections</a></li><li><a href="mailto:${SITE.email}">${SITE.email}</a></li><li><a href="tel:${SITE.phone.replace(/\s/g, '')}">${SITE.phone}</a></li></ul></div>
    </div>
    <nav class="foot__social" aria-label="Elsewhere">${soc}</nav>
    <div class="foot__base"><span>© <span data-year></span> Dr Jeetu Pathak</span><span class="foot__legal"><a href="${b}privacy-policy/">Privacy</a><a href="${b}terms-condition/">Terms</a></span><span class="tonight"><canvas aria-hidden="true"></canvas><span></span></span></div>
  </div>
</footer>`;
}

const parts = b => ({
  dock: `<a class="dock btn btn--gold" href="${b}book/"><span class="ember" aria-hidden="true"></span>Book a reading</a>`,
  leave: `<div class="leave" role="dialog" aria-modal="true" aria-labelledby="leave-h"><div class="leave__card"><img src="${b}assets/img/jp-mark-96.png" alt="" width="46" height="46"><h2 id="leave-h">You are leaving for <span data-leave-to></span></h2><p>This opens <span data-leave-host></span> in a new tab. This site will stay open here.</p><div class="btns"><a class="btn btn--gold" data-leave-go href="#" target="_blank" rel="noopener">Continue</a><button class="btn btn--ghost" type="button" data-leave-stay>Stay here</button></div></div></div>`,
  ring: `<div class="ring" aria-hidden="true"><div class="ring__glow"></div><svg viewBox="0 0 140 140"><circle class="ring__track" cx="70" cy="70" r="58"/><circle class="ring__fill" cx="70" cy="70" r="58" pathLength="1" transform="rotate(-90 70 70)"/></svg></div>`,
});

const abs = p => `${SITE.url}/${p.replace(/index\.html$/, '')}`;
// Google's visitor statistics, the same tag the old site used. It only counts on the real address, not on copies.
const tag = SITE.googleTag ? `<script>if (location.hostname.replace('www.', '') === '${new URL(SITE.url).hostname}') { window.dataLayer = []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', '${SITE.googleTag}'); document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://www.googletagmanager.com/gtag/js?id=${SITE.googleTag}' })); }</script>` : '';
const listed = [];
export function page({ meta, body, depth, out }) {
  if (!SITE.lifeBook) body = body.replace(/<!--lifebook-->[\s\S]*?<!--\/lifebook-->/g, '');
  body = body.replace(/<!--\/?lifebook-->/g, '');
  if (!meta.noindex) listed.push(out);
  const b = '../'.repeat(depth), P = parts(b);
  const og = `${SITE.url}/${meta.image || 'assets/img/jp-mark.png'}`;
  const fill = s => s.replace(/\{\{r\.(\w+)\.(\w+)\}\}/g, (m, k, f) => { const v = SITE.readings?.[k]?.[f]; if (v === undefined) throw new Error('no reading field ' + m); return esc(v); }).replace(/\{\{b\}\}/g, b).replace(/\{\{wa-icon\}\}/g, WA_ICON).replace(/\{\{calendar\}\}/g, SITE.calendar).replace(/\{\{email\}\}/g, SITE.email).replace(/\{\{phone\}\}/g, `<span class="nw">${SITE.phone}</span>`).replace(/\{\{tel\}\}/g, SITE.phone.replace(/\s/g, ''));
  return `<!doctype html>
<html lang="en" class="no-js">
<head>
<meta charset="utf-8">${meta.base ? `\n<base href="${meta.base}">` : ''}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.desc)}">
${meta.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${abs(out)}">\n<meta property="og:url" content="${abs(out)}">\n<meta property="og:type" content="website">`}
<meta name="theme-color" content="${meta.theme || '#05070c'}">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.desc)}">
<meta property="og:image" content="${og}">
<link rel="icon" href="${b}assets/img/jp-mark-96.png">
<link rel="apple-touch-icon" href="${b}assets/img/jp-mark-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400;1,500&family=Jost:wght@400;500&family=Tiro+Devanagari+Hindi&display=swap">
${meta.fonts ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${meta.fonts}&display=swap">
` : ''}<link rel="stylesheet" href="${b}assets/css/site.css">
${meta.css ? `<link rel="stylesheet" href="${b}assets/css/${meta.css}.css">
` : ''}${meta.sky === false ? '' : `<link rel="modulepreload" href="${b}journey/js/sky.js">
<link rel="modulepreload" href="${b}journey/js/formations.js">`}
<script>(function(d){d.className='js';${meta.gate ? "try{if(sessionStorage.getItem('jp:lamp')!=='1')d.classList.add('is-gate')}catch(e){}" : ''}})(document.documentElement);</script>
${tag}
</head>
<body data-page="${meta.nav}"${meta.body ? ' ' + meta.body : ''}>
<a class="skip" href="#main">Skip to the words</a>
${meta.sky === false ? (meta.stage || '') : '<canvas id="sky" class="heaven" aria-hidden="true"></canvas>\n<canvas id="ink" class="heaven" aria-hidden="true"></canvas>'}
${meta.lamp ? P.ring : ''}
${header(b, meta.nav)}
<main id="main">
${fill(body).trim()}
</main>
${footer(b)}
${P.leave}
<script type="module" src="${b}assets/js/${meta.js || 'page'}.js"></script>
</body>
</html>
`;
}

// ---- the readings, for the scripts too
fs.writeFileSync(path.join(ROOT, 'assets', 'js', 'data.js'), `// Written by _build/build.mjs from _build/site.json. Edit that file, not this one.\nexport const SITE = ${JSON.stringify({ wa: SITE.wa, phone: SITE.phone, email: SITE.email, calendar: SITE.calendar }, null, 2)};\nexport const READINGS = ${JSON.stringify(SITE.readings, null, 2)};\n`);

// ---- her reflections, from _build/posts/*.json (written by import-posts.mjs), newest first
const POSTS = path.join(ROOT, '_build', 'posts');
const posts = fs.existsSync(POSTS) ? fs.readdirSync(POSTS).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(POSTS, f), 'utf8'))).sort((a, b) => b.date.localeCompare(a.date)) : [];
const card = (p, i = 0) => `<a class="card card--essay" href="{{b}}reflections/${p.slug}/" data-rise style="--d:${i % 2}"><b>${esc(p.cat)} · ${p.mins} min</b><h3>${esc(p.title.replace(/ \| .*$/, ''))}</h3><p>${esc(p.desc)}</p><span class="link">Read <span class="arr" aria-hidden="true">→</span></span></a>`;
const CARDS = posts.map(card).join('\n');
// on the reflections page each essay is a slide of its own, like a letter
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const letter = (p, i) => { const t = esc(p.title.replace(/ \| .*$/, '')), href = `{{b}}reflections/${p.slug}/`; return `<section class="slide slide--letter" data-scene="night" data-title="${t}" id="${p.slug}">
  <div class="slide__head">
    <p class="numeral" data-rise>${ROMAN[i] || i + 1}</p>
    <p class="eyebrow" data-rise style="--d:1">${esc(p.cat)} · ${p.mins} min read</p>
  </div>
  <div class="slide__body">
    <h2 class="h2 letter__t" data-rise style="--d:2"><a href="${href}">${t}</a></h2>
    <p class="tale tale--sm" data-rise style="--d:3">${esc(p.desc)}</p>
  </div>
  <div class="slide__foot">
    <a class="btn btn--ghost" href="${href}" data-rise style="--d:4">Read the letter <span class="arr" aria-hidden="true">→</span></a>
  </div>
</section>`; };
const LETTERS = posts.map(letter).join('\n\n');

// ---- every page
const SRC = path.join(ROOT, '_build', 'pages');
const OUT = { home: 'index.html' };
let n = 0;
for (const f of fs.readdirSync(SRC).filter(f => f.endsWith('.html'))) {
  const raw = fs.readFileSync(path.join(SRC, f), 'utf8');
  const m = raw.match(/^<!--(\{[\s\S]*?\})-->\s*/);
  if (!m) { console.warn('no meta in', f); continue; }
  const meta = JSON.parse(m[1]), slug = f.replace(/\.html$/, '');
  if (slug === 'life-book' && !SITE.lifeBook) { fs.rmSync(path.join(ROOT, 'life-book'), { recursive: true, force: true }); continue; }
  const out = meta.out || OUT[slug] || `${slug}/index.html`;
  const depth = out.split('/').length - 1;
  fs.mkdirSync(path.dirname(path.join(ROOT, out)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, out), page({ meta, body: raw.slice(m[0].length).replace('{{posts}}', CARDS).replace('{{letters}}', LETTERS), depth, out }));
  n++;
}
// ---- one page for each reflection
posts.forEach((p, i) => {
  const next = [posts[(i + 1) % posts.length], posts[(i + 2) % posts.length]].filter(q => q && q !== p);
  const title = p.title.replace(/ \| .*$/, '');
  const body = `<article class="read">
<header class="page-head" data-scene="night" data-place="full"><div class="wrap center">
  <p class="eyebrow" data-rise>${esc(p.cat)}</p>
  <h1 class="h2 read__title" data-rise style="--d:1">${esc(title)}</h1>
  <p class="read__meta" data-rise style="--d:2">Dr Jeetu Pathak · ${p.nice} · ${p.mins} min read</p>
</div></header>
<div class="essay" data-rise style="--d:3">${p.html}</div>
</article>
<section class="chapter chapter--auto center" data-scene="night" data-place="full" data-nodock><div class="chapter__in"><div class="chapter__txt">
  <p class="eyebrow" data-rise>If this spoke to you</p>
  <h2 class="h2" data-rise style="--d:1">Let us look at <em>your</em> chart.</h2>
  <p class="lede" data-rise style="--d:2">Unhurried, with what you have just read in mind. No fear, nothing to buy.</p>
  <div class="btns" data-rise style="--d:3"><a class="btn btn--gold" href="{{b}}book/"><span class="ember" aria-hidden="true"></span>Book my reading</a><a class="btn btn--ghost" href="#" data-wa="Namaste Dr Pathak, I just read ${esc(title)}, and I have a question.">{{wa-icon}}Ask me first</a></div>
</div></div></section>
<section class="chapter chapter--auto" data-scene="night" data-place="full"><div class="chapter__in">
  <p class="eyebrow" data-rise>Read next</p>
  <div class="cards">${next.map(card).join('\n')}</div>
</div></section>`;
  fs.mkdirSync(path.join(ROOT, 'reflections', p.slug), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'reflections', p.slug, 'index.html'), page({ meta: { title: `${title} · Dr Jeetu Pathak`, desc: p.desc, nav: 'reflections', js: 'page' }, body, depth: 2, out: `reflections/${p.slug}/index.html` }));
  n++;
});

// ---- old addresses: a small page at each one that leads on (works on any host), and the same list as real 301s for Hostinger
for (const [from, to] of Object.entries(SITE.moved || {})) {
  const up = '../'.repeat(from.split('/').length), go = up + to;
  fs.mkdirSync(path.join(ROOT, from), { recursive: true });
  fs.writeFileSync(path.join(ROOT, from, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Dr Jeetu Pathak</title><link rel="canonical" href="${SITE.url}/${to.replace(/#.*/, '')}">
<meta http-equiv="refresh" content="0; url=${go}">
<style>html{background:#05070c}</style></head>
<body><script>location.replace('${go}'${to.includes('#') ? '' : ' + location.hash'});</script><a href="${go}">Continue</a></body></html>
`);
}
fs.writeFileSync(path.join(ROOT, '.htaccess'), `# Written by _build/build.mjs. For Hostinger (Apache/LiteSpeed); GitHub Pages ignores it.
DirectoryIndex index.html
Options -Indexes
ErrorDocument 404 /404.html
AddType audio/aac .aac
AddType text/javascript .js

<IfModule mod_rewrite.c>
RewriteEngine On
RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]
RewriteRule ^ https://%1%{REQUEST_URI} [L,R=301]
RewriteRule ^(\\.git|_build|_lab|_local)(/|$) - [R=404,L]
${Object.entries(SITE.moved || {}).map(([from, to]) => `RewriteRule ^${from}/?$ /${to} [L,R=301${to.includes('#') ? ',NE' : ''}]`).join('\n')}
</IfModule>
`);

// ---- for search engines
{ // the journey page is written by hand; only the Google tag between the two marks is filled in
  const f = new URL('../journey/index.html', import.meta.url), h = fs.readFileSync(f, 'utf8'), n = h.replace(/<!--google-->[\s\S]*?<!--\/google-->/, () => `<!--google-->${tag}<!--/google-->`);
  if (n !== h) fs.writeFileSync(f, n);
}
listed.push('journey/index.html'); // written by hand, not by this file
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map(o => `<url><loc>${abs(o)}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nDisallow: /_build/\nDisallow: /_lab/\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
console.log('built', n, 'pages');
