/* The flame: the tapas fire, ported without React for this site. One fragment shader draws five tongues of flame
   eroded by rising noise and coloured by a heat ramp from deep red to white, with the warm light it throws round
   itself and a little smoke above; a 2D layer on top carries the sparks. It is drawn in a small box that the page
   moves to wherever the wick is (place), so the shader never covers the whole screen. Every number that moves
   eases or rides a spring, so nothing snaps. */

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uS;
uniform float uT;
uniform vec3 uK;   // base x, base y, unit (css px)
uniform vec4 uF;   // height, embers, flare, smoke
uniform vec3 uL;   // flicker, lean, glow
uniform float uSeed;
uniform float uW;  // width: 1 a campfire, lower a single lamp flame
uniform vec4 uQ;   // wind, calm, purity, clarity
uniform float uB;  // the bed under the flame: 1 a campfire's embers, small a wick

float hash(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y);
}
const mat2 ROT = mat2(1.6, 1.2, -1.2, 1.6);
float fbm(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = ROT * p + vec2(17.1, 9.2); a *= .5; }
  return v;
}
float fbm3(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 3; i++) { v += a * noise(p); p = ROT * p + vec2(5.3, 11.7); a *= .5; }
  return v;
}
vec3 ramp(float h) {
  vec3 c = vec3(.0);
  c = mix(c, vec3(.42, .035, .0), smoothstep(.0, .16, h));
  c = mix(c, vec3(.92, .2, .015), smoothstep(.12, .38, h));
  c = mix(c, vec3(1., .52, .09), smoothstep(.34, .6, h));
  c = mix(c, vec3(1., .82, .42), smoothstep(.56, .82, h));
  c = mix(c, vec3(1., .97, .86), smoothstep(.8, 1., h));
  return c;
}
float tongue(vec2 p, float cx, float h, float w) {
  float y = p.y / h;
  float lean = cx * (1. - .55 * clamp(y, 0., 1.));
  float hw = w * pow(clamp(1. - y, 0., 1.), .7) * (.66 + .34 * smoothstep(-.06, .3, y)) * smoothstep(-.18, .04, y);
  float d = abs(p.x - lean) / max(hw, .001);
  return (1. - smoothstep(.15, 1., d)) * clamp(1. - y, 0., 1.);
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uS;
  float t = uT + uSeed * 37.;
  vec3 col = vec3(0.);
  float L = uF.x, E = uF.y, FL = uF.z, SM = uF.w;
  float flick = uL.x, lean = uL.y, glow = uL.z;
  float wind = uQ.x, calm = uQ.y, pur = uQ.z, clar = uQ.w;
  float wild = 1. - .78 * calm;
  vec2 q = vec2((px.x - uK.x) / uW, uK.y - px.y) / uK.z;

  // the light the flame throws round itself
  float lightAmt = (min(L, 1.4) * .85 + E * .3 + FL * .6) * flick * glow;
  vec2 ql = vec2(q.x * uW, q.y);
  vec2 lc = (ql - vec2(lean * .4, 1.1 * max(L, .25))) / vec2(3.6, 3.2);
  float r2 = dot(lc, lc);
  vec3 warm = mix(vec3(.55, .2, .055), vec3(.5, .44, .34), smoothstep(.2, .8, pur));
  col += warm * exp(-r2 * 1.8) * lightAmt * .34;
  col += mix(vec3(.95, .45, .14), vec3(.85, .82, .7), smoothstep(.2, .8, pur)) * exp(-r2 * 9.) * lightAmt * .18;

  // smoke, faint, above the tip
  if (SM > .002 && q.y > -.3 && q.y < 9. && abs(q.x) < 4.5) {
    float wob = (fbm3(vec2(q.y * .33 - t * .22, t * .06)) - .5) * q.y * .95 * wild + lean * q.y * .25 + wind * q.y * q.y * .12;
    float sx = q.x - wob;
    float cw = (.28 + .24 * q.y) * (1. - .55 * calm);
    float c = exp(-sx * sx / (cw * cw)) * smoothstep(.4, 1.6, q.y) * smoothstep(9., 3., q.y);
    float sn = fbm(vec2(sx * 1.35, q.y * .75 - t * .62));
    col += vec3(.16, .13, .11) * c * smoothstep(.36, .8, sn) * SM * (.4 + lightAmt);
  }

  // the flame
  float hgt = 2.8 * (L + FL * .3);
  if (hgt > .02 && abs(q.x) < 2.6 && q.y > -.6 && q.y < hgt * 1.3 + .6) {
    float n1 = fbm(vec2(q.x * 1.1, q.y * .7 - t * 1.35 * (1. + wind * .6)));
    vec2 p = vec2(q.x, q.y / hgt);
    p.x -= ((n1 - .5) * 1.05 * p.y + sin(t * 1.6 + q.y * .6) * .06 * p.y) * wild + lean * p.y * p.y * .8;
    float n2 = fbm(vec2(p.x * 3.4 + n1 * 1.6 * wild, q.y * 1.15 - t * 3.1 * (1. - .4 * calm)));
    float n3 = noise(vec2(p.x * 7.5, q.y * 2.6 - t * 4.6));
    float shape = tongue(p, 0., 1., .82);
    shape = max(shape, tongue(p, -.52, .6, .44) * uB);
    shape = max(shape, tongue(p, .55, .7, .46) * uB);
    shape = max(shape, tongue(p, -.2, .82, .45) * .9);
    shape = max(shape, tongue(p, .26, .9, .42) * .9);
    float y = clamp(p.y, 0., 1.4);
    float heat = shape * 1.24 - ((n2 - .32) * (.58 + y * 1.15 + abs(p.x) * .45) - (n3 - .5) * .22 * (y + .3 * abs(p.x))) * mix(1., .45, calm) - .12 * calm * y;
    heat = max(0., heat) * smoothstep(0., .04, shape) * (1. + FL * .35);
    float root = exp(-pow((q.y - .08) * 3.4, 2.)) * exp(-q.x * q.x * 1.5 / pow(uB, .7)) * min(L + FL * .4, 1.1);
    heat = max(heat, root * (.62 + .25 * n3)) * smoothstep(-.5, .14, q.y);
    float halo = tongue(vec2(q.x * .55, q.y / hgt * .78), 0., 1., 1.);
    vec3 fcol = ramp(clamp(heat * .92 + pur * .34, 0., 1.));
    fcol = mix(fcol, vec3(1., .9, .6) * (.4 + .8 * clamp(heat, 0., 1.)), smoothstep(.15, .45, pur) * .5);
    fcol = mix(fcol, vec3(1., .97, .92) * (.45 + .75 * clamp(heat, 0., 1.)), smoothstep(.45, .7, pur) * .7);
    // a blue heart where the flame leaves the wick
    float heart = exp(-pow((q.y - .32 * hgt) / (.28 * hgt), 2.)) * exp(-q.x * q.x * 7.) * smoothstep(.62, 1., pur);
    fcol = mix(fcol, vec3(.28, .52, 1.25) * (.6 + .6 * clamp(heat, 0., 1.)), heart * .85);
    float solid = 1. - .82 * clar;
    col += mix(vec3(.8, .27, .04), vec3(.7, .66, .6), smoothstep(.2, .8, pur)) * halo * halo * .24 * min(L + FL, 1.2) * (1. - .5 * clar);
    col += fcol * smoothstep(.02, .16, heat) * 1.2 * solid;
    col += vec3(.85, .92, 1.) * smoothstep(.02, .1, heat) * (1. - smoothstep(.1, .3, heat)) * .55 * clar;
  }

  // the bed under it: a campfire's embers, or only the glowing tip of a wick
  float bed = exp(-pow((q.y - .02) * 5.5, 2.)) * smoothstep(1.35 * uB, .4 * uB, abs(q.x));
  float bn = noise(q * vec2(9., 15.) + vec2(0., -t * .6)) * noise(q * 4. + t * .35);
  col += vec3(1., .3, .045) * bed * (.2 + 1.7 * bn) * (E * .95 + min(L, 1.) * .35);
  col += vec3(.6, .16, .03) * exp(-pow((q.y + .05) * 3.5, 2.)) * exp(-q.x * q.x * 1.4 / (uB * uB)) * (E * .5 + L * .2);

  col = min(col, vec3(1.2));
  float a = clamp(max(col.r, max(col.g, col.b)) * 1.15, 0., 1.);
  gl_FragColor = vec4(min(col, vec3(1.)), a);
}`;

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
const eInOut = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

function startGL(canvas) {
  let gl = null;
  try { gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch { gl = null; }
  if (!gl) return null;
  const sh = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  };
  const vs = sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'), fs = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  for (const n of ['uRes', 'uS', 'uT', 'uK', 'uF', 'uL', 'uSeed', 'uW', 'uQ', 'uB']) U[n] = gl.getUniformLocation(prog, n);
  const me = {
    lost: false,
    draw(u) {
      if (me.lost) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform1f(U.uS, u.s); gl.uniform1f(U.uT, u.t);
      gl.uniform3f(U.uK, u.cx, u.by, u.mw); gl.uniform4f(U.uF, u.L, u.E, u.FL, u.SM); gl.uniform3f(U.uL, u.flick, u.lean, u.glow);
      gl.uniform1f(U.uSeed, u.seed); gl.uniform1f(U.uW, u.width); gl.uniform4f(U.uQ, u.qw, u.qc, u.qp, u.qk); gl.uniform1f(U.uB, u.bed);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    },
    clear() { if (!me.lost) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } },
  };
  // a lost context can paint its canvas white on some browsers: hide it, and the sparks layer carries on alone
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); me.lost = true; canvas.style.visibility = 'hidden'; });
  return me;
}

function glowSprite(r, g, b) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.22, `rgba(${r},${g},${b},.5)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return c;
}

