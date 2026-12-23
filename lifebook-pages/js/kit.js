// Shared pieces for every page of the Life Book: small helpers, the running head and foot, and the charts.
export const A = (xs, f) => (xs || []).map(f).join('');
export const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const strip = h => String(h || '').replace(/<[^>]+>/g, '');
export const rh = (left, deva = '') => `<header class="rh"><b>${left}</b><span lang="hi">${deva || ''}</span></header>`;
export const rf = (book, label) => `<footer class="rf"><span>${book.person.name.toUpperCase()}${label ? ' · ' + label.toUpperCase() : ''}</span><span class="folio"></span></footer>`;
export const SIGN = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
export const glyph = s => `<span class="sym">${String.fromCodePoint(0x2648 + ((s - 1 + 12) % 12))}\uFE0E</span>`;   // ♈ … ♓, as text

// ---------------------------------------------------------------- north-indian chart
// House 1 is the top diamond; houses run anticlockwise.  All coordinates are fractions of the square.
const HP = {
  1: [[.5, 0], [.75, .25], [.5, .5], [.25, .25]], 2: [[0, 0], [.5, 0], [.25, .25]], 3: [[0, 0], [.25, .25], [0, .5]],
  4: [[0, .5], [.25, .25], [.5, .5], [.25, .75]], 5: [[0, .5], [.25, .75], [0, 1]], 6: [[0, 1], [.25, .75], [.5, 1]],
  7: [[.5, .5], [.75, .75], [.5, 1], [.25, .75]], 8: [[.5, 1], [.75, .75], [1, 1]], 9: [[1, 1], [.75, .75], [1, .5]],
  10: [[1, .5], [.75, .75], [.5, .5], [.75, .25]], 11: [[1, .5], [.75, .25], [1, 0]], 12: [[1, 0], [.75, .25], [.5, 0]],
};
export const HC = { 1: [.5, .27], 2: [.25, .11], 3: [.095, .27], 4: [.25, .52], 5: [.095, .77], 6: [.25, .92], 7: [.5, .77], 8: [.75, .92], 9: [.905, .77], 10: [.75, .52], 11: [.905, .27], 12: [.75, .11] };
// where a house's sign number sits (by its inner corner) and where its planets sit
const NC = { 1: [.5, .44], 2: [.25, .2], 3: [.2, .25], 4: [.44, .5], 5: [.2, .75], 6: [.25, .8], 7: [.5, .56], 8: [.75, .8], 9: [.8, .75], 10: [.56, .5], 11: [.8, .25], 12: [.75, .2] };
const PC = { 1: [.5, .215], 2: [.25, .09], 3: [.088, .25], 4: [.235, .5], 5: [.088, .75], 6: [.25, .91], 7: [.5, .785], 8: [.75, .91], 9: [.912, .75], 10: [.765, .5], 11: [.912, .25], 12: [.75, .09] };
const SHAPE = { 1: 'd', 4: 'd', 7: 'd', 10: 'd', 2: 't', 12: 't', 6: 'b', 8: 'b', 3: 's', 5: 's', 9: 's', 11: 's' };
export const housePoly = (h, s) => HP[h].map(([x, y]) => `${(x * s).toFixed(2)},${(y * s).toFixed(2)}`).join(' ');
export const chartFrame = s => `<path class="frame" d="M0 0H${s}V${s}H0ZM0 0L${s} ${s}M${s} 0L0 ${s}M${s / 2} 0L${s} ${s / 2}L${s / 2} ${s}L0 ${s / 2}Z"/>`;

/** A chart on its jewelled ground: the gold frame takes 9 parts in 150 on every side, and the whole keeps the width s. */
const framed = (s, g, ground = 'rasi', cls = '') => { const b = s * .06, w = (s + 2 * b).toFixed(2); return `<svg class="chart big${cls}" width="${s}pt" height="${s}pt" viewBox="${-b} ${-b} ${w} ${w}"><image href="img/patrika/${ground}.jpg" x="${-b}" y="${-b}" width="${w}" height="${w}"/>${g}</svg>`; };

/** Small locator chart: house numbers, with the given houses lit. */
export function miniChart(lit, s = 68) {
  lit = [].concat(lit || []);
  return `<svg class="chart" width="${s}pt" height="${s}pt" viewBox="0 0 ${s} ${s}">` +
    lit.map(h => `<polygon class="hi" points="${housePoly(h, s)}"/>`).join('') + chartFrame(s) +
    Object.keys(HC).map(h => `<text class="${lit.includes(+h) ? 'on' : ''}" x="${(HC[h][0] * s).toFixed(2)}" y="${(HC[h][1] * s + 1.5).toFixed(2)}">${h}</text>`).join('') + '</svg>';
}

