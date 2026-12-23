// Life Book front cover, the Seal: the birth chart struck in gold on red cloth, the nine grahas set into it as lit spheres.
// seal.html?c=1  Bhachakra   the wheel of the sky at the birth minute
// seal.html?c=2  Kundali     the twelve-house chart itself, cast in gold
// seal.html?c=3  Yantra      the chosen cover: a pierced ring of signs over the cloth; &i=1 Tara, &i=2 Bindu, &i=3 Chandra inside it
const S = 2, W = 794 * S, H = 1123 * S, TAU = Math.PI * 2, D2R = Math.PI / 180;

// The person comes from chart.local.js (window.CHART), which git ignores; without it the cover shows this sample.
const CHART = window.CHART || {
  name: 'Full Name', date: 'Date of birth', time: 'Time', place: 'Place', no: '', issued: 'Report date',
  asc: 15,
  grahas: { su: 10, mo: 50, ma: 90, me: 130, ju: 170, ve: 210, sa: 250, ra: 290, ke: 110 },
};
const RASHI_HI = ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुम्भ', 'मीन'];
const TITHI = ['Pratipadā', 'Dvitīyā', 'Tṛtīyā', 'Caturthī', 'Pañcamī', 'Ṣaṣṭhī', 'Saptamī', 'Aṣṭamī', 'Navamī', 'Daśamī', 'Ekādaśī', 'Dvādaśī', 'Trayodaśī', 'Caturdaśī'];
const NAK = ['Aśvinī', 'Bharaṇī', 'Kṛttikā', 'Rohiṇī', 'Mṛgaśirā', 'Ārdrā', 'Punarvasu', 'Puṣya', 'Āśleṣā', 'Maghā', 'Pūrva Phalgunī', 'Uttara Phalgunī', 'Hasta', 'Citrā', 'Svātī', 'Viśākhā', 'Anurādhā', 'Jyeṣṭhā', 'Mūla', 'Pūrva Āṣāḍhā', 'Uttara Āṣāḍhā', 'Śravaṇa', 'Dhaniṣṭhā', 'Śatabhiṣā', 'Pūrva Bhādrapadā', 'Uttara Bhādrapadā', 'Revatī'];

// ---------------------------------------------------------------- small maths
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const fr = v => v - Math.floor(v);
const h2 = (x, y) => fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const h3 = (x, y, z) => fr(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
function n2(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm2(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * n2(x, y); x *= 2.03; y *= 2.03; a *= .5; } return s; }
function n3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), L(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v), L(L(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), L(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w);
}
function fbm3(x, y, z, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * n3(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; } return s; }
const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const blurOf = (src, px) => { const c = mk(), x = c.getContext('2d'); x.filter = `blur(${px}px)`; x.drawImage(src, 0, 0); return c; };

// ---------------------------------------------------------------- red book cloth, woven and lit
function cloth(ctx, base, { glow = [.5, .4, .62], lo = .66, hi = .5 } = {}) {
  const img = ctx.createImageData(W, H), d = img.data, k = TAU / (1.75 * S);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    const u = x / W, v = y / H;
    const wv = Math.sin(x * k + 2.2 * n2(x * .012, y * .35)) * Math.sin(y * k + 2.2 * n2(x * .35, y * .012));
    const th = (n2(x * .55, y * .03) - .5) * .11 + (n2(x * .03, y * .55) - .5) * .11;
    const big = (fbm2(u * 3.2, v * 3.2 * H / W, 3) - .5) * .12;
    const dx = u - glow[0], dy = (v - glow[1]) * H / W, g = Math.exp(-(dx * dx + dy * dy) / (glow[2] * glow[2] * .5));
    const s = (lo + hi * g) * (1 + .075 * wv + th + big);
    d[i] = clamp(base[0] * s, 0, 255); d[i + 1] = clamp(base[1] * s, 0, 255); d[i + 2] = clamp(base[2] * s, 0, 255); d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

// ---------------------------------------------------------------- relief: a grey height drawing becomes struck gold (or a blind deboss in the cloth)
const GOLD = [[0, 52, 26, 5], [.28, 132, 84, 20], [.52, 204, 154, 58], [.74, 240, 204, 118], [1, 255, 245, 206]];
function ramp(t, out) { t = clamp(t); let a = GOLD[0], b = GOLD[GOLD.length - 1]; for (let i = 1; i < GOLD.length; i++) if (t <= GOLD[i][0]) { a = GOLD[i - 1]; b = GOLD[i]; break; } const f = (t - a[0]) / (b[0] - a[0] || 1); out[0] = a[1] + (b[1] - a[1]) * f; out[1] = a[2] + (b[2] - a[2]) * f; out[2] = a[3] + (b[3] - a[3]) * f; }
function relief(dst, hc, { depth = 7, bevel = 1.5 * S, mode = 'gold', shadow = [3, 5, 6, .55], grain = .07, ray = null } = {}) {
  const sharp = hc.getContext('2d').getImageData(0, 0, W, H).data, hb = blurOf(hc, bevel).getContext('2d').getImageData(0, 0, W, H).data;
  if (mode === 'gold' && shadow) {
    const sc = mk(), sx = sc.getContext('2d'); sx.filter = `blur(${shadow[2] * S}px)`; sx.drawImage(hc, shadow[0] * S, shadow[1] * S);
    sx.filter = 'none'; sx.globalCompositeOperation = 'source-in'; sx.fillStyle = `rgba(34,0,3,${shadow[3]})`; sx.fillRect(0, 0, W, H); dst.drawImage(sc, 0, 0);
  }
  const img = dst.getImageData(0, 0, W, H), d = img.data, c = [0, 0, 0];
  let Lx = -.50, Ly = -.62, Lz = .60; { const l = Math.hypot(Lx, Ly, Lz); Lx /= l; Ly /= l; Lz /= l; }
  let Hx = Lx, Hy = Ly, Hz = Lz + 1; { const l = Math.hypot(Hx, Hy, Hz); Hx /= l; Hy /= l; Hz /= l; }
  const hh = i => hb[i] * hb[i + 3] / 65025;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = (y * W + x) * 4, a = sharp[i + 3] / 255; if (a < .004) continue;
    let nx = -(hh(i + 4) - hh(i - 4)) * depth + (h2(x, y) - .5) * grain, ny = -(hh(i + 4 * W) - hh(i - 4 * W)) * depth + (h2(y, x) - .5) * grain, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const dif = nx * Lx + ny * Ly + nz * Lz;
    if (mode === 'blind') { const f = (1 + 1.5 * (dif - Lz)) * (1 - .1 * a); d[i] = clamp(d[i] * f, 0, 255); d[i + 1] = clamp(d[i + 1] * f, 0, 255); d[i + 2] = clamp(d[i + 2] * f, 0, 255); continue; }
    let sheen = .13 * Math.sin((x * .8 + y * 1.25) / W * 8.5) + (fbm2(x / W * 5, y / W * 5, 2) - .5) * .16;
    if (ray) { // sunray finish, as on a watch dial: light gathers along two opposite fans and turns with the angle
      const rx = x - ray.cx, ry = y - ray.cy, rr = Math.hypot(rx, ry);
      if (rr > ray.r0 && rr < ray.r1 && nz > .97) { const th = Math.atan2(ry, rx), c2 = Math.abs(Math.cos(th - ray.a)); sheen = ray.amp * (Math.pow(c2, 5) * 1.5 - .42) + .1 * Math.pow(Math.abs(Math.cos(th - ray.a - 1.25)), 14) + ray.ring * 4 * (h2(Math.floor(th * 520), 7) - .5) - .1 * (rr / ray.r1) * (1 - ray.rf + .5); }
    }
    const bounce = .2 * Math.max(0, nx * .6 + ny * .7 + nz * .2);
    ramp(dif * .92 + sheen + bounce, c);
    const sp = Math.pow(Math.max(0, nx * Hx + ny * Hy + nz * Hz), 52) * (nz < .995 ? 1 : .35);
    d[i] = clamp(d[i] * (1 - a) + (c[0] + sp * 255) * a, 0, 255); d[i + 1] = clamp(d[i + 1] * (1 - a) + (c[1] + sp * 250) * a, 0, 255); d[i + 2] = clamp(d[i + 2] * (1 - a) + (c[2] + sp * 225) * a, 0, 255);
  }
  dst.putImageData(img, 0, 0);
}
const grey = v => { const g = Math.round(clamp(v) * 255); return `rgb(${g},${g},${g})`; };
function dome(x, cx, cy, r, top = 1, base = .3) { // a hemisphere in the height drawing
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  [[0, 1], [.35, .94], [.6, .8], [.8, .6], [.93, .37], [1, 0]].forEach(([t, v]) => g.addColorStop(t, grey(base + (top - base) * v)));
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
}

