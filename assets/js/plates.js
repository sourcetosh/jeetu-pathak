/* Plates from a star atlas, for the readings page.
   Every reading is drawn as a plate engraved in fine gold line, the way the old celestial atlases were cut: rings and
   degree scales, hatching for shade, small sparkling stars. The plates are built here from geometry as inline SVG, so
   they stay sharp at any size and cost almost nothing to load. When a slide arrives its plate inks itself in, line by
   line (the drawing is in services.css: every line has pathLength 1 and draws from 0 to 1).

     astrolabe  the opening: an astrolabe set for Ujjain (23.18° N), its rete turning slowly, Dhruva at its pin
     cameo      the engraved oval frame round her portrait
     book       the Life Book, open, with the Saptarishi rising off its pages and pointing to Dhruva
     two        the Relationship Map: two charts meeting as a vesica, the lens between them shaded
     guide      Spiritual Guidance: four stars walking from the moon towards a sunrise
     life       the Complete Life Reading: an armillary sphere, the whole sky in one instrument
     domain     One Domain: a loupe held over one house of a North Indian chart

   mountPlates(scope) fills every [data-plate] in scope and every [data-sig] (the small marks in the menu). */

const f = n => Math.round(n * 100) / 100;
const rad = d => d * Math.PI / 180;
const pt = (a, r, cx, cy) => [f(cx + r * Math.cos(a)), f(cy + r * Math.sin(a))];
let uid = 0;

// ---- drawing words. k is the line's weight: b bold, l line, h hairline, t ticks
const ring = (cx, cy, r, k = 'l') => `<circle class="pl-${k}" cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" pathLength="1"/>`;
const ell = (cx, cy, rx, ry, rot = 0, k = 'l') => `<ellipse class="pl-${k}" cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}"${rot ? ` transform="rotate(${f(rot)} ${f(cx)} ${f(cy)})"` : ''} pathLength="1"/>`;
const line = (d, k = 'l', extra = '') => `<path class="pl-${k}" d="${d}" pathLength="1"${extra}/>`;
const dots = (d, extra = '') => `<path class="pl-d" d="${d}"${extra}/>`;
const grp = (i, body, extra = '') => `<g style="--i:${i}"${extra}>${body}</g>`;
const M = (x, y) => `M${f(x)} ${f(y)}`, L = (x, y) => `L${f(x)} ${f(y)}`;

// a run of radial ticks round a centre; len(i) gives each tick's length (0 skips it)
function ticks(cx, cy, r, n, len, a0 = -90, out = false) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const l = typeof len === 'function' ? len(i) : len;
    if (!l) continue;
    const a = rad(a0 + i * 360 / n), [x1, y1] = pt(a, r, cx, cy), [x2, y2] = pt(a, out ? r + l : r - l, cx, cy);
    d += M(x1, y1) + L(x2, y2);
  }
  return d;
}
// ticks across a band between two ellipses (a ring seen at an angle)
function bandTicks(cx, cy, rx1, ry1, rx2, ry2, rot, n, every = 0) {
  let d = ''; const c = Math.cos(rad(rot)), s = Math.sin(rad(rot));
  const tr = (x, y) => [cx + x * c - y * s, cy + x * s + y * c];
  for (let i = 0; i < n; i++) {
    const t = i / n * Math.PI * 2, long = every && i % every === 0;
    const k = long ? 1 : .55;
    const [x1, y1] = tr(rx1 * Math.cos(t), ry1 * Math.sin(t));
    const [x2, y2] = tr((rx1 + (rx2 - rx1) * k) * Math.cos(t), (ry1 + (ry2 - ry1) * k) * Math.sin(t));
    d += M(x1, y1) + L(x2, y2);
  }
  return d;
}
// a four-pointed engraver's star, with its glow
const sparkle = (x, y, s) => `M${f(x)} ${f(y - s)}Q${f(x)} ${f(y)} ${f(x + s)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y + s)}Q${f(x)} ${f(y)} ${f(x - s)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y - s)}Z`;
const star = (p, x, y, s = 6, i = 0) => `<g class="pl-st" style="--i:${i}"><circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 2.6)}" fill="url(#${p}g)"/><path d="${sparkle(x, y, s)}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(s * .22)}" class="pl-core"/></g>`;
const speck = (x, y, r = 1.3) => `<circle class="pl-sp" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;
// a constellation: its stars and the lines between them
function constellation(p, pts, edges, i, size = 4.2) {
  const d = edges.map(([a, b]) => M(...pts[a]) + L(...pts[b])).join('');
  return grp(i, line(d, 'h')) + pts.map(([x, y], j) => star(p, x, y, (Array.isArray(size) ? size[j] : size), i + 1)).join('');
}
// shared defs: the star glow and the hatching an engraver uses for shade
const defs = (p, more = '') => `<defs>
  <radialGradient id="${p}g"><stop offset="0" stop-color="#fff2c8" stop-opacity=".55"/><stop offset=".35" stop-color="#f1d896" stop-opacity=".16"/><stop offset="1" stop-color="#f1d896" stop-opacity="0"/></radialGradient>
  <pattern id="${p}h" width="5.5" height="5.5" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><path d="M0 0V5.5" class="pl-hatch"/></pattern>
  <pattern id="${p}hh" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(52)"><path d="M0 0V4" class="pl-hatch"/></pattern>
  ${more}</defs>`;
const svg = (vb, body, cls = '') => `<svg class="pl__svg ${cls}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${body}</svg>`;

