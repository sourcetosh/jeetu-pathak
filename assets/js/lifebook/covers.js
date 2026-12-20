/* The Life Book: three front covers, in deep maroon and cream with a pale gold foil.

     kalachakra   I · Kāla-chakra   maroon cloth; an engraved wheel of time set from her own chart, a cream cameo at its heart
     padma        II · Padma        maroon silk; a moon over a lotus pond, in the Pichwai tradition, cream and gold
     udaya        III · Udaya       cream linen with a maroon cloth spine; the sunrise she was born at

   Each is an edition for book3d.js (registered below, painted here). Only the front board is designed; the spine carries
   the name and the back is plain. A drawing is made three times, once per layer, exactly as in editions.js:
     col  what the eye sees      rm  red = smooth (no weave), green = roughness, blue = metal      h  height, for the normal map
   A drawing asks S(kind) for every mark; the kinds of each cover say what the mark is made of (foil, onlay, ink, pressing).
   All sizes are millimetres on the real board. The sample client is fictional (Aditi Verma, as in the report project). */
import { DIM, MARGIN, S_LEN, WRAP, PANEL, SAMPLE, CPU, registerEdition } from './editions.js';

const TAU = Math.PI * 2, D2R = Math.PI / 180;
const MAROON = '#48101c', INK = '#4e101d', CREAM = '#f1e6d0', GOLD = '#dfc486', GOLD_DEEP = '#c9a45a';