// ---- sound, made in code, only ever after a touch: a strike, a rush of air when the flame catches
let AC = null, OUT = null, WHITE = null, BROWN = null;
function audio() {
  if (AC) return AC;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    OUT = AC.createGain(); OUT.gain.value = 0.5; OUT.connect(AC.destination);
    const len = AC.sampleRate * 2;
    WHITE = AC.createBuffer(1, len, AC.sampleRate); BROWN = AC.createBuffer(1, len, AC.sampleRate);
    const w = WHITE.getChannelData(0), b = BROWN.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { w[i] = Math.random() * 2 - 1; last = (last + 0.02 * w[i]) / 1.02; b[i] = last * 3.5; }
  } catch { AC = null; }
  return AC;
}
function shot(type, f, Q, gain, dur, delay = 0) {
  if (!AC) return;
  const t0 = AC.currentTime + delay, s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = WHITE; fl.type = type; fl.frequency.value = f; fl.Q.value = Q;
  g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(fl).connect(g).connect(OUT); s.start(t0, Math.random(), dur + 0.05);
}
export const sound = {
  wake() { const a = audio(); if (a && a.state === 'suspended') a.resume(); },
  strike() { if (!AC) return; for (let i = 0; i < 6; i++) shot('bandpass', 2200 + Math.random() * 4800, 1.5, 0.12 + Math.random() * 0.18, 0.003 + Math.random() * 0.008, Math.random() * 0.05); shot('lowpass', 320, 0.7, 0.18, 0.07); },
  crackle() { if (AC) shot('bandpass', 1500 + Math.random() * 5200, 0.7 + Math.random() * 1.7, 0.03 + Math.pow(Math.random(), 3) * 0.16, 0.003 + Math.pow(Math.random(), 2) * 0.02); },
  whoosh(k = 1) {
    if (!AC) return;
    const t0 = AC.currentTime, src = AC.createBufferSource(), lp = AC.createBiquadFilter(), g = AC.createGain();
    src.buffer = BROWN; lp.type = 'lowpass';
    lp.frequency.setValueAtTime(160, t0); lp.frequency.exponentialRampToValueAtTime(900 + 1900 * k, t0 + 0.35); lp.frequency.exponentialRampToValueAtTime(260, t0 + 1.6);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.7 * k, t0 + 0.18); g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.7);
    src.connect(lp).connect(g).connect(OUT); src.start(t0, Math.random(), 1.8);
    const w = AC.createBufferSource(), bp = AC.createBiquadFilter(), g2 = AC.createGain();
    w.buffer = WHITE; bp.type = 'bandpass'; bp.Q.value = 0.5;
    bp.frequency.setValueAtTime(500, t0); bp.frequency.exponentialRampToValueAtTime(2400, t0 + 0.3); bp.frequency.exponentialRampToValueAtTime(700, t0 + 1.3);
    g2.gain.setValueAtTime(0, t0); g2.gain.linearRampToValueAtTime(0.1 * k, t0 + 0.12); g2.gain.exponentialRampToValueAtTime(0.001, t0 + 1.4);
    w.connect(bp).connect(g2).connect(OUT); w.start(t0, Math.random(), 1.5);
  },
};
// only once the visitor has touched the page (browsers refuse it before, and say so in the console)
function buzz(p) { try { const ua = navigator.userActivation; if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(p); } catch {} }