// the graticule every reading's plate stands in: two rings, a degree scale, four small stars at the quarters
function frame(p) {
  const c = 300;
  return grp(0, ring(c, c, 290, 'h') + ring(c, c, 281, 'h') + line(ticks(c, c, 290, 120, i => i % 10 === 0 ? 9 : i % 2 === 0 ? 5 : 3), 't'))
    + [0, 90, 180, 270].map(a => { const [x, y] = pt(rad(a - 90), 285.5, c, c); return star(p, x, y, 4.2, 6); }).join('');
}

// ---------------------------------------------------------------- the astrolabe (the opening)
const RASHI = ['MESHA', 'VRISHABHA', 'MITHUNA', 'KARKA', 'SIMHA', 'KANYA', 'TULA', 'VRISHCHIKA', 'DHANU', 'MAKARA', 'KUMBHA', 'MEENA'];
function astrolabe(p) {
  const cx = 300, cy = 350, R = 262, rP = R - 90;           // the plate inside the scales: radius 172, the tropic of Capricorn
  const phi = 23.18;                                          // Ujjain, where Jyotish has always measured from
  const rEq = rP / Math.tan(rad((90 + 23.44) / 2)), rCan = rEq * Math.tan(rad((90 - 23.44) / 2));
  const yAt = d => cy - rEq * Math.tan(rad((90 - d) / 2));   // a point of the meridian at declination d
  let out = '', paths = '';
  // the mater's dark face, so the instrument reads as a thing in the night
  out += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#${p}m)" class="pl-fill"/>`;
  // the throne and its ring, above the rim
  out += grp(2, line(`M226 ${cy - R + 6}C238 ${cy - R - 26} 268 ${cy - R - 30} 284 ${cy - R - 44}C290 ${cy - R - 50} 310 ${cy - R - 50} 316 ${cy - R - 44}C332 ${cy - R - 30} 362 ${cy - R - 26} 374 ${cy - R + 6}`, 'l')
    + line(`M246 ${cy - R + 2}C256 ${cy - R - 16} 276 ${cy - R - 20} 290 ${cy - R - 30}C296 ${cy - R - 34} 304 ${cy - R - 34} 310 ${cy - R - 30}C324 ${cy - R - 20} 344 ${cy - R - 16} 354 ${cy - R + 2}`, 'h')
    + ring(cx, cy - R - 24, 7, 'h') + ring(270, cy - R - 10, 4.5, 'h') + ring(330, cy - R - 10, 4.5, 'h')
    + ring(cx, cy - R - 64, 13, 'l') + ring(cx, cy - R - 64, 8, 'h') + line(`M${cx} ${cy - R - 51}V${cy - R - 46}`, 'l'));
  // the rim and its scales
  out += grp(0, ring(cx, cy, R, 'b') + ring(cx, cy, R - 10, 'l') + ring(cx, cy, R - 38, 'l') + ring(cx, cy, R - 74, 'l') + ring(cx, cy, rP, 'l'));
  out += grp(1, line(ticks(cx, cy, R - 10, 360, i => i % 10 === 0 ? 14 : i % 5 === 0 ? 9 : 5, 195, false), 't'));
  // the degrees, every thirty, counted the way the signs run (against the clock, from Mesha at the east)
  let nums = '';
  for (let k = 0; k < 12; k++) {
    const deg = 195 - k * 30, [x, y] = pt(rad(deg), R - 31, cx, cy), up = Math.sin(rad(deg)) > 0;
    nums += `<text class="pl-w pl-w--n" x="${x}" y="${y}" transform="rotate(${f(up ? deg - 90 : deg + 90)} ${x} ${y})" text-anchor="middle" dominant-baseline="central">${k * 30}</text>`;
  }
  out += grp(3, nums, ' class="pl-txt"');
  // the twelve signs, their names written round the ring and always upright
  let sec = '', names = '';
  for (let k = 0; k < 12; k++) {
    const a1 = 195 - k * 30, a2 = a1 - 30, mid = a1 - 15, [x1, y1] = pt(rad(a1), R - 38, cx, cy), [x2, y2] = pt(rad(a1), R - 74, cx, cy);
    sec += M(x1, y1) + L(x2, y2);
    const low = Math.sin(rad(mid)) > 0, r = low ? R - 50 : R - 62;
    const [ax, ay] = pt(rad(low ? a1 - 1 : a2 + 1), r, cx, cy), [bx, by] = pt(rad(low ? a2 + 1 : a1 - 1), r, cx, cy);
    // above the centre the words run clockwise (tops outward); below it they run against the clock (tops inward)
    paths += `<path id="${p}z${k}" d="M${ax} ${ay}A${f(r)} ${f(r)} 0 0 ${low ? 0 : 1} ${bx} ${by}"/>`;
    names += `<text class="pl-w"><textPath href="#${p}z${k}" startOffset="50%" text-anchor="middle">${RASHI[k]}</textPath></text>`;
  }
  out += grp(2, line(sec, 'l')) + grp(3, names, ' class="pl-txt"');
  // the twenty-seven nakshatras, with a point in each
  let nk = '', nd = '';
  for (let k = 0; k < 27; k++) {
    const a = 195 - k * 360 / 27, [x1, y1] = pt(rad(a), R - 74, cx, cy), [x2, y2] = pt(rad(a), rP, cx, cy);
    nk += M(x1, y1) + L(x2, y2);
    const [dx, dy] = pt(rad(a - 180 / 27), R - 82, cx, cy); nd += speck(dx, dy, 1.5);
  }
  out += grp(3, line(nk, 't')) + grp(4, nd, ' class="pl-fade"');
  // the plate: tropics, the horizon of Ujjain and its almucantars, the azimuths above the horizon
  const alm = []; let hz = null;
  for (let h = 0; h <= 84; h += 6) {
    const ys = yAt(phi - (90 - h)), yn = yAt(phi + (90 - h)), yc = (ys + yn) / 2, r = Math.abs(ys - yn) / 2;
    if (h === 0) hz = { yc, r };
    alm.push(ring(cx, yc, r, h === 0 ? 'l' : 'h'));
  }
  const yz = yAt(phi), rz = cy - yz, yN = cy + rEq * rEq / rz, H = (yN - yz) / 2, ym = (yz + yN) / 2;
  let az = line(`M${cx} ${f(yz)}V${f(cy + rP)}`, 'h');
  for (const A of [15, 30, 45, 60, 75, 90]) {
    const k = H / Math.tan(rad(A)), r = Math.hypot(k, H);
    az += ring(cx + k, ym, r, 'h') + (A < 90 ? ring(cx - k, ym, r, 'h') : '');
  }
  paths += `<clipPath id="${p}pl"><circle cx="${cx}" cy="${cy}" r="${rP}"/></clipPath><clipPath id="${p}hz"><circle cx="${cx}" cy="${f(hz.yc)}" r="${f(hz.r)}"/></clipPath>`;
  out += grp(4, `<g clip-path="url(#${p}pl)">${ring(cx, cy, rEq, 'h')}${ring(cx, cy, rCan, 'h')}${line(`M${cx - rP} ${cy}H${cx + rP}`, 'h')}${alm.join('')}<g clip-path="url(#${p}hz)">${az}</g></g>`);
  // the pin: Dhruva, the one star that keeps still while the rete turns round it
  out += grp(6, ring(cx, cy, 9, 'l') + ring(cx, cy, 4.5, 'h')) + star(p, cx, cy, 11, 7);
  const more = `<radialGradient id="${p}m" cx="50%" cy="46%" r="52%"><stop offset="0" stop-color="#1b2340" stop-opacity=".62"/><stop offset=".72" stop-color="#0c1120" stop-opacity=".45"/><stop offset="1" stop-color="#05070c" stop-opacity="0"/></radialGradient>${paths}`;
  return `<div class="pl__box pl__box--astro">${svg('0 0 600 640', defs(p, more) + out)}${svg('-180 -180 360 360', rete(p + 'r', rP, rEq, rCan), 'pl__rete')}</div>`;
}
// the rete: the star map that turns over the plate, drawn on its own so it can turn without redrawing the rest
function rete(p, rP, rEq, rCan) {
  const e = (rP - rCan) / 2, rEc = (rP + rCan) / 2;          // the ecliptic touches both tropics
  let out = '';
  out += grp(5, ring(0, 0, rP - 1, 'b') + ring(0, 0, rP - 6, 'h') + ring(0, -e, rEc, 'l') + ring(0, -e, rEc - 11, 'h')
    + line(bandTicks(0, -e, rEc - 11, rEc - 11, rEc, rEc, 0, 72, 6), 't')
    + line(`M${f(rEq)} 0A${f(rEq)} ${f(rEq)} 0 0 1 ${f(-rEq)} 0`, 'l')
    + line(`M${f(-rP + 6)} 0H${f(-rEq)}M${f(rEq)} 0H${f(rP - 6)}M0 ${f(rCan)}V${f(rP - 6)}`, 'l'));
  // the pointers: slim flames that hold each bright star
  const P = [[[-97.8, 56.5], [-58, 96]], [[86.5, 72.6], [62, 118]], [[-164, 29], [-128, 34]], [[166, -14.6], [126, -24]],
    [[0, 150], [-34, 136]], [[104, -11], [44, -56]], [[-104, -87], [-52, -98]], [[-144.6, 83.5], [-116, 74]], [[144.6, 83.5], [114, 52]]];
  let d = '', leaves = '', st = '';
  P.forEach(([a, t], i) => {
    const dx = t[0] - a[0], dy = t[1] - a[1], len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len, o = (i % 2 ? 1 : -1) * len * .22;
    const c1 = [a[0] + dx * .3 + nx * o, a[1] + dy * .3 + ny * o], c2 = [a[0] + dx * .72 - nx * o * .6, a[1] + dy * .72 - ny * o * .6];
    d += M(...a) + `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(t[0])} ${f(t[1])}`;
    const ux = (t[0] - c2[0]), uy = (t[1] - c2[1]), ul = Math.hypot(ux, uy), vx = ux / ul, vy = uy / ul, b = [t[0] - vx * 13, t[1] - vy * 13], m = [t[0] - vx * 6, t[1] - vy * 6];
    leaves += `M${f(b[0])} ${f(b[1])}Q${f(m[0] - vy * 3.6)} ${f(m[1] + vx * 3.6)} ${f(t[0])} ${f(t[1])}Q${f(m[0] + vy * 3.6)} ${f(m[1] - vx * 3.6)} ${f(b[0])} ${f(b[1])}Z`;
    st += star(p, t[0], t[1], 4.6, 7);
  });
  out += grp(6, line(d, 'l') + `<path class="pl-leaf" d="${leaves}"/>`) + st;
  return defs(p) + out;
}