// ---- small tools
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }
const R255 = v => Math.round(Math.max(0, Math.min(1, v)) * 255);
function dot(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
function circ(ctx, x, y, r, lw) { ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
function seg(ctx, x0, y0, x1, y1, lw) { ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
function star4(ctx, x, y, r, inner = .26, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 4, rr = i % 2 ? r * inner : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
function star8(ctx, x, y, r) { star4(ctx, x, y, r, .2); star4(ctx, x, y, r * .62, .26, Math.PI / 4); }
function lozenge(ctx, x, y, a, l, w) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-l, 0); ctx.lineTo(0, -w); ctx.lineTo(l, 0); ctx.lineTo(0, w); ctx.closePath(); ctx.fill(); ctx.restore(); }
function rosette(ctx, x, y, n, r0, r1, wid, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rot, a0 = a - wid, a1 = a + wid;
    ctx.moveTo(x + Math.cos(a0) * r0, y + Math.sin(a0) * r0);
    ctx.quadraticCurveTo(x + Math.cos(a0) * r1 * .92, y + Math.sin(a0) * r1 * .92, x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.quadraticCurveTo(x + Math.cos(a1) * r1 * .92, y + Math.sin(a1) * r1 * .92, x + Math.cos(a1) * r0, y + Math.sin(a1) * r0);
  }
}
// the lit part of the Moon: elong 0 new, 180 full; lit on the right while it waxes
function moon(ctx, x, y, rr, elong) {
  const wane = elong > 180, e = wane ? 360 - elong : elong, k = Math.cos(e * D2R);
  ctx.save(); ctx.translate(x, y); if (wane) ctx.scale(-1, 1);
  ctx.beginPath(); ctx.arc(0, 0, rr, -Math.PI / 2, Math.PI / 2, false);
  ctx.ellipse(0, 0, Math.abs(k) * rr, rr, 0, Math.PI / 2, -Math.PI / 2, k > 0);
  ctx.closePath(); ctx.fill(); ctx.restore();
}
// text with tracking, set glyph by glyph; Devanagari joins its letters, so it is set whole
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

// ---- the layers
function styler(kinds, mode) {
  return name => {
    const s = kinds[name]; if (!s) throw new Error('covers: no kind "' + name + '"');
    if (mode === 'col') return s.col;
    if (mode === 'rm') return `rgb(${s.smooth ? 255 : 0},${R255(s.rough)},${s.metal ? 255 : 0})`;
    return `rgb(${s.h},${s.h},${s.h})`;
  };
}
const FOIL = { gold: { col: GOLD, rough: .23, metal: 1, h: 94 }, goldUp: { col: GOLD, rough: .2, metal: 1, h: 188 } };

// cloth: paints whatever the clip allows, in the layer being painted. In colour: the dye, slow changes in it, the weave
const CLOTH = {
  maroon: { base: MAROON, hi: '#5e1727', lo: '#370b15', weave: 'buckram', rough: .82, seed: 7 },
  silk: { base: '#4b1020', hi: '#651a2d', lo: '#390b17', weave: 'silk', rough: .68, seed: 9 },
  linen: { base: '#efe5d0', hi: '#faf4e6', lo: '#dccfb4', weave: 'linen', rough: .9, seed: 13 },
  maroonFine: { base: MAROON, hi: '#5e1727', lo: '#370b15', weave: 'buckram', rough: .84, seed: 15 },
};
function clothPaint(ctx, L, spec) {
  const w = ctx.canvas.width, h = ctx.canvas.height, k = L.k;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (L.mode !== 'col') { ctx.fillStyle = L.mode === 'rm' ? `rgb(0,${R255(spec.rough)},0)` : 'rgb(128,128,128)'; ctx.fillRect(0, 0, w, h); ctx.restore(); return; }
  const r = rng(spec.seed);
  ctx.fillStyle = spec.base; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 80; i++) {
    const x = r() * w, y = r() * h, rad = (30 + r() * 90) * k, g = ctx.createRadialGradient(x, y, 0, x, y, rad), c = r() < .5 ? spec.hi : spec.lo;
    g.addColorStop(0, c + '2a'); g.addColorStop(1, c + '00'); ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const tone = (light, a) => light ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
  if (spec.weave === 'buckram') {
    const p = Math.max(2, .5 * k), tile = canvas(p * 2, p * 2), t = tile.getContext('2d', CPU);
    t.fillStyle = tone(true, .05); t.fillRect(0, 0, p, p * .6); t.fillRect(p, p, p, p * .6);
    t.fillStyle = tone(false, .075); t.fillRect(p * .6, 0, p * .4, p); t.fillRect(0, p, p * .4, p);
    ctx.fillStyle = ctx.createPattern(tile, 'repeat'); ctx.fillRect(0, 0, w, h);
  } else if (spec.weave === 'silk') {
    for (let y = 0; y < h; y += Math.max(1, .28 * k)) { ctx.fillStyle = tone(r() < .5, .012 + r() * .022); ctx.fillRect(0, y, w, Math.max(1, .14 * k)); }
    for (let i = 0; i < 1500; i++) {
      const y = r() * h, x = r() * w, len = (3 + r() * 22) * k, th = (.1 + r() * .3) * k;
      ctx.fillStyle = tone(r() < .55, .016 + r() * .03); ctx.beginPath(); ctx.ellipse(x, y, len / 2, th / 2, 0, 0, TAU); ctx.fill();
    }
  } else {
    for (let i = 0; i < 1800; i++) {
      const a = .01 + r() * .03, th = Math.max(1, (.06 + r() * .22) * k);
      ctx.fillStyle = tone(r() < .5, a);
      if (r() < .5) ctx.fillRect(0, r() * h, w, th); else ctx.fillRect(r() * w, 0, th, h);
    }
  }
  ctx.restore();
}
function weaveRelief(weave, w, h, k, r) {
  const row = new Float32Array(h), col = new Float32Array(w);
  if (weave === 'buckram') { const f = TAU / (.5 * k); for (let y = 0; y < h; y++) row[y] = 2.2 * Math.sin(y * f); for (let x = 0; x < w; x++) col[x] = 2.2 * Math.sin(x * f + 1); }
  else if (weave === 'silk') { let a = 1; const f = TAU / (.3 * k); for (let y = 0; y < h; y++) { if (r() < .02) a = .4 + r() * 2.6; row[y] = a * 1.6 * Math.sin(y * f); } for (let x = 0; x < w; x++) col[x] = .5 * Math.sin(x * TAU / (.45 * k)); }
  else { let a = 1, b = 1; const f = TAU / (.42 * k); for (let y = 0; y < h; y++) { if (r() < .05) a = .5 + r() * 2.2; row[y] = a * 1.5 * Math.sin(y * f); } for (let x = 0; x < w; x++) { if (r() < .05) b = .5 + r() * 2.2; col[x] = b * 1.5 * Math.sin(x * f + .7); } }
  return { row, col };
}
// the height drawing, softened so each pressing has a shoulder, with the weave (or the grain of foil and vellum) added
function normalMap(hCanvas, rm, weave, k) {
  const w = hCanvas.width, h = hCanvas.height, src = hCanvas.getContext('2d', CPU).getImageData(0, 0, w, h).data;
  let A = new Float32Array(w * h), B = new Float32Array(w * h);
  for (let i = 0, j = 0; j < A.length; i += 4, j++) A[j] = src[i];
  const rad = Math.max(1, Math.round(.16 * k));
  const blurH = (I, O) => { for (let y = 0; y < h; y++) { const o = y * w; let s = 0; for (let x = -rad; x <= rad; x++) s += I[o + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { O[o + x] = s / (2 * rad + 1); s += I[o + Math.min(w - 1, x + rad + 1)] - I[o + Math.max(0, x - rad)]; } } };
  const blurV = (I, O) => { for (let x = 0; x < w; x++) { let s = 0; for (let y = -rad; y <= rad; y++) s += I[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { O[y * w + x] = s / (2 * rad + 1); s += I[Math.min(h - 1, y + rad + 1) * w + x] - I[Math.max(0, y - rad) * w + x]; } } };
  blurH(A, B); blurV(B, A); blurH(A, B); blurV(B, A);
  const { row, col } = weaveRelief(weave, w, h, k, rng(29)), gr = rng(31);
  for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) {
    const i = j * 4;
    A[j] += rm[i + 2] > 128 ? gr() * 2.4 : rm[i] > 128 ? gr() * 1.5 : row[y] + col[x];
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

/* ---- paint a cover at k pixels per millimetre: the same canvases paintEdition returns */
async function paint(ed, { k = 6, person = SAMPLE } = {}) {
  if (document.fonts) await Promise.all(ed.fonts.map(([f, t]) => document.fonts.load(f, t || 'Aa'))).catch(() => {});
  const w = Math.round(WRAP.w * k), h = Math.round(WRAP.h * k), layers = {};
  for (const mode of ['col', 'rm', 'h']) {
    const c = canvas(w, h), ctx = c.getContext('2d', CPU), S = styler(ed.kinds, mode);
    const L = { mode, col: mode === 'col', k, ed, P: person, r: rng(11) };
    L.cloth = spec => clothPaint(ctx, L, spec);
    ctx.save(); ctx.scale(k, k); ed.grounds(ctx, L); ctx.restore();
    const panel = (x0, fn, ...extra) => { if (!fn) return; ctx.save(); ctx.scale(k, k); ctx.translate(x0, MARGIN); L.r = rng(11); fn(ctx, S, L, ...extra); ctx.restore(); };
    panel(PANEL.back, ed.art.back); panel(PANEL.spine, ed.art.spine, S_LEN); panel(PANEL.front, ed.art.front);
    layers[mode] = c;
  }
  // foil is never perfectly smooth: a grain in its roughness, so it glints as the light moves
  const rctx = layers.rm.getContext('2d', CPU), rm = rctx.getImageData(0, 0, w, h), gr = rng(17);
  for (let i = 0; i < rm.data.length; i += 4) if (rm.data[i + 2] > 128) rm.data[i + 1] = Math.max(8, Math.min(255, rm.data[i + 1] + (gr() - .5) * 60));
  rctx.putImageData(rm, 0, 0);
  const nrm = normalMap(layers.h, rm.data, ed.weave, k);
  layers.h.width = layers.h.height = 1;
  // the endpaper: plain cream laid paper (the covers are the subject here)
  const ke = Math.min(k, 4), ep = canvas(2 * DIM.block.x1 * ke, DIM.block.h * ke), e = ep.getContext('2d', CPU), er = rng(5);
  e.fillStyle = ed.paper || '#f3ead8'; e.fillRect(0, 0, ep.width, ep.height);
  for (let i = 0; i < 2200; i++) { e.fillStyle = `rgba(150,110,60,${.02 + er() * .03})`; e.fillRect(er() * ep.width, er() * ep.height, (.3 + er() * 2) * ke, .25 * ke); }
  return { col: layers.col, rm: layers.rm, nrm, endpaper: ep, ed };
}

const groove = (ctx, S, x, kind = 'deep') => { ctx.fillStyle = S(kind); ctx.fillRect(x, -MARGIN, 1.4, DIM.H + 2 * MARGIN); }; // the joint, where the board bends
// a plain spine: two rules at head and tail, the name down it, a small mark
function plainSpine(font, mark) {
  return (ctx, S, L, w) => {
    const cx = w / 2, H = DIM.H; ctx.fillStyle = S('gold');
    [12, 14.2, H - 14.2, H - 12].forEach((y, i) => ctx.fillRect(1.2, y, w - 2.4, i % 3 ? .2 : .42));
    mark(ctx, cx, 30); mark(ctx, cx, H - 30);
    ctx.save(); ctx.translate(cx, H / 2); ctx.rotate(Math.PI / 2); ctx.textBaseline = 'middle';
    ctx.font = font; track(ctx, font.includes('Cinzel') ? L.P.name.toUpperCase() : L.P.name, 0, .2, font.includes('Cinzel') ? 1.1 : .3);
    ctx.restore();
  };
}

/* =====================================================================================================================
   I · Kāla-chakra, the wheel of time
   A geocentric wheel as the Sūrya Siddhānta orders it: the Moon nearest, then Mercury, Venus, the Sun, Mars, Jupiter and
   Saturn, each on its own orbit at the degree it held when she was born. Around them the twelve rāśi (her rising sign
   gilded, and set at the top), the 108 pādas of the 27 nakṣatras as beads (her Moon's pāda is the larger one), and a
   braided band. At the heart a cream cameo with her kuṇḍalī. */
const SIGNS = ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुम्भ', 'मीन'];
const GRAHA = { su: 'सू', mo: 'चं', ma: 'मं', me: 'बु', ju: 'गु', ve: 'शु', sa: 'श', ra: 'रा', ke: 'के' };
const DEVA = '"Tiro Devanagari Sanskrit"';
// where a house sits in the North Indian chart, as a fraction of its square
const HOUSE = { 1: [.5, .25], 2: [.25, .1], 3: [.1, .25], 4: [.25, .5], 5: [.1, .75], 6: [.25, .9], 7: [.5, .75], 8: [.75, .9], 9: [.9, .75], 10: [.75, .5], 11: [.9, .25], 12: [.75, .1] };

function chakraFront(ctx, S, L) {
  const P = L.P, r = L.r, cx = 108.5, cy = 131;
  const A = lon => -Math.PI / 2 - (lon - P.asc) * D2R; // her rising degree at the top, the zodiac running counter-clockwise
  const at = (lon, rr) => [cx + Math.cos(A(lon)) * rr, cy + Math.sin(A(lon)) * rr];
  const gold = () => { ctx.fillStyle = S('gold'); ctx.strokeStyle = S('gold'); };
  groove(ctx, S, 6.4);

  // the frame: a strong rule, then a braid between two hairlines, a rosette in each corner
  const fx = 13, fy = 11, fw = 191, fh = 281, b0 = 1.9, b1 = 6.1, bm = (b0 + b1) / 2;
  gold();
  ctx.lineWidth = .6; ctx.strokeRect(fx, fy, fw, fh);
  ctx.lineWidth = .18; ctx.strokeRect(fx + b0, fy + b0, fw - 2 * b0, fh - 2 * b0); ctx.strokeRect(fx + b1, fy + b1, fw - 2 * b1, fh - 2 * b1);
  const braid = (x0, y0, x1, y1) => {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.round(len / 7), ux = (x1 - x0) / len, uy = (y1 - y0) / len, nx = -uy, ny = ux;
    ctx.lineWidth = .2;
    for (const ph of [0, Math.PI]) {
      ctx.beginPath();
      for (let i = 0; i <= n * 24; i++) { const t = i / (n * 24), d = t * len, o = Math.sin(t * n * TAU + ph) * 1.25, x = x0 + ux * d + nx * o, y = y0 + uy * d + ny * o; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
    for (let i = 0; i < n * 2; i++) { const d = (i + .5) / (n * 2) * len; dot(ctx, x0 + ux * d, y0 + uy * d, .3); }
  };
  braid(fx + b1, fy + bm, fx + fw - b1, fy + bm); braid(fx + b1, fy + fh - bm, fx + fw - b1, fy + fh - bm);
  braid(fx + bm, fy + b1, fx + bm, fy + fh - b1); braid(fx + fw - bm, fy + b1, fx + fw - bm, fy + fh - b1);
  const corners = [[fx, fy, 1, 1], [fx + fw, fy, -1, 1], [fx + fw, fy + fh, -1, -1], [fx, fy + fh, 1, -1]];
  corners.forEach(([x, y, sx, sy]) => {
    seg(ctx, x + sx * b1, y + sy * b0, x + sx * b1, y + sy * b1, .18); seg(ctx, x + sx * b0, y + sy * b1, x + sx * b1, y + sy * b1, .18);
    rosette(ctx, x + sx * bm, y + sy * bm, 8, .25, 1.55, .3); ctx.fill();
    // a fan in the corner of the field
    const ox = x + sx * b1, oy = y + sy * b1, a0 = Math.atan2(sy, sx) - Math.PI / 4;
    ctx.lineWidth = .3; ctx.beginPath(); ctx.arc(ox, oy, 9.4, a0, a0 + Math.PI / 2); ctx.stroke();
    ctx.lineWidth = .18; ctx.beginPath(); ctx.arc(ox, oy, 12.8, a0, a0 + Math.PI / 2); ctx.stroke();
    ctx.lineWidth = .16; ctx.beginPath();
    for (let i = 1; i < 9; i++) { const a = a0 + i / 9 * Math.PI / 2; ctx.moveTo(ox + Math.cos(a) * 2.8, oy + Math.sin(a) * 2.8); ctx.lineTo(ox + Math.cos(a) * 9.4, oy + Math.sin(a) * 9.4); }
    ctx.stroke();
    for (let i = 0; i < 9; i++) { const a = a0 + (i + .5) / 9 * Math.PI / 2; dot(ctx, ox + Math.cos(a) * 11.1, oy + Math.sin(a) * 11.1, .24); }
    star4(ctx, ox + sx * 12.6, oy + sy * 12.6, 1.5);
  });
  // the field: a few stars, gold and pressed, kept off the wheel, the corners and the words
  for (let i = 0; i < 300; i++) {
    const x = fx + 9 + r() * (fw - 18), y = fy + 9 + r() * (fh - 18), s = Math.pow(r(), 2.4), kind = 'gold';
    if (Math.hypot(x - cx, y - cy) < 91) continue;
    if (y > 219 && Math.abs(x - cx) < 80) continue;
    if (y < 38 && Math.abs(x - cx) < 42) continue;
    if (corners.some(([qx, qy, sx, sy]) => Math.hypot(x - qx - sx * b1, y - qy - sy * b1) < 21)) continue;
    ctx.fillStyle = S(kind); s > .8 ? star4(ctx, x, y, .8 + s * .9) : dot(ctx, x, y, .14 + s * .42);
  }

  // ---- the wheel
  const R = 84, Rl = 79, Rp = 75.2, Rz = 66, Rd = 61.6;
  ctx.fillStyle = S('panel'); dot(ctx, cx, cy, Rd);
  // the dial, engine-turned: pressed rays, more of them as the dial widens
  ctx.strokeStyle = S('blind'); ctx.lineWidth = .24; ctx.beginPath();
  for (let i = 0; i < 216; i++) {
    const a = A(0) + i / 216 * TAU, r0 = i % 4 === 0 ? 18.4 : i % 4 === 2 ? 31 : 46.5;
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * (Rd - .5), cy + Math.sin(a) * (Rd - .5));
  }
  ctx.stroke();
  gold();
  // the seven orbits
  const ORB = { mo: 21, me: 26.8, ve: 32.6, su: 38.4, ma: 44.2, ju: 50, sa: 55.8 };
  Object.values(ORB).forEach(q => circ(ctx, cx, cy, q, .16));
  // the limb: degrees in twos, tens, and the twelve signs
  ctx.lineWidth = .16; ctx.beginPath();
  for (let d = 0; d < 360; d += 2) { if (d % 10 === 0) continue; const [a, b] = [at(d, Rd), at(d, Rd + 1.4)]; ctx.moveTo(...a); ctx.lineTo(...b); }
  ctx.stroke();
  ctx.lineWidth = .22; ctx.beginPath();
  for (let d = 0; d < 360; d += 10) { if (d % 30 === 0) continue; const [a, b] = [at(d, Rd), at(d, Rd + 2.7)]; ctx.moveTo(...a); ctx.lineTo(...b); }
  ctx.stroke();
  ctx.lineWidth = .3; ctx.beginPath();
  for (let d = 0; d < 360; d += 30) { const [a, b] = [at(d, Rd), at(d, Rp)]; ctx.moveTo(...a); ctx.lineTo(...b); }
  ctx.stroke();
  circ(ctx, cx, cy, Rd, .22); circ(ctx, cx, cy, Rz, .4); circ(ctx, cx, cy, Rz + .95, .16); circ(ctx, cx, cy, Rp - .95, .16); circ(ctx, cx, cy, Rp, .4);
  circ(ctx, cx, cy, Rl, .3); circ(ctx, cx, cy, R, .62); circ(ctx, cx, cy, R + 1.7, .18);
  // the twelve rāśi; her rising sign is gilded
  const s0 = P.lagna - 1;
  ctx.beginPath(); ctx.arc(cx, cy, Rp - 1.45, A(s0 * 30 + .7), A(s0 * 30 + 29.3), true); ctx.arc(cx, cy, Rz + 1.45, A(s0 * 30 + 29.3), A(s0 * 30 + .7), false); ctx.closePath(); ctx.fill();
  ctx.font = `400 4.3px ${DEVA}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = A(i * 30 + 15);
    ctx.save(); ctx.translate(cx + Math.cos(a) * (Rz + Rp) / 2, cy + Math.sin(a) * (Rz + Rp) / 2); ctx.rotate(Math.sin(a) > 0 ? a - Math.PI / 2 : a + Math.PI / 2);
    ctx.fillStyle = S(i === s0 ? 'panel' : 'gold'); ctx.fillText(SIGNS[i], 0, .3); ctx.restore();
  }
  ctx.textAlign = 'left'; gold();
  // the 27 nakṣatras, each of four pādas: 108 beads. The pāda her Moon stood in is the large one
  ctx.lineWidth = .22; ctx.beginPath();
  for (let i = 0; i < 27; i++) { const [a, b] = [at(i * 360 / 27, Rp), at(i * 360 / 27, Rl)]; ctx.moveTo(...a); ctx.lineTo(...b); }
  ctx.stroke();
  const mp = Math.floor(P.lon.mo / (360 / 108));
  for (let i = 0; i < 108; i++) {
    const p = at((i + .5) * 360 / 108, (Rp + Rl) / 2);
    if (i === mp) { ctx.fillStyle = S('goldUp'); dot(ctx, ...p, .95); gold(); } else dot(ctx, ...p, .42);
  }
  // the braided band
  ctx.lineWidth = .2;
  for (let s = 0; s < 3; s++) {
    ctx.beginPath();
    for (let i = 0; i <= 2880; i++) { const a = i / 2880 * TAU, rr = (R + Rl) / 2 + Math.sin(a * 72 + s * TAU / 3) * 1.75, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.closePath(); ctx.stroke();
  }
  // the lagna, marked above the wheel
  star8(ctx, cx, cy - R - 5, 2.3);

  // the grahas, each on its own orbit at its own degree
  const label = (g, x, y) => { ctx.fillStyle = S('panel'); dot(ctx, x, y, 2.25); gold(); ctx.font = `400 3.1px ${DEVA}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(GRAHA[g], x, y + .2); ctx.textAlign = 'left'; };
  const TOK = { mo: 3.2, me: 1.8, ve: 2.4, su: 3.0, ma: 2.2, ju: 3.3, sa: 2.3 };
  for (const g of Object.keys(ORB)) {
    const q = TOK[g], o = ORB[g], [x, y] = at(P.lon[g], o);
    ctx.fillStyle = S('panel'); dot(ctx, x, y, q + (g === 'su' ? 3.1 : g === 'sa' ? 2.6 : g === 've' ? 2.2 : 1.15));
    gold();
    if (g === 'su') {
      for (let j = 0; j < 12; j++) { const a = j / 12 * TAU; ctx.beginPath(); ctx.moveTo(x + Math.cos(a - .15) * 3.6, y + Math.sin(a - .15) * 3.6); ctx.lineTo(x + Math.cos(a) * 5.7, y + Math.sin(a) * 5.7); ctx.lineTo(x + Math.cos(a + .15) * 3.6, y + Math.sin(a + .15) * 3.6); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = S('goldUp'); dot(ctx, x, y, q);
    } else if (g === 'mo') {
      ctx.fillStyle = S('deep'); dot(ctx, x, y, q); ctx.fillStyle = S('goldUp'); moon(ctx, x, y, q, P.moonElong); gold(); circ(ctx, x, y, q, .16);
    } else if (g === 'sa') {
      ctx.lineWidth = .3; ctx.beginPath(); ctx.ellipse(x, y, 4.4, 1.35, -.4, 0, TAU); ctx.stroke(); ctx.fillStyle = S('goldUp'); dot(ctx, x, y, q);
    } else if (g === 've') {
      ctx.lineWidth = .18; ctx.beginPath(); for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2; ctx.moveTo(x + Math.cos(a) * 2.9, y + Math.sin(a) * 2.9); ctx.lineTo(x + Math.cos(a) * 4.3, y + Math.sin(a) * 4.3); } ctx.stroke();
      ctx.fillStyle = S('goldUp'); dot(ctx, x, y, q);
    } else {
      ctx.fillStyle = S('goldUp'); dot(ctx, x, y, q);
      if (g === 'ju') { ctx.save(); ctx.beginPath(); ctx.arc(x, y, q, 0, TAU); ctx.clip(); ctx.strokeStyle = S('panel'); seg(ctx, x - 4, y - 1, x + 4, y - 1, .34); seg(ctx, x - 4, y + .9, x + 4, y + .9, .34); ctx.restore(); }
    }
    const da = (q + (g === 'su' ? 6.3 : g === 'sa' ? 5.7 : 3.9)) / o, a = A(P.lon[g]) + da;
    label(g, cx + Math.cos(a) * o, cy + Math.sin(a) * o);
  }
  // the nodes, Rāhu and Ketu, on the edge of the dial
  [['ra', true], ['ke', false]].forEach(([g, up]) => {
    const [x, y] = at(P.lon[g], 58.6);
    ctx.fillStyle = S('panel'); dot(ctx, x, y, 2.8); gold();
    ctx.lineWidth = .34; ctx.beginPath(); up ? ctx.arc(x, y + .3, 1.45, Math.PI, TAU) : ctx.arc(x, y - .3, 1.45, 0, Math.PI); ctx.stroke();
    dot(ctx, x - 1.45, y + (up ? .85 : -.85), .55); dot(ctx, x + 1.45, y + (up ? .85 : -.85), .55);
  });

  // the cameo: her kuṇḍalī in maroon on cream, in a gold bezel
  gold(); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; dot(ctx, cx + Math.cos(a) * 17, cy + Math.sin(a) * 17, .28); }
  ctx.fillStyle = S('goldUp'); dot(ctx, cx, cy, 15.6);
  ctx.fillStyle = S('cream'); dot(ctx, cx, cy, 13.8);
  if (L.col) { const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, 13.8); g.addColorStop(0, 'rgba(160,110,70,0)'); g.addColorStop(1, 'rgba(160,110,70,.16)'); ctx.fillStyle = g; dot(ctx, cx, cy, 13.8); }
  const s = 17.4, x0 = cx - s / 2, y0 = cy - s / 2;
  ctx.strokeStyle = S('ink'); ctx.lineJoin = 'miter'; ctx.lineWidth = .3; ctx.strokeRect(x0, y0, s, s);
  ctx.lineWidth = .22; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + s, y0 + s); ctx.moveTo(x0 + s, y0); ctx.lineTo(x0, y0 + s);
  ctx.moveTo(x0 + s / 2, y0); ctx.lineTo(x0 + s, y0 + s / 2); ctx.lineTo(x0 + s / 2, y0 + s); ctx.lineTo(x0, y0 + s / 2); ctx.closePath(); ctx.stroke();
  const per = {}; Object.entries(P.houses).forEach(([g, h]) => (per[h] = per[h] || []).push(g));
  ctx.fillStyle = S('ink'); Object.entries(per).forEach(([h, gs]) => gs.forEach((g, i) => { const [u, v] = HOUSE[h]; dot(ctx, x0 + u * s + (i - (gs.length - 1) / 2) * 1.25, y0 + v * s, .42); }));

  // ---- the words
  gold(); ctx.textBaseline = 'alphabetic';
  ctx.font = '600 4.1px Cinzel'; const tw = track(ctx, 'THE LIFE BOOK', cx, 31.6, 2.3);
  [-1, 1].forEach(sg => { seg(ctx, cx + sg * (tw / 2 + 5), 30.15, cx + sg * (tw / 2 + 19), 30.15, .22); lozenge(ctx, cx + sg * (tw / 2 + 21), 30.15, 0, 1.3, .6); });
  [-1, 1].forEach(sg => seg(ctx, cx + sg * 4.5, 227, cx + sg * 30, 227, .22)); lozenge(ctx, cx, 227, 0, 2, .9); [-1, 1].forEach(sg => dot(ctx, cx + sg * 32.2, 227, .4));
  ctx.font = '400 12.6px Cinzel'; track(ctx, P.name.toUpperCase(), cx, 248, 1.7);
  ctx.font = '400 3.3px Cinzel'; track(ctx, `${P.born.toUpperCase()}  ·  ${P.time}  ·  ${P.place.toUpperCase()}`, cx, 260, 1.15);
  ctx.font = '400 2.9px Cinzel'; track(ctx, 'PREPARED BY DR. JEETU PATHAK', cx, 278.5, 1.3);
}

/* =====================================================================================================================
   II · Padma, the lotus pond
   A Pichwai for one person: the Moon over a pond of lotuses. Nine blooms, one for each graha; round her Moon the
   27 nakṣatras as a string of beads, the one she was born under set as a star. Cream onlays on maroon silk, gold foil for
   the stems and the veins, her name in maroon on the Moon. */
const ROSE = a => `rgba(170,84,92,${a})`;

// a petal: its root at the origin, pointing up; curl bends the tip to one side
function petalPath(ctx, len, wid, curl) {
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-wid * 1.08, -len * .30, -wid * .70 + curl * .45, -len * .80, curl, -len);
  ctx.bezierCurveTo(wid * .70 + curl * .45, -len * .80, wid * 1.08, -len * .30, 0, 0);
  ctx.closePath();
}
function drawPetal(ctx, S, L, ang, len, wid, { curl = 0, shade = 0, veins = true } = {}) {
  ctx.save(); ctx.rotate(ang);
  petalPath(ctx, len, wid, curl);
  ctx.fillStyle = S('cream'); ctx.fill();
  if (L.col) { // a blush at the root, fading into the cream; petals at the back sit in a little shade
    const g = ctx.createLinearGradient(0, 0, 0, -len);
    g.addColorStop(0, ROSE(.82)); g.addColorStop(.3, ROSE(.36 + shade)); g.addColorStop(.62, ROSE(.06 + shade)); g.addColorStop(1, ROSE(shade * .6));
    ctx.fillStyle = g; ctx.fill();
  }
  ctx.strokeStyle = S('cut'); ctx.lineWidth = .3; ctx.lineJoin = 'round'; ctx.stroke();
  if (veins) {
    ctx.strokeStyle = S('gold'); ctx.lineWidth = .15; ctx.beginPath();
    ctx.moveTo(0, -len * .14); ctx.quadraticCurveTo(curl * .25, -len * .5, curl * .78, -len * .84);
    [-1, 1].forEach(sg => { ctx.moveTo(sg * wid * .12, -len * .16); ctx.quadraticCurveTo(sg * wid * .5 + curl * .2, -len * .42, sg * wid * .3 + curl * .6, -len * .7); });
    ctx.stroke();
  }
  ctx.restore();
}
// a bloom seen from the side: fallen petals, then three rows, each laid from the outside in
function bloom(ctx, S, L, x, y, s, tilt) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  const row = (list, shade) => list.forEach(([deg, len, wid, curl = 0]) => (deg ? [-1, 1] : [1]).forEach(sg => drawPetal(ctx, S, L, sg * deg * D2R, len * s, wid * s, { curl: sg * curl * s, shade })));
  row([[117, .66, .2, .1], [94, .84, .23, .07]], .12);
  row([[69, .95, .25, .05], [46, 1.03, .265, .03], [23, 1.1, .275, .01], [0, 1.14, .28]], .1);
  row([[57.5, .8, .245, .03], [34.5, .88, .255, .015], [11.5, .93, .26]], .04);
  row([[47, .58, .23, .02], [24, .66, .24], [0, .72, .25]], 0);
  // the calyx
  ctx.fillStyle = S('leaf'); ctx.strokeStyle = S('gold'); ctx.lineWidth = .16;
  [[150, .3], [-150, .3], [180, .34]].forEach(([deg, len]) => { ctx.save(); ctx.rotate(deg * D2R); petalPath(ctx, len * s, .1 * s, 0); ctx.fill(); ctx.stroke(); ctx.restore(); });
  ctx.restore();
}
function bud(ctx, S, L, x, y, ang, len) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  drawPetal(ctx, S, L, -.2, len * .93, len * .22, { curl: len * .05, shade: .1, veins: false });
  drawPetal(ctx, S, L, .2, len * .93, len * .22, { curl: -len * .05, shade: .1, veins: false });
  drawPetal(ctx, S, L, 0, len, len * .25, { shade: 0 });
  ctx.fillStyle = S('leaf'); ctx.strokeStyle = S('gold'); ctx.lineWidth = .16;
  [-.62, .62, 0].forEach(a => { ctx.save(); ctx.rotate(a); petalPath(ctx, len * (a ? .46 : .36), len * .13, a ? -Math.sign(a) * len * .05 : 0); ctx.fill(); ctx.stroke(); ctx.restore(); });
  ctx.restore();
}
// a leaf on the water, seen from above and a little from the side: a wavy rim, a slit, forked veins
function pad(ctx, S, L, x, y, rad, sq, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const slit = Math.PI / 2, half = .13, n = 96, pt = a => { const rr = rad * (1 + .024 * Math.sin(a * 11) + .012 * Math.sin(a * 5 + 1)); return [Math.cos(a) * rr, Math.sin(a) * rr * sq]; };
  const hub = [0, rad * sq * .16];
  ctx.beginPath(); ctx.moveTo(...hub);
  for (let i = 0; i <= n; i++) ctx.lineTo(...pt(slit + half + (TAU - 2 * half) * i / n));
  ctx.closePath();
  ctx.fillStyle = S('leaf'); ctx.fill();
  if (L.col) { const g = ctx.createRadialGradient(hub[0], hub[1], 0, hub[0], hub[1], rad); g.addColorStop(0, 'rgba(214,150,150,.2)'); g.addColorStop(.7, 'rgba(214,150,150,.03)'); g.addColorStop(1, 'rgba(40,0,10,.16)'); ctx.fillStyle = g; ctx.fill(); }
  ctx.strokeStyle = S('gold'); ctx.lineWidth = .22; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.lineWidth = .15; ctx.beginPath();
  const m = Math.max(11, Math.round(rad * .95));
  for (let i = 0; i < m; i++) {
    const a = slit + half + (TAU - 2 * half) * (i + .5) / m, e = pt(a), f = [hub[0] + (e[0] - hub[0]) * .7, hub[1] + (e[1] - hub[1]) * .7];
    ctx.moveTo(hub[0] + (e[0] - hub[0]) * .1, hub[1] + (e[1] - hub[1]) * .1); ctx.lineTo(...f);
    [-1, 1].forEach(sg => { const q = pt(a + sg * .5 * TAU / m * .55); ctx.moveTo(...f); ctx.lineTo(f[0] + (q[0] - f[0]) * .82, f[1] + (q[1] - f[1]) * .82); });
  }
  ctx.stroke();
  ctx.restore();
}