// ---------------------------------------------------------------- a lit sphere
function sphere(ctx, cx, cy, r, o) {
  const x0 = Math.floor(cx - r - 2), y0 = Math.floor(cy - r - 2), w = Math.ceil(2 * r + 4), img = ctx.getImageData(x0, y0, w, w), d = img.data;
  let [Lx, Ly, Lz] = o.L; { const l = Math.hypot(Lx, Ly, Lz); Lx /= l; Ly /= l; Lz /= l; }
  const amb = o.amb || [.1, .1, .1], lc = o.light || [1, 1, 1], fill = o.fill || 0, rim = o.rim || [0, 0, 0], em = o.emis, col = [0, 0, 0];
  const cr = Math.cos(o.rot || 0), sr = Math.sin(o.rot || 0), ct = Math.cos(o.tilt || 0), st = Math.sin(o.tilt || 0), e = .004;
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
    const X = (x0 + i + .5 - cx) / r, Y = (y0 + j + .5 - cy) / r, q = X * X + Y * Y; if (q > 1.03) continue;
    const a = clamp((1 - Math.sqrt(q)) * r + .5), Z = Math.sqrt(Math.max(0, 1 - q));
    const y1 = Y * ct - Z * st, z1 = Y * st + Z * ct, px = X * cr + z1 * sr, py = y1, pz = -X * sr + z1 * cr;   // texture space
    let nx = X, ny = Y, nz = Z;
    if (o.bump && Z > .02) {
      const h0 = o.bump(px, py, pz), gx = (o.bump(px + e, py, pz) - h0) / e, gy = (o.bump(px, py + e, pz) - h0) / e, gz = (o.bump(px, py, pz + e) - h0) / e;
      // back to view space
      const vx = gx * cr - gz * sr, vz1 = gx * sr + gz * cr, vy = gy * ct + vz1 * st, vz = -gy * st + vz1 * ct, dn = vx * X + vy * Y + vz * Z, k = o.bumpK || .05;
      nx -= k * (vx - dn * X); ny -= k * (vy - dn * Y); nz -= k * (vz - dn * Z); const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    }
    o.alb(px, py, pz, col, Z);
    const dif = Math.pow(Math.max(0, nx * Lx + ny * Ly + nz * Lz), o.soft || .85), fl = fill * Math.max(0, nx * -.45 + ny * -.55 + nz * .7);
    const sp = o.spec ? o.spec * Math.pow(Math.max(0, nx * Lx + ny * Ly + (nz * (Lz + 1))) / Math.hypot(Lx, Ly, Lz + 1), o.shin || 30) : 0;
    const rm = Math.pow(1 - Z, 3);
    const ad = o.ambDark ? 1 - Math.min(1, dif * 1.8) : 1;
    let R = col[0] * (amb[0] * ad + lc[0] * dif + fl) + sp + rim[0] * rm, G = col[1] * (amb[1] * ad + lc[1] * dif + fl) + sp * .95 + rim[1] * rm, B = col[2] * (amb[2] * ad + lc[2] * dif + fl) + sp * .8 + rim[2] * rm;
    if (em) { R += col[0] * em; G += col[1] * em; B += col[2] * em; }
    const k = (j * w + i) * 4;
    d[k] = clamp(d[k] * (1 - a) + R * 255 * a, 0, 255); d[k + 1] = clamp(d[k + 1] * (1 - a) + G * 255 * a, 0, 255); d[k + 2] = clamp(d[k + 2] * (1 - a) + B * 255 * a, 0, 255);
  }
  ctx.putImageData(img, x0, y0);
}
function craters(x, y, z, s) { // bowls with raised rims, scattered on the sphere
  x *= s; y *= s; z *= s; const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let h = 0;
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) {
    const cx = xi + a, cy = yi + b, cz = zi + c, r = .16 + .34 * h3(cx + 9, cy + 3, cz + 5); if (h3(cx + 1, cy + 7, cz + 2) < .6) continue;
    const dd = Math.hypot(x - cx - h3(cx, cy, cz), y - cy - h3(cy, cz, cx), z - cz - h3(cz, cx, cy)) / r; if (dd > 1.5) continue;
    h += r * ((dd < 1 ? -.55 * (1 - dd * dd) : 0) + .16 * Math.exp(-Math.pow((dd - 1) / .13, 2)));
  }
  return h / s;
}
function softShadow(ctx, cx, cy, r, dx, dy, blur, alpha) { ctx.save(); ctx.filter = `blur(${blur}px)`; ctx.fillStyle = `rgba(30,0,3,${alpha})`; ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, TAU); ctx.fill(); ctx.restore(); }