// ---------------------------------------------------------------- the frame round her portrait
function cameo(p) {
  const cx = 200, cy = 240;
  let tk = '';
  for (let i = 0; i < 120; i++) {
    const t = i / 120 * Math.PI * 2, k = i % 10 === 0 ? 1 : .5;
    tk += M(cx + 176 * Math.cos(t), cy + 226 * Math.sin(t)) + L(cx + (176 - 6 * k) * Math.cos(t), cy + (226 - 6 * k) * Math.sin(t));
  }
  const out = grp(0, ell(cx, cy, 176, 226, 0, 'b') + ell(cx, cy, 168, 218, 0, 'h') + ell(cx, cy, 164, 214, 0, 'l'))
    + grp(1, line(tk, 't'))
    + grp(2, line(`M${cx} 466V486M${cx - 6} 476L${cx} 470L${cx + 6} 476L${cx} 482Z`, 'l')
      + line('M104 488H296Q308 508 296 528H104Q92 508 104 488Z', 'l') + line('M112 493H288Q297 508 288 523H112Q103 508 112 493Z', 'h')
      + line(`M18 ${cy}L24 ${cy - 7}L30 ${cy}L24 ${cy + 7}ZM370 ${cy}L376 ${cy - 7}L382 ${cy}L376 ${cy + 7}Z`, 'h'))
    + `<text class="pl-w pl-w--name pl-txt" style="--i:3" x="${cx}" y="509" text-anchor="middle" dominant-baseline="central">DR JEETU PATHAK</text>`
    + star(p, cx, 14, 9, 4) + star(p, cx - 26, 20, 3, 5) + star(p, cx + 26, 20, 3, 5);
  return `<div class="pl__box pl__box--cameo">${svg('0 0 400 540', defs(p) + out)}</div>`;
}

