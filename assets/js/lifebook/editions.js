/* The Life Book's editions: what each one is made of and what is pressed into it.
   An edition is a case-binding wrap (back board · spine · front board, laid flat with a turn-in margin all round),
   an endpaper that runs across both pages, and the finishes of the book block: edges, headbands, ribbon.
   One drawing is painted three times, once per layer, and book3d.js lays the result on the boards:
     col   what the eye sees: cloth, foil, ink
     rm    green = roughness, blue = metalness (foil shines, cloth does not)
     nrm   a normal map, made from a height drawing: foil and blind blocking are pressed in with a soft shoulder,
           embossed work stands up, raised bands cross the spine, and the weave of the cloth runs through it all
   Every drawing is in millimetres on the real board (DIM), so the art sits where a binder would put it.
   No black anywhere: lapis, vermilion, ivory. The inside of the book is the same in every edition. */

// the book, in millimetres: an A4 text block (210 × 297) in boards with 3 mm squares, rounded spine
export const DIM = { W: 211.5, H: 303, T: 15, bt: 2.5, bulge: 4, x0: 1.5, block: { x0: 3, x1: 210, h: 297 } };
export const MARGIN = 12;

// the outer spine is half an ellipse (bulge deep, T/2 high): its length is the spine panel's width on the wrap
export function spineLen() {
  let L = 0, px = DIM.x0, pz = -DIM.T / 2;
  for (let i = 1; i <= 200; i++) {
    const th = -Math.PI / 2 + Math.PI * i / 200, x = DIM.x0 - DIM.bulge * Math.cos(th), z = DIM.T / 2 * Math.sin(th);
    L += Math.hypot(x - px, z - pz); px = x; pz = z;
  }
  return L;
}
export const S_LEN = spineLen();
export const WRAP = { w: 2 * MARGIN + 2 * DIM.W + S_LEN, h: 2 * MARGIN + DIM.H };
// where each panel starts on the wrap, in mm from its left edge
export const PANEL = { back: MARGIN, spine: MARGIN + DIM.W, front: MARGIN + DIM.W + S_LEN };

// the sample client is fictional (the report project's sample, JP-2026-0147). Her chart is real for the moment given:
// sidereal longitudes in degrees, from that report
export const SAMPLE = {
  name: 'Aditi Verma', first: 'Aditi', last: 'Verma',
  born: '17 March 1992', time: '06:40', place: 'Lucknow', roman: '17 · III · 1992',
  lagna: 12,                     // Pisces rising: house 1 holds sign 12
  asc: 340.87,                   // Pisces 10°52′
  houses: { su: 1, me: 1, mo: 6, ju: 6, ra: 10, ma: 11, sa: 11, ve: 12, ke: 4 },
  lon: { su: 332.95, mo: 129.3, ma: 297.7, me: 347.55, ju: 133.77, ve: 310.02, sa: 290.8, ra: 252.02, ke: 72.02 },
  moonElong: 156.35,             // the Moon 156° from the Sun: waxing, a day and a half from full
  moonNak: 'Magha', moonPada: 3,
};

export const EDITIONS = {
  dhruva: {
    key: 'dhruva', no: 'I', name: 'Dhruva', deva: 'ध्रुव',
    theme: 'The star that does not move',
    made: 'Lapis cloth · gold foil · gilded edges · gold silk ribbon',
    cloth: '#1d3673', clothHi: '#284993', clothLo: '#142a5b', foil: '#f0cd80', ink: '#c9a75e',
    rough: { cloth: .82, foil: .2, ink: .7 }, sheen: '#7d95d6', sheenK: .5, weave: 'buckram',
    edge: { color: '#e6c372', metal: 1, rough: .16 }, headband: ['#f0cd80', '#1d3673'], ribbon: '#d9b064',
    paper: '#1f3a78', paperInk: '#dcbc6c',
    backdrop: ['#eef1f6', '#cdd7e6'], ground: '#b9c6da', accent: '#1d3673',
    fonts: ['600 40px Cinzel', '400 40px Cinzel', 'italic 400 40px "Cormorant Garamond"'],
    detail: [.53, .38], // where the close look falls, as a fraction of the front board (from the spine, from the top)
  },
  agni: {
    key: 'agni', no: 'II', name: 'Agni', deva: 'अग्नि',
    theme: 'The fire that keeps the vow',
    made: 'Vermilion raw silk · antique gold foil · saffron edges · marigold ribbon',
    cloth: '#94201a', clothHi: '#a82c20', clothLo: '#7a1812', foil: '#ecbd66', ink: '#ecbd66',
    rough: { cloth: .66, foil: .24, ink: .7 }, sheen: '#ff9a6a', sheenK: .85, weave: 'silk',
    edge: { color: '#e99a33', metal: 0, rough: .5 }, headband: ['#ecbd66', '#94201a'], ribbon: '#f0a53c',
    paper: '#f5e9d5', paperInk: '#a8261b', paperInk2: '#e39a33',
    backdrop: ['#f6ece0', '#e7cfb3'], ground: '#d9b994', accent: '#8a1f16',
    fonts: ['400 40px "Rozha One"'],
    detail: [.5, .43],
  },
  chandra: {
    key: 'chandra', no: 'III', name: 'Chandra', deva: 'चन्द्र',
    theme: 'Your own sky, pressed into linen',
    made: 'Ivory linen · rose-gold foil · her chart pressed blind · rose-gold edges · blush ribbon',
    cloth: '#ece3d3', clothHi: '#f5eee2', clothLo: '#ddd1bd', foil: '#e8a990', ink: '#b79a86', blindK: -.12, deepK: -.19,
    rough: { cloth: .9, foil: .22, ink: .8 }, sheen: '#fff8ee', sheenK: .35, weave: 'linen',
    edge: { color: '#eab39d', metal: 1, rough: .2 }, headband: ['#efe6d8', '#d9a497'], ribbon: '#cf9a8f',
    paper: '#edd5ca', paperInk: '#fffaf6', paperInk2: '#c08a7b',
    backdrop: ['#f5eeea', '#e2d5cd'], ground: '#cdbbb0', accent: '#8c5a4c',
    fonts: ['400 40px "Bodoni Moda"', 'italic 400 40px "Bodoni Moda"'],
    detail: [.34, .55],
  },
};

// ---- small tools
// every canvas here becomes a texture: kept in main memory, because some GPUs hand WebGL a black copy of a large accelerated canvas
export const CPU = { willReadFrequently: true };
const TAU = Math.PI * 2, D2R = Math.PI / 180;
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgb(a) { return `rgb(${a.map(v => Math.max(0, Math.min(255, Math.round(v)))).join(',')})`; }
function shade(h, f) { const c = hex(h); return rgb(c.map(v => f < 0 ? v * (1 + f) : v + (255 - v) * f)); }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }

// text with tracking, drawn glyph by glyph so it looks the same in every browser. Devanagari joins its letters, so it is set whole
function track(ctx, text, x, y, sp, align = 'center') {
  if (/[\u0900-\u097F]/.test(text)) { const prev = ctx.textAlign; ctx.textAlign = align; ctx.fillText(text, x, y); ctx.textAlign = prev; return ctx.measureText(text).width; }
  const chars = [...text], ws = chars.map(ch => ctx.measureText(ch).width);
  const total = ws.reduce((a, b) => a + b, 0) + sp * (chars.length - 1);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const prev = ctx.textAlign; ctx.textAlign = 'left';
  chars.forEach((ch, i) => { ctx.fillText(ch, cx, y); cx += ws[i] + sp; });
  ctx.textAlign = prev;
  return total;
}
function star(ctx, x, y, r, points = 4, inner = .28) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / points, rr = i % 2 ? r * inner : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
function star8(ctx, x, y, r) { star(ctx, x, y, r, 4, .2); ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); star(ctx, 0, 0, r * .6, 4, .26); ctx.restore(); }
function dot(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
function ring(ctx, x, y, r, lw) { ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
function ticks(ctx, x, y, r0, r1, n, lw, a0 = -Math.PI / 2) {
  ctx.lineWidth = lw; ctx.beginPath();
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); }
  ctx.stroke();
}
function line(ctx, x0, y0, x1, y1, lw) { ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
// marks along the sides of a rectangle, evenly spaced, each told where it is and which way the side runs
function alongRect(x, y, w, h, gap, fn) {
  [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]].forEach(([x0, y0, x1, y1], s) => {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / gap)), a = Math.atan2(y1 - y0, x1 - x0);
    for (let i = 0; i < n; i++) { const t = (i + .5) / n; fn(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, a, i, s); }
  });
}
function lozenge(ctx, x, y, a, l, w) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-l, 0); ctx.lineTo(0, -w); ctx.lineTo(l, 0); ctx.lineTo(0, w); ctx.closePath(); ctx.fill(); ctx.restore(); }
function lotus(ctx, x, y, n, r0, r1, wid, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rot, a0 = a - wid, a1 = a + wid;
    ctx.moveTo(x + Math.cos(a0) * r0, y + Math.sin(a0) * r0);
    ctx.quadraticCurveTo(x + Math.cos(a0) * r1 * .92, y + Math.sin(a0) * r1 * .92, x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.quadraticCurveTo(x + Math.cos(a1) * r1 * .92, y + Math.sin(a1) * r1 * .92, x + Math.cos(a1) * r0, y + Math.sin(a1) * r0);
  }
}
function moon(ctx, x, y, rr, elong) {
  // elong 0 new, 180 full, 360 new again; the lit part as a filled shape, lit on the right while it waxes
  const wane = elong > 180, e = wane ? 360 - elong : elong, k = Math.cos(e * D2R); // 1 new … -1 full
  ctx.save(); ctx.translate(x, y); if (wane) ctx.scale(-1, 1);
  ctx.beginPath(); ctx.arc(0, 0, rr, -Math.PI / 2, Math.PI / 2, false);
  ctx.ellipse(0, 0, Math.abs(k) * rr, rr, 0, Math.PI / 2, -Math.PI / 2, k > 0);
  ctx.closePath(); ctx.fill(); ctx.restore();
}
// a pointed arch of two arcs, as a list of points from the left foot, over the apex, to the right foot
function archPts(x0, x1, base, spring, apex, n = 60) {
  const hw = (x1 - x0) / 2, h = spring - apex, R = (hw * hw + h * h) / (2 * hw), cxL = x0 + R, cxR = x1 - R, pts = [[x0, base]];
  const aTop = Math.atan2(-(spring - apex), (x0 + hw) - cxL); // angle at the apex, on the left arc
  for (let i = 0; i <= n; i++) { const a = -Math.PI + (aTop + Math.PI) * (i / n); pts.push([cxL + Math.cos(a) * R, spring + Math.sin(a) * R]); }
  for (let i = n; i >= 0; i--) { const a = -Math.PI + (aTop + Math.PI) * (i / n); pts.push([cxR - Math.cos(a) * R, spring + Math.sin(a) * R]); }
  pts.push([x1, base]);
  return pts;
}
function poly(ctx, pts, close = false) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); if (close) ctx.closePath(); }
// points spaced evenly along a polyline
function along(pts, gap) {
  const out = []; let carry = gap / 2;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0);
    let d = carry; while (d <= L) { out.push([x0 + (x1 - x0) * d / L, y0 + (y1 - y0) * d / L, Math.atan2(y1 - y0, x1 - x0)]); d += gap; }
    carry = d - L;
  }
  return out;
}

/* ---- the layers. A drawing calls S(kind) for every mark; each layer answers with its own value.
   kinds: foil (pressed and foiled), blind (pressed, no foil), deep (pressed harder), raise (embossed, stands up),
   ink (printed, flat), fleck (a speck of foil lying in the cloth), cloth (the cloth itself) */
const HGT = { foil: 96, fleck: 128, blind: 100, deep: 70, raise: 196, ink: 128, cloth: 128 };
function styler(ed, mode) {
  const R = v => Math.round(v * 255);
  if (mode === 'col') return k => ({ foil: ed.foil, fleck: ed.foil, blind: shade(ed.cloth, ed.blindK || -.1), deep: shade(ed.cloth, ed.deepK || -.17), raise: shade(ed.cloth, .05), ink: ed.ink, cloth: ed.cloth })[k];
  if (mode === 'rm') return k => ({
    foil: `rgb(0,${R(ed.rough.foil)},255)`, fleck: `rgb(0,${R(.3)},255)`, blind: `rgb(0,${R(ed.rough.cloth - .12)},0)`, deep: `rgb(0,${R(ed.rough.cloth - .18)},0)`,
    raise: `rgb(0,${R(ed.rough.cloth - .06)},0)`, ink: `rgb(0,${R(ed.rough.ink)},0)`, cloth: `rgb(0,${R(ed.rough.cloth)},0)`,
  })[k];
  return k => { const v = HGT[k]; return `rgb(${v},${v},${v})`; };
}

// the cloth itself, as the eye sees it: slow changes in the dye, and the weave
function clothColour(ctx, ed, w, h, k, r) {
  ctx.fillStyle = ed.cloth; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    const x = r() * w, y = r() * h, rad = (30 + r() * 90) * k, g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const c = r() < .5 ? ed.clothHi : ed.clothLo;
    g.addColorStop(0, c + '2a'); g.addColorStop(1, c + '00');
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const tone = (light, a) => light ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
  if (ed.weave === 'buckram') {
    const p = Math.max(2, .5 * k), tile = canvas(p * 2, p * 2), t = tile.getContext('2d', CPU);
    t.fillStyle = tone(true, .055); t.fillRect(0, 0, p, p * .6); t.fillRect(p, p, p, p * .6);
    t.fillStyle = tone(false, .07); t.fillRect(p * .6, 0, p * .4, p); t.fillRect(0, p, p * .4, p);
    ctx.fillStyle = ctx.createPattern(tile, 'repeat'); ctx.fillRect(0, 0, w, h);
  } else if (ed.weave === 'silk') {
    for (let y = 0; y < h; y += Math.max(1, .28 * k)) { ctx.fillStyle = tone(r() < .5, .012 + r() * .022); ctx.fillRect(0, y, w, Math.max(1, .14 * k)); }
    for (let i = 0; i < 1400; i++) {
      const y = r() * h, x = r() * w, len = (3 + r() * 22) * k, th = (.1 + r() * .3) * k;
      ctx.fillStyle = tone(r() < .55, .016 + r() * .03); ctx.beginPath(); ctx.ellipse(x, y, len / 2, th / 2, 0, 0, TAU); ctx.fill();
    }
  } else if (ed.weave === 'linen') {
    for (let i = 0; i < 1600; i++) {
      const a = .01 + r() * .03, th = Math.max(1, (.06 + r() * .22) * k);
      ctx.fillStyle = tone(r() < .5, a);
      if (r() < .5) ctx.fillRect(0, r() * h, w, th); else ctx.fillRect(r() * w, 0, th, h);
    }
  }
}
// the weave's relief, per row and per column of pixels, added to the height after the pressing is softened
function weaveRelief(ed, w, h, k, r) {
  const row = new Float32Array(h), col = new Float32Array(w);
  if (ed.weave === 'buckram') { const f = TAU / (.5 * k); for (let y = 0; y < h; y++) row[y] = 2.2 * Math.sin(y * f); for (let x = 0; x < w; x++) col[x] = 2.2 * Math.sin(x * f + 1); }
  else if (ed.weave === 'silk') { let a = 1; const f = TAU / (.3 * k); for (let y = 0; y < h; y++) { if (r() < .02) a = .4 + r() * 2.6; row[y] = a * 1.6 * Math.sin(y * f); } for (let x = 0; x < w; x++) col[x] = .5 * Math.sin(x * TAU / (.45 * k)); }
  else { let a = 1, b = 1; const f = TAU / (.42 * k); for (let y = 0; y < h; y++) { if (r() < .05) a = .5 + r() * 2.2; row[y] = a * 1.5 * Math.sin(y * f); } for (let x = 0; x < w; x++) { if (r() < .05) b = .5 + r() * 2.2; col[x] = b * 1.5 * Math.sin(x * f + .7); } }
  return { row, col };
}