function padmaFront(ctx, S, L) {
  const P = L.P, r = L.r, cx = 108.5, FX = 12.5, FY = 10.5, FW = 192, FH = 282, WATER = 263, M = [cx, 80], MR = 36;
  const gold = () => { ctx.fillStyle = S('gold'); ctx.strokeStyle = S('gold'); };
  groove(ctx, S, 6.4);
  // the frame: a gold rule, a cream line inside it, a small lotus in each corner
  gold(); ctx.lineWidth = .55; ctx.strokeRect(FX, FY, FW, FH);
  ctx.strokeStyle = S('creamLine'); ctx.lineWidth = .3; ctx.strokeRect(FX + 2.6, FY + 2.6, FW - 5.2, FH - 5.2);

  ctx.save(); ctx.beginPath(); ctx.rect(FX + 3.4, FY + 3.4, FW - 6.8, FH - 6.8); ctx.clip();
  // the night: a glow round the Moon, and stars
  if (L.col) { const g = ctx.createRadialGradient(M[0], M[1], MR, M[0], M[1], MR + 62); g.addColorStop(0, 'rgba(241,214,190,.2)'); g.addColorStop(.4, 'rgba(241,214,190,.07)'); g.addColorStop(1, 'rgba(241,214,190,0)'); ctx.fillStyle = g; dot(ctx, M[0], M[1], MR + 62); }
  for (let i = 0; i < 230; i++) {
    const x = FX + 5 + r() * (FW - 10), y = FY + 5 + r() * 150, s = Math.pow(r(), 2.6), fade = r();
    if (Math.hypot(x - M[0], y - M[1]) < MR + 9 || fade < (y - 20) / 190) continue;
    gold(); s > .82 ? star4(ctx, x, y, .9 + s) : dot(ctx, x, y, .14 + s * .45);
  }

  // what grows in the pond: [dx, y, size, tilt in degrees, root dx]; each is drawn twice, mirrored, unless dx is 0
  const BLOOMS = [[73, 97, 14.5, -8, 60], [51, 153, 18.5, 15, 39], [70, 213, 20, 21, 58], [31, 229, 17, 9, 21], [0, 171, 32, 0, 0]];
  const PADS = [[84, 131, 8.5, .8, 28, 77], [56, 117, 7, .8, -6, 46], [81, 171, 11, .76, 20, 71], [27, 197, 14, .68, 12, 16], [54, 250, 14, .58, -8, 54], [83, 252, 9, .66, 6, 83], [0, 247, 19, .6, 0, 0]];
  const BUDS = [[87, 63, 8, 12, 76], [41, 127, -10, 10.5, 30], [91, 189, 20, 9.5, 79], [57, 187, -14, 9, 51], [13, 209, 14, 10, 9]];
  const each = (list, fn) => list.forEach(e => (e[0] ? [-1, 1] : [1]).forEach(sg => fn(sg, ...e)));
  // stems first, behind everything: each leaves its flower along the flower's own axis and falls to the water
  const stem = (x, y, tilt, rx, lw) => {
    const dy = WATER + 2 - y, ux = -Math.sin(tilt), uy = Math.cos(tilt);
    ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + ux * dy * .36, y + uy * dy * .36, rx, WATER + 2 - dy * .42, rx, WATER + 2); ctx.stroke();
  };
  gold(); ctx.lineCap = 'round';
  each(BLOOMS, (sg, dx, y, s, t, rx) => stem(cx + sg * dx, y, sg * t * D2R, cx + sg * rx, .46));
  each(BUDS, (sg, dx, y, a, len, rx) => stem(cx + sg * dx, y, sg * a * D2R, cx + sg * rx, .32));
  ctx.lineCap = 'butt';
  // specks of gold on the water's side of the picture
  for (let i = 0; i < 120; i++) { const x = FX + 6 + r() * (FW - 12), y = 120 + r() * 140, s = Math.pow(r(), 2.2); dot(ctx, x, y, .12 + s * .34); }
  // the water: rows of ripples, gold and pressed by turns
  ctx.fillStyle = S('panel'); ctx.fillRect(FX, WATER, FW, FY + FH - WATER);
  gold(); seg(ctx, FX, WATER, FX + FW, WATER, .3);
  for (let j = 0; j < 8; j++) {
    const y = WATER + 3.6 + j * 3.1, odd = j % 2;
    ctx.strokeStyle = S(odd ? 'blind' : 'gold'); ctx.lineWidth = odd ? .3 : .17; ctx.beginPath();
    for (let x = FX - 4 + (odd ? 3.4 : 0); x < FX + FW + 6; x += 6.8) { ctx.moveTo(x - 3.4, y); ctx.arc(x, y, 3.4, Math.PI, TAU); }
    ctx.stroke();
  }
  // leaves, then blooms from the back of the pond to the front, then buds
  each(PADS, (sg, dx, y, rad, sq, rot) => pad(ctx, S, L, cx + sg * dx, y, rad, sq, sg * rot * D2R));
  each(BLOOMS, (sg, dx, y, s, t) => bloom(ctx, S, L, cx + sg * dx, y, s, sg * t * D2R));
  each(BUDS, (sg, dx, y, a, len) => bud(ctx, S, L, cx + sg * dx, y, sg * a * D2R, len));
  ctx.restore();

  // the Moon: a cream onlay in a gold bezel, her 27 nakṣatras strung round it
  gold(); circ(ctx, ...M, MR + 2.3, .2);
  const nk = Math.floor(P.lon.mo / (360 / 27));
  for (let i = 0; i < 27; i++) { const a = -Math.PI / 2 + i / 27 * TAU, x = M[0] + Math.cos(a) * (MR + 5.6), y = M[1] + Math.sin(a) * (MR + 5.6); i === nk ? star8(ctx, x, y, 1.9) : dot(ctx, x, y, .5); }
  ctx.fillStyle = S('goldUp'); dot(ctx, ...M, MR + .7);
  ctx.fillStyle = S('cream'); dot(ctx, ...M, MR);
  if (L.col) { const g = ctx.createRadialGradient(M[0] - 5, M[1] - 6, MR * .35, M[0], M[1], MR); g.addColorStop(0, 'rgba(255,252,244,.5)'); g.addColorStop(.72, 'rgba(200,160,120,0)'); g.addColorStop(1, 'rgba(176,120,96,.24)'); ctx.fillStyle = g; dot(ctx, ...M, MR); }
  ctx.strokeStyle = S('ink'); circ(ctx, ...M, MR - 2.1, .16);
  // the words, in maroon on the Moon
  ctx.fillStyle = S('ink'); ctx.textBaseline = 'alphabetic';
  ctx.font = `400 5.4px ${DEVA}`; track(ctx, 'जन्म कुण्डली', cx, 61.5, 0);
  [-1, 1].forEach(sg => seg(ctx, cx + sg * 2.4, 66.6, cx + sg * 13, 66.6, .18)); lozenge(ctx, cx, 66.6, 0, 1.2, .55);
  ctx.font = 'italic 600 14.2px "Cormorant Garamond"'; ctx.textAlign = 'center'; ctx.fillText(P.name, cx, 85.2); ctx.textAlign = 'left';
  ctx.font = '600 3.2px "Cormorant Garamond"'; track(ctx, 'THE LIFE BOOK', cx, 94, 1.6);
  ctx.font = 'italic 500 4px "Cormorant Garamond"'; track(ctx, `${P.born}  ·  ${P.time}  ·  ${P.place}`, cx, 102.4, .12);
  // her name for the reader, on the water
  const bw = 47, by = 277.2;
  ctx.fillStyle = S('panel'); ctx.beginPath(); ctx.roundRect(cx - bw, by - 4.6, bw * 2, 9.2, 4.6); ctx.fill();
  gold(); ctx.lineWidth = .2; ctx.beginPath(); ctx.roundRect(cx - bw, by - 4.6, bw * 2, 9.2, 4.6); ctx.stroke();
  ctx.font = '600 2.7px "Cormorant Garamond"'; track(ctx, 'PREPARED BY DR. JEETU PATHAK', cx, by + .95, 1.35);
}

