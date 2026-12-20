/* Burning words. Each fear (".burn__fear") is drawn into a canvas over the truth beneath it (".burn__truth").
   Touch it and it catches where you touched: a ragged front of ember, shaped by noise, eats through the words,
   charring just ahead of itself and throwing sparks, until only the truth is left. Ember orange only here,
   where something burns. */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;

function noiseField(W, H, scale, seed) {
  // two octaves of value noise, 0..1
  const out = new Float32Array(W * H);
  const grid = (gw, gh, s) => { const a = new Float32Array((gw + 2) * (gh + 2)); let x = s; for (let i = 0; i < a.length; i++) { x = (x * 1664525 + 1013904223) >>> 0; a[i] = x / 4294967296; } return a; };
  for (const [sc, wt, sd] of [[scale, .65, seed], [scale / 2.3, .35, seed + 7]]) {
    const gw = Math.ceil(W / sc) + 1, gh = Math.ceil(H / sc) + 1, g = grid(gw, gh, sd);
    for (let y = 0; y < H; y++) {
      const fy = y / sc, iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < W; x++) {
        const fx = x / sc, ix = fx | 0, tx = fx - ix, sx = tx * tx * (3 - 2 * tx), k = iy * (gw + 2) + ix;
        const a = g[k], b = g[k + 1], c = g[k + gw + 2], d = g[k + gw + 3];
        out[y * W + x] += wt * (a + (b - a) * sx + (c - a + (a - b + d - c) * sx) * sy);
      }
    }
  }
  return out;
}

function wrapLines(g, text, maxW) {
  const words = text.split(/\s+/), lines = [];
  let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  return lines;
}