export const haptic = {
  beat() { buzz([10, 90, 14]); },
  seal() { buzz([18, 40, 30]); },
};

const DEFAULTS = {
  level: 0, ember: 0.5, smoke: 0.08, glow: 1, width: 0.5, bed: 0.22, wind: 0, calm: 0.35, purity: 0.3, clarity: 0,
  sparks: 0.35, reduced: false, seed: Math.random(),
};

export class Flame {
  constructor(o = {}) {
    this.o = { ...DEFAULTS, ...o };
    this.host = document.createElement('div');
    this.host.className = 'flame';
    this.host.setAttribute('aria-hidden', 'true');
    this.glCanvas = document.createElement('canvas');
    this.fx = document.createElement('canvas');
    for (const c of [this.glCanvas, this.fx]) { c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; this.host.appendChild(c); }
    this.fx.style.mixBlendMode = 'screen';
    this.g = this.fx.getContext('2d');
    this.gl = startGL(this.glCanvas);
    this.g2 = this.gl ? null : this.glCanvas.getContext('2d');
    this.glMax = Math.min(window.devicePixelRatio || 1, 1.5); this.glScale = this.glMax;
    this.W = 1; this.H = 1; this.mw = 0; this.ax = 0; this.ay = 0; this.shown = true;
    this.t = Math.random() * 100; this.last = performance.now();
    this.lv = { x: this.o.level, v: 0 }; this.lvTo = this.o.level; this.tween = null;
    this.ember = this.o.ember; this.smoke = this.o.smoke; this.flareK = 0; this.flick = 1;
    this.lean = 0; this.leanTo = 0; this.leanV = 0; this.drag = null; this.boost = 0; this.boostTo = 0;
    this.q = { wind: this.o.wind, calm: this.o.calm, purity: this.o.purity, clarity: this.o.clarity };
    this.P = []; this.pt = { on: false, x: 0, y: 0, down: false };
    this.frames = 0; this.acc = 0; this.lastAdapt = 0;
    this.sprites = { hot: glowSprite(255, 214, 140), warm: glowSprite(255, 132, 40), gold: glowSprite(255, 200, 110) };
    this.frame = this.frame.bind(this);
    this.raf = requestAnimationFrame(this.frame);
  }