// ---------------------------------------------------------------- the Life Book, open
function book(p) {
  let out = frame(p);
  const page = s => `M300 300C${300 - s * 50} 276 ${300 - s * 150} 270 ${300 - s * 208} 284L${300 - s * 208} 452C${300 - s * 150} 438 ${300 - s * 50} 444 300 470`;
  const cover = s => `M300 480C${300 - s * 52} 454 ${300 - s * 152} 448 ${300 - s * 218} 462L${300 - s * 218} 292`;
  let edges = '';
  for (const k of [4, 8]) edges += `M300 ${470 + k * .9}C${250} ${444 + k} ${150} ${438 + k} ${92 - k * .9} ${452 + k}M300 ${470 + k * .9}C350 ${444 + k} 450 ${438 + k} ${508 + k * .9} ${452 + k}`;
  // rays from the gutter, then the book
  let rays = '';
  for (let i = 0; i < 17; i++) { const a = rad(-164 + i * 9.25), l = i % 2 ? 70 : 128; const [x1, y1] = pt(a, 34, 300, 296), [x2, y2] = pt(a, 34 + l, 300, 296); rays += M(x1, y1) + L(x2, y2); }
  out += grp(1, line(rays, 'h'));
  out += grp(2, line(page(1) + page(-1), 'l') + line(cover(1) + cover(-1), 'h') + line(edges, 'h') + line('M300 300C302 360 302 420 300 470', 'h'));
  // the left page holds a chart; the right page is written
  const sq = (x, y, s) => `M${x} ${y}H${x + s}V${y + s}H${x}ZM${x} ${y}L${x + s} ${y + s}M${x + s} ${y}L${x} ${y + s}M${x + s / 2} ${y}L${x + s} ${y + s / 2}L${x + s / 2} ${y + s}L${x} ${y + s / 2}Z`;
  let txt = 'M328 322H392';
  [140, 128, 146, 120, 142, 134, 98, 138].forEach((w, i) => { txt += `M328 ${342 + i * 12}H${328 + w}`; });
  out += grp(3, line(sq(146, 318, 104), 'h') + line(txt, 'h') + ring(470, 322, 6, 'h') + `<circle class="pl-sp" cx="470" cy="322" r="1.6"/>`);
  out += grp(3, `<path class="pl-hx" d="M146 318L198 370L250 318Z" fill="url(#${p}h)"/>`, ' class="pl-fade"');
  // the ribbon
  out += grp(4, line('M296 470L298 526L303 517L308 526L306 470', 'l'));
  // the Saptarishi rising off the pages, its pointers aimed at Dhruva
  const S = [[168, 206], [206, 190], [244, 198], [284, 214], [342, 226], [356, 184], [302, 172]];
  out += constellation(p, S, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]], 4, [3.6, 4, 4, 4.4, 4.4, 4.8, 4.4]);
  out += grp(5, dots(`M356 184L${f(356 + (356 - 342) * 4.6)} ${f(184 + (184 - 226) * 2.2)}`)) + star(p, 420, 92, 9, 6);
  return `<div class="pl__box">${svg('0 0 600 600', defs(p) + out)}</div>`;
}