function setup(card) {
  const fear = card.querySelector('.burn__fear');
  if (!fear) return;
  const hint = card.querySelector('.burn__hint');
  if (hint) hint.textContent = coarse ? 'Touch to burn' : 'Click to burn';
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  card.appendChild(cv);
  const g = cv.getContext('2d', { willReadFrequently: true });
  let W = 0, H = 0, dpr = 1, base = null, field = null, state = 'idle', raf = 0;

  function paint() {
    const r = card.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    W = Math.max(1, Math.round(r.width * dpr)); H = Math.max(1, Math.round(r.height * dpr));
    cv.width = W; cv.height = H;
    const cs = getComputedStyle(fear);
    g.fillStyle = cs.backgroundColor; g.fillRect(0, 0, W, H);
    // a few grains of ash in the dark, so it reads as something that can burn
    for (let i = 0; i < W * H / 900; i++) { g.fillStyle = `rgba(200,190,175,${Math.random() * .05})`; g.fillRect(Math.random() * W, Math.random() * H, dpr, dpr); }
    const fs = parseFloat(cs.fontSize) * dpr, lh = (parseFloat(cs.lineHeight) || fs / dpr * 1.35) * dpr;
    g.font = `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    g.textBaseline = 'middle'; g.fillStyle = cs.color;
    const pl = parseFloat(cs.paddingLeft) * dpr, pr = parseFloat(cs.paddingRight) * dpr;
    const lines = wrapLines(g, fear.textContent.trim(), W - pl - pr);
    const y0 = H / 2 - (lines.length - 1) * lh / 2;
    lines.forEach((l, i) => g.fillText(l, pl, y0 + i * lh));
    // the little mark of what it is: a cross of ash where the truth's glyph will be
    g.strokeStyle = 'rgba(200,190,175,.28)'; g.lineWidth = dpr;
    const cx = (parseFloat(getComputedStyle(card.querySelector('.burn__truth'), '::before').left) || 20) * dpr + 14 * dpr, cy = 34 * dpr;
    g.beginPath(); g.arc(cx, cy, 14 * dpr, 0, Math.PI * 2); g.stroke();
    base = g.getImageData(0, 0, W, H);
    card.classList.add('is-drawn');
  }

  function burn(ox, oy) {
    if (state !== 'idle') return;
    state = 'burning'; card.classList.add('is-burning');
    if (reduce) { done(); return; }
    // how soon each pixel catches: its distance from the touch, roughened by noise
    const n = noiseField(W, H, 26 * dpr, (Math.random() * 1e9) | 0);
    field = new Float32Array(W * H);
    let maxV = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, d = Math.hypot((x - ox) / W, (y - oy) / W * 1.15);
      const v = d + n[i] * .22; field[i] = v; if (v > maxV) maxV = v;
    }
    const out = g.createImageData(W, H), o = out.data, b = base.data, EDGE = .05, CHAR = .045, DUR = 1500;
    const sparks = [];
    const t0 = performance.now();
    const step = now => {
      const t = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - t, 1.6), front = e * (maxV + EDGE + .02);
      for (let i = 0, j = 0; i < field.length; i++, j += 4) {
        const v = field[i];
        if (v < front - EDGE) { o[j + 3] = 0; continue; }
        if (v < front) {
          const k = (front - v) / EDGE; // 0 at the front, 1 where it has burnt out
          const r = 255, gg = 236 - 180 * k, bl = 170 - 160 * Math.min(1, k * 1.6);
          o[j] = r; o[j + 1] = gg < 40 ? 40 : gg; o[j + 2] = bl < 10 ? 10 : bl; o[j + 3] = 255 * (1 - k * k);
          continue;
        }
        if (v < front + CHAR) {
          const k = 1 - (v - front) / CHAR;
          o[j] = b[j] + (52 - b[j]) * k * .85; o[j + 1] = b[j + 1] + (24 - b[j + 1]) * k * .85; o[j + 2] = b[j + 2] + (12 - b[j + 2]) * k * .85; o[j + 3] = 255;
          continue;
        }
        o[j] = b[j]; o[j + 1] = b[j + 1]; o[j + 2] = b[j + 2]; o[j + 3] = 255;
      }
      g.putImageData(out, 0, 0);
      // sparks thrown up from the front
      if (t < .92) for (let s = 0; s < 4; s++) {
        const a = Math.random() * Math.PI * 2, rr = Math.max(0, front - .1) * W;
        const x = ox + Math.cos(a) * rr, y = oy + Math.sin(a) * rr / 1.15;
        if (x > 0 && x < W && y > 0 && y < H) sparks.push({ x, y, vx: (Math.random() - .5) * 40 * dpr, vy: -(30 + Math.random() * 70) * dpr, life: 1, r: (.7 + Math.random()) * dpr });
      }
      g.globalCompositeOperation = 'lighter';
      for (const p of sparks) {
        p.life -= .028; p.x += p.vx / 60; p.y += p.vy / 60; p.vy -= 1.2 * dpr;
        if (p.life <= 0) continue;
        g.fillStyle = `rgba(255,${160 + 80 * p.life | 0},${70 * p.life | 0},${p.life})`;
        g.beginPath(); g.arc(p.x, p.y, p.r * (1 + p.life), 0, Math.PI * 2); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
      if (t < 1 || sparks.some(p => p.life > 0)) raf = requestAnimationFrame(step);
      else done();
    };
    raf = requestAnimationFrame(step);
  }
  function done() {
    state = 'burnt'; cancelAnimationFrame(raf);
    card.classList.remove('is-burning'); card.classList.add('is-burnt');
    cv.remove(); card.setAttribute('aria-pressed', 'true');
    card.dispatchEvent(new CustomEvent('burnt', { bubbles: true }));
  }

  card.addEventListener('pointerdown', e => {
    if (state !== 'idle') return;
    const r = card.getBoundingClientRect();
    burn((e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr);
  });
  card.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && state === 'idle') { e.preventDefault(); burn(W * .15, H / 2); } });
  let rw = innerWidth;
  addEventListener('resize', () => { if (state === 'idle' && Math.abs(innerWidth - rw) > 2) { rw = innerWidth; paint(); } });
  paint();
}

export function initBurns(scope = document) {
  const cards = [...scope.querySelectorAll('.burn')];
  if (!cards.length) return;
  const ready = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.race([ready, new Promise(r => setTimeout(r, 2500))]).then(() => cards.forEach(setup));
}