/* ---- the drawings. Each gets a context scaled to millimetres, its origin at the panel's top-left.
   On the front board x = 0 is the hinge by the spine; on the back board the hinge is at x = W. */
const ART = {};
const groove = (ctx, S, x) => { ctx.fillStyle = S('deep'); ctx.fillRect(x, 0, 1.4, DIM.H); }; // the joint, where the board bends

// I · Dhruva: a celestial ring round the Pole Star, the Saptarishi pointing down to it, Cassiopeia across from them
function cornerStar(ctx, S, x, y, sx, sy) {
  const a0 = sx > 0 ? (sy > 0 ? 0 : 1.5 * Math.PI) : (sy > 0 ? .5 * Math.PI : Math.PI);
  ctx.strokeStyle = S('foil');
  [7.5, 9.6].forEach((r, i) => { ctx.lineWidth = i ? .2 : .32; ctx.beginPath(); ctx.arc(x, y, r, a0, a0 + Math.PI / 2); ctx.stroke(); });
  ctx.fillStyle = S('foil'); star8(ctx, x + sx * 3.4, y + sy * 3.4, 2.6);
  for (let i = 1; i < 6; i++) { const a = a0 + i / 6 * Math.PI / 2; dot(ctx, x + Math.cos(a) * 12, y + Math.sin(a) * 12, i === 3 ? .5 : .3); }
}
ART.dhruva = {
  front(ctx, S, r, ed, P) {
    const W = DIM.W, H = DIM.H, L = 15, T = 12, R = W - 11, B = H - 12, cx = (L + R) / 2, P0 = [cx, 126];
    groove(ctx, S, 6.4);
    // the frame: a strong rule, a line of beads, a hairline, with a star in each corner
    ctx.strokeStyle = S('foil'); ctx.lineWidth = .7; ctx.strokeRect(L, T, R - L, B - T);
    ctx.lineWidth = .22; ctx.strokeRect(L + 4, T + 4, R - L - 8, B - T - 8);
    ctx.fillStyle = S('foil'); alongRect(L + 2, T + 2, R - L - 4, B - T - 4, 1.7, (x, y) => dot(ctx, x, y, .3));
    [[L + 4, T + 4, 1, 1], [R - 4, T + 4, -1, 1], [R - 4, B - 4, -1, -1], [L + 4, B - 4, 1, -1]].forEach(([x, y, sx, sy]) => cornerStar(ctx, S, x, y, sx, sy));
    // the field: pressed stars and gold ones, kept off the ring and the words
    for (let i = 0; i < 420; i++) {
      const x = L + 7 + r() * (R - L - 14), y = T + 7 + r() * 192, s = Math.pow(r(), 2.6);
      if (Math.hypot(x - P0[0], y - P0[1]) < 52) continue;
      ctx.fillStyle = S(s > .5 ? 'foil' : 'blind');
      if (s > .82) star(ctx, x, y, .9 + s * .8, 4, .3); else dot(ctx, x, y, .18 + s * .55);
    }
    // the ring round the pole: a band of degrees, the 27 lunar mansions beyond it, hour lines within
    ctx.strokeStyle = S('foil'); ring(ctx, ...P0, 47, .34); ring(ctx, ...P0, 43.6, .22);
    ticks(ctx, ...P0, 43.6, 45, 72, .1); ticks(ctx, ...P0, 43.6, 46.2, 36, .16); ticks(ctx, ...P0, 43.6, 47, 12, .26);
    ctx.fillStyle = S('foil'); for (let i = 0; i < 27; i++) { const a = -Math.PI / 2 + i / 27 * TAU; dot(ctx, P0[0] + Math.cos(a) * 49.6, P0[1] + Math.sin(a) * 49.6, i % 9 ? .32 : .6); }
    ctx.strokeStyle = S('blind'); ring(ctx, ...P0, 31, .45); ticks(ctx, ...P0, 19, 43, 24, .22);
    ctx.strokeStyle = S('foil'); ring(ctx, ...P0, 19, .18);
    // Dhruva: rays of two lengths, an eight-pointed star, pressed rings
    ctx.strokeStyle = S('foil'); ctx.lineWidth = .16;
    ctx.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, r1 = i % 4 === 0 ? 17 : i % 2 ? 9.5 : 13; ctx.moveTo(P0[0] + Math.cos(a) * 5.4, P0[1] + Math.sin(a) * 5.4); ctx.lineTo(P0[0] + Math.cos(a) * r1, P0[1] + Math.sin(a) * r1); } ctx.stroke();
    ctx.fillStyle = S('raise'); dot(ctx, ...P0, 6);
    ctx.fillStyle = S('foil'); star8(ctx, ...P0, 7.4); dot(ctx, ...P0, .9);
    // the Saptarishi above, its pointers aimed straight down at Dhruva
    const dip = [[0, 0], [1.0, -.12], [1.85, -.05], [2.7, .15], [2.85, .95], [4.0, 1.05], [4.05, .05]];
    const D = dip[6], M = dip[5], dir = [D[0] - M[0], D[1] - M[1]], Ld = Math.hypot(dir[0], dir[1]);
    const pole = [D[0] + dir[0] / Ld * 5.1, D[1] + dir[1] / Ld * 5.1], rot = Math.PI / 2 - Math.atan2(dir[1], dir[0]), sc = 12.6;
    const tf = p => { const x = p[0] - pole[0], y = p[1] - pole[1]; return [P0[0] + (x * Math.cos(rot) - y * Math.sin(rot)) * sc, P0[1] + (x * Math.sin(rot) + y * Math.cos(rot)) * sc]; };
    const pts = dip.map(tf);
    ctx.strokeStyle = S('foil'); ctx.lineWidth = .3; poly(ctx, [0, 1, 2, 3, 4, 5, 6, 3].map(i => pts[i])); ctx.stroke();
    ctx.fillStyle = S('blind'); const a6 = pts[6];
    for (let t = .1; t < .62; t += .035) dot(ctx, a6[0] + (P0[0] - a6[0]) * t, a6[1] + (P0[1] - a6[1]) * t, .38);
    ctx.fillStyle = S('foil'); pts.forEach((p, i) => star(ctx, p[0], p[1], [2.1, 1.7, 2.1, 1.4, 1.7, 1.8, 2.3][i], 4, .24));
    // Cassiopeia below, across the pole from the Dipper, as in the sky
    const cas = [[-2, .25], [-1, -.45], [0, .15], [1, -.55], [2, .05]].map(([x, y]) => [P0[0] - 3 + x * 8.4, P0[1] + 66 + y * 8.4]);
    ctx.strokeStyle = S('foil'); ctx.lineWidth = .26; poly(ctx, cas); ctx.stroke();
    ctx.fillStyle = S('foil'); cas.forEach((p, i) => star(ctx, p[0], p[1], [1.6, 1.9, 1.5, 1.8, 1.4][i], 4, .26));
    // the words
    ctx.fillStyle = S('foil'); ctx.textBaseline = 'alphabetic';
    ctx.font = '600 5.2px Cinzel'; const tw = track(ctx, 'THE LIFE BOOK', cx, 221, 2.2);
    line(ctx, cx - tw / 2 - 16, 219.3, cx - tw / 2 - 4, 219.3, .25); line(ctx, cx + tw / 2 + 4, 219.3, cx + tw / 2 + 16, 219.3, .25);
    ctx.strokeStyle = S('foil');
    star(ctx, cx - tw / 2 - 17.6, 219.3, 1, 4, .3); star(ctx, cx + tw / 2 + 17.6, 219.3, 1, 4, .3);
    ctx.font = '400 11.8px Cinzel'; track(ctx, P.name.toUpperCase(), cx, 243, 1.4);
    ctx.font = 'italic 400 5.6px "Cormorant Garamond"'; track(ctx, `${P.born}  ·  ${P.time}  ·  ${P.place}`, cx, 254, .2);
    ctx.fillRect(cx - 7, 262, 14, .3);
    ctx.font = '400 3.3px Cinzel'; track(ctx, 'READ BY DR JEETU PATHAK', cx, 280, 1.2);
  },
  spine(ctx, S, r, ed, P, w) {
    const H = DIM.H, cx = w / 2, bands = [36, 84, 132, 228, 268];
    ctx.fillStyle = S('raise'); bands.forEach(y => ctx.fillRect(0, y - 1.4, w, 2.8));
    ctx.fillStyle = S('foil'); bands.forEach(y => { ctx.fillRect(1.2, y - 2.4, w - 2.4, .3); ctx.fillRect(1.2, y + 2.1, w - 2.4, .3); });
    ctx.fillRect(1.2, 12, w - 2.4, .4); ctx.fillRect(1.2, H - 12, w - 2.4, .4);
    for (let y = 14; y < 33; y += 1.6) dot(ctx, cx, y, .22);
    star8(ctx, cx, 60, 2.8); star8(ctx, cx, 248, 2.4);
    ctx.save(); ctx.translate(cx, 180); ctx.rotate(Math.PI / 2); ctx.textBaseline = 'middle';
    ctx.font = '400 4.3px Cinzel'; track(ctx, P.name.toUpperCase(), 0, .2, 1);
    ctx.restore();
    ctx.save(); ctx.translate(cx, 108); ctx.rotate(Math.PI / 2); ctx.textBaseline = 'middle';
    ctx.font = '600 2.8px Cinzel'; track(ctx, 'THE LIFE BOOK', 0, .1, .8);
    ctx.restore();
    ctx.font = '600 3.6px Cinzel'; ctx.textBaseline = 'alphabetic'; track(ctx, 'I', cx, 284, 0);
  },
  back(ctx, S, r, ed, P) {
    const W = DIM.W, cx = W / 2 - 3, P0 = [cx, 132];
    groove(ctx, S, W - 7.8);
    ctx.strokeStyle = S('blind'); ctx.lineWidth = .5; ctx.strokeRect(11, 12, W - 26, DIM.H - 24);
    ctx.fillStyle = S('blind'); alongRect(13, 14, W - 30, DIM.H - 28, 1.7, (x, y) => dot(ctx, x, y, .28));
    ctx.strokeStyle = S('foil'); ring(ctx, ...P0, 20, .26); ticks(ctx, ...P0, 20, 21.6, 36, .12); ticks(ctx, ...P0, 20, 22.4, 12, .2);
    ctx.lineWidth = .14; ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r1 = i % 2 ? 7 : 10; ctx.moveTo(P0[0] + Math.cos(a) * 3.8, P0[1] + Math.sin(a) * 3.8); ctx.lineTo(P0[0] + Math.cos(a) * r1, P0[1] + Math.sin(a) * r1); } ctx.stroke();
    ctx.fillStyle = S('foil'); star8(ctx, ...P0, 4.6);
    ctx.font = 'italic 400 5.6px "Cormorant Garamond"'; track(ctx, 'The star that does not move.', cx, 168, .15);
    ctx.font = '400 2.6px Cinzel'; track(ctx, 'DRJEETUPATHAK.COM', cx, 278, .9);
  },
  endpaper(ctx, ed, r, w, h) {
    // a star chart in gold ink on lapis paper, across both pages: hour circles, declination rings, the ecliptic, stars
    ctx.fillStyle = ed.paper; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, rad = 20 + r() * 70, g = ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, ed.clothHi + '40'); g.addColorStop(1, ed.clothHi + '00'); ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    const cx = w * .5 + 46, cy = h * .44;
    ctx.strokeStyle = ed.paperInk; ctx.globalAlpha = .5; ctx.lineWidth = .25;
    for (let rr = 18; rr < 300; rr += 18) { ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.stroke(); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9); ctx.lineTo(cx + Math.cos(a) * 340, cy + Math.sin(a) * 340); ctx.stroke(); }
    ctx.globalAlpha = .7; ticks(ctx, cx, cy, 124, 127, 360, .12); ticks(ctx, cx, cy, 124, 129, 36, .25);
    ctx.globalAlpha = .85; ctx.lineWidth = .55; ctx.beginPath(); ctx.ellipse(cx + 22, cy - 10, 128, 92, -.35, 0, TAU); ctx.stroke();
    ctx.fillStyle = ed.paperInk;
    for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, x = cx + 22 + Math.cos(a) * 128 * Math.cos(-.35) - Math.sin(a) * 92 * Math.sin(-.35), y = cy - 10 + Math.cos(a) * 128 * Math.sin(-.35) + Math.sin(a) * 92 * Math.cos(-.35); dot(ctx, x, y, i % 6 ? .5 : 1.3); }
    for (let i = 0; i < 1100; i++) { const s = Math.pow(r(), 3); ctx.globalAlpha = .45 + s * .55; const x = r() * w, y = r() * h; s > .7 ? star(ctx, x, y, 1 + s * 1.4, 4, .28) : dot(ctx, x, y, .2 + s * 1.2); }
    ctx.globalAlpha = 1; star8(ctx, cx, cy, 6);
  },
};