/* =====================================================================================================================
   III · Udaya, the rising
   She was born at sunrise: the Sun stood five degrees over the eastern horizon of Lucknow. The cover is that minute.
   Cream linen boards, the spine in maroon cloth; the Sun a maroon cloth onlay pressed with rays, gold for the horizon,
   the light and the morning star (Venus, which stood above the Sun that morning). Her name large, in maroon. */
const SPINE_LAP = 34; // how far the spine's cloth comes onto the boards
function udayaFront(ctx, S, L) {
  const P = L.P, W = DIM.W, H = DIM.H, X = SPINE_LAP, sx = 116, hy = 164, R = 56;
  groove(ctx, S, 6.4, 'deepM');
  // where cloth meets linen: the seam, and a gold fillet beside it
  ctx.fillStyle = S('seam'); ctx.fillRect(X - .2, -MARGIN, .4, H + 2 * MARGIN);
  ctx.fillStyle = S('gold'); ctx.fillRect(X + 1.5, -MARGIN, .34, H + 2 * MARGIN);
  ctx.strokeStyle = S('gold'); ctx.fillStyle = S('gold');
  // the light: rings going out from the Sun, above the horizon only
  ctx.save(); ctx.beginPath(); ctx.rect(X + 2.4, 0, W, hy); ctx.clip();
  [[4.2, .62], [9.2, .44], [14.8, .3]].forEach(([d, lw]) => circ(ctx, sx, hy, R + d, lw));
  for (let i = 0; i <= 90; i++) { const a = Math.PI + i / 90 * Math.PI; dot(ctx, sx + Math.cos(a) * (R + 21), hy + Math.sin(a) * (R + 21), .38); }
  ctx.restore();
  // the Sun: maroon cloth let into the linen, pressed with rays
  ctx.save(); ctx.beginPath(); ctx.arc(sx, hy, R, Math.PI, TAU); ctx.closePath(); ctx.clip();
  ctx.save(); ctx.translate(-PANEL.front, -MARGIN); L.cloth(CLOTH.maroonFine); ctx.restore();
  ctx.strokeStyle = S('gold'); ctx.lineWidth = .3; ctx.beginPath();
  for (let i = 0; i <= 72; i++) { const a = Math.PI + i / 72 * Math.PI, r0 = i % 4 === 0 ? 9 : i % 2 === 0 ? 21 : 37; ctx.moveTo(sx + Math.cos(a) * r0, hy + Math.sin(a) * r0); ctx.lineTo(sx + Math.cos(a) * (R - 2.6), hy + Math.sin(a) * (R - 2.6)); }
  ctx.stroke();
  ctx.strokeStyle = S('blindM'); circ(ctx, sx, hy, R - .9, .3);
  ctx.restore();
  ctx.strokeStyle = S('seam'); ctx.lineWidth = .3; ctx.beginPath(); ctx.arc(sx, hy, R, Math.PI, TAU); ctx.stroke();
  // the horizon, from the fillet to the fore-edge and over it
  ctx.strokeStyle = S('gold'); ctx.fillStyle = S('gold');
  seg(ctx, X + 1.67, hy, W + 4, hy, .34);
  // the Sun's path on the water below
  [[108, 4.4, .42], [84, 9, .36], [58, 14, .3], [34, 19.4, .26], [14, 25.2, .22]].forEach(([len, d, lw]) => seg(ctx, sx - len / 2, hy + d, sx + len / 2, hy + d, lw));
  // the morning star, where Venus stood from the Sun
  const va = Math.atan2(SKY.ve.alt - SKY.su.alt, SKY.ve.az - SKY.su.az), vd = 92;
  star8(ctx, sx + Math.cos(va) * vd, hy - Math.sin(va) * vd, 3.6);

  // ---- the words, in maroon
  ctx.fillStyle = S('ink'); ctx.textBaseline = 'alphabetic';
  ctx.font = '500 3.3px Jost'; track(ctx, 'THE LIFE BOOK', 46.5, 27, 2, 'left'); track(ctx, 'NO. 0147', 199, 27, 2, 'right');
  ctx.font = `400 5.2px ${DEVA}`; track(ctx, 'जन्म कुण्डली', 46.3, 37.2, 0, 'left');
  ctx.textAlign = 'left';
  ctx.font = '400 45px "Instrument Serif"'; ctx.fillText(P.first, 43.8, 231);
  ctx.font = 'italic 400 45px "Instrument Serif"'; ctx.fillText(P.last, 42.8, 268.5);
  ctx.font = '500 2.8px Jost'; track(ctx, 'PREPARED BY DR. JEETU PATHAK', 46.5, 287.5, 1.6, 'left'); track(ctx, P.born.toUpperCase(), 199, 287.5, 1.6, 'right');
  // along the fillet, the place and the minute
  ctx.save(); ctx.translate(41.6, hy - 27); ctx.rotate(-Math.PI / 2); ctx.font = '500 2.4px Jost';
  track(ctx, `SUNRISE  ·  ${P.place.toUpperCase()}  ·  ${SKY.lat}  ${SKY.lon}  ·  ${P.time}`, 0, 0, 1.15, 'left');
  ctx.restore();
}
// the sample's sky at the birth minute, from the report project's chart.json (altitude and azimuth in degrees)
const SKY = { lat: '26.85° N', lon: '80.95° E', su: { alt: 5.22, az: 94.05 }, ve: { alt: 18.27, az: 113.31 } };