// ---------------------------------------------------------------- the Relationship Map
function two(p) {
  let out = frame(p);
  const r = 148, A = [226, 300], B = [374, 300];
  const chartRing = ([x, y]) => ring(x, y, r, 'l') + ring(x, y, r - 8, 'h') + line(ticks(x, y, r, 72, i => i % 6 === 0 ? 8 : 4), 't') + line(ticks(x, y, r - 8, 12, 14, -90), 'h');
  out += grp(1, chartRing(A) + chartRing(B));
  out += grp(2, `<clipPath id="${p}a"><circle cx="${A[0]}" cy="${A[1]}" r="${r - 8}"/></clipPath><g clip-path="url(#${p}a)"><circle class="pl-hx" cx="${B[0]}" cy="${B[1]}" r="${r - 8}" fill="url(#${p}h)"/></g>`, ' class="pl-fade"');
  out += constellation(p, [[118, 270], [150, 228], [188, 252], [206, 204], [170, 334], [196, 298]], [[0, 1], [1, 2], [2, 3], [2, 5], [5, 4]], 3);
  out += constellation(p, [[394, 212], [434, 238], [472, 208], [452, 290], [420, 342], [402, 298]], [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5]], 3);
  // what the two make together: three stars in the lens, each reached from both sides
  out += grp(5, dots('M206 204L300 236L394 212M196 298L300 300L402 298M170 334L300 364L420 342'));
  out += star(p, 300, 236, 4.4, 6) + star(p, 300, 364, 4.4, 6) + star(p, 300, 300, 10, 7);
  return `<div class="pl__box">${svg('0 0 600 600', defs(p) + out)}</div>`;
}