// II · Agni: a pointed temple arch filled with jaali, a lotus yantra inside its gate, a flame at the apex
function bhupura(ctx, cx, cy, a, g, d) {
  ctx.beginPath();
  for (let s = 0; s < 4; s++) {
    const rot = s * Math.PI / 2, P = (x, y) => [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)];
    [[-a, -a], [-g, -a], [-g, -a - d], [g, -a - d], [g, -a]].forEach(([x, y], i) => { const [px, py] = P(x, y); (s === 0 && i === 0) ? ctx.moveTo(px, py) : ctx.lineTo(px, py); });
  }
  ctx.closePath();
}
function cartouche(ctx, x0, y0, x1, y1, r, fresh = true) {
  if (fresh) ctx.beginPath();
  ctx.moveTo(x0 + r, y0); ctx.lineTo(x1 - r, y0); ctx.arc(x1, y0, r, Math.PI, Math.PI / 2, true);
  ctx.lineTo(x1, y1 - r); ctx.arc(x1, y1, r, 1.5 * Math.PI, Math.PI, true);
  ctx.lineTo(x0 + r, y1); ctx.arc(x0, y1, r, 0, -Math.PI / 2, true);
  ctx.lineTo(x0, y0 + r); ctx.arc(x0, y0, r, Math.PI / 2, 0, true); ctx.closePath();
}
function flame(ctx, x, top, bottom, w) {
  const h = bottom - top;
  ctx.beginPath(); ctx.moveTo(x, top);
  ctx.bezierCurveTo(x + w * .15, top + h * .3, x + w, top + h * .45, x + w * .55, top + h * .85);
  ctx.quadraticCurveTo(x, bottom + h * .12, x - w * .55, top + h * .85);
  ctx.bezierCurveTo(x - w, top + h * .45, x - w * .15, top + h * .3, x, top);
  ctx.closePath();
}
function jaali(ctx, S, x0, y0, x1, y1, gap) {
  ctx.strokeStyle = S('blind'); ctx.lineWidth = .32; ctx.beginPath();
  for (let c = x0 - (y1 - y0); c < x1 + (y1 - y0); c += gap) { ctx.moveTo(c, y0); ctx.lineTo(c + (y1 - y0), y1); ctx.moveTo(c, y1); ctx.lineTo(c + (y1 - y0), y0); }
  ctx.stroke();
  // a raised four-petal flower where the lines cross, and a pressed dot in each diamond
  for (let y = y0; y <= y1; y += gap / 2) for (let x = x0; x <= x1; x += gap) {
    const xx = x + ((Math.round((y - y0) / (gap / 2)) % 2) ? gap / 2 : 0);
    ctx.fillStyle = S('raise'); lotus(ctx, xx, y, 4, .2, 1.25, .5, 0); ctx.fill();
  }
}
ART.agni = {
  front(ctx, S, r, ed, P) {
    const W = DIM.W, H = DIM.H, L = 14, T = 10, R = W - 10, B = H - 10, cx = (L + R) / 2, my = 132;
    groove(ctx, S, 6.4);
    // the border: two rules with a mala of lozenges and beads between them
    ctx.strokeStyle = S('foil'); ctx.lineWidth = .65; ctx.strokeRect(L, T, R - L, B - T);
    ctx.lineWidth = .3; ctx.strokeRect(L + 4.4, T + 4.4, R - L - 8.8, B - T - 8.8);
    ctx.fillStyle = S('foil'); alongRect(L + 2.2, T + 2.2, R - L - 4.4, B - T - 4.4, 3.1, (x, y, a, i) => i % 2 ? dot(ctx, x, y, .36) : lozenge(ctx, x, y, a, .95, .5));
    [[L + 2.2, T + 2.2], [R - 2.2, T + 2.2], [R - 2.2, B - 2.2], [L + 2.2, B - 2.2]].forEach(([x, y]) => { lotus(ctx, x, y, 8, .4, 1.9, .3); ctx.fill(); });
    // the arch: jaali inside, kept off the yantra and the words
    const outer = archPts(cx - 75, cx + 75, 266, 124, 30), inner = archPts(cx - 71, cx + 71, 266, 124.5, 36.5);
    ctx.save(); poly(ctx, inner, true); ctx.clip();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.moveTo(cx + 61, my); ctx.arc(cx, my, 61, 0, TAU); cartouche(ctx, cx - 60, 196, cx + 60, 260, 7, false); ctx.clip('evenodd');
    jaali(ctx, S, cx - 75, 30, cx + 75, 266, 7.2);
    ctx.restore();
    ctx.strokeStyle = S('foil'); ctx.lineWidth = .8; poly(ctx, outer); ctx.stroke();
    ctx.lineWidth = .3; poly(ctx, inner); ctx.stroke();
    ctx.fillStyle = S('foil'); along(outer.slice(1, -1), 4.2).forEach(([x, y]) => dot(ctx, x, y, .34));
    ctx.fillRect(cx - 82, 266, 164, .8); ctx.fillRect(cx - 82, 268.2, 164, .25);
    // the flame at the apex, foil with a pressed heart, on a small lotus
    flame(ctx, cx, 18.5, 31.5, 4.4); ctx.fill();
    ctx.fillStyle = S('deep'); flame(ctx, cx, 23.2, 30.2, 1.9); ctx.fill();
    // the yantra: the square gate, rings, sixteen embossed petals, eight in foil, the meeting triangles, the bindu
    ctx.strokeStyle = S('foil'); ctx.lineWidth = .4; bhupura(ctx, cx, my, 54, 8.5, 4.6); ctx.stroke();
    ctx.lineWidth = .2; bhupura(ctx, cx, my, 51.8, 7, 4); ctx.stroke();
    ctx.strokeStyle = S('blind'); ctx.lineWidth = .35; bhupura(ctx, cx, my, 49.6, 5.6, 3.4); ctx.stroke();
    ctx.strokeStyle = S('foil'); ring(ctx, cx, my, 45.6, .34); ring(ctx, cx, my, 43.6, .2);
    ctx.fillStyle = S('foil'); for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; dot(ctx, cx + Math.cos(a) * 44.6, my + Math.sin(a) * 44.6, .24); }
    ctx.fillStyle = S('raise'); lotus(ctx, cx, my, 16, 28, 42, .19); ctx.fill();
    ctx.strokeStyle = S('foil'); ctx.lineWidth = .22; lotus(ctx, cx, my, 16, 28, 42, .19); ctx.stroke();
    ticks(ctx, cx, my, 30, 38.5, 16, .14, -Math.PI / 2);
    ctx.lineWidth = .4; lotus(ctx, cx, my, 8, 13.5, 27.5, .33); ctx.stroke();
    ctx.lineWidth = .16; lotus(ctx, cx, my, 8, 15.5, 23.5, .2); ctx.stroke();
    ring(ctx, cx, my, 28, .34); ring(ctx, cx, my, 13.5, .34);
    const tri = (rr, up) => { ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = (up ? -Math.PI / 2 : Math.PI / 2) + i * TAU / 3; ctx.lineTo(cx + Math.cos(a) * rr, my + Math.sin(a) * rr); } ctx.closePath(); ctx.stroke(); };
    ctx.lineWidth = .32; tri(11.2, true); tri(11.2, false); ctx.lineWidth = .16; tri(8.8, true); tri(8.8, false);
    ctx.fillStyle = S('raise'); dot(ctx, cx, my, 3.2); ctx.fillStyle = S('foil'); dot(ctx, cx, my, 1.9);
    // the cartouche and the words: जीवन ग्रन्थ, The Life Book, her name
    ctx.strokeStyle = S('foil'); ctx.lineWidth = .32; cartouche(ctx, cx - 60, 196, cx + 60, 260, 7); ctx.stroke();
    ctx.strokeStyle = S('blind'); ctx.lineWidth = .3; cartouche(ctx, cx - 57.6, 198.4, cx + 57.6, 257.6, 5.6); ctx.stroke();
    ctx.textBaseline = 'alphabetic'; ctx.fillStyle = S('foil');
    ctx.font = '400 16.5px "Rozha One"'; track(ctx, 'जीवन ग्रन्थ', cx, 220, 0);
    ctx.font = '400 3.4px "Rozha One"'; const tw = track(ctx, 'THE LIFE BOOK', cx, 229.5, 1.6);
    lozenge(ctx, cx - tw / 2 - 4, 228.4, 0, 1.3, .55); lozenge(ctx, cx + tw / 2 + 4, 228.4, 0, 1.3, .55);
    ctx.font = '400 9.2px "Rozha One"'; track(ctx, P.name, cx, 246, .3);
    ctx.font = '400 3.2px "Rozha One"'; track(ctx, `${P.born.toUpperCase()}  ·  ${P.place.toUpperCase()}`, cx, 254.5, .9);
    ctx.font = '400 3.5px "Rozha One"'; track(ctx, 'READ BY DR JEETU PATHAK', cx, 281, 1.2);
    [[cx - 75, 271.5], [cx + 75, 271.5]].forEach(([x, y]) => { lotus(ctx, x, y, 5, .8, 3.6, .45); ctx.fill(); });
  },
  spine(ctx, S, r, ed, P, w) {
    const cx = w / 2, H = DIM.H;
    ctx.fillStyle = S('foil');
    [12, 15.5, H - 15.5, H - 12].forEach(y => ctx.fillRect(1.2, y, w - 2.4, .42));
    for (let y = 19; y < 30; y += 2.6) lozenge(ctx, cx, y, Math.PI / 2, .9, .45);
    for (let y = H - 30; y < H - 19; y += 2.6) lozenge(ctx, cx, y, Math.PI / 2, .9, .45);
    flame(ctx, cx, 36, 46, 2.6); ctx.fill(); lotus(ctx, cx, 48, 5, .3, 2.4, .4, Math.PI / 2); ctx.fill();
    ctx.save(); ctx.translate(cx, 150); ctx.rotate(Math.PI / 2); ctx.textBaseline = 'middle';
    ctx.font = '400 6.4px "Rozha One"'; track(ctx, 'जीवन ग्रन्थ', -36, .8, 0);
    ctx.font = '400 4.1px "Rozha One"'; track(ctx, P.name.toUpperCase(), 32, 0, .8);
    ctx.restore();
    lozenge(ctx, cx, 146, Math.PI / 2, 1.1, .6);
    lotus(ctx, cx, H - 40, 8, .6, 3, .32); ctx.fill();
  },
  back(ctx, S, r, ed, P) {
    const W = DIM.W, cx = W / 2 - 3;
    groove(ctx, S, W - 7.8);
    ctx.strokeStyle = S('blind'); ctx.lineWidth = .5; ctx.strokeRect(10, 10, W - 24, DIM.H - 20);
    const inner = archPts(cx - 66, cx + 66, 262, 110, 40);
    ctx.save(); poly(ctx, inner, true); ctx.clip();
    ctx.beginPath(); ctx.rect(0, 0, W, DIM.H); cartouche(ctx, cx - 52, 118, cx + 52, 178, 7, false); ctx.clip('evenodd');
    jaali(ctx, S, cx - 70, 36, cx + 70, 266, 7.2); ctx.restore();
    ctx.strokeStyle = S('blind'); ctx.lineWidth = .5; poly(ctx, inner); ctx.stroke();
    ctx.strokeStyle = S('foil'); ctx.lineWidth = .3; cartouche(ctx, cx - 52, 118, cx + 52, 178, 7); ctx.stroke();
    ctx.fillStyle = S('foil'); lotus(ctx, cx, 134, 8, 1.6, 7, .34); ctx.fill();
    ctx.font = '400 6px "Rozha One"'; track(ctx, 'यथा पिण्डे तथा ब्रह्माण्डे', cx, 157, 0);
    ctx.font = '400 2.9px "Rozha One"'; track(ctx, 'AS IN THE BODY, SO IN THE COSMOS', cx, 166, .8);
    ctx.font = '400 2.7px "Rozha One"'; track(ctx, 'DRJEETUPATHAK.COM', cx, 280, .9);
  },
  endpaper(ctx, ed, r, w, h) {
    // a hand-block print on ivory: lotus buds in a half-drop repeat, vermilion with saffron, each block a little off
    ctx.fillStyle = ed.paper; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) { ctx.fillStyle = `rgba(150,110,60,${.02 + r() * .03})`; ctx.fillRect(r() * w, r() * h, .3 + r() * 1.5, .2); }
    const sx = 24, sy = 28;
    for (let row = -1; row * sy < h + sy; row++) for (let col = -1; col * sx < w + sx; col++) {
      const x = col * sx + (row % 2 ? sx / 2 : 0), y = row * sy, j = () => (r() - .5) * .9;
      ctx.globalAlpha = .82 + r() * .15;
      ctx.fillStyle = ed.paperInk2; lotus(ctx, x + j() + .5, y + j() + .6, 5, 1.2, 6.2, .42); ctx.fill();
      ctx.fillStyle = ed.paperInk; lotus(ctx, x + j(), y + j(), 5, 1.2, 5.6, .3); ctx.fill();
      dot(ctx, x + j(), y + 9 + j(), .9);
      ctx.fillStyle = ed.paperInk2; dot(ctx, x + sx / 2 + j(), y + sy / 2 + j() - 2, .7);
      ctx.fillStyle = ed.paperInk; lozenge(ctx, x + sx / 2 + j(), y + sy / 2 + 4 + j(), Math.PI / 2, 1.2, .5);
    }
    ctx.globalAlpha = 1;
  },
};