/* ---- the three editions */
const common = { paint, no: '', paper: '#f3ead8' };
const frontOnly = { back(ctx, S) { groove(ctx, S, DIM.W - 7.8); } };

registerEdition({
  ...common, key: 'kalachakra', no: 'I', name: 'Kāla-chakra', deva: 'कालचक्र', theme: 'The wheel of time',
  made: 'Deep maroon cloth · pale gold foil · a cream cameo · gilt edges',
  weave: 'buckram', sheen: '#a65564', sheenK: .38,
  edge: { color: '#e9d3a0', metal: 1, rough: .2 }, headband: [CREAM, MAROON], ribbon: '#efe2c8',
  backdrop: ['#f7f0e3', '#e3d4bb'], ground: '#d9c7ab', accent: MAROON, detail: [.5, .43],
  fonts: [['600 40px Cinzel'], ['400 40px Cinzel'], [`400 40px ${DEVA}`, 'मेष वृश्चिक सू']],
  kinds: {
    ...FOIL,
    cream: { col: CREAM, rough: .8, h: 150, smooth: 1 },
    ink: { col: INK, rough: .6, h: 136, smooth: 1 },
    panel: { col: '#3b0b16', rough: .74, h: 112 },
    blind: { col: 'rgba(22,0,6,.38)', rough: .68, h: 96 },
    deep: { col: 'rgba(22,0,6,.5)', rough: .62, h: 72 },
  },
  grounds(ctx, L) { L.cloth(CLOTH.maroon); },
  art: { ...frontOnly, front: chakraFront, spine: plainSpine('400 4.2px Cinzel', (ctx, x, y) => star8(ctx, x, y, 2.2)) },
});