// ---------------------------------------------------------------- Spiritual Guidance
// the crescent left when one disc is taken from another
function crescent(cx, cy, r, ox, oy, r2) {
  const d = Math.hypot(ox, oy), a = (r * r - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(r * r - a * a, 0));
  const ux = ox / d, uy = oy / d, mx = cx + ux * a, my = cy + uy * a;
  const p1 = [mx - uy * h, my + ux * h], p2 = [mx + uy * h, my - ux * h];
  return `M${f(p1[0])} ${f(p1[1])}A${r} ${r} 0 1 1 ${f(p2[0])} ${f(p2[1])}A${r2} ${r2} 0 1 0 ${f(p1[0])} ${f(p1[1])}Z`;
}
function guide(p) {
  let out = frame(p);
  const hy = 392, sx = 372;
  out += `<clipPath id="${p}c"><circle cx="300" cy="300" r="279"/></clipPath><clipPath id="${p}sky"><rect x="0" y="0" width="600" height="${hy}"/></clipPath>`;
  // the dawn's warmth, rising behind the sun
  out += `<radialGradient id="${p}dawn" cx="${sx}" cy="${hy}" r="230" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd68e" stop-opacity=".42"/><stop offset=".3" stop-color="#f0b868" stop-opacity=".14"/><stop offset="1" stop-color="#f0b868" stop-opacity="0"/></radialGradient>`
    + `<g clip-path="url(#${p}sky)"><circle class="pl-fill" style="--i:3" cx="${sx}" cy="${hy}" r="230" fill="url(#${p}dawn)"/></g>`;
  // the water under the horizon, cut in lines that open out towards you
  let sea = '';
  for (let k = 1; k <= 13; k++) { const y = hy + Math.pow(k, 1.45) * 3.2, w = 250 + k * 6; sea += M(300 - w + (k % 3) * 9, y) + L(300 + w - (k % 2) * 13, y); }
  let glint = '';
  for (let k = 0; k < 9; k++) { const y = hy + 8 + k * 9, w = 58 - k * 6; glint += M(sx - w, y) + L(sx + w, y); }
  // the sun on the horizon and its rays
  let rays = '';
  for (let i = 1; i < 36; i++) { const a = rad(180 + i * 5), l = i % 2 ? 34 : 104; const [x1, y1] = pt(a, 84, sx, hy), [x2, y2] = pt(a, 84 + l, sx, hy); rays += M(x1, y1) + L(x2, y2); }
  out += `<g clip-path="url(#${p}c)">` + grp(1, line(`M10 ${hy}H590`, 'l') + line(sea, 'h') + line(glint, 'h'))
    + grp(2, line(`M${sx - 70} ${hy}A70 70 0 0 1 ${sx + 70} ${hy}`, 'b') + line(`M${sx - 58} ${hy}A58 58 0 0 1 ${sx + 58} ${hy}`, 'h') + line(rays, 'h'))
    + grp(2, `<path class="pl-hx" d="M${sx - 58} ${hy}A58 58 0 0 1 ${sx + 58} ${hy}Z" fill="url(#${p}hh)"/>`, ' class="pl-fade"') + '</g>';
  // the moon, and four stars that walk from it to the dawn, brighter each step
  out += grp(3, line(crescent(150, 150, 36, 15, -9, 31), 'l'))
    + grp(3, `<path class="pl-hx" d="${crescent(150, 150, 36, 15, -9, 31)}" fill="url(#${p}h)"/>`, ' class="pl-fade"');
  const P0 = [196, 170], P1 = [272, 142], P2 = [340, 214], P3 = [356, 296];
  const at = t => [0, 1].map(j => (1 - t) ** 3 * P0[j] + 3 * (1 - t) ** 2 * t * P1[j] + 3 * (1 - t) * t * t * P2[j] + t ** 3 * P3[j]);
  out += grp(4, dots(`M${P0}C${P1} ${P2} ${P3}`));
  ['I', 'II', 'III', 'IV'].forEach((n, i) => {
    const t = .1 + i * .27, [x, y] = at(t), s = 5 + i * 1.8;
    out += star(p, x, y, s, 5 + i * .5) + `<text class="pl-w pl-w--sm pl-txt" style="--i:${6 + i * .5}" x="${f(x + (i < 2 ? -2 : 22))}" y="${f(y + (i < 2 ? 24 : 4))}" text-anchor="middle" dominant-baseline="central">${n}</text>`;
  });
  // a few far stars in the night half
  [[96, 236], [118, 312], [232, 92], [256, 236], [190, 300], [452, 150], [500, 232], [84, 168], [412, 96]].forEach(([x, y]) => { out += grp(5, speck(x, y, 1.4), ' class="pl-fade"'); });
  return `<div class="pl__box">${svg('0 0 600 600', defs(p) + out)}</div>`;
}