// III · Chandra: her own chart pressed into ivory linen, ringed by the sidereal zodiac with every graha at its degree,
// and her Moon in rose gold at the phase it had the morning she was born
ART.chandra = {
  front(ctx, S, r, ed, P) {
    const W = DIM.W, H = DIM.H, s = 148, x0 = (W - s) / 2 + 3, y0 = 52, cx = x0 + s / 2, cy = y0 + s / 2;
    groove(ctx, S, 6.4);
    // a hairline frame in rose gold, a pressed line inside it
    ctx.strokeStyle = S('foil'); ctx.lineWidth = .24; ctx.strokeRect(15, 12, W - 26, H - 24);
    ctx.strokeStyle = S('blind'); ctx.lineWidth = .3; ctx.strokeRect(17.4, 14.4, W - 30.8, H - 28.8);
    // a crescent at each corner, waxing at the top, waning below
    ctx.fillStyle = S('foil'); [[15, 12, 70], [W - 11, 12, 70], [W - 11, H - 12, 290], [15, H - 12, 290]].forEach(([x, y, e]) => { ctx.fillStyle = S('cloth'); dot(ctx, x, y, 3.2); ctx.fillStyle = S('foil'); moon(ctx, x, y, 2.2, e); ctx.strokeStyle = S('foil'); ring(ctx, x, y, 3.2, .16); });
    // the zodiac ring: twelve signs, twenty-seven mansions, 108 quarters; the lagna at the top, as in her chart
    const A = lon => -Math.PI / 2 - (lon - P.asc) * D2R; // counter-clockwise from the top, like the houses of the chart
    const at = (lon, rr) => [cx + Math.cos(A(lon)) * rr, cy + Math.sin(A(lon)) * rr];
    // the band of the zodiac, pressed into the linen, between two rose-gold lines
    ctx.fillStyle = S('blind'); ctx.beginPath(); ctx.arc(cx, cy, 86, 0, TAU); ctx.arc(cx, cy, 80, 0, TAU, true); ctx.fill();
    ctx.strokeStyle = S('foil'); ring(ctx, cx, cy, 86, .34); ring(ctx, cx, cy, 80, .22); ring(ctx, cx, cy, 89.6, .14);
    ctx.fillStyle = S('foil'); ctx.font = '400 2.5px "Bodoni Moda"'; ctx.textBaseline = 'middle';
    const RN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    for (let i = 0; i < 12; i++) { const a = A(i * 30 + 15); ctx.save(); ctx.translate(cx + Math.cos(a) * 83, cy + Math.sin(a) * 83); ctx.rotate(Math.sin(a) > .05 ? a - Math.PI / 2 : a + Math.PI / 2); track(ctx, RN[i], 0, 0, .15); ctx.restore(); }
    ctx.lineWidth = .18; ctx.beginPath(); for (let i = 0; i < 12; i++) { const [a, b] = [at(i * 30, 80), at(i * 30, 86)]; ctx.moveTo(...a); ctx.lineTo(...b); } ctx.stroke();
    ctx.lineWidth = .13; ctx.beginPath(); for (let i = 0; i < 27; i++) { const [a, b] = [at(i * 360 / 27, 86), at(i * 360 / 27, 88.6)]; ctx.moveTo(...a); ctx.lineTo(...b); } ctx.stroke();
    ctx.fillStyle = S('blind'); for (let i = 0; i < 108; i++) dot(ctx, ...at((i + .5) * 360 / 108, 78.4), .2);
    ctx.fillStyle = S('foil');
    Object.entries(P.lon).forEach(([g, L]) => { if (g === 'mo') return; ctx.fillStyle = S('cloth'); dot(ctx, ...at(L, 80), 1.3); ctx.fillStyle = S('foil'); dot(ctx, ...at(L, 80), .85); });
    const mr = at(P.lon.mo, 80); ctx.fillStyle = S('deep'); dot(ctx, ...mr, 2.2); ctx.fillStyle = S('foil'); moon(ctx, ...mr, 2.2, P.moonElong);
    ctx.strokeStyle = S('foil'); { const [a, b] = [at(P.asc, 77), at(P.asc, 91)]; line(ctx, ...a, ...b, .3); } ctx.fillStyle = S('foil'); star(ctx, ...at(P.asc, 93.2), 1.3, 4, .3);
    // tiny rose-gold stars about the ring, outside the chart
    for (let i = 0; i < 70; i++) { const a = r() * TAU, rr = 90 + r() * 22, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (x < 22 || x > W - 16 || y < 34 || y > 218) continue; ctx.fillStyle = S(r() < .5 ? 'foil' : 'blind'); dot(ctx, x, y, .14 + Math.pow(r(), 3) * .4); }
    // the chart: its square in foil with a pressed square outside it, the houses pressed deep
    ctx.strokeStyle = S('blind'); ctx.lineWidth = .4; ctx.strokeRect(x0 - 1.6, y0 - 1.6, s + 3.2, s + 3.2);
    ctx.strokeStyle = S('deep'); ctx.lineWidth = 1.05; ctx.lineJoin = 'miter';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + s, y0 + s); ctx.moveTo(x0 + s, y0); ctx.lineTo(x0, y0 + s);
    ctx.moveTo(x0 + s / 2, y0); ctx.lineTo(x0 + s, y0 + s / 2); ctx.lineTo(x0 + s / 2, y0 + s); ctx.lineTo(x0, y0 + s / 2); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = S('foil'); ctx.lineWidth = .32; ctx.strokeRect(x0, y0, s, s);
    const C = { 1: [.5, .25], 2: [.25, .1], 3: [.1, .25], 4: [.25, .5], 5: [.1, .75], 6: [.25, .9], 7: [.5, .75], 8: [.75, .9], 9: [.9, .75], 10: [.75, .5], 11: [.9, .25], 12: [.75, .1] };
    const N = { 1: [.5, .42], 2: [.25, .2], 3: [.2, .25], 4: [.42, .5], 5: [.2, .75], 6: [.25, .8], 7: [.5, .58], 8: [.75, .8], 9: [.8, .75], 10: [.58, .5], 11: [.8, .25], 12: [.75, .2] };
    ctx.fillStyle = S('blind'); ctx.font = '400 4.4px "Bodoni Moda"'; ctx.textBaseline = 'middle';
    for (let h = 1; h <= 12; h++) { const sign = (P.lagna + h - 2) % 12 + 1, [u, v] = N[h]; track(ctx, String(sign), x0 + u * s, y0 + v * s, 0); }
    const per = {}; Object.entries(P.houses).forEach(([g, h]) => { if (g !== 'mo') (per[h] = per[h] || []).push(g); });
    ctx.fillStyle = S('foil'); Object.entries(per).forEach(([h, gs]) => gs.forEach((g, i) => { const [u, v] = C[h]; dot(ctx, x0 + u * s + (i - (gs.length - 1) / 2) * 4.4, y0 + v * s + 3.5, .8); }));
    const [mu, mv] = C[P.houses.mo], mx = x0 + mu * s, my = y0 + mv * s - 1;
    ctx.strokeStyle = S('foil'); ring(ctx, mx, my, 8, .26); ticks(ctx, mx, my, 8, 9.2, 30, .1);
    ctx.fillStyle = S('deep'); dot(ctx, mx, my, 5.8);
    ctx.fillStyle = S('foil'); moon(ctx, mx, my, 5.8, P.moonElong);
    dot(ctx, x0 + s / 2, y0 + s * .25 - 7.5, .9); // the ascendant, marked
    // the words, in rose gold
    ctx.textBaseline = 'alphabetic'; ctx.fillStyle = S('foil');
    ctx.font = '400 3.3px "Bodoni Moda"'; track(ctx, 'THE LIFE BOOK', x0 - 8, 29, 1.4, 'left');
    ctx.font = 'italic 400 3.8px "Bodoni Moda"'; track(ctx, 'Chandra', x0 + s + 8, 29, .2, 'right');
    ctx.font = '400 17.5px "Bodoni Moda"'; track(ctx, P.first, x0 - 9, 239, .1, 'left'); track(ctx, P.last, x0 - 9, 257.5, .1, 'left');
    ctx.font = '400 3px "Bodoni Moda"'; track(ctx, `${P.roman}  ·  ${P.time}  ·  ${P.place.toUpperCase()}`, x0 - 8, 268.5, .8, 'left');
    ctx.font = 'italic 400 3.6px "Bodoni Moda"'; track(ctx, `Moon in ${P.moonNak}, pada ${P.moonPada}`, x0 + s + 8, 249, .1, 'right');
    track(ctx, 'read by Dr Jeetu Pathak', x0 + s + 8, 286, .1, 'right');
    ctx.fillRect(x0 + s + 8 - 14, 254, 14, .22);
  },
  spine(ctx, S, r, ed, P, w) {
    const cx = w / 2, H = DIM.H; ctx.fillStyle = S('foil'); ctx.strokeStyle = S('foil');
    ctx.fillRect(1.2, 12, w - 2.4, .26); ctx.fillRect(1.2, H - 12, w - 2.4, .26);
    [30, 60, 90, 135, 180, 225, 270, 300, 330].forEach((e, i) => { const y = 19 + i * 5.4; ring(ctx, cx, y, 1.8, .12); moon(ctx, cx, y, 1.8, e); });
    ctx.save(); ctx.translate(cx, 172); ctx.rotate(Math.PI / 2); ctx.textBaseline = 'middle';
    ctx.font = '400 4.4px "Bodoni Moda"'; track(ctx, P.name.toUpperCase(), -18, 0, 1.1);
    ctx.font = 'italic 400 3.5px "Bodoni Moda"'; track(ctx, 'The Life Book', 42, 0, .1);
    ctx.restore();
    ctx.font = 'italic 400 3.6px "Bodoni Moda"'; ctx.textBaseline = 'alphabetic'; track(ctx, 'III', cx, 284, .2);
  },
  back(ctx, S, r, ed, P) {
    const W = DIM.W, cx = W / 2 - 3, cy = 138;
    groove(ctx, S, W - 7.8);
    ctx.strokeStyle = S('blind'); ctx.lineWidth = .3; ctx.strokeRect(12, 12, W - 26, DIM.H - 24);
    ctx.strokeStyle = S('blind'); ring(ctx, cx, cy, 24, .3); ticks(ctx, cx, cy, 24, 25.8, 27, .2);
    ctx.fillStyle = S('deep'); dot(ctx, cx, cy, 8);
    ctx.fillStyle = S('foil'); moon(ctx, cx, cy, 8, P.moonElong);
    ctx.font = 'italic 400 4.6px "Bodoni Moda"'; track(ctx, 'What the Moon saw the morning you were born.', cx, 180, .05);
    ctx.font = '400 2.6px "Bodoni Moda"'; track(ctx, 'DRJEETUPATHAK.COM', cx, 280, .9);
  },
  endpaper(ctx, ed, r, w, h) {
    // the thirty tithis, the Moon's days: the bright fortnight on the left page, the dark one on the right
    ctx.fillStyle = ed.paper; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) { ctx.fillStyle = `rgba(255,255,255,${.03 + r() * .05})`; ctx.fillRect(r() * w, r() * h, .2 + r() * 2.2, .25); }
    const half = w / 2, gx = half / 4, gy = h / 6.4;
    for (let i = 0; i < 30; i++) {
      const pg = i < 15 ? 0 : 1, j = i % 15, c = j % 3, rr = Math.floor(j / 3), x = pg * half + gx * (c + 1) + (pg ? -4 : 4), y = gy * (rr + 1) - 4, el = (i + 1) * 12;
      ctx.globalAlpha = .9; ctx.strokeStyle = ed.paperInk2; ring(ctx, x, y, 9.6, .35); ticks(ctx, x, y, 9.6, 10.6, 30, .1);
      ctx.fillStyle = ed.paperInk; if (el % 360 !== 0) moon(ctx, x, y, 9, el >= 360 ? 359 : el);
      ctx.fillStyle = ed.paperInk2; ctx.font = 'italic 400 3.8px "Bodoni Moda"'; ctx.textAlign = 'center'; ctx.fillText(String(j + 1), x, y + 16);
    }
    ctx.globalAlpha = 1; ctx.fillStyle = ed.paperInk2; ctx.textAlign = 'center'; ctx.font = 'italic 400 4.6px "Bodoni Moda"';
    ctx.fillText('Shukla paksha · the bright fortnight', half / 2 + 4, h - 16); ctx.fillText('Krishna paksha · the dark fortnight', half * 1.5 - 4, h - 16);
    ctx.textAlign = 'left';
  },
};