  set(o) {
    const prev = this.o; this.o = { ...this.o, ...o };
    if (o.level !== undefined && o.level !== prev.level && !this.tween) this.lvTo = o.level;
  }
  /** The wick's place on the screen (viewport css px) and the flame's unit (px). */
  place(x, y, mw) {
    if (mw > 0 && Math.abs(mw - this.mw) > 0.5) this.resize(mw);
    this.ax = x - this.W / 2; this.ay = y - this.H * 0.8;
    this.host.style.transform = `translate3d(${this.ax.toFixed(1)}px,${this.ay.toFixed(1)}px,0)`;
  }
  show(v) { if (v === this.shown) return; this.shown = v; this.host.style.visibility = v ? '' : 'hidden'; if (v) this.last = performance.now(); }
  /** Ease the flame's height to `to` over `seconds`. */
  breathe(to, seconds) { this.tween = { from: this.lvTo, to, t0: performance.now(), dur: Math.max(0.05, seconds) * 1000 }; }
  stopBreath() { this.tween = null; this.lvTo = this.o.level; }
  setDrag(x) { this.drag = x === null ? null : clamp(x, -1.2, 1.2); }
  stoke(on) { this.boostTo = on ? 0.45 : 0; if (on) this.flareK = Math.max(this.flareK, 0.2); }
  /** A finger near the flame (viewport px): it leans toward it. */
  pointer(x, y, on, down = false) { this.pt = { on, down, x: x - this.ax, y: y - this.ay }; }
  flare(k = 1, sparks = 40) { this.flareK = Math.max(this.flareK, k); this.lv.v += 1.6 * k; this.burst(sparks, 0.8 + k * 0.5); }
  strike(x, y) {
    const { cx, by, mw } = this.box();
    const at = x === undefined ? { x: cx, y: by - mw * 0.8 } : { x: x - this.ax, y: y - this.ay };
    this.burst(12, 0.7, at); this.flareK = Math.max(this.flareK, 0.25); this.lv.v += 0.5; sound.strike();
  }
  fling(vx, vy, n = 24) {
    const { cx, by, mw } = this.box(), L = Math.max(0.3, this.lv.x);
    for (let i = 0; i < (this.o.reduced ? 5 : n); i++) {
      const sp = 0.6 + Math.random() * 0.8;
      this.spark(cx + gauss() * mw * 0.3, by - mw * (0.4 + Math.random() * L), vx * sp + gauss() * 60, vy * sp - 80 - Math.random() * 120, 0.8 + Math.random() * 1.4, 0.8 + Math.random() * 1.5);
    }
  }
  burst(n, power = 1, at) {
    if (this.o.reduced) n = Math.min(n, 6);
    const { cx, by, mw } = this.box(), L = Math.max(0.3, this.lv.x);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + gauss() * 0.9, v = mw * (1.1 + Math.random() * 2.6) * power;
      const x = at ? at.x + gauss() * 4 : cx + gauss() * mw * 0.4 * this.o.width, y = at ? at.y : by - mw * (0.2 + Math.random() * L * 0.9);
      this.spark(x, y, Math.cos(a) * v * 0.6, Math.sin(a) * v, 0.8 + Math.random() * 1.6, 0.7 + Math.random() * 1.6);
    }
  }
  /** Current height of the flame (0 out, 1 full). */
  get height() { return Math.max(0, this.lv.x); }

  box() { return { cx: this.W / 2, by: this.H * 0.8, mw: this.mw }; }
  resize(mw) {
    this.mw = mw;
    this.W = Math.max(40, Math.round(mw * 13)); this.H = Math.max(60, Math.round(mw * 15));
    this.host.style.width = this.W + 'px'; this.host.style.height = this.H + 'px';
    this.glCanvas.width = Math.round(this.W * this.glScale); this.glCanvas.height = Math.round(this.H * this.glScale);
    const d = Math.min(window.devicePixelRatio || 1, 2);
    this.fx.width = Math.round(this.W * d); this.fx.height = Math.round(this.H * d);
    this.g.setTransform(d, 0, 0, d, 0, 0);
  }
  spark(x, y, vx, vy, life, s) {
    if (this.P.length >= (this.o.reduced ? 60 : 320)) return;
    this.P.push({ k: 0, x, y, vx, vy, life, max: life, s, f: 2 + Math.random() * 4, ph: Math.random() * TAU });
  }
  mote(x, y) {
    if (this.P.length >= (this.o.reduced ? 60 : 320)) return;
    const life = 2 + Math.random() * 2.4;
    this.P.push({ k: 2, x, y, vx: (Math.random() - 0.5) * 6, vy: -(10 + Math.random() * 18), life, max: life, s: 4 + Math.random() * 7, f: 1 + Math.random(), ph: Math.random() * TAU });
  }

  frame(now) {
    this.raf = requestAnimationFrame(this.frame);
    if (!this.shown || document.hidden || !this.mw) { this.last = now; return; }
    const dt = clamp((now - this.last) / 1000, 0, 0.05); this.last = now;
    const o = this.o;
    this.t = (this.t + dt * (o.reduced ? 0.45 : 1)) % 1000;
    const t = this.t;
    if (this.tween) {
      const k = clamp((now - this.tween.t0) / this.tween.dur, 0, 1);
      this.lvTo = this.tween.from + (this.tween.to - this.tween.from) * eInOut(k);
      if (k >= 1) this.tween = null;
    }
    // height on a spring with a little give: a flare overshoots and settles
    const kk = 9, c = 2 * Math.sqrt(kk) * 0.62;
    this.boost += (this.boostTo - this.boost) * (1 - Math.exp(-dt * (this.boostTo > this.boost ? 2.2 : 1.4)));
    this.lv.v += (kk * (this.lvTo + this.boost - this.lv.x) - c * this.lv.v) * dt;
    this.lv.x += this.lv.v * dt;
    this.ember += (o.ember - this.ember) * (1 - Math.exp(-dt * 1.5));
    this.smoke += (o.smoke - this.smoke) * (1 - Math.exp(-dt * 1.1));
    this.flareK *= Math.exp(-dt * 2.3);
    const qe = 1 - Math.exp(-dt * 1.6), Q = this.q;
    Q.wind += (o.wind - Q.wind) * qe; Q.calm += (o.calm - Q.calm) * qe; Q.purity += (o.purity - Q.purity) * qe; Q.clarity += (o.clarity - Q.clarity) * qe;
    const sway = (1 + Q.wind * 1.6) * (1 - 0.85 * Q.calm);
    const fl = 0.84 + (0.08 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 12.9 + 1.3) + 0.05 * Math.sin(t * 3.1 + 0.4) + (Math.random() - 0.5) * 0.07) * sway;
    this.flick += (fl - this.flick) * Math.min(1, dt * 16);
    const { cx, by, mw } = this.box();
    // the flame leans toward a finger near it, and wanders a little on its own
    const gust = Q.wind * (0.42 + 0.3 * Math.sin(t * 0.6) + 0.2 * Math.sin(t * 1.7 + 1) + 0.12 * Math.sin(t * 4.1));
    const wander = (Math.sin(t * 0.37) * 0.08 + Math.sin(t * 0.91 + 2) * 0.05) * (1 - 0.9 * Q.calm) + gust;
    const reach = 1 - 0.75 * Q.calm;
    this.leanTo = this.drag !== null ? this.drag * reach : this.pt.on ? clamp((this.pt.x - cx) / (mw * 4), -0.75, 0.75) * reach + gust : wander;
    const lk = this.drag !== null ? 60 : 26, lc = 2 * Math.sqrt(lk) * (this.drag !== null ? 0.9 : 0.22);
    this.leanV += (lk * (this.leanTo - this.lean) - lc * this.leanV) * dt;
    this.lean = clamp(this.lean + this.leanV * dt, -1.4, 1.4);

    this.spawn(dt, cx, by, mw);
    const u = {
      s: this.glScale, t, cx, by, mw, L: Math.max(0, this.lv.x), E: this.ember, FL: this.flareK, SM: this.smoke,
      flick: this.flick, lean: this.lean, glow: o.glow, seed: o.seed, width: o.width, bed: o.bed,
      qw: Q.wind, qc: Q.calm, qp: Q.purity, qk: Q.clarity,
    };
    if (this.gl && !this.gl.lost) this.gl.draw(u); else if (this.g2) this.draw2D(u);
    this.drawSparks(dt, cx, by, mw);
    if (AC && u.L > 0.5 && Math.random() < dt * (1.5 + 6 * this.flareK + 4 * this.boost)) sound.crackle();
    this.adapt(now, dt);
  }

  adapt(now, dt) {
    if (!this.gl) return;
    this.frames++; this.acc += dt;
    if (this.frames < 90 || now - this.lastAdapt < 2500) return;
    const avg = this.acc / this.frames; this.frames = 0; this.acc = 0;
    let next = this.glScale;
    if (avg > 0.024 && this.glScale > 0.5) next = Math.max(0.5, this.glScale * 0.8);
    else if (avg < 0.0135 && this.glScale < this.glMax) next = Math.min(this.glMax, this.glScale * 1.1);
    if (next !== this.glScale) { this.glScale = next; this.lastAdapt = now; this.resize(this.mw); }
  }

  spawn(dt, cx, by, mw) {
    if (this.o.reduced) return;
    const L = Math.max(0, this.lv.x), Q = this.q, w = this.o.width;
    let n = (18 * Math.pow(L, 1.3) * this.o.sparks + 70 * this.flareK + 3 * this.ember * this.o.sparks) * dt;
    while (n > 0) {
      if (Math.random() < n) {
        const v = mw * (0.8 + Math.random() * 1.7) * (0.55 + Math.min(L, 1.3) * 0.55);
        this.spark(cx + gauss() * mw * 0.34 * w * (0.6 + Math.min(L, 1) * 0.6) + this.lean * mw * 0.5, by - mw * (0.15 + Math.random() * 2.8 * L * 0.55),
          gauss() * mw * 0.3 + this.lean * mw * 0.6 + Q.wind * mw * 2.2, -v * (1 - 0.3 * Q.wind), 0.9 + Math.random() * 1.8, 0.6 + Math.random() * 1.3);
      }
      n -= 1;
    }
    if (this.pt.on && this.pt.down && Math.random() < 14 * dt) this.spark(this.pt.x + gauss() * 4, this.pt.y - 2, gauss() * 40, -(30 + Math.random() * 90), 0.5 + Math.random(), 0.6 + Math.random());
    if (this.ember > 0.3 && L < 0.4 && Math.random() < 2 * dt) this.mote(cx + gauss() * mw * 0.3, by - mw * 0.2);
  }

  drawSparks(dt, cx, by, mw) {
    const g = this.g, P = this.P, t = this.t;
    g.clearRect(0, 0, this.W, this.H);
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life -= dt;
      if (p.life <= 0) { P[i] = P[P.length - 1]; P.pop(); continue; }
      const k = p.life / p.max;
      if (p.k === 0) {
        p.vx += (Math.sin(t * p.f + p.ph) * 70 + Math.sin(t * 0.7) * 14) * dt; p.vy -= 22 * dt;
        p.vx *= 1 - 1.1 * dt; p.vy *= 1 - 0.5 * dt;
      } else p.vx += Math.sin(t * p.f + p.ph) * 4 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.k === 0) {
        const c = k > 0.66 ? [255, 236, 186] : k > 0.33 ? [255, 150 + Math.round((80 * (k - 0.33)) / 0.33), 60] : [230, 60 + Math.round((90 * k) / 0.33), 22];
        g.strokeStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.globalAlpha = Math.min(1, k * 1.7); g.lineWidth = p.s * (0.55 + k * 0.6);
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); g.stroke();
        if (p.s > 1.5) { const s = p.s * 7 * k; g.globalAlpha = k * 0.45; g.drawImage(this.sprites.warm, p.x - s / 2, p.y - s / 2, s, s); }
      } else {
        const s = p.s * (0.6 + 0.4 * Math.sin(Math.PI * k));
        g.globalAlpha = Math.sin(Math.PI * k) * 0.8; g.drawImage(this.sprites.gold, p.x - s / 2, p.y - s / 2, s, s);
      }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  // without WebGL: five gradient tongues and the light round them
  draw2D(u) {
    const g = this.g2;
    g.setTransform(u.s, 0, 0, u.s, 0, 0); g.clearRect(0, 0, this.W, this.H);
    const { cx, by, mw } = u, light = (Math.min(u.L, 1.4) * 0.85 + u.E * 0.3 + u.FL * 0.5) * u.flick * u.glow;
    const fy = by - mw * 1.1 * Math.max(u.L, 0.25), gr = g.createRadialGradient(cx, fy, 0, cx, fy, mw * 5);
    gr.addColorStop(0, `rgba(170,66,18,${(0.45 * light).toFixed(3)})`); gr.addColorStop(1, 'rgba(170,66,18,0)');
    g.fillStyle = gr; g.fillRect(0, 0, this.W, this.H);
    const h = mw * 2.8 * (u.L + u.FL * 0.3);
    g.globalCompositeOperation = 'lighter';
    if (h > 2) [[0, 1], [-0.25, 0.8], [0.25, 0.85]].forEach(([s, k], i) => {
      const hh = h * k * (0.84 + 0.16 * Math.sin(u.t * (3 + i) + i * 1.7)), x = cx + s * mw * u.width, w = mw * u.width * (0.55 - Math.abs(s) * 0.4);
      const sway = Math.sin(u.t * 2.1 + i) * w * 0.4 + u.lean * hh * 0.3, lg = g.createLinearGradient(0, by, 0, by - hh);
      lg.addColorStop(0, 'rgba(255,226,150,.85)'); lg.addColorStop(0.35, 'rgba(255,130,36,.6)'); lg.addColorStop(1, 'rgba(190,36,8,0)');
      g.fillStyle = lg; g.beginPath(); g.moveTo(x - w, by);
      g.bezierCurveTo(x - w, by - hh * 0.45, x + sway - w * 0.2, by - hh * 0.72, x + sway, by - hh);
      g.bezierCurveTo(x + sway + w * 0.2, by - hh * 0.72, x + w, by - hh * 0.45, x + w, by); g.fill();
    });
    g.globalCompositeOperation = 'source-over';
  }

  destroy() { cancelAnimationFrame(this.raf); this.host.remove(); }
}