// ================================================================ type and shared words
const F = { name: `'Instrument Serif'`, cap: `'Inter Tight'`, hi: `'Noto Serif Devanagari'` };
let MARK = null;
function caps(ctx, s, x, y, { size = 9.5, sp = .34, color = '#ecd398', align = 'center', alpha = 1 } = {}) {
  ctx.save(); ctx.font = `500 ${size * S}px ${F.cap}`; ctx.letterSpacing = `${size * sp * S}px`; ctx.textAlign = align; ctx.fillStyle = color; ctx.globalAlpha = alpha;
  ctx.shadowColor = 'rgba(40,0,3,.5)'; ctx.shadowBlur = 2 * S; ctx.shadowOffsetY = S;
  ctx.fillText(s.toUpperCase(), x * S + (align === 'center' ? size * sp * S / 2 : 0), y * S); ctx.restore();
}
function words(ctx, yTop, yName, yBirth) { // label, Devanagari title, the name in raised gold, birth line, maker's mark
  const tc = mk(), hx = tc.getContext('2d');
  hx.strokeStyle = grey(.9); hx.lineWidth = 2.2 * S; hx.strokeRect(34 * S, 34 * S, W - 68 * S, H - 68 * S); hx.lineWidth = .9 * S; hx.strokeRect(41 * S, 41 * S, W - 82 * S, H - 82 * S);
  caps(ctx, 'Janma Kuṇḍalī  ·  The Life Book', 397, yTop);
  hx.fillStyle = grey(.95); hx.textAlign = 'center';
  hx.font = `400 ${23 * S}px ${F.hi}`; hx.fillText('जन्म कुण्डली', 397 * S, (yTop + 34) * S);
  hx.font = `400 ${70 * S}px ${F.name}`; hx.fillText(CHART.name, 397 * S, yName * S);
  hx.fillRect((397 - 24) * S, (yName + 30) * S, 48 * S, 1.4 * S);
  caps(ctx, `${CHART.date}  ·  ${CHART.time}  ·  ${CHART.place}`, 397, yBirth);
  caps(ctx, 'Prepared by Dr. Jeetu Pathak', 70, 1066, { align: 'left', size: 8.6 }); caps(ctx, CHART.no ? `No. ${CHART.no}` : CHART.issued, 724, 1066, { align: 'right', size: 8.6 });
  if (MARK) { const h = 40 * S, w = h * MARK.width / MARK.height, m = mk(), mx = m.getContext('2d'); mx.drawImage(MARK, 397 * S - w / 2, 1034 * S, w, h); mx.globalCompositeOperation = 'source-in'; mx.fillStyle = grey(.95); mx.fillRect(0, 0, W, H); hx.drawImage(m, 0, 0); }
  relief(ctx, tc, { depth: 9, bevel: 1.05 * S, shadow: [1.5, 2.5, 2.5, .6] });
}
function glow(ctx, x, y, r, rgb, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.4, `rgba(${rgb},${a * .4})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore(); }

// ================================================================ the nine grahas, after the plates inside the book
const LIGHT = [-.5, -.62, .6];
function cells(a, b, c, s, prob, rmin, rmax) { // scattered soft discs on the sphere: sunspots, storms
  a *= s; b *= s; c *= s; const xi = Math.floor(a), yi = Math.floor(b), zi = Math.floor(c); let v = 0;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
    const X = xi + i, Y = yi + j, Zc = zi + k; if (h3(X + 2, Y + 5, Zc + 1) > prob) continue;
    const r = rmin + (rmax - rmin) * h3(X + 7, Y + 1, Zc + 4), d = Math.hypot(a - X - h3(X, Y, Zc), b - Y - h3(Y, Zc, X), c - Zc - h3(Zc, X, Y)) / r; if (d < 1) v = Math.max(v, 1 - sstep(.5, 1, d));
  }
  return v;
}
function saturnRing(ctx, x, y, r, front) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-.34); ctx.lineCap = 'butt';
  for (const [q, w, col] of [[1.42, .1, 'rgba(206,186,150,.75)'], [1.62, .2, 'rgba(244,230,198,.96)'], [1.86, .13, 'rgba(214,190,150,.9)'], [2.06, .15, 'rgba(240,224,190,.95)'], [2.2, .04, 'rgba(190,166,128,.8)']]) {
    ctx.strokeStyle = col; ctx.lineWidth = w * r; ctx.beginPath(); ctx.ellipse(0, 0, r * q, r * q * .3, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); ctx.stroke();
  }
  ctx.restore();
}
function graha(ctx, k, x, y, r) {
  softShadow(ctx, x, y, r * .97, r * .2, r * .3, Math.max(2, r * .24), .55);
  const base = { L: LIGHT, light: [1.16, 1.1, 1], amb: [.2, .17, .16], soft: .8 };
  if (k === 'su') {
    glow(ctx, x, y, r * 2.1, '255,190,90', .55);
    sphere(ctx, x, y, r, { L: [0, 0, 1], light: [0, 0, 0], amb: [1, 1, 1], rot: .4, alb(a, b, c, o, Z) { const g = .9 + .16 * fbm3(a * 8, b * 8, c * 8, 3), l = Math.pow(Z, .45), s = cells(a, b, c, 3.4, .32, .1, .2); o[0] = 1.04 * g * (.9 + .1 * l) * (1 - .6 * s); o[1] = (.42 + .4 * l) * g * (1 - .72 * s); o[2] = (.06 + .34 * l) * g * (1 - .85 * s); } });
  } else if (k === 'mo') {
    const e = ((CHART.grahas.mo - CHART.grahas.su) % 360 + 360) % 360 * D2R;   // its true phase at the birth
    sphere(ctx, x, y, r, { L: [Math.sin(e), -.12, -Math.cos(e) + .05], light: [1.4, 1.37, 1.32], amb: [.17, .17, .21], ambDark: true, soft: .6, rot: .6, tilt: -.2,
      alb(a, b, c, o) { const m = sstep(.5, .62, fbm3(a * 1.9 + 4, b * 1.9 + 1, c * 1.9 + 9, 4)), f = .92 + .16 * fbm3(a * 8, b * 8, c * 8, 3); o[0] = (.97 - .4 * m) * f; o[1] = (.96 - .39 * m) * f; o[2] = (.95 - .36 * m) * f; },
      bump: (a, b, c) => craters(a, b, c, 3.6), bumpK: .7 });
  } else if (k === 'ma') {
    sphere(ctx, x, y, r, { ...base, rot: 1.1, tilt: -.15, alb(a, b, c, o) { const m = sstep(.5, .6, fbm3(a * 2.1 + 3, b * 2.1, c * 2.1 + 6, 4)), f = .9 + .2 * fbm3(a * 7, b * 7, c * 7, 3), cap = sstep(.8, .9, -b + .05 * fbm3(a * 6, 0, c * 6, 2)); o[0] = (.9 - .36 * m) * f; o[1] = (.5 - .26 * m) * f; o[2] = (.27 - .13 * m) * f; o[0] += (.97 - o[0]) * cap; o[1] += (.96 - o[1]) * cap; o[2] += (.95 - o[2]) * cap; }, bump: (a, b, c) => fbm3(a * 9, b * 9, c * 9, 3) * .03, bumpK: 1.6 });
  } else if (k === 'me') {
    sphere(ctx, x, y, r, { ...base, rot: 2.2, alb(a, b, c, o) { const f = .82 + .3 * fbm3(a * 4, b * 4, c * 4, 4); o[0] = .78 * f; o[1] = .75 * f; o[2] = .7 * f; }, bump: (a, b, c) => craters(a, b, c, 4), bumpK: .6 });
  } else if (k === 'ju') {
    sphere(ctx, x, y, r, { ...base, alb(a, b, c, o) { const w = b * 7.2 + .3 * fbm3(a * 3, b * 9, c * 3, 3), s = Math.pow(.5 + .5 * Math.sin(w * 2.35), 1.6), t = .5 + .5 * Math.sin(w * 5.3 + 1), m = clamp(s * .8 + t * .22); o[0] = .98 - .13 * m; o[1] = .92 - .3 * m; o[2] = .8 - .4 * m; const d = Math.pow((a - .42) / .25, 2) + Math.pow((b - .4) / .115, 2), q = c > 0 ? 1 - sstep(.55, 1, d) : 0; o[0] += (.87 - o[0]) * q; o[1] += (.46 - o[1]) * q; o[2] += (.3 - o[2]) * q; } });
  } else if (k === 've') {
    glow(ctx, x, y, r * 1.7, '255,236,200', .28);
    sphere(ctx, x, y, r, { ...base, spec: .22, shin: 14, rot: .8, alb(a, b, c, o) { const m = fbm3(a * 2.4 + b * 1.6, b * 4.2, c * 2.4, 4); o[0] = 1; o[1] = .96 - .05 * m; o[2] = .87 - .1 * m; } });
  } else if (k === 'sa') {
    saturnRing(ctx, x, y, r, 0);
    sphere(ctx, x, y, r, { ...base, tilt: -.34, alb(a, b, c, o) { const s = .5 + .5 * Math.sin(b * 12.5 + fbm3(a * 2, b * 5, c * 2, 3) * 1.1); o[0] = .97 - .09 * s; o[1] = .91 - .15 * s; o[2] = .77 - .2 * s; } });
    saturnRing(ctx, x, y, r, 1);
  } else if (k === 'ra') {
    glow(ctx, x, y, r * 2.2, '236,226,255', .5);
    sphere(ctx, x, y, r, { ...base, light: [.3, .27, .4], amb: [.36, .3, .5], rim: [1.1, 1.05, 1.2], rot: 1.7, alb(a, b, c, o) { const m = fbm3(a * 3 + 2, b * 3, c * 3, 4); o[0] = .2 + .28 * m; o[1] = .15 + .2 * m; o[2] = .34 + .34 * m; } });
    const sx = x + r * .72, sy = y + r * .7; glow(ctx, sx, sy, r * .8, '255,250,240', .95);      // the diamond ring of the eclipse
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,250,235,.8)'; ctx.lineWidth = .7 * S; ctx.beginPath(); ctx.moveTo(sx - r * .9, sy); ctx.lineTo(sx + r * .9, sy); ctx.moveTo(sx, sy - r * .6); ctx.lineTo(sx, sy + r * .6); ctx.stroke(); ctx.restore();
  } else {
    glow(ctx, x, y, r * 1.9, '236,160,84', .34);
    sphere(ctx, x, y, r, { ...base, rot: 3.1, alb(a, b, c, o) { const f = .7 + .55 * fbm3(a * 4, b * 4, c * 4, 4); o[0] = .64 * f; o[1] = .54 * f; o[2] = .44 * f; }, bump: (a, b, c) => craters(a, b, c, 5) * .8 + fbm3(a * 9, b * 9, c * 9, 3) * .03, bumpK: 1.5 });
  }
}
const SZ = { su: 19, mo: 15.5, ju: 15.5, sa: 12.5, ve: 12.5, ma: 12, me: 10.5, ra: 11.5, ke: 10.5 };

// ================================================================ the gold: parts of the height drawing
function ring2(x, cx, cy, r, w, v) { x.strokeStyle = grey(v); x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); }
function band(x, cx, cy, r1, r2, v) { x.fillStyle = grey(v); x.beginPath(); x.arc(cx, cy, r1, 0, TAU); x.arc(cx, cy, r2, 0, TAU, true); x.fill(); }
function socket() { } // the grahas sit bare on the gold: no bezel
function spoke(x, a, b, w, v) { x.strokeStyle = grey(v); x.lineWidth = w; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
// the outer works common to every seal: reeded edge, rim, beads, then whichever scales are asked for. Returns the inner radius.
function works(x, cx, cy, R, pt, { rashi = true } = {}) {
  const u = S; x.fillStyle = grey(.34); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill();
  band(x, cx, cy, R, R - 9 * u, .8); x.lineCap = 'butt';
  for (let i = 0; i < 240; i++) { const a = i * TAU / 240; spoke(x, [cx + (R - 8.6 * u) * Math.cos(a), cy + (R - 8.6 * u) * Math.sin(a)], [cx + R * Math.cos(a), cy + R * Math.sin(a)], TAU * R / 240 * .42, .3); }
  ring2(x, cx, cy, R - 12.5 * u, 7 * u, 1);
  for (let i = 0; i < 120; i++) { const a = i * TAU / 120; dome(x, cx + (R - 22.5 * u) * Math.cos(a), cy + (R - 22.5 * u) * Math.sin(a), 2.8 * u, .96, .34); }
  ring2(x, cx, cy, R - 29 * u, 2 * u, .95);
  let r = R - 30 * u;
  if (rashi) {
    band(x, cx, cy, r, r - 48 * u, .5);
    for (let s = 0; s < 12; s++) spoke(x, pt(s * 30, r), pt(s * 30, r - 48 * u), 2 * u, .97);
    x.fillStyle = grey(1); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `500 ${22 * u}px ${F.hi}`;
    for (let s = 0; s < 12; s++) { const [tx, ty] = pt(s * 30 + 15, r - 24 * u), a = Math.atan2(ty - cy, tx - cx); x.save(); x.translate(tx, ty); x.rotate(a + Math.PI / 2); x.fillText(RASHI_HI[s], 0, u); x.restore(); }
    x.textBaseline = 'alphabetic'; r -= 48 * u; ring2(x, cx, cy, r, 2.6 * u, .98);
  }
  band(x, cx, cy, r - 1.4 * u, r - 14 * u, .28);                                   // degrees
  for (let d = 0; d < 360; d += 5) spoke(x, pt(d, r - 1.4 * u), pt(d, r - (d % 30 === 0 ? 13.5 : d % 10 === 0 ? 9.5 : 6.5) * u), (d % 30 === 0 ? 1.7 : 1.1) * u, .92);
  r -= 14 * u; ring2(x, cx, cy, r, 1.6 * u, .9);
  band(x, cx, cy, r - 1 * u, r - 14 * u, .46);                                     // the 27 nakshatras
  for (let i = 0; i < 27; i++) { spoke(x, pt(i * 40 / 3, r - 1 * u), pt(i * 40 / 3, r - 14 * u), 1.4 * u, .95); const [dx, dy] = pt(i * 40 / 3 + 20 / 3, r - 7.4 * u); dome(x, dx, dy, 2.3 * u, 1, .46); }
  r -= 14 * u; ring2(x, cx, cy, r, 2.8 * u, 1);
  return r - 1.6 * u;
}
function slab(ctx, cx, cy, R, hole) { // the thickness of the piece and its shadow on the cloth
  const path = (dx, dy) => { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, R, 0, TAU); if (hole) ctx.arc(cx + dx, cy + dy, hole, 0, TAU, true); };
  ctx.save(); ctx.filter = `blur(${24 * S}px)`; ctx.fillStyle = 'rgba(28,0,3,.62)'; path(12 * S, 19 * S); ctx.fill('evenodd'); ctx.restore();
  ctx.save(); ctx.filter = `blur(${5 * S}px)`; ctx.fillStyle = 'rgba(24,0,2,.6)'; path(5 * S, 8 * S); ctx.fill('evenodd'); ctx.restore();
  const g = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R); g.addColorStop(0, '#a37a22'); g.addColorStop(.5, '#6e4c10'); g.addColorStop(1, '#342104');
  ctx.save(); ctx.fillStyle = g; path(3.2 * S, 5.4 * S); ctx.fill('evenodd'); ctx.restore();
}
function debossRings(ctx, cx, cy, R) { const bc = mk(), bx = bc.getContext('2d'); bx.strokeStyle = '#fff'; bx.lineWidth = 1.6 * S; for (let r = R + 40 * S, i = 0; r < H; r += (56 + i * 10) * S, i++) { bx.beginPath(); bx.arc(cx, cy, r, 0, TAU); bx.stroke(); } relief(ctx, bc, { mode: 'blind', depth: 3, bevel: 1.2 * S }); }
const sunburst = (x, cx, cy, r, n, a, b) => { for (let i = 0; i < n; i++) { const t = i * TAU / n, w = TAU / n * .5; x.fillStyle = grey(i % 2 ? a : b); x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r, t - w, t + w); x.closePath(); x.fill(); } };

// =================================================================================================================
// I · BHACHAKRA — the sky of the birth minute as a struck gold seal; the nine grahas set into it like stones
// =================================================================================================================
function sealA(ctx) {
  cloth(ctx, [178, 22, 28], { glow: [.5, .4, .72], lo: .6, hi: .5 });
  const cx = 397 * S, cy = 466 * S, R = 262 * S, pt = (lon, r) => { const a = (180 + lon - CHART.asc) * D2R; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
  debossRings(ctx, cx, cy, R); slab(ctx, cx, cy, R);
  const hc = mk(), x = hc.getContext('2d'), inner = works(x, cx, cy, R, pt);
  sunburst(x, cx, cy, inner, 240, .39, .345);
  // each graha takes the outermost circle where it has room; conjunctions step inward
  const placed = [], levels = [inner - 32 * S, inner - 70 * S, inner - 106 * S];
  Object.entries(CHART.grahas).sort((a, b) => a[1] - b[1]).forEach(([k, lon]) => {
    const r = SZ[k] * S, reach = (k === 'sa' ? r * 1.75 : r) + 5 * S;
    done: for (const off of [0, 4, -4, 8, -8, 12, -12, 16]) for (const lv of levels) { const [gx, gy] = pt(lon + off, lv); if (placed.every(p => Math.hypot(p.x - gx, p.y - gy) > p.reach + reach)) { placed.push({ k, lon, x: gx, y: gy, r, reach }); break done; } }
  });
  spoke(x, pt(CHART.asc, 15 * S), pt(CHART.asc, inner + 30 * S), 3 * S, 1);                          // the lagna, to the eastern edge
  spoke(x, pt(CHART.asc + 180, 15 * S), pt(CHART.asc + 180, inner), 1.2 * S, .7);
  for (const p of placed) { spoke(x, pt(p.lon, inner), [p.x, p.y], 1.3 * S, .8); }
  for (const p of placed) socket(x, p.x, p.y, p.r);
  ring2(x, cx, cy, 15 * S, 2 * S, .95); dome(x, cx, cy, 9.5 * S, 1, .36);
  relief(ctx, hc, { depth: 9, bevel: .95 * S, shadow: null, ray: { cx, cy, r0: 0, r1: inner, amp: .2, a: -.95, ring: .025, rf: .95 } });
  for (const p of placed) graha(ctx, p.k, p.x, p.y, p.r);
  words(ctx, 98, 868, 934);
}

// =================================================================================================================
// II · KUNDALI — the janma kundali itself cast into the seal: twelve houses in gold, each graha in its own house
// =================================================================================================================
function sealB(ctx) {
  cloth(ctx, [158, 17, 25], { glow: [.5, .4, .7], lo: .6, hi: .52 });
  const cx = 397 * S, cy = 466 * S, R = 262 * S, pt = (lon, r) => { const a = (180 + lon - CHART.asc) * D2R; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
  debossRings(ctx, cx, cy, R); slab(ctx, cx, cy, R);
  const hc = mk(), x = hc.getContext('2d'), inner = works(x, cx, cy, R, pt, { rashi: false });
  sunburst(x, cx, cy, inner, 180, .4, .34);
  const h = inner / Math.SQRT2 - 5 * S, X0 = cx - h, Y0 = cy - h, Sd = 2 * h, p = (a, b) => [X0 + a * Sd, Y0 + b * Sd];
  x.fillStyle = grey(.44); x.fillRect(X0, Y0, Sd, Sd);
  // alternate houses sit a little lower, so the twelve read as facets
  const poly = (pts, v) => { x.fillStyle = grey(v); x.beginPath(); pts.forEach((q, i) => i ? x.lineTo(...p(...q)) : x.moveTo(...p(...q))); x.closePath(); x.fill(); };
  [[[.5, 0], [.75, .25], [.5, .5], [.25, .25]], [[0, .5], [.25, .25], [.5, .5], [.25, .75]], [[.5, 1], [.25, .75], [.5, .5], [.75, .75]], [[1, .5], [.75, .75], [.5, .5], [.75, .25]]].forEach(q => poly(q, .52));
  x.lineJoin = 'miter'; x.strokeStyle = grey(1); x.lineWidth = 4 * S; x.strokeRect(X0, Y0, Sd, Sd);
  [[p(0, 0), p(1, 1)], [p(1, 0), p(0, 1)], [p(.5, 0), p(1, .5)], [p(1, .5), p(.5, 1)], [p(.5, 1), p(0, .5)], [p(0, .5), p(.5, 0)]].forEach(([a, b]) => spoke(x, a, b, 3 * S, 1));
  [p(0, 0), p(1, 0), p(1, 1), p(0, 1)].forEach(([a, b]) => dome(x, a, b, 6 * S, 1, .5));
  const at = { 1: [.5, .235], 2: [.25, .088], 3: [.088, .25], 4: [.235, .5], 5: [.088, .75], 6: [.25, .912], 7: [.5, .765], 8: [.75, .912], 9: [.912, .75], 10: [.765, .5], 11: [.912, .25], 12: [.75, .088] };
  const num = { 1: [.5, .415], 2: [.25, .185], 3: [.185, .25], 4: [.415, .5], 5: [.185, .75], 6: [.25, .815], 7: [.5, .585], 8: [.75, .815], 9: [.815, .75], 10: [.585, .5], 11: [.815, .25], 12: [.75, .185] };
  const lagna = Math.floor(CHART.asc / 30), inHouse = {}; Object.entries(CHART.grahas).sort((a, b) => a[1] - b[1]).forEach(([k, lon]) => (inHouse[((Math.floor(lon / 30) - lagna + 12) % 12) + 1] ||= []).push(k));
  x.fillStyle = grey(1); x.textAlign = 'center'; x.font = `500 ${15 * S}px ${F.cap}`;
  for (let i = 1; i <= 12; i++) { const [nx, ny] = p(...num[i]); x.fillText(String(((lagna + i - 1) % 12) + 1), nx, ny + 5.5 * S); }
  if (!(inHouse[1] || []).length) { x.font = `500 ${27 * S}px ${F.hi}`; const [lx, ly] = p(.5, .24); x.fillText('लग्न', lx, ly + 6 * S); }
  const placed = [];
  for (let i = 1; i <= 12; i++) {
    const list = inHouse[i] || [], n = list.length; if (!n) continue;
    const corner = ![1, 4, 7, 10].includes(i), vert = [3, 5, 9, 11].includes(i), sc = (n === 1 ? .86 : n === 2 ? .7 : .6) * (corner ? .88 : 1), [bx, by] = p(...at[i]);
    const rs = list.map(k => SZ[k] * S * sc), step = Math.max(...rs) * 2 + 9 * S;
    list.forEach((k, j) => {
      let ox = 0, oy = 0;
      if (n === 2) ox = (j - .5) * step; else if (n === 3 && !corner) { ox = (j - 1) * step * .62; oy = (j === 1 ? -1 : 1) * step * .3; } else if (n >= 3) ox = (j - (n - 1) / 2) * step * .95;
      if (vert) [ox, oy] = [oy, ox];
      placed.push({ k, x: bx + ox, y: by + oy, r: rs[j] });
    });
  }
  for (const q of placed) socket(x, q.x, q.y, q.r);
  relief(ctx, hc, { depth: 9, bevel: .95 * S, shadow: null, ray: { cx, cy, r0: 0, r1: inner, amp: .16, a: -.95, ring: .02, rf: .95 } });
  for (const q of placed) graha(ctx, q.k, q.x, q.y, q.r);
  words(ctx, 98, 868, 934);
}

// =================================================================================================================
// III · YANTRA — the seal opened into an instrument: a pierced ring of signs, and each graha riding its own gold circle
// =================================================================================================================
function sealC(ctx) {
  cloth(ctx, [170, 19, 27], { glow: [.5, .4, .66], lo: .58, hi: .6 });
  const cx = 397 * S, cy = 466 * S, R = 262 * S, pt = (lon, r) => { const a = (180 + lon - CHART.asc) * D2R; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
  debossRings(ctx, cx, cy, R);
  const hc = mk(), x = hc.getContext('2d'), inner = works(x, cx, cy, R, pt);
  slab(ctx, cx, cy, R, inner);
  x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(cx, cy, inner, 0, TAU); x.fill(); x.restore();
  const inside = new URLSearchParams(location.search).get('i') || '1';
  const blind = draw => { const bc = mk(), bx = bc.getContext('2d'); bx.strokeStyle = '#fff'; bx.fillStyle = '#fff'; draw(bx); relief(ctx, bc, { mode: 'blind', depth: 3, bevel: 1.1 * S }); };
  spoke(x, pt(CHART.asc, inner + 31 * S), pt(CHART.asc, inner + 2 * S), 3.2 * S, 1);                    // the lagna, marked on the band
  let ray = null; const lights = [];
  if (inside === '1') {
    // TARA: the nine grahas as nine points of gold, joined by one thread. A constellation that was drawn once.
    blind(bx => { bx.lineWidth = 1.2 * S; for (const q of [.34, .6, .86]) { bx.beginPath(); bx.arc(cx, cy, inner * q, 0, TAU); bx.stroke(); } });
    const RR = { mo: .32, me: .42, ve: .52, su: .62, ma: .7, ju: .8, sa: .86, ra: .78, ke: .9 };
    const P = Object.entries(CHART.grahas).sort((a, b) => a[1] - b[1]).map(([k, lon]) => { const [px, py] = pt(lon, inner * RR[k]); return { k, x: px, y: py, r: SZ[k] * .36 * S }; });
    x.strokeStyle = grey(.8); x.lineWidth = 1.2 * S; x.lineJoin = 'round'; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)); x.stroke();
    for (const p of P) { dome(x, p.x, p.y, p.r, 1, .4); lights.push([p.x, p.y, p.r * 3.4, .32]); }
  } else if (inside === '2') {
    // BINDU: one point of light, and everything a life becomes spreading from it.
    const b = new URLSearchParams(location.search).get('b') || '1';
    // a faceted gold ray from the centre: two planes meeting on a ridge, tapering to a needle
    const kite = (lon, r1, w, v = 1) => { const [tx, ty] = pt(lon, r1), l = Math.hypot(tx - cx, ty - cy), px = -(ty - cy) / l * w, py = (tx - cx) / l * w, g = x.createLinearGradient(cx + px, cy + py, cx - px, cy - py); g.addColorStop(0, grey(.3 * v)); g.addColorStop(.5, grey(v)); g.addColorStop(1, grey(.3 * v)); x.fillStyle = g; x.beginPath(); x.moveTo(cx + px, cy + py); x.lineTo(tx, ty); x.lineTo(cx - px, cy - py); x.closePath(); x.fill(); };
    const fineRays = (r0, r1, n) => blind(bx => { bx.lineWidth = 1.1 * S; for (let i = 0; i < n; i++) { const a = i * TAU / n; bx.beginPath(); bx.moveTo(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)); bx.lineTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)); bx.stroke(); } });
    const pool = () => { glow(ctx, cx, cy, inner * 1.05, '255,150,70', .34); glow(ctx, cx, cy, inner * .45, '255,214,150', .3); };       // the bindu lights the cloth
    const jewel = r => { ring2(x, cx, cy, r + 6 * S, 1.6 * S, .95); ring2(x, cx, cy, r + 2.2 * S, 2.4 * S, .55); dome(x, cx, cy, r, 1, .45); lights.push([cx, cy, r * 5, .5], [cx - r * .3, cy - r * .36, r * .9, .7]); };
    if (b === '1') {
      // SPANDA, the first tremor: gold ripples widening and thinning as they leave the point; one ray keeps the direction of the lagna
      fineRays(30 * S, inner - 6 * S, 96); pool();
      for (let r = 34 * S, i = 0; r < inner - 8 * S; r *= 1.27, i++) ring2(x, cx, cy, r, Math.max(.9, 3 - i * .36) * S, 1 - i * .035);
      kite(CHART.asc, inner + 2 * S, 5.5 * S); jewel(15 * S);
    } else if (b === '2') {
      // KIRANA, nine rays: from the one point a ray leaves for each graha, at its true degree. No two people are given the same star.
      blind(bx => { bx.lineWidth = 1.3 * S; for (let r = 40 * S; r < inner - 5 * S; r *= 1.3) { bx.beginPath(); bx.arc(cx, cy, r, 0, TAU); bx.stroke(); } }); pool();
      Object.entries(CHART.grahas).sort((p, q) => SZ[p[0]] - SZ[q[0]]).forEach(([k, lon]) => kite(lon, inner + 1 * S, SZ[k] * .42 * S));
      jewel(13 * S);
    } else if (b === '4') {
      // SRI: the bindu inside a few interlocking triangles, held by one ring of eight plain petals. A hint of the Sri Yantra, nothing more.
      pool();
      const P = (r, deg) => [cx + r * Math.cos(deg * D2R), cy + r * Math.sin(deg * D2R)];
      const pm = new URLSearchParams(location.search).get('p') || 'solid', K = pm === 'none' ? 1.5 : pm === 'line' ? .84 : 1;   // petals: solid, line (outlines only) or none (the yantra alone, larger)
      if (pm === 'line') {
        // as on the Sri Yantra: pointed petals standing between circles, each sharing its foot with its neighbour, so no line crosses another
        const row = (n, ra, rb, off) => { x.strokeStyle = grey(1); x.lineWidth = 1.6 * S; x.lineJoin = 'round'; for (let i = 0; i < n; i++) { const c = off + i * 360 / n, h = 180 / n, q = (dl, t) => P(inner * (ra + (rb - ra) * t), c + dl * h); x.beginPath(); x.moveTo(...q(-1, 0)); x.bezierCurveTo(...q(-1, .5), ...q(-.5, .74), ...q(0, 1)); x.bezierCurveTo(...q(.5, .74), ...q(1, .5), ...q(1, 0)); x.stroke(); } };
        row(8, .42, .6, -90);   // one row of eight, left open, with plain cloth between it and the ring
      } else if (pm !== 'none') for (let i = 0; i < 8; i++) {
        const c = -90 + i * 45, q = (dl, t) => P(inner * (.5 + .31 * t), c + dl * 20), g = x.createLinearGradient(...q(-1.1, .45), ...q(1.1, .45));
        g.addColorStop(0, grey(.34)); g.addColorStop(.497, grey(.86)); g.addColorStop(.503, grey(.6)); g.addColorStop(1, grey(.3));
        x.beginPath(); x.moveTo(...q(-1, 0)); x.bezierCurveTo(...q(-1.3, .5), ...q(-.6, .86), ...q(0, 1)); x.bezierCurveTo(...q(.6, .86), ...q(1.3, .5), ...q(1, 0)); x.closePath();
        if (pm === 'solid') { x.fillStyle = g; x.fill(); } x.strokeStyle = grey(1); x.lineWidth = (pm === 'solid' ? 1.5 : 1.8) * S; x.lineJoin = 'miter'; x.miterLimit = 8; x.stroke();
      }
      const Rt = inner * .43 * K; ring2(x, cx, cy, inner * .5 * K, (pm === 'line' ? 1.8 : 3) * S, 1); ring2(x, cx, cy, Rt + 4 * S, 1 * S, .8);
      const tri = (ya, yb, w) => { const hw = (w ?? Math.sqrt(1 - yb * yb)) * Rt; x.beginPath(); x.moveTo(cx, cy + ya * Rt); x.lineTo(cx + hw, cy + yb * Rt); x.lineTo(cx - hw, cy + yb * Rt); x.closePath(); x.stroke(); };
      x.strokeStyle = grey(1); x.lineWidth = 1.7 * S; x.lineJoin = 'miter'; x.miterLimit = 10;
      tri(-1, .5); tri(1, -.5); tri(-.6, .74); tri(.6, -.74); tri(.3, -.2, .3);            // up, down, up, down, and the innermost pointing down
      dome(x, cx, cy, 4.6 * S, 1, .5); lights.push([cx, cy, 30 * S, .55]);
    } else {
      // PADMA, the lotus of the birth. Every part of it is the chart:
      //   27 outer petals  the nakshatras, lying under the ring's own 27 divisions; the birth star is the one polished bright
      //   12 great petals  the rashis, each under its own name on the ring; a petal carries one gold seed for every graha that stood in it
      //   one ray          the lagna, at its true degree
      //   9 seeds          the navagraha, in the heart: eight around the one
      fineRays(inner * .86, inner - 6 * S, 120); pool();
      const petal = (lon, half, ra, rb, v, veins) => {
        const q = (dl, t) => pt(lon + dl * half, ra + (rb - ra) * t), B1 = q(-1, 0), B2 = q(1, 0), T = q(0, 1), g = x.createLinearGradient(...q(-1.15, .45), ...q(1.15, .45));
        g.addColorStop(0, grey(.3 * v)); g.addColorStop(.497, grey(.86 * v)); g.addColorStop(.503, grey(.62 * v)); g.addColorStop(1, grey(.26 * v));   // two planes meeting on the midrib
        x.beginPath(); x.moveTo(...B1); x.bezierCurveTo(...q(-1.55, .46), ...q(-.7, .86), ...T); x.bezierCurveTo(...q(.7, .86), ...q(1.55, .46), ...B2); x.closePath();
        x.fillStyle = g; x.fill(); x.strokeStyle = grey(1); x.lineWidth = 1.5 * S; x.lineJoin = 'miter'; x.miterLimit = 8; x.stroke();
        if (veins) { x.save(); x.clip(); x.strokeStyle = grey(.22 * v); x.lineWidth = .9 * S; const w = (dl, t) => q(dl * .56, .13 + t * .72); x.lineWidth = 1.5 * S; x.beginPath(); x.moveTo(...w(-1, 0)); x.bezierCurveTo(...w(-1.55, .46), ...w(-.7, .86), ...w(0, 1)); x.bezierCurveTo(...w(.7, .86), ...w(1.55, .46), ...w(1, 0)); x.stroke(); x.restore(); spoke(x, q(0, .86), q(0, .985), 1.2 * S, 1); }
      };
      kite(CHART.asc, inner + 2 * S, 3.4 * S);
      ring2(x, cx, cy, inner * .835, 1.2 * S, .85);
      const star = Math.floor(CHART.grahas.mo / (40 / 3));
      for (let i = 0; i < 27; i++) { const lon = (i + .5) * 40 / 3, on = i === star; petal(lon, 40 / 6 * .92, inner * .6, inner * (on ? .835 : .8), on ? 1 : .5, false); if (on) dome(x, ...pt(lon, inner * .745), 2.6 * S, 1, .6); if (on) lights.push([...pt(lon, inner * .74), 16 * S, .5]); }
      const sign = {}; Object.entries(CHART.grahas).forEach(([k, lon]) => (sign[Math.floor(lon / 30)] ||= []).push(k));
      for (let sg = 0; sg < 12; sg++) petal(sg * 30 + 15, 15 * .98, inner * .15, inner * .665, 1, true);
      for (const [sg, list] of Object.entries(sign)) { list.sort((p, q) => SZ[q] - SZ[p]); list.forEach((k, j) => { const [bx, by] = pt(sg * 30 + 15, inner * (.56 - j * .105)), br = SZ[k] * .2 * S + 2 * S; x.fillStyle = grey(.16); x.beginPath(); x.arc(bx, by, br + 1.8 * S, 0, TAU); x.fill(); dome(x, bx, by, br, 1, .5); lights.push([bx - br * .3, by - br * .35, br * 1.1, .5]); }); }
      x.fillStyle = grey(.36); x.beginPath(); x.arc(cx, cy, inner * .17, 0, TAU); x.fill(); ring2(x, cx, cy, inner * .17, 2 * S, 1); ring2(x, cx, cy, inner * .135, .9 * S, .75);
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; dome(x, cx + inner * .098 * Math.cos(a), cy + inner * .098 * Math.sin(a), 2.7 * S, 1, .36); }
      dome(x, cx, cy, 7.5 * S, 1, .4); lights.push([cx, cy, 34 * S, .45], [cx - 2.4 * S, cy - 2.8 * S, 7 * S, .7]);
    }
  } else {
    // CHANDRA: the Moon of the birth night in polished gold; its lit part is gold, its dark part only pressed into the cloth.
    const Rm = inner * .62, e = ((CHART.grahas.mo - CHART.grahas.su) % 360 + 360) % 360 * D2R, f = (1 - Math.cos(e)) / 2, left = e > Math.PI, bulgeRight = left === (f > .5);
    blind(bx => { bx.beginPath(); bx.arc(cx, cy, Rm, 0, TAU); bx.fill(); });
    ring2(x, cx, cy, Rm, 1.1 * S, .8);
    x.beginPath(); x.arc(cx, cy, Rm, -Math.PI / 2, Math.PI / 2, left); x.ellipse(cx, cy, Rm * Math.abs(Math.cos(e)), Rm, 0, Math.PI / 2, -Math.PI / 2, bulgeRight); x.closePath();
    x.fillStyle = grey(.46); x.fill(); x.strokeStyle = grey(1); x.lineWidth = 2.6 * S; x.lineJoin = 'round'; x.stroke();
    ray = { cx, cy, r0: 0, r1: Rm - 3 * S, amp: .2, a: -.95, ring: .022, rf: .95 };
  }
  // shadow of the open work on the cloth, then the gold
  { const sc = mk(), sx = sc.getContext('2d'); sx.save(); sx.beginPath(); sx.arc(cx, cy, inner + 6 * S, 0, TAU); sx.clip(); sx.filter = `blur(${4 * S}px)`; sx.drawImage(hc, 5 * S, 8 * S); sx.restore(); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = 'rgba(26,0,2,.6)'; sx.fillRect(0, 0, W, H); ctx.drawImage(sc, 0, 0); }
  relief(ctx, hc, { depth: 9, bevel: .95 * S, shadow: null, ray });
  for (const [lx, ly, lr, la] of lights) glow(ctx, lx, ly, lr, '255,226,160', la);
  words(ctx, 98, 868, 934);
}

// ---------------------------------------------------------------- run
const which = new URLSearchParams(location.search).get('c') || '3';
(async () => {
  const txt = 'जन्म कुण्डली लग्न' + RASHI_HI.join('') + CHART.name;
  await Promise.all([document.fonts.load(`400 40px ${F.name}`, CHART.name), document.fonts.load(`500 12px ${F.cap}`, 'ABCṆḌĪ·0123456789'), document.fonts.load(`400 20px ${F.hi}`, txt), document.fonts.load(`500 20px ${F.hi}`, txt)]);
  try { const im = new Image(); im.src = '../assets/img/jp-mark.png'; await im.decode(); MARK = im; } catch { }
  const cv = document.getElementById('c'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d', { willReadFrequently: true });
  ({ 1: sealA, 2: sealB, 3: sealC })[which](ctx);
  document.title = 'done'; document.body.dataset.done = '1';
})();