// ---------------------------------------------------------------- the Complete Life Reading: an armillary sphere
function life(p) {
  let out = frame(p);
  const cx = 300, cy = 262, R = 160, tilt = -20;
  const T = (x, y) => { const c = Math.cos(rad(tilt)), s = Math.sin(rad(tilt)); return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]; };
  // the stand, under everything
  const col = s => `M${cx + s * 8} ${cy + R + 4}C${cx + s * 8} ${cy + R + 18} ${cx + s * 22} ${cy + R + 26} ${cx + s * 22} ${cy + R + 44}C${cx + s * 22} ${cy + R + 60} ${cx + s * 9} ${cy + R + 64} ${cx + s * 9} ${cy + R + 76}C${cx + s * 9} ${cy + R + 84} ${cx + s * 40} ${cy + R + 92} ${cx + s * 60} ${cy + R + 104}`;
  out += grp(1, line(col(1) + col(-1), 'l') + ell(cx, cy + R + 108, 70, 12, 0, 'l') + ell(cx, cy + R + 108, 56, 8, 0, 'h')
    + ell(cx, cy + R + 44, 22, 5, 0, 'h') + ell(cx, cy + R + 78, 10, 3, 0, 'h'));
  out += grp(1, `<path class="pl-hx" d="M${cx} ${cy + R + 4}C${cx + 8} ${cy + R + 18} ${cx + 22} ${cy + R + 26} ${cx + 22} ${cy + R + 44}C${cx + 22} ${cy + R + 60} ${cx + 9} ${cy + R + 64} ${cx + 9} ${cy + R + 76}L${cx} ${cy + R + 76}Z" fill="url(#${p}h)"/>`, ' class="pl-fade"');
  // the meridian ring with its degrees
  const rot = `transform="rotate(${tilt} ${cx} ${cy})"`;
  out += grp(2, `<g ${rot}>` + ring(cx, cy, R, 'b') + ring(cx, cy, R - 9, 'l') + line(ticks(cx, cy, R, 72, i => i % 6 === 0 ? 9 : 5), 't')
    // the axis through the poles, with its knobs
    + line(`M${cx} ${cy - R - 34}V${cy + R + 2}`, 'l') + ring(cx, cy - R - 38, 4, 'h') + '</g>');
  // the great circles: equator, ecliptic band with the twelve signs, the colures, tropics and polar circles
  out += grp(3, `<g ${rot}>` + ell(cx, cy, R - 9, 40, 0, 'l') + ell(cx, cy, R - 17, 34, 0, 'h')
    + ell(cx, cy - 61, 141, 34, 0, 'h') + ell(cx, cy + 61, 141, 34, 0, 'h') + ell(cx, cy - 139, 70, 16, 0, 'h') + ell(cx, cy + 139, 70, 16, 0, 'h')
    + ell(cx, cy, 54, R - 9, 0, 'l') + ell(cx, cy, 124, R - 9, 0, 'h') + '</g>');
  out += grp(4, `<g ${rot}>` + ell(cx, cy, R - 9, 62, 23.4, 'l') + ell(cx, cy, R - 21, 50, 23.4, 'l') + line(bandTicks(cx, cy, R - 21, 50, R - 9, 62, 23.4, 72, 6), 't') + '</g>');
  // the horizon ring, level, wider than the sphere
  out += grp(3, ell(cx, cy + 6, R + 26, 38, 0, 'l') + ell(cx, cy + 6, R + 16, 31, 0, 'h') + line(bandTicks(cx, cy + 6, R + 16, 31, R + 26, 38, 0, 48, 4), 't'));
  // the earth at the heart of it, shaded
  out += grp(5, ring(cx, cy, 28, 'l') + ell(cx, cy, 28, 8, tilt, 'h') + ell(cx, cy, 10, 28, tilt, 'h'))
    + grp(5, `<clipPath id="${p}e"><circle cx="${cx}" cy="${cy}" r="28"/></clipPath><g clip-path="url(#${p}e)"><circle class="pl-hx" cx="${cx + 12}" cy="${cy + 10}" r="28" fill="url(#${p}hh)"/></g>`, ' class="pl-fade"');
  // Dhruva at the north pole of the axis
  const [px, py] = T(cx, cy - R - 54);
  out += star(p, px, py, 10, 7);
  return `<div class="pl__box">${svg('0 0 600 600', defs(p) + out)}</div>`;
}

// ---------------------------------------------------------------- One Domain: a loupe over one house
function domain(p) {
  let out = frame(p);
  const x = 130, y = 150, S = 280, cx = x + S / 2, cy = y + S / 2;
  const chart = `M${x} ${y}H${x + S}V${y + S}H${x}ZM${x} ${y}L${x + S} ${y + S}M${x + S} ${y}L${x} ${y + S}M${cx} ${y}L${x + S} ${cy}L${cx} ${y + S}L${x} ${cy}Z`;
  const house = `M${cx} ${cy}L${cx + S / 4} ${cy - S / 4}L${x + S} ${cy}L${cx + S / 4} ${cy + S / 4}Z`;   // the tenth: work and standing
  // the sign numbers in their houses, as a North Indian chart carries them
  const at = [[cx, cy - S / 4 - 8], [cx - S / 4, y + 22], [x + 22, cy - S / 4], [cx - S / 4 - 8, cy], [x + 22, cy + S / 4], [cx - S / 4, y + S - 22], [cx, cy + S / 4 + 8], [cx + S / 4, y + S - 22], [x + S - 22, cy + S / 4], [cx + S / 4 + 8, cy], [x + S - 22, cy - S / 4], [cx + S / 4, y + 22]];
  out += grp(1, line(chart, 'l')) + grp(2, at.map(([a, b], i) => i === 9 ? '' : `<text class="pl-w pl-w--sm" x="${f(a)}" y="${f(b)}" text-anchor="middle" dominant-baseline="central">${i + 1}</text>`).join(''), ' class="pl-txt"');
  // the loupe: inside it the chart is larger, and the one house is lit
  const lx = cx + S / 4, ly = cy, lr = 92, z = 1.85;
  const [hx1, hy1] = pt(rad(45), lr + 16, lx, ly), [hx2, hy2] = pt(rad(45), lr + 132, lx, ly), nx = Math.cos(rad(135)) * 10, ny = Math.sin(rad(135)) * 10;
  out += `<clipPath id="${p}l"><circle cx="${lx}" cy="${ly}" r="${lr}"/></clipPath>`;
  out += grp(3, `<circle cx="${lx}" cy="${ly}" r="${lr}" class="pl-glass"/><g clip-path="url(#${p}l)"><g transform="translate(${lx} ${ly}) scale(${z}) translate(${-lx} ${-ly})">`
    + `<path class="pl-hx" d="${house}" fill="url(#${p}hh)"/>` + line(chart, 'h') + `</g></g>`, ' class="pl-fade"');
  out += star(p, lx + 8, ly, 11, 6) + `<text class="pl-w pl-txt" style="--i:6" x="${f(lx + 8)}" y="${f(ly + 44)}" text-anchor="middle" dominant-baseline="central">10</text>`;
  out += grp(4, ring(lx, ly, lr, 'b') + ring(lx, ly, lr + 8, 'l') + ring(lx, ly, lr + 13, 'h') + line(ticks(lx, ly, lr + 8, 60, i => i % 5 === 0 ? 8 : 4), 't')
    + line(`M${f(hx1 + nx)} ${f(hy1 + ny)}L${f(hx2 + nx)} ${f(hy2 + ny)}A10 10 0 0 0 ${f(hx2 - nx)} ${f(hy2 - ny)}L${f(hx1 - nx)} ${f(hy1 - ny)}`, 'l')
    + line(`M${f(hx1 + nx * 1.5 + (hx2 - hx1) * .12)} ${f(hy1 + ny * 1.5 + (hy2 - hy1) * .12)}L${f(hx1 - nx * 1.5 + (hx2 - hx1) * .12)} ${f(hy1 - ny * 1.5 + (hy2 - hy1) * .12)}`, 'l'));
  return `<div class="pl__box">${svg('0 0 600 600', defs(p) + out)}</div>`;
}

