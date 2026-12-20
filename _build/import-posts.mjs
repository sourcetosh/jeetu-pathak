// Turns her essays (markdown, one file each, as extracted from drjeetupathak.com) into _build/posts/<slug>.json,
// which build.mjs makes into pages. Run: node _build/import-posts.mjs <folder of .md files>
// Two pasting accidents on the live site are mended here, and nothing else is changed:
//  - "The Spiritual Meaning of Uncertainty" ends with the last lines of the karma essay;
//  - "What Jyotish Really Reveals" ends with a stray "g it.".
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = process.argv[2];
if (!SRC) { console.error('usage: node _build/import-posts.mjs <folder>'); process.exit(1); }
const OUT = path.join(ROOT, '_build', 'posts');
fs.mkdirSync(OUT, { recursive: true });

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// links keep only what matters (an Amazon link is cut to its /dp/ address, without the tracking)
const link = (t, u) => { const dp = u.match(/amazon\.[a-z.]+\/dp\/([A-Z0-9]+)/); const href = dp ? `https://www.amazon.in/dp/${dp[1]}` : u; return `<a href="${esc(href)}"${dp ? ' data-leave-name="Amazon"' : ''}>${t}</a>`; };
const inline = s => esc(s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '\u0001$1\u0002$2\u0003'))
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>')
  .replace(/\u0001([^\u0002]*)\u0002([^\u0003]*)\u0003/g, (m, t, u) => link(t, u.replace(/&amp;/g, '&')));
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MEND = {
  'the-spiritual-meaning-of-uncertainty': t => t.replace(' our relationship with it does.', '').replace(/\n\nWe stop asking why is this happening to me[^\n]*$/, ''),
  'what-jyotish-really-reveals': t => t.replace(/\*g it\.\s*$/, '*'),
};

const posts = [];
for (const f of fs.readdirSync(SRC).filter(f => f.endsWith('.md'))) {
  const slug = f.replace(/\.md$/, '');
  let raw = fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\r/g, '');
  const title = raw.match(/^# (.+)$/m)[1].trim();
  const date = (raw.match(/^- Published: (\d{4}-\d{2}-\d{2})/m) || [])[1] || '';
  const cat = ((raw.match(/^- Category: (.+)$/m) || [])[1] || '').trim();
  let body = raw.split(/\n---\n/)[1] || '';
  body = body.replace(/\n## Notes on the text as published[\s\S]*$/, '').trim();
  if (MEND[slug]) body = MEND[slug](body).trim();
  const html = [];
  for (const block of body.split(/\n{2,}/)) {
    const b = block.trim();
    if (!b) continue;
    if (/^#{2,3} /.test(b)) { const lv = b.startsWith('###') ? 3 : 2; html.push(`<h${lv}>${inline(b.replace(/^#+ /, ''))}</h${lv}>`); continue; }
    if (/^> /.test(b)) { html.push(`<blockquote><p>${inline(b.replace(/^> ?/gm, ''))}</p></blockquote>`); continue; }
    if (/^[-*] /.test(b)) { html.push(`<ul>${b.split('\n').map(l => `<li>${inline(l.replace(/^[-*] /, ''))}</li>`).join('')}</ul>`); continue; }
    if (/^\*[^*][\s\S]*\*$/.test(b) && !b.slice(1, -1).includes('*')) { html.push(`<p class="said">${inline(b)}</p>`); continue; }
    html.push(`<p>${inline(b).replace(/\n/g, '<br>')}</p>`);
  }
  const [y, m, d] = date.split('-').map(Number);
  const nice = date ? `${d} ${MONTHS[m - 1]} ${y}` : '';
  // the summary: her opening sentences, whole, up to about 170 characters
  const plain = body.split(/\n{2,}/).filter(p => p.trim() && !/^#/.test(p)).map(p => p.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_]/g, '').trim()).join(' ');
  const sentences = plain.match(/[^.!?]+[.!?]+["”’]?/g) || [plain];
  let desc = '';
  for (const s of sentences) { if (desc && (desc + s).length > 170) break; desc += s; }
  desc = desc.trim();
  if (desc.length > 200) desc = desc.slice(0, 180).replace(/\s+\S*$/, '') + '…';
  const words = body.split(/\s+/).length;
  posts.push({ slug, title, date, nice, cat, desc, mins: Math.max(2, Math.ceil(words / 200)), html: html.join('\n') });
}
posts.sort((a, b) => b.date.localeCompare(a.date));
for (const p of posts) fs.writeFileSync(path.join(OUT, `${p.slug}.json`), JSON.stringify(p, null, 1));
console.log('imported', posts.length, 'essays:', posts.map(p => p.slug).join(', '));