// how a house's labels break into lines: diamonds hold three across, flat triangles are widest at the rim, side triangles stack
function lines(h, labs) {
  const k = SHAPE[h], n = labs.length;
  if (k === 's') { if (n <= 3) return labs.map(l => [l]); const rows = [labs.slice(0, 1)]; for (let i = 1; i < n; i += 2) rows.push(labs.slice(i, i + 2)); return rows; }
  if (k === 'd') return n <= 3 ? [labs] : n <= 6 ? [labs.slice(0, Math.ceil(n / 2)), labs.slice(Math.ceil(n / 2))] : [labs.slice(0, 2), labs.slice(2, 2 + Math.ceil((n - 2) / 2)), labs.slice(2 + Math.ceil((n - 2) / 2))];
  if (n <= 2) return [labs];
  if (n > 7) { const r = [labs.slice(0, 4), labs.slice(4, 7), labs.slice(7)]; return k === 't' ? r : r.reverse(); }
  const c = Math.min(4, Math.ceil(n * .58)), wide = labs.slice(0, c), rest = labs.slice(c);     // four is the most that clears the slanting sides
  return k === 't' ? [wide, rest] : [rest, wide];
}
const crowd = (h, n) => SHAPE[h] === 'd' ? (n > 6 ? .82 : 1) : n > 7 ? .68 : n > 4 ? .76 : n > 3 ? .86 : 1;
const lab = t => t.replace('ᴿ', '<tspan class="rx" baseline-shift="super">R</tspan>');

/** A full chart: sign numbers at the inner corners, planets (or any labels) in their houses.
 *  ch = { lagna: sign on the first house, cells: { house: [labels] } } */
export function rasiChart(ch, s = 150, bare = false) {
  const fs = s * .058, lh = fs * 1.2;
  let g = '';
  for (let h = 1; h <= 12; h++) {
    const sign = ((ch.lagna + h - 2) % 12) + 1;
    g += `<text class="sg" x="${(NC[h][0] * s).toFixed(2)}" y="${(NC[h][1] * s + s * .012).toFixed(2)}" style="font-size:${(s * .037).toFixed(2)}px">${sign}</text>`;
    const labs = ch.cells?.[h] || [], rows = lines(h, labs), f = fs * crowd(h, labs.length), l = f * 1.2;
    rows.forEach((r, i) => {
      const y = PC[h][1] * s + (i - (rows.length - 1) / 2) * l + f * .32;
      g += `<text class="pl" x="${(PC[h][0] * s + (SHAPE[h] === 's' && r.length > 1 ? (h > 6 ? -1 : 1) * s * .02 : 0)).toFixed(2)}" y="${y.toFixed(2)}" style="font-size:${f.toFixed(2)}px">${r.map(lab).join('\u2002')}</text>`;
    });
  }
  return bare ? `<svg class="chart big" width="${s}pt" height="${s}pt" viewBox="0 0 ${s} ${s}">${g}</svg>` : framed(s, chartFrame(s) + g);
}

/** Ashtakavarga: the bindus of each house, the fullest house lit. */
export function savChart(ch, s = 170) {
  const max = Math.max(...Object.values(ch.values)), min = Math.min(...Object.values(ch.values));
  let g = '';
  for (let h = 1; h <= 12; h++) {
    const sign = ((ch.lagna + h - 2) % 12) + 1, v = ch.values[h];
    if (v === max) g = `<polygon class="hi" points="${housePoly(h, s)}"/>` + g;
    g += `<text class="sg" x="${(NC[h][0] * s).toFixed(2)}" y="${(NC[h][1] * s + s * .012).toFixed(2)}" style="font-size:${(s * .037).toFixed(2)}px">${sign}</text>`;
    g += `<text class="bn${v === max ? ' on' : v === min ? ' low' : ''}" x="${(PC[h][0] * s).toFixed(2)}" y="${(PC[h][1] * s + s * .028).toFixed(2)}" style="font-size:${(s * .078).toFixed(2)}px">${v}</text>`;
  }
  return framed(s, g + chartFrame(s));
}

/** Lo Shu square.  cells = 3 rows of 3 strings ('' = an empty box); the square's own numbers show faintly behind. */
export function loshuGrid(ch, s = 132) {
  const N = [[4, 9, 2], [3, 5, 7], [8, 1, 6]], c = s / 3, add = new Set((ch.added || []).map(String));
  let g = `<path class="frame" d="M0 0H${s}V${s}H0ZM${c} 0V${s}M${2 * c} 0V${s}M0 ${c}H${s}M0 ${2 * c}H${s}"/>`;
  N.forEach((row, r) => row.forEach((n, k) => {
    const v = ch.cells?.[r]?.[k] || '', x = (k + .5) * c, y = (r + .5) * c;
    g += v ? `<text class="lv${add.has(String(n)) ? ' on' : ''}" x="${x.toFixed(2)}" y="${(y + s * .05).toFixed(2)}" style="font-size:${(s * .15).toFixed(2)}px">${v}</text>`
      : `<text class="lz" x="${x.toFixed(2)}" y="${(y + s * .05).toFixed(2)}" style="font-size:${(s * .15).toFixed(2)}px">${n}</text>`;
    g += `<text class="sg" x="${(k * c + s * .035).toFixed(2)}" y="${(r * c + s * .06).toFixed(2)}" style="font-size:${(s * .036).toFixed(2)}px">${n}</text>`;
  }));
  return framed(s, g, 'grid', ' loshu');
}

export const drawChart = (ch, s) => ch.kind === 'sav' ? savChart(ch, s) : ch.kind === 'loshu' ? loshuGrid(ch, s && s * .8) : rasiChart(ch, s);