const PLATES = { astrolabe, cameo, book, two, guide, life, domain };

// ---- the small marks beside each reading in the menu
const SIGS = {
  book: '<path d="M6 17C12 14 18 14 24 16.5C30 14 36 14 42 17V35C36 32 30 32 24 34.5C18 32 12 32 6 35Z M24 16.5V34.5"/><path class="s" d="M24 5Q24 9 28 9Q24 9 24 13Q24 9 20 9Q24 9 24 5Z"/>',
  two: '<circle cx="18.5" cy="24" r="12"/><circle cx="29.5" cy="24" r="12"/><path class="s" d="M24 19Q24 24 29 24Q24 24 24 29Q24 24 19 24Q24 24 24 19Z"/>',
  guide: '<path d="M4 33H44M23 33A9 9 0 0 1 41 33M32 20V16M24.5 23.5L22 21M39.5 23.5L42 21"/><path class="s" d="M9 12Q9 14.5 11.5 14.5Q9 14.5 9 17Q9 14.5 6.5 14.5Q9 14.5 9 12ZM16 8Q16 10 18 10Q16 10 16 12Q16 10 14 10Q16 10 16 8Z"/>',
  life: '<circle cx="24" cy="24" r="16"/><ellipse cx="24" cy="24" rx="16" ry="5"/><ellipse cx="24" cy="24" rx="16" ry="6.5" transform="rotate(24 24 24)"/><path d="M24 4V44"/>',
  domain: '<path d="M6 6H34V34H6ZM6 6L34 34M34 6L6 34M20 6L34 20L20 34L6 20Z"/><circle cx="31" cy="25" r="8.5"/><path d="M37 31L44 38"/>',
};

export function mountPlates(scope = document) {
  scope.querySelectorAll('[data-plate]').forEach(el => {
    const make = PLATES[el.dataset.plate];
    if (!make || el.dataset.drawn) return;
    // anything already inside (her portrait) goes into the plate's box, under the engraving
    const kids = [...el.children];
    el.insertAdjacentHTML('beforeend', make(`p${++uid}`));
    const box = el.lastElementChild;
    kids.reverse().forEach(k => box.insertBefore(k, box.firstChild));
    el.dataset.drawn = '1';
  });
  scope.querySelectorAll('[data-sig]').forEach(el => {
    if (SIGS[el.dataset.sig]) el.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${SIGS[el.dataset.sig]}</svg>`;
  });
  // keep the finest line at least a pixel wide however small the plate is drawn
  const fit = () => scope.querySelectorAll('.pl__box').forEach(box => {
    const s = box.querySelector('svg'); if (!s) return;
    const vb = s.viewBox.baseVal, scale = s.clientWidth / (vb.width || 600);
    if (scale > 0) box.style.setProperty('--u', String(Math.min(2.6, Math.max(1, .8 / scale)).toFixed(2)));
  });
  fit();
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(() => fit()); scope.querySelectorAll('.pl').forEach(el => ro.observe(el)); }
  else addEventListener('resize', fit);
}