registerEdition({
  ...common, key: 'padma', no: 'II', name: 'Padma', deva: 'पद्म', theme: 'The Moon over the lotus pond',
  made: 'Deep maroon silk · cream onlays · pale gold foil · gilt edges',
  weave: 'silk', sheen: '#cf7884', sheenK: .6,
  edge: { color: '#e9d3a0', metal: 1, rough: .22 }, headband: [GOLD, MAROON], ribbon: '#e6cf9c',
  backdrop: ['#f7f0e3', '#e3d4bb'], ground: '#d9c7ab', accent: MAROON, detail: [.5, .5],
  fonts: [['italic 600 40px "Cormorant Garamond"'], ['600 40px "Cormorant Garamond"'], ['italic 500 40px "Cormorant Garamond"'], [`400 40px ${DEVA}`, 'जन्म कुण्डली']],
  kinds: {
    ...FOIL,
    cream: { col: CREAM, rough: .8, h: 152, smooth: 1 },
    creamLine: { col: '#eadcc2', rough: .7, h: 100 },
    leaf: { col: '#6c2132', rough: .8, h: 142, smooth: 1 },
    cut: { col: '#3a0a15', rough: .72, h: 110 },
    ink: { col: INK, rough: .6, h: 138, smooth: 1 },
    panel: { col: '#3c0b17', rough: .7, h: 114 },
    blind: { col: 'rgba(22,0,6,.4)', rough: .64, h: 96 },
    deep: { col: 'rgba(22,0,6,.5)', rough: .6, h: 72 },
  },
  grounds(ctx, L) { L.cloth(CLOTH.silk); },
  art: { ...frontOnly, front: padmaFront, spine: plainSpine('italic 600 5.2px "Cormorant Garamond"', (ctx, x, y) => { rosette(ctx, x, y, 8, .4, 2.6, .3); ctx.fill(); }) },
});