/* ---- the normal map: the height drawing, softened so every pressing has a shoulder, with the weave and the grain
   of the foil added, turned into slopes. Strength is per millimetre, so it holds at any resolution. */
function normalMap(hCanvas, rmData, ed, k) {
  const w = hCanvas.width, h = hCanvas.height, src = hCanvas.getContext('2d', CPU).getImageData(0, 0, w, h).data;
  let A = new Float32Array(w * h), B = new Float32Array(w * h);
  for (let i = 0, j = 0; j < A.length; i += 4, j++) A[j] = src[i];
  // two passes of a box blur, each way: a soft shoulder about a quarter of a millimetre wide
  const rad = Math.max(1, Math.round(.16 * k));
  const blurH = (I, O) => { for (let y = 0; y < h; y++) { const o = y * w; let s = 0; for (let x = -rad; x <= rad; x++) s += I[o + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { O[o + x] = s / (2 * rad + 1); s += I[o + Math.min(w - 1, x + rad + 1)] - I[o + Math.max(0, x - rad)]; } } };
  const blurV = (I, O) => { for (let x = 0; x < w; x++) { let s = 0; for (let y = -rad; y <= rad; y++) s += I[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { O[y * w + x] = s / (2 * rad + 1); s += I[Math.min(h - 1, y + rad + 1) * w + x] - I[Math.max(0, y - rad) * w + x]; } } };
  blurH(A, B); blurV(B, A); blurH(A, B); blurV(B, A);
  const r = rng(29), { row, col } = weaveRelief(ed, w, h, k, r), gr = rng(31);
  for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) {
    const foil = rmData[j * 4 + 2] > 128;
    A[j] += foil ? gr() * 2.4 : row[y] + col[x]; // foil lies smooth over the weave, with a fine grain of its own
  }
  const out = new ImageData(w, h), d = out.data, sk = .0068 * k;
  for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) {
    const dx = A[y * w + Math.min(w - 1, x + 1)] - A[y * w + Math.max(0, x - 1)];
    const dy = A[Math.min(h - 1, y + 1) * w + x] - A[Math.max(0, y - 1) * w + x];
    let nx = -dx * sk, ny = dy * sk; const l = Math.hypot(nx, ny, 1); nx /= l; ny /= l;
    const i = j * 4; d[i] = (nx * .5 + .5) * 255; d[i + 1] = (ny * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
  }
  const c = canvas(w, h); c.getContext('2d', CPU).putImageData(out, 0, 0);
  A = B = null;
  return c;
}

/* another module may add an edition of its own (covers.js does): it carries its own painter, ed.paint(ed, { k, person }),
   which returns the same canvases as paintEdition */
export function registerEdition(ed) { EDITIONS[ed.key] = ed; return ed; }

/* ---- paint an edition at k pixels per millimetre. Returns canvases for book3d.js. */
export async function paintEdition(key, { k = 6, person = SAMPLE } = {}) {
  const ed = EDITIONS[key], art = ART[key];
  if (ed.paint) return ed.paint(ed, { k, person });
  if (document.fonts) await Promise.all(ed.fonts.map(f => document.fonts.load(f, f.includes('Rozha') ? 'जीवन ग्रन्थ Aa' : 'Aa'))).catch(() => {});
  const w = Math.round(WRAP.w * k), h = Math.round(WRAP.h * k);
  const layers = {};
  for (const mode of ['col', 'rm', 'h']) {
    const c = canvas(w, h), ctx = c.getContext('2d', CPU), S = styler(ed, mode);
    if (mode === 'col') clothColour(ctx, ed, w, h, k, rng(7));
    else { ctx.fillStyle = S('cloth'); ctx.fillRect(0, 0, w, h); }
    const panel = (x0, fn, ...extra) => { ctx.save(); ctx.scale(k, k); ctx.translate(x0, MARGIN); fn(ctx, S, rng(11), ed, person, ...extra); ctx.restore(); };
    panel(PANEL.back, art.back);
    panel(PANEL.spine, art.spine, S_LEN);
    panel(PANEL.front, art.front);
    if (key === 'dhruva') { // lapis carries specks of pyrite: a scatter of gold in the cloth
      const r = rng(3); ctx.save(); ctx.scale(k, k); ctx.fillStyle = S('fleck');
      for (let i = 0; i < 700; i++) dot(ctx, r() * WRAP.w, r() * WRAP.h, .08 + Math.pow(r(), 3) * .26);
      ctx.restore();
    }
    layers[mode] = c;
  }
  // foil is never perfectly smooth: a grain in its roughness, so it glints as the light moves
  const rctx = layers.rm.getContext('2d', CPU), rm = rctx.getImageData(0, 0, w, h), gr = rng(17);
  for (let i = 0; i < rm.data.length; i += 4) if (rm.data[i + 2] > 128) rm.data[i + 1] = Math.max(8, Math.min(255, rm.data[i + 1] + (gr() - .5) * 64));
  rctx.putImageData(rm, 0, 0);
  const nrm = normalMap(layers.h, rm.data, ed, k);
  layers.h.width = layers.h.height = 1;
  // the endpaper, one sheet across the pastedown and the flyleaf
  const ke = Math.min(k, 4.5), ep = canvas(2 * DIM.block.x1 * ke, DIM.block.h * ke), ectx = ep.getContext('2d', CPU);
  ectx.save(); ectx.scale(ke, ke); art.endpaper(ectx, ed, rng(5), 2 * DIM.block.x1, DIM.block.h); ectx.restore();
  return { col: layers.col, rm: layers.rm, nrm, endpaper: ep, ed };
}