registerEdition({
  ...common, key: 'udaya', no: 'III', name: 'Udaya', deva: 'उदय', theme: 'The sunrise she was born at',
  made: 'Cream linen · a maroon cloth spine and Sun · pale gold foil · maroon edges',
  weave: 'linen', sheen: '#fff6e6', sheenK: .3,
  edge: { color: '#5e1424', metal: 0, rough: .55 }, headband: [MAROON, CREAM], ribbon: MAROON,
  backdrop: ['#6a1b2b', '#4a0f1c'], ground: '#5a1a26', accent: '#3a0a14', detail: [.56, .5],
  fonts: [['400 40px "Instrument Serif"'], ['italic 400 40px "Instrument Serif"'], ['500 40px Jost'], ['400 40px Jost'], [`400 40px ${DEVA}`, 'जन्म कुण्डली']],
  kinds: {
    gold: { ...FOIL.gold, col: GOLD_DEEP }, goldUp: { ...FOIL.goldUp, col: GOLD_DEEP },
    ink: { col: INK, rough: .62, h: 100 },
    seam: { col: 'rgba(60,20,10,.5)', rough: .8, h: 84 },
    blindM: { col: 'rgba(22,0,6,.4)', rough: .7, h: 98 },
    deepM: { col: 'rgba(22,0,6,.5)', rough: .64, h: 72 },
    deep: { col: 'rgba(22,0,6,.5)', rough: .64, h: 72 },
  },
  grounds(ctx, L) {
    L.cloth(CLOTH.maroonFine);
    ctx.save(); ctx.beginPath(); ctx.rect(PANEL.front + SPINE_LAP, 0, WRAP.w, WRAP.h); ctx.rect(0, 0, PANEL.back + DIM.W - SPINE_LAP, WRAP.h); ctx.clip();
    L.cloth(CLOTH.linen); ctx.restore();
  },
  art: {
    back(ctx, S) { groove(ctx, S, DIM.W - 7.8, 'deepM'); ctx.fillStyle = S('seam'); ctx.fillRect(DIM.W - SPINE_LAP - .2, -MARGIN, .4, DIM.H + 2 * MARGIN); ctx.fillStyle = S('gold'); ctx.fillRect(DIM.W - SPINE_LAP - 1.84, -MARGIN, .34, DIM.H + 2 * MARGIN); },
    front: udayaFront,
    spine: plainSpine('400 6px "Instrument Serif"', (ctx, x, y) => dot(ctx, x, y, 1.1)),
  },
});

export const COVERS = ['kalachakra', 'padma', 'udaya'];
