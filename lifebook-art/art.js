// Life Book, life-area plates: four still lifes rendered as lit 3D scenes on the book's dark ground.
//   art.html?s=varmala     Love & Partnership       two garlands, linked
//   art.html?s=shoot       Creativity & Children    the first shoot
//   art.html?s=banyan      Home, Mother & Roots     the banyan and its lamp
//   art.html?s=apothecary  Health & Vitality        mortar, turmeric, tulsi, amla
//   art.html?s=beads       Numerology               nine rudraksha on red thread, and the sumeru   (&num= the number whose bead is gold)
// &matte=1 renders the things alone, with their shadow, on nothing: a cut-out that can be laid on a page of any colour (see render.py).
// Each plate is the average of many renders (&n=, default 144). Every render moves the lights inside their own area, picks a new
// direction of sky, shifts the camera across its lens and by a fraction of a pixel. Averaged, that gives what a film renderer gives:
// soft shadows, contact shading, depth of field and clean edges. The polished floor carries a true mirror image of the scene.
import * as THREE from '../assets/vendor/three.module.min.js';

const Q = new URLSearchParams(location.search), which = Q.get('s') || 'varmala', NF = +(Q.get('n') || 144), SC = +(Q.get('q') || 1);
const MATTE = Q.get('matte') === '1', PW = +(Q.get('w') || 1270), PH = +(Q.get('h') || 678), W = Math.round(PW * 2 * SC), H = Math.round(PH * 2 * SC), TAU = Math.PI * 2, PI = Math.PI;
const CHART = { su: 78 + 8 / 60, mo: 338 + 43 / 60 };          // only what the plates read from the chart: the Moon's phase

// ---------------------------------------------------------------- small maths
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const fr = v => v - Math.floor(v), h3 = (x, y, z) => fr(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, ps = (v, e) => Math.pow(Math.max(0, v), e);
function n3(x, y, z) { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf); return lerp(lerp(lerp(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), lerp(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v), lerp(lerp(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), lerp(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w); }
function fbm(x, y, z, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * n3(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; } return s; }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const hsl = (c, h, s, l) => c.setHSL(fr(h), s, l, THREE.SRGBColorSpace), rgb = (c, r, g, b) => c.setRGB(clamp(r), clamp(g), clamp(b), THREE.SRGBColorSpace);

// ---------------------------------------------------------------- stage
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), world = new THREE.Group(); scene.add(world); scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(30, W / H, .1, 400);
const S = { exposure: 1, aperture: 0, focus: V(), bloom: [.5, .3], bloomTh: 1.1, refl: false, floor: null, vig: 1 }, rig = [];
const FU = { tRefl: { value: null }, uRes: { value: new THREE.Vector2(W, H) }, uJit: { value: new THREE.Vector2() }, uReflP: { value: V(.05, .5, .03) } };

function studioEnv(panels, wall = [.0009, .0009, .0009]) { // a dark studio with a few softboxes: what polished metal and wet surfaces reflect
  const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide }))); es.children[0].material.color.setRGB(...wall);
  for (const [pos, w, h, col] of panels) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.material.color.setRGB(...col); m.position.set(...pos); m.lookAt(0, 0, 0); es.add(m); }
  return new THREE.PMREMGenerator(renderer).fromScene(es, .03).texture;
}
const ENV = MATTE ? studioEnv([[[-7, 8, -3], 8, 6, [7, 6.2, 5]], [[9, 5, 5], 3, 7, [2.6, 2.4, 2.1]], [[1, 11, 3], 5, 4, [3, 2.7, 2.3]], [[-3, 3, 11], 9, 2.5, [1.6, 1.3, 1]], [[2, 4, -11], 9, 3, [1.8, 1.7, 1.6]]], [.2, .155, .115])
  : studioEnv([[[-7, 8, 5], 8, 6, [9, 7.4, 5.2]], [[9, 3.5, -5], 2.5, 8, [2.2, 2.8, 4.6]], [[0, 11, -1], 7, 7, [1.3, 1.2, 1.1]], [[1, 1.2, 11], 12, 2, [.8, .7, .58]]]);
scene.environment = ENV; scene.environmentIntensity = .22;

function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
function noiseTex(size, scale, oct, lo = 0, hi = 1) { // grey fractal noise that tiles, for bump and roughness
  return canvasTex(size, size, x => { const img = x.createImageData(size, size), d = img.data, F = (a, b) => fbm(a, b, 3.1, oct);
    for (let j = 0, i = 0; j < size; j++) for (let k = 0; k < size; k++, i += 4) { const a = k / size, b = j / size, X = a * scale, Y = b * scale, v = F(X, Y) * (1 - a) * (1 - b) + F(X - scale, Y) * a * (1 - b) + F(X - scale, Y - scale) * a * b + F(X, Y - scale) * (1 - a) * b, g = clamp(lo + (hi - lo) * v) * 255; d[i] = d[i + 1] = d[i + 2] = g; d[i + 3] = 255; }
    x.putImageData(img, 0, 0); }, false);
}
function glossFloor({ color = 0x0a0806, rough = .3, refl = .6, r0 = .06, bump = .008, rep = 5, dist = .035 } = {}) { // polished dark stone that mirrors the scene
  if (MATTE) return null;
  const mat = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, bumpMap: noiseTex(512, 22, 5), bumpScale: bump, roughnessMap: noiseTex(256, 8, 4, .7, 1) });
  mat.bumpMap.repeat.set(rep, rep); mat.roughnessMap.repeat.set(rep, rep);
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, FU);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRefl; uniform vec2 uRes; uniform vec2 uJit; uniform vec3 uReflP;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular *= .12;')
      .replace('#include <opaque_fragment>', '{ vec2 suv = gl_FragCoord.xy / uRes; float ndv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.); vec2 dd = (normal.xy - normalize(vNormal).xy) * uReflP.z;\n outgoingLight += texture2D(tRefl, suv + dd + uJit).rgb * (uReflP.x + (1. - uReflP.x) * pow(1. - ndv, 4.)) * uReflP.y; }\n#include <opaque_fragment>'); };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat); m.rotation.x = -PI / 2; m.receiveShadow = true; scene.add(m); S.floor = m; S.refl = true; FU.uReflP.value.set(r0, refl, dist); return m;
}
// ---- lights: each one registers how it moves between renders
function shadowed(l, map, ext, far) { l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.bias = -.0003; l.shadow.normalBias = .018; const c = l.shadow.camera; if (ext) { c.left = -ext; c.right = ext; c.top = ext; c.bottom = -ext; } c.near = .5; c.far = far; c.updateProjectionMatrix(); }
function keyLight(color, intensity, pos, target, { angle = .45, pen = .9, size = 1.2, map = 4096 } = {}) { // a softbox: a spot that wanders over a disc
  const l = new THREE.SpotLight(color, intensity, 0, angle, pen, 2); l.position.copy(pos); l.target.position.copy(target); shadowed(l, map, 0, 70); world.add(l, l.target);
  const d = target.clone().sub(pos).normalize(), a = V().crossVectors(d, UP).normalize(), b = V().crossVectors(a, d);
  rig.push(u => { const r = Math.sqrt(u(4)) * size, t = u(5) * TAU; l.position.copy(pos).addScaledVector(a, r * Math.cos(t)).addScaledVector(b, r * Math.sin(t)); }); return l;
}
function sun(color, intensity, dir, { ext = 8, dist = 30, spread = .1, map = 2048, target = V(), k = 6 } = {}) { // a distant light with some width
  const l = new THREE.DirectionalLight(color, intensity); shadowed(l, map, ext, dist * 2); l.target.position.copy(target); world.add(l, l.target);
  dir = dir.clone().normalize(); const a = V().crossVectors(dir, UP).normalize(), b = V().crossVectors(a, dir), t0 = V();
  rig.push(u => { const r = Math.sqrt(u(k)) * spread, t = u(k + 1) * TAU; t0.copy(dir).addScaledVector(a, r * Math.cos(t)).addScaledVector(b, r * Math.sin(t)).normalize(); l.position.copy(target).addScaledVector(t0, dist); }); return l;
}
function dome(color, intensity, { ext = 8, dist = 30, map = 2048, target = V(), minY = .18 } = {}) { // the sky: a new direction every render, so crevices darken by themselves
  const l = new THREE.DirectionalLight(color, intensity); shadowed(l, map, ext, dist * 2); l.target.position.copy(target); world.add(l, l.target);
  rig.push(u => { const y = minY + (1 - minY) * u(8), r = Math.sqrt(1 - y * y), t = u(9) * TAU; l.position.set(target.x + r * Math.cos(t) * dist, target.y + y * dist, target.z + r * Math.sin(t) * dist); }); return l;
}
function look(fov, pos, at, focus, aperture) { camera.fov = fov; camera.position.copy(pos); camera.lookAt(at); S.focus.copy(focus || at); S.aperture = aperture || 0; }

// ---- materials and geometry
const std = (color, roughness = .6, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const metal = (color = 0xd9a441, roughness = .3, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 1, envMap: ENV, envMapIntensity: 1, ...o });
const lit = (m, k) => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ' + k.toFixed(3) + ';'); }; m.customProgramCacheKey = () => 'lit' + k; return m; };   // light held inside thin things: petals, leaves, fruit
function add(geo, mat, pos, o = {}) { const m = new THREE.Mesh(geo, mat); if (pos) m.position.copy(pos); if (o.rot) m.rotation.set(...o.rot); if (o.scale) typeof o.scale === 'number' ? m.scale.setScalar(o.scale) : m.scale.set(...o.scale); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; (o.parent || world).add(m); return m; }
function displace(geo, f) { const p = geo.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; }
function grid(nu, nv, f) { // a sheet: f(s in -1..1, t in 0..1, point, colour)
  const pos = [], col = [], uv = [], idx = [], p = V(), c = new THREE.Color();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { c.setRGB(1, 1, 1); f(i / nu * 2 - 1, j / nv, p, c); pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1; idx.push(a, d, b, b, d, d + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function closeSeam(g, nu, nv) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } return g; }
function round(nu, nv, f) { return closeSeam(grid(nu, nv, (s, t, p, c) => f(s * PI, t, p, c)), nu, nv); }      // a closed skin: f(phi, t, point, colour), built as (r cos, t, r sin)
function tubeG(curve, seg, rs, rad, colf, closed = false) { // a limb along a curve, its radius and colour free to vary
  const F = curve.computeFrenetFrames(seg, closed), P = V();
  return closeSeam(grid(rs, seg, (s, t, p, c) => { const i = Math.round(t * seg), ph = s * PI, r = rad(t, ph), N = F.normals[i], B = F.binormals[i], cs = Math.cos(ph), sn = -Math.sin(ph); curve.getPointAt(t, P); p.set(P.x + r * (cs * N.x + sn * B.x), P.y + r * (cs * N.y + sn * B.y), P.z + r * (cs * N.z + sn * B.z)); colf && colf(t, ph, c); }), rs, seg);
}
function merge(parts) { // [geometry, matrix] pairs into one mesh
  let nv = 0, ni = 0; for (const [g] of parts) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3).fill(1), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni), v = V(), nm = new THREE.Matrix3(); let vo = 0, io = 0;
  for (const [g, m] of parts) { const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, u = g.attributes.uv; nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { const o = (vo + i) * 3; v.fromBufferAttribute(p, i).applyMatrix4(m); pos[o] = v.x; pos[o + 1] = v.y; pos[o + 2] = v.z; v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor[o] = v.x; nor[o + 1] = v.y; nor[o + 2] = v.z; if (c) { col[o] = c.getX(i); col[o + 1] = c.getY(i); col[o + 2] = c.getZ(i); } if (u) { uv[(vo + i) * 2] = u.getX(i); uv[(vo + i) * 2 + 1] = u.getY(i); } }
    const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx[io + i] = ix[i] + vo; vo += p.count; io += ix.length; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); out.setIndex(new THREE.BufferAttribute(idx, 1)); return out;
}
function instances(geo, mat, n, place) { // place(i, dummy, colour) -> false to skip
  const m = new THREE.InstancedMesh(geo, mat, n), d = new THREE.Object3D(), c = new THREE.Color(); let k = 0;
  for (let i = 0; i < n; i++) { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.setScalar(1); c.setRGB(1, 1, 1); if (place(i, d, c) === false) continue; d.updateMatrix(); m.setMatrixAt(k, d.matrix); m.setColorAt(k, c); k++; }
  m.count = k; m.castShadow = m.receiveShadow = true; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; world.add(m); return m;
}
function lathe(pts, seg = 128) { return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg); }
function glow(pos, size, col, fog = true) { // light spilling into the air
  const t = canvasTex(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.2, 'rgba(255,255,255,.4)'); g.addColorStop(.5, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const m = new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog }); m.color.setRGB(...col); const s = new THREE.Sprite(m); s.position.copy(pos); s.scale.setScalar(size); world.add(s); return s;
}
function flame(pos, h = .3) {
  const g = round(16, 16, (ph, t, p) => { const w = (Math.sin(PI * Math.pow(t, .5)) * .4 + .015) * (1 - .15 * t); p.set(w * Math.cos(ph), t, w * Math.sin(ph) + .1 * t * t); });
  const mk = (r, gg, b, ad) => { const m = new THREE.MeshBasicMaterial({ fog: false, transparent: !!ad, blending: ad ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !ad }); m.color.setRGB(r, gg, b); return m; };
  add(g, mk(4.5, 1.5, .22, 1), pos, { scale: h, cast: false, recv: false });                                                    // the outer flame, see-through
  add(g, mk(15, 10.5, 4.5), pos.clone().add(V(0, h * .08, 0)), { scale: [h * .58, h * .7, h * .58], cast: false, recv: false });   // its bright body
  glow(pos.clone().add(V(0, h * .5, 0)), h * 9, [.9, .42, .12]); glow(pos.clone().add(V(0, h * .5, 0)), h * 3, [1.6, 1.1, .5]);
}
function leafTex(a, b, vein, n = 8) { // a leaf blade: midrib, side veins, a little mottling
  return canvasTex(256, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, a); g.addColorStop(.5, b); g.addColorStop(1, a); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${h3(i, 1, 2) < .5 ? '0,0,0' : '255,255,190'},${.02 + h3(i, 5, 1) * .05})`; x.beginPath(); x.arc(h3(i, 2, 3) * w, h3(i, 7, 4) * h, 3 + h3(i, 3, 9) * 16, 0, TAU); x.fill(); }
    x.strokeStyle = vein; x.lineCap = 'round'; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke();
    for (let i = 1; i <= n; i++) { const y = h * (1 - i / (n + 1.6)); for (const sd of [-1, 1]) { x.lineWidth = 2.2; x.beginPath(); x.moveTo(w / 2, y); x.quadraticCurveTo(w / 2 + sd * w * .28, y - h * .05, w / 2 + sd * w * .5, y - h * .15); x.stroke(); } } });
}
// a leaf along +x, face up, v running base to tip
const leafPt = (L, Wd, o, s, t, p) => { const { droop = .2, fold = .25, wave = 0, tip = .75, serr = 0 } = o, w = Wd * .5 * ps(Math.sin(PI * Math.pow(t, tip)), .8) * (1 + (serr ? serr * (fr(t * 11) - .5) : 0)); return p.set(t * L, -droop * L * t * t + fold * s * s * w + wave * Math.sin(t * 8 + s * 2.2) * w * .25, s * w); };
function leafGeo(L, Wd, o = {}) { return grid(o.nu || 8, o.nv || 12, (s, t, p) => leafPt(L, Wd, o, s, t, p)); }
function orient(m, xdir, nHint) { const x = xdir.clone().normalize(), y = nHint.clone().addScaledVector(x, -nHint.dot(x)).normalize(), z = V().crossVectors(x, y); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); return m; }

// ---------------------------------------------------------------- flowers
function petalGeo(len, wid, curl, ph, shade) { // one marigold floret: a short spoon with a rounded, frilled lip, laying back as it opens
  return grid(6, 6, (s, t, p, c) => { const tt = t * t, w = wid * .5 * (.22 + .78 * Math.pow(t, .55)) * (1 - .16 * tt * tt * s * s), fl = Math.sin(s * PI * 2.5 + ph) * tt;
    p.set(s * w, len * (t - .2 * tt * s * s - .2 * Math.abs(curl) * tt * t) * (1 + .05 * fl), curl * len * tt + .07 * len * fl * t + .28 * w * s * s * t);
    const k = (.4 + .6 * Math.pow(t, .8)) * shade; c.setRGB(k, k * (.62 + .38 * t), k * (.45 + .55 * t)); });
}
function marigoldGeo(R) { // a pom-pom head: nine rings of florets, upright and tight at the crown, laid back in ruffles down the sides
  const parts = [], m = new THREE.Matrix4();
  [5, 17, 30, 44, 58, 72, 86, 100, 115, 130, 146, 162].forEach((deg, k, arr) => { const th = deg * PI / 180, n = Math.max(5, Math.round(24 * Math.sin(th))), f = k / (arr.length - 1), st = Math.sin(th), ct = Math.cos(th);
    for (let i = 0; i < n; i++) { const ph = (i + (k % 2) * .5 + (R() - .5) * .5) / n * TAU, cp = Math.cos(ph), sp = Math.sin(ph), d = V(st * cp, ct, st * sp);
      m.makeBasis(V(-sp, 0, cp), d, V(-ct * cp, st, -ct * sp)).setPosition(d.clone().multiplyScalar(.2));
      parts.push([petalGeo((.42 + .26 * Math.pow(f, .7)) * (.88 + R() * .24), (.5 + .26 * f) * (.85 + R() * .3), lerp(.22, -.75, sstep(0, .6, f)) * (1 - .5 * sstep(.75, 1, f)) + (R() - .5) * .2, R() * 6, .82 + R() * .18), m.clone()]); } });
  return merge(parts);
}
function budGeo() { // a jasmine bud: thin at the calyx, plump towards a soft point
  return round(10, 8, (ph, t, p, c) => { const pr = ps(Math.sin(PI * Math.pow(t, 1.45)), .8), r = (.2 * (1 - t) * Math.min(1, t * 12) + pr * .5) * (1 + .07 * Math.sin(5 * ph + t * 5)); p.set(r * Math.cos(ph), t, r * Math.sin(ph)); const g = sstep(.08, .4, t); c.setRGB(lerp(.3, 1, g), lerp(.5, .97, g), lerp(.12, .86, g)); });
}
function roseGeo() { // a small rose: a closed heart, then rings of cupped petals, each tucked under the next, their lips rolling out
  const parts = [], I = new THREE.Matrix4();
  parts.push([round(14, 8, (ph, t, p, c) => { const r = .6 * Math.sin(PI * Math.pow(t, .8)); p.set(r * Math.cos(ph), t * .62 - .02, r * Math.sin(ph)); c.setRGB(.28, .06, .06); }), I]);   // the dark between the petals
  [[3, .09, .86, .02], [3, .2, .82, .1], [4, .34, .74, .22], [5, .5, .64, .38], [5, .66, .52, .55]].forEach(([n, rho, h, open], l) => { for (let i = 0; i < n; i++) { const a0 = (i + l * .43) / n * TAU, span = TAU / n * 1.45;
    parts.push([grid(8, 6, (s, t, p, c) => { const a = a0 + s * span / 2, lip = Math.pow(t, 5), r = rho * (1 + open * t * t + .1 * s) + .12 * open * lip * (1 - .5 * s * s) + .05; p.set(r * Math.cos(a), (h * t - .16 * open * lip) * (1 - .2 * s * s), r * Math.sin(a)); const k = .3 + .7 * Math.pow(t, .7); c.setRGB(k, k * k, k * k); }), I]); } });
  return merge(parts);
}

// =================================================================================================================
// VARMALA: two wedding garlands, marigold and jasmine, each passing through the other. Two whole lives, linked.
// =================================================================================================================
function varmala() {
  const R = rng(7); S.exposure = 1.05; S.bloom = [.35, .22];
  glossFloor({ refl: .5, rough: .34 });
  look(27, V(0, 6.4, 11.2), V(0, .15, .05), V(0, .5, 1.5), .09);
  keyLight(0xffdcb2, 760, V(-4.6, 10.5, 6.2), V(0, 0, 0), { angle: .5, size: 1.5 });
  sun(0xa9b8ff, 1.5, V(.6, .34, -.72), { spread: .1, ext: 7 }); sun(0xff9a5c, .5, V(-.9, .22, .1), { spread: .2, ext: 7, k: 10 }); dome(0xfff1e2, .55, { ext: 7 });
  const Rr = 2.2, off = 1.4, th0 = Math.acos(off / Rr);                                     // the two crossings sit at +-th0 on each ring
  const lift = (a, at, h) => { const d = Math.abs(((a - at + PI * 3) % TAU) - PI); return h * Math.exp(-d * d / .34); };
  // ---- marigold, on the left: forty heads threaded through their hearts, lifting over the jasmine at the far crossing
  const nF = 40, rf = .4, mat = lit(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide, sheen: .7, sheenRoughness: .55, sheenColor: new THREE.Color(0xff8a20) }), .12);
  const my = a => rf * .82 + lift(a, -th0, .5);
  instances(marigoldGeo(R), mat, nF, (i, d, c) => { const a = (i + (R() - .5) * .2) / nF * TAU, e = .01;
    d.position.set(-off + Rr * Math.cos(a) + (R() - .5) * .05, my(a) + (R() - .5) * .04, Rr * Math.sin(a) + (R() - .5) * .05);
    d.quaternion.setFromUnitVectors(UP, V(-Math.sin(a) * Rr, (my(a + e) - my(a)) / e, Math.cos(a) * Rr).normalize()); d.rotateX((R() - .5) * .5); d.rotateZ((R() - .5) * .5); d.rotateY(R() * TAU); const s = rf * (.92 + R() * .18); d.scale.set(s, s * .84, s);
    (i % 5 === 3) ? hsl(c, .118 + R() * .01, 1, .5) : hsl(c, .058 + R() * .02, 1, .45 + R() * .05); });
  // ---- jasmine, on the right: buds strung in a herringbone, a knot of roses every so often, lifting over the marigold at the near crossing
  const nB = 250, per = 8, cen = a => V(off + Rr * Math.cos(a), .28 + lift(a, PI - th0, .8), Rr * Math.sin(a)), isRose = k => k % 25 < 4;
  const white = lit(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, sheen: .5, sheenRoughness: .5, sheenColor: new THREE.Color(0xffffff) }), .05);
  instances(budGeo(), white, nB * per, (i, d, c) => { const k = Math.floor(i / per), j = i % per; if (isRose(k)) return false;
    const a = (k + j / per) / nB * TAU, ph = (j / per + k * .137) * TAU + (R() - .5) * .3, rad = V(Math.cos(a), 0, Math.sin(a)), tan = V(-Math.sin(a), 0, Math.cos(a)), out = rad.multiplyScalar(Math.cos(ph)).addScaledVector(UP, Math.sin(ph));
    d.position.copy(cen(a)).addScaledVector(out, .04); d.quaternion.setFromUnitVectors(UP, out.clone().addScaledVector(tan, (k % 2 ? .7 : -.7) + (R() - .5) * .25).normalize()); d.rotateY(R() * TAU); d.scale.set(.115 + R() * .02, .2 + R() * .04, .115 + R() * .02); hsl(c, .13, .3, .9 + R() * .08); });
  const red = lit(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide, sheen: 1, sheenRoughness: .4, sheenColor: new THREE.Color(0xff3040) }), .1);
  instances(roseGeo(), red, 10 * 3, (i, d, c) => { const k = Math.floor(i / 3) * 25 + 1.5 + (i % 3 - 1) * .5, j = i % 3, a = k / nB * TAU, ph = .44 + j * 1.13 + (R() - .5) * .2, out = V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(Math.cos(ph)).addScaledVector(UP, Math.sin(ph));
    d.position.copy(cen(a)).addScaledVector(out, .1); d.quaternion.setFromUnitVectors(UP, out); d.rotateY(R() * TAU); d.scale.setScalar(.2 + R() * .025); hsl(c, .985 + R() * .012, .92, .3 + R() * .05); });
  // ---- what fell while they were carried
  instances(petalGeo(1, .7, .2, 1.3, 1), mat, 40, (i, d, c) => { const inn = i < 7, a = R() * TAU, r = inn ? R() * (Rr - .75) : Rr + .6 + Math.pow(R(), 1.6) * 1.7; d.position.set(-off + Math.cos(a) * r, .014, Math.sin(a) * r * .9); d.rotation.set(-PI / 2 + (R() - .5) * .3, (R() - .5) * .3, R() * TAU); d.scale.setScalar(.14 + R() * .06); hsl(c, .06 + R() * .05, 1, .48); });
  instances(budGeo(), white, 9, (i, d, c) => { const a = R() * TAU, r = Rr + .5 + R() * 1.4; d.position.set(off + Math.cos(a) * r, .042, Math.sin(a) * r * .85 + .2); d.rotation.set(PI / 2, 0, R() * TAU); d.scale.set(.085, .18, .085); hsl(c, .13, .3, .93); });
}

// =================================================================================================================
// THE FIRST SHOOT: a seed split open in a brass bowl of earth, one shoot rising, water still on its leaves.
// =================================================================================================================
function shoot() {
  const R = rng(11); S.exposure = 1.05; S.bloom = [.4, .25];
  glossFloor({ refl: .34, rough: .34, dist: .015 });
  look(25, V(0, 3.3, 9.1), V(0, 1.08, 0), V(0, 1.7, .1), .05);
  keyLight(0xfff0d4, 430, V(-3, 8.5, 3), V(0, .8, 0), { angle: .4, size: 1.1 });
  sun(0xc4d2ff, 2.2, V(.5, .42, -.78), { spread: .1, ext: 4, target: V(0, 1, 0) }); sun(0xffc890, .4, V(-.8, .25, .5), { spread: .2, ext: 4, k: 10 }); dome(0xfff2e6, .42, { ext: 4, target: V(0, 1, 0) });
  // ---- the bowl: hand-raised brass, two turned lines under the rim
  const dimples = canvasTex(512, 512, (x, w) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { const px = R() * w, py = R() * w, r = 7 + R() * 11, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(40,40,40,.55)'); g.addColorStop(1, 'rgba(128,128,128,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); } }, false);
  dimples.repeat.set(5, 2); const wear = noiseTex(256, 7, 4, .16, .5); wear.repeat.set(3, 2);
  const brassM = metal(0xdaa545, .3, { bumpMap: dimples, bumpScale: 1.2, roughnessMap: wear, roughness: 1, envMapIntensity: 1.5 });
  add(lathe([[0, 0], [.55, 0], [.62, .03], [.66, .1], [.7, .16], [.95, .3], [1.38, .62], [1.47, .755], [1.458, .768], [1.49, .786], [1.52, .838], [1.508, .852], [1.54, .87], [1.57, .93], [1.6, 1.0], [1.59, 1.03], [1.555, 1.035], [1.5, .99], [1.28, .76], [.86, .54], [0, .46]], 160), brassM, V());
  // ---- the earth: a damp bed, crumbs of every size, a few pale grains
  const soilY = .8, soilH = (x, z) => { const r = Math.hypot(x, z); return (fbm(x * 2.2, 0, z * 2.2, 4) - .5) * .15 + .17 * Math.exp(-r * r / .45) - .06 * Math.pow(r / 1.3, 3); };
  add(grid(120, 30, (s, t, p) => { const a = s * PI, r = 1.3 * t; p.set(r * Math.cos(a), soilH(r * Math.cos(a), r * Math.sin(a)), r * Math.sin(a)); }), std(0x150c06, .95, { side: THREE.DoubleSide, bumpMap: noiseTex(512, 90, 5), bumpScale: 1.6 }), V(0, soilY, 0));
  const lump = displace(new THREE.SphereGeometry(1, 9, 6), v => v.multiplyScalar(.82 + .36 * n3(v.x * 2.1 + 7, v.y * 2.1, v.z * 2.1)));
  instances(lump, std(0xffffff, .96), 10000, (i, d, c) => { const a = R() * TAU, r = Math.sqrt(R()) * 1.22, x = Math.cos(a) * r, z = Math.sin(a) * r, s = .004 + Math.pow(R(), 6) * .045; d.position.set(x, soilY + soilH(x, z) + s * .35, z); d.rotation.set(R() * 6, R() * 6, R() * 6); d.scale.set(s, s * (.6 + R() * .4), s); R() < .012 ? hsl(c, .1, .1, .42 + R() * .15) : hsl(c, .055 + R() * .03, .38, .035 + R() * .065); });
  const clod = displace(new THREE.SphereGeometry(1, 16, 12), v => v.multiplyScalar(.75 + .5 * fbm(v.x * 1.6 + 3, v.y * 1.6, v.z * 1.6, 3)));
  instances(clod, std(0xffffff, .97, { bumpMap: noiseTex(256, 30, 4), bumpScale: 1.2 }), 30, (i, d, c) => { const a = R() * TAU, r = .25 + Math.sqrt(R()) * .9, x = Math.cos(a) * r, z = Math.sin(a) * r, s = .028 + R() * .03; d.position.set(x, soilY + soilH(x, z) + s * .25, z); d.rotation.set(R() * 6, R() * 6, R() * 6); d.scale.set(s, s * (.55 + R() * .3), s); hsl(c, .06 + R() * .03, .36, .05 + R() * .05); });
  // ---- the seed, split: dark coat outside, pale within
  const top = soilY + soilH(0, 0), half = new THREE.SphereGeometry(1, 28, 18, 0, PI);
  for (const sd of [-1, 1]) { const g = new THREE.Group(); g.position.set(sd * .075, top + .05, .01); g.rotation.set(0, sd * PI / 2, -sd * .55); g.scale.set(.22, .15, .11); world.add(g); add(half, std(0x5a3216, .5), null, { parent: g }); add(half, std(0xe8d9a8, .7, { side: THREE.BackSide }), null, { parent: g }); }
  // ---- the shoot: blanched where it left the dark, greener as it climbs
  const curve = new THREE.CatmullRomCurve3([V(0, top - .06, 0), V(.02, top + .3, .01), V(-.08, top + .66, .02), V(-.03, top + 1.04, 0), V(.08, top + 1.36, -.01)]);
  add(tubeG(curve, 70, 14, t => .044 - .02 * t, (t, ph, c) => { const g = sstep(.05, .45, t); rgb(c, lerp(.93, .46, g), lerp(.88, .78, g), lerp(.74, .24, g)); }), std(0xffffff, .5, { vertexColors: true, emissive: 0x0a1c04 }));
  const tipP = curve.getPoint(1), lt = leafTex('#2f7a1c', '#52a22c', 'rgba(176,220,128,.55)', 7), lm = new THREE.MeshPhysicalMaterial({ map: lt, emissiveMap: lt, emissive: 0xffffff, emissiveIntensity: .07, roughness: .45, clearcoat: .15, clearcoatRoughness: .4, side: THREE.DoubleSide, bumpMap: lt, bumpScale: .6 });
  const lo = { droop: .26, fold: .4, wave: .3, tip: .72, nu: 12, nv: 20 };
  const l1 = add(leafGeo(.98, .62, lo), lm, tipP, { rot: [.6, .22, .45] }), l2 = add(leafGeo(.88, .56, lo), lm, tipP, { rot: [.6, PI - .3, .55] }); add(leafGeo(.3, .12, { droop: -.3, fold: .5, tip: .7 }), lm, tipP, { rot: [0, 1.5, 1.3] });
  // ---- water
  const water = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transmission: 1, ior: 1.33, thickness: .1, envMap: ENV, envMapIntensity: 2.4 }), drop = new THREE.SphereGeometry(1, 28, 20);
  const on = (leaf, L, Wd, t, s, r, sq = .72) => { leaf.updateMatrixWorld(true); add(drop, water, leafPt(L, Wd, lo, s, t, V()).applyMatrix4(leaf.matrixWorld).add(V(0, r * sq * .75, 0)), { scale: [r, r * sq, r] }); };
  on(l1, .98, .62, .55, .1, .05); on(l1, .98, .62, .78, -.15, .028); on(l1, .98, .62, .34, .3, .022); on(l2, .88, .56, .5, -.12, .036); on(l2, .88, .56, .72, .2, .02);
  for (let i = 0; i < 7; i++) { const a = -1.9 + i * .26 + R() * .1, r = .014 + R() * .02; add(drop, water, V(Math.cos(a) * 1.578, 1.035 + r * .5, -Math.sin(a) * 1.578), { scale: [r, r * .7, r] }); }
  glow(tipP.clone().add(V(0, .05, 0)), 3, [.03, .06, .018]);
}

// =================================================================================================================
// THE BANYAN: an old tree whose roots come back down to the ground, a lamp kept at its foot, the birth Moon above.
// =================================================================================================================
function banyan() {
  const R = rng(23); S.exposure = 1.1; S.bloom = [.55, .45]; S.bloomTh = .9; scene.environmentIntensity = .03;
  if (!MATTE) scene.background = canvasTex(16, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#03060f'); g.addColorStop(.5, '#0a1020'); g.addColorStop(.74, '#0c0d14'); g.addColorStop(1, '#020202'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  scene.fog = new THREE.FogExp2(0x060911, .02);
  look(32, V(0, 2.0, 17.8), V(0, 3.6, 0), V(0, 1.5, 1.5), .015);
  if (MATTE) { S.exposure = 1; look(30, V(0, 3.0, 18.6), V(0, 3.75, 0), V(0, 2, 1.5), .012); sun(0xffe6bd, 5.2, V(-.62, .66, .5), { ext: 13, dist: 40, spread: .05, map: 4096 }); sun(0xffc27a, 1.6, V(.8, .3, -.55), { ext: 13, dist: 40, spread: .1, k: 10 }); dome(0xfff0d8, 2.2, { ext: 13, dist: 40, minY: .25 }); }
  else { sun(0x93a8ff, 4, V(-.5, .72, -.3), { ext: 13, dist: 40, spread: .03 }); dome(0x5a70b8, 1, { ext: 13, dist: 40, minY: .3 }); }
  // ---- ground
  const gy = (x, z) => MATTE ? 0 : (fbm(x * .22 + 3, 0, z * .22, 4) - .5) * .5 * sstep(2, 7, Math.hypot(x, z - 1));
  const earth = canvasTex(512, 512, (x, w) => { x.fillStyle = '#2a2016'; x.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { const g = 20 + R() * 60; x.fillStyle = `rgba(${g * 1.15},${g},${g * .8},${.2 + R() * .4})`; const s = .5 + R() * 3; x.fillRect(R() * w, R() * w, s, s); } }); earth.repeat.set(16, 16);
  const gm = std(0xffffff, 1, { map: earth, bumpMap: noiseTex(512, 30, 5), bumpScale: 1.2 }); gm.bumpMap.repeat.set(12, 12);
  if (!MATTE) add(displace(new THREE.PlaneGeometry(120, 120, 240, 240).rotateX(-PI / 2), v => { v.y = gy(v.x, v.z); }), gm, null, { cast: false, parent: scene });
  // ---- wood
  const barkC = canvasTex(256, 1024, (x, w, h) => { x.fillStyle = '#6b5a4a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const g = R() < .5 ? 30 : 150; x.strokeStyle = `rgba(${g},${g * .92},${g * .82},${.05 + R() * .16})`; x.lineWidth = .6 + R() * 3; const px = R() * w, py = R() * h, l = 30 + R() * 240; x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + (R() - .5) * 14, py + l * .3, px + (R() - .5) * 14, py + l * .7, px + (R() - .5) * 10, py + l); x.stroke(); } });
  barkC.repeat.set(2, 2.5); const barkB = barkC.clone(); barkB.colorSpace = THREE.NoColorSpace; barkB.needsUpdate = true; const bark = std(0xffffff, .92, { map: barkC, bumpMap: barkB, bumpScale: 2.5 });
  const limb = (pts, r0, r1, seg = 44, rs = 12, k = .14) => { const cv = new THREE.CatmullRomCurve3(pts), s1 = R() * 9, s2 = R() * 9; add(tubeG(cv, seg, rs, (t, ph) => (r0 + (r1 - r0) * t) * (1 + k * Math.sin(ph * 3 + t * 8 + s1) + k * .6 * Math.sin(ph * 5 - t * 13 + s2))), bark); return cv; };
  const stems = [];
  for (let i = 0; i < 17; i++) { const a = i / 17 * TAU + R() * .3, r = .55 + R() * .75, tw = a + .7 + R() * .5; const r0 = .34 + R() * .16, r1 = .2 + R() * .1; stems.push([limb([V(Math.cos(a) * r * 1.5, -.15, Math.sin(a) * r * 1.15), V(Math.cos(a + .25) * r * .85, 1.1, Math.sin(a + .25) * r * .72), V(Math.cos(tw) * r * .55, 2.4, Math.sin(tw) * r * .5), V(Math.cos(tw + .3) * r * .5, 3.6, Math.sin(tw + .3) * r * .45)], r0, r1), r0, r1]); }
  stems.push([limb([V(0, -.1, 0), V(.05, 1.8, 0), V(-.05, 3.7, 0)], .75, .58), .75, .58]);
  for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + R() * .4, l = 2.4 + R() * 3, w = () => (R() - .5) * .7; limb([V(Math.cos(a) * 1.1, .18, Math.sin(a) * .9), V(Math.cos(a) * (1.1 + l * .35) + w(), .1, Math.sin(a) * (.9 + l * .3) + w()), V(Math.cos(a) * (1.1 + l * .7) + w(), .02, Math.sin(a) * (.9 + l * .6) + w()), V(Math.cos(a) * (1.1 + l), -.1, Math.sin(a) * (.9 + l * .85))], .26 + R() * .1, .03, 30, 10, .1); }   // roots along the ground
  const hang = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + .35, len = 4.6 + R() * 2.6, sx = 1.25;
    const cv = limb([V(Math.cos(a) * .3, 3.2, Math.sin(a) * .3), V(Math.cos(a + .15) * len * .35 * sx, 3.9 + R() * .4, Math.sin(a + .15) * len * .22), V(Math.cos(a - .1) * len * .7 * sx, 4.3 + R() * .6, Math.sin(a - .1) * len * .45), V(Math.cos(a) * len * sx, 4.2 + R() * 1.3, Math.sin(a) * len * .62)], .44, .1, 50);
    for (let k = 0; k < 8; k++) hang.push(cv.getPoint(.26 + R() * .72)); }
  hang.forEach((p, i) => { const prop = i % 7 === 0, bottom = prop ? gy(p.x, p.z) - .08 : Math.max(.3, p.y - 1 - R() * 3.4), w = () => (R() - .5) * (prop ? .5 : .14); limb([p.clone(), V(p.x + w(), p.y - (p.y - bottom) * .35, p.z + w()), V(p.x + w(), p.y - (p.y - bottom) * .7, p.z + w()), V(p.x + w() * 1.6, bottom, p.z + w())], prop ? .1 : .018 + R() * .02, prop ? .19 : .008, 26, prop ? 10 : 5, prop ? .12 : 0); });
  // ---- the crown: leathery leaves, gathered in sprays
  const bl = leafTex('#2c6a2e', '#3f8a3c', 'rgba(170,200,120,.8)', 7), lg = leafGeo(1, .62, { droop: .18, fold: .16, tip: .8, nu: 2, nv: 4 }), blm = std(0xffffff, .36, { map: bl, side: THREE.DoubleSide });
  instances(lg, blm, 60000, (i, d, c) => { const a = R() * TAU, rr = 7.2 * Math.pow(R(), .5), x = Math.cos(a) * rr * 1.22, z = Math.sin(a) * rr * .62, topY = 4.45 + 3.3 * ps(1 - Math.pow(rr / 7.4, 2), .6), botY = 4.15 + .5 * (rr / 7.4), y = R() < .5 ? topY - R() * R() * 1.1 : botY + R() * (topY - botY);
    if (fbm(x * .5, y * .7, z * .5 + 9, 3) < .47 - .12 * R()) return false; d.position.set(x, y, z); d.rotation.set((R() - .5) * 1.5, R() * TAU, (R() - .5) * 1.5); d.scale.setScalar(.2 + R() * .13); hsl(c, .2 + R() * .13, .25, .7 + R() * .25); });
  instances(lg, blm, 700, (i, d, c) => { const a = R() * TAU, r = 1.6 + Math.pow(R(), .7) * 8, x = Math.cos(a) * r * 1.2, z = Math.sin(a) * r * .8 + 1; d.position.set(x, gy(x, z) + .02, z); d.rotation.set((R() - .5) * .3, R() * TAU, (R() - .5) * .3 + (R() < .3 ? PI : 0)); d.scale.setScalar(.2 + R() * .1); hsl(c, .1 + R() * .12, .55, .5 + R() * .35); });   // fallen
  // ---- threads tied round the trunk, turn upon turn
  const hull = pts => { pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (const p of pts.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } return lo.slice(0, -1).concat(up.slice(0, -1)); };
  const girth = y => { const pts = []; for (const [cv, r0, r1] of stems) { let t = 1; for (let k = 0; k <= 60; k++) if (cv.getPointAt(k / 60).y >= y) { t = k / 60; break; } const c = cv.getPointAt(t), r = (r0 + (r1 - r0) * t) * 1.12 + .012; for (let k = 0; k < 12; k++) pts.push([c.x + r * Math.cos(k / 12 * TAU), c.z + r * Math.sin(k / 12 * TAU)]); } return hull(pts); };   // the line a thread pulled tight would take
  for (let i = 0; i < 24; i++) { const y = 1.2 + R() * .6, tilt = (R() - .5) * .1, ph = R() * 6, pts = girth(y).map(([x, z]) => V(x, y + tilt * Math.sin(Math.atan2(z, x) + ph), z));
    const c = new THREE.Color(); R() < .55 ? hsl(c, .995, .85, .3) : hsl(c, .12, .8, .5); add(tubeG(new THREE.CatmullRomCurve3(pts, true), 140, 5, () => .008, null, true), std(c, .8), null); }
  // ---- the shrine
  const stone = std(0x77716a, .85, { bumpMap: noiseTex(256, 30, 4), bumpScale: 1 });
  add(displace(new THREE.BoxGeometry(2.5, .28, 1.2, 24, 3, 12), v => { v.x += (fbm(v.x * 2, v.y * 5, v.z * 2, 3) - .5) * .05; v.y += (fbm(v.x * 1.5, 1, v.z * 1.5, 3) - .5) * .04; }), stone, V(0, .14, 2.15)); add(new THREE.BoxGeometry(1.8, .2, .85, 12, 2, 8), stone, V(0, .38, 2.1));
  add(round(28, 20, (ph, t, p) => { const r = Math.sin(PI * Math.pow(t, .6)) * (1 + .08 * (fbm(Math.cos(ph) * 2, t * 3, Math.sin(ph) * 2, 3) - .5)); p.set(r * .2 * Math.cos(ph), t * .52, r * .17 * Math.sin(ph)); }), std(0x18161a, .32), V(-.42, .47, 1.98));
  add(new THREE.SphereGeometry(.055, 16, 12), std(0xc0200f, .8, { emissive: 0x400400 }), V(-.42, .78, 2.112), { scale: [1, 1, .3], cast: false });
  add(new THREE.SphereGeometry(.09, 16, 12), std(0xd9a008, .9), V(-.42, .6, 2.15), { scale: [1.4, .5, .25], cast: false });
  const diya = lathe([[0, 0], [.09, 0], [.12, .02], [.2, .07], [.245, .13], [.235, .14], [.19, .09], [.1, .05], [0, .05]], 48), fp = V(.3, .57, 2.2);
  add(diya, metal(0xc9973a, .34, { envMapIntensity: .25 }), V(.3, .48, 2.2)); add(new THREE.CircleGeometry(.19, 32).rotateX(-PI / 2), std(0x5a3a05, .15, { metalness: .2 }), V(.3, .575, 2.2), { cast: false }); flame(fp, .2);
  for (const [x, z] of [[-1.0, 2.45], [1.0, 2.45]]) { add(diya, std(0x8a4a2c, .9), V(x, .28, z), { scale: .62 }); flame(V(x, .34, z), .1); }
  const lamp = new THREE.PointLight(0xff9c4a, 24, 0, 2); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.002; lamp.shadow.normalBias = .04; lamp.shadow.camera.near = .05; lamp.shadow.camera.far = 40; lamp.shadow.camera.updateProjectionMatrix(); world.add(lamp);
  rig.push(u => lamp.position.set(fp.x + (u(4) - .5) * .09, fp.y + .16 + (u(5) - .5) * .09, fp.z + .1 + (u(6) - .5) * .09));
  const mg = marigoldGeo(R), mm = lit(std(0xffffff, .7, { vertexColors: true, side: THREE.DoubleSide }), .1);
  instances(mg, mm, 15, (i, d, c) => { d.position.set(-.85 + i * .12 + (R() - .5) * .08, .54, 2.34 + (R() - .5) * .22); d.rotation.set(R() * 2, R() * 6, R() * 2); d.scale.setScalar(.075); hsl(c, .06 + R() * .05, 1, .46); });
  // ---- the sky: stars, and the Moon as it stood at the birth
  if (!MATTE) { const n = 900, pos = [], col = []; for (let i = 0; i < n; i++) { const a = (R() - .5) * 2.2, e = .02 + R() * .62, b = Math.pow(R(), 4) * 2.5 + .3; pos.push(Math.sin(a) * 150 * Math.cos(e), 150 * Math.sin(e), -150 * Math.cos(a) * Math.cos(e)); col.push(b, b, b * 1.15); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); world.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2 * SC, sizeAttenuation: false, vertexColors: true, fog: false }))); }
  if (!MATTE) { const e = ((CHART.mo - CHART.su) % 360 + 360) % 360 * PI / 180, left = e > PI, gib = (1 - Math.cos(e)) / 2 > .5, r = 190, mp = V(-32.8, 30.6, -72.2);
    const t = canvasTex(512, 512, x => { x.clearRect(0, 0, 512, 512); x.fillStyle = 'rgba(16,20,32,1)'; x.beginPath(); x.arc(256, 256, r, 0, TAU); x.fill();
      x.save(); x.beginPath(); x.arc(256, 256, r, -PI / 2, PI / 2, left); x.ellipse(256, 256, r * Math.abs(Math.cos(e)), r, 0, PI / 2, -PI / 2, left === gib); x.closePath(); x.clip(); x.fillStyle = '#f3f0e4'; x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 60; i++) { const a = R() * TAU, q = Math.sqrt(R()) * r, s = 8 + R() * 50; x.fillStyle = `rgba(110,114,124,${.08 + R() * .2})`; x.beginPath(); x.ellipse(256 + Math.cos(a) * q, 256 + Math.sin(a) * q, s, s * (.6 + R() * .4), R() * 3, 0, TAU); x.fill(); } x.restore(); });
    const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }); m.color.setRGB(2.6, 2.7, 3); const s = new THREE.Sprite(m); s.position.copy(mp); s.scale.setScalar(7.5); world.add(s); glow(mp.clone().add(V(0, 0, 1)), 40, [.07, .09, .15], false); }
}

// =================================================================================================================
// THE APOTHECARY: a stone mortar and pestle, turmeric root and its powder, tulsi, amla. Health as something tended.
// =================================================================================================================
function apothecary() {
  const R = rng(5); S.exposure = 1.05; S.bloom = [.3, .2];
  glossFloor({ refl: .42, rough: .38, bump: .012 });
  look(27, V(-.2, 5.5, 9.7), V(-.2, .42, .25), V(0, .6, .9), .06);
  keyLight(0xffe4be, 800, V(-5.2, 10, 5), V(0, .3, 0), { angle: .46, size: 1.5 });
  sun(0xa6b7ff, 1.5, V(.62, .36, -.7), { spread: .1, ext: 7 }); sun(0xffb070, .4, V(-.9, .2, .25), { spread: .2, ext: 7, k: 10 }); dome(0xfff1e4, .5, { ext: 7 });
  // ---- mortar and pestle: grey granite, the pestle resting where the hand left it
  const granite = canvasTex(512, 512, (x, w) => { x.fillStyle = '#6a6763'; x.fillRect(0, 0, w, w); for (let i = 0; i < 30000; i++) { const g = 30 + R() * 190; x.fillStyle = `rgba(${g},${g * .98},${g * .95},${.3 + R() * .5})`; const s = .5 + R() * 2.4; x.fillRect(R() * w, R() * w, s, s); } }); granite.repeat.set(4, 2);
  const gb = noiseTex(512, 80, 4); gb.repeat.set(3, 2); const stone = std(0xb4b0aa, .7, { map: granite, bumpMap: gb, bumpScale: 2 });
  const mx = -.55, mz = -.35;
  add(lathe([[0, 0], [.78, 0], [.84, .04], [.82, .15], [.68, .3], [.7, .42], [1.02, .72], [1.22, 1.08], [1.28, 1.34], [1.265, 1.41], [1.2, 1.435], [1.14, 1.41], [1.08, 1.3], [.92, .98], [.6, .7], [0, .6]], 160), stone, V(mx, 0, mz));
  const powderB = noiseTex(256, 110, 3); powderB.repeat.set(3, 3); const powder = std(0xe19a06, .96, { side: THREE.DoubleSide, bumpMap: powderB, bumpScale: .8 });
  add(grid(90, 24, (s, t, p) => { const a = s * PI, r = .99 * t, x = r * Math.cos(a), z = r * Math.sin(a); p.set(x, .2 * Math.exp(-((x + .3) ** 2 + z * z) / .22) + (fbm(x * 4, 0, z * 4, 3) - .5) * .09 - .12 * r * r, z); }), powder, V(mx, 1.0, mz));
  add(lathe([[0, 0], [.2, .01], [.3, .12], [.33, .3], [.27, .6], [.17, 1.2], [.15, 2.2], [.19, 2.5], [.17, 2.62], [0, 2.66]], 64), stone, V(mx - .42, .91, mz - .15), { rot: [0, -.35, -1.17] });
  // ---- ground turmeric: a heap, its skirt of dust, the stain it leaves
  const hx = 1.85, hz = 1.2;
  add(grid(110, 40, (s, t, p) => { const a = s * PI, k = 1 + .32 * (fbm(Math.cos(a) * 1.5, 2, Math.sin(a) * 1.5, 3) - .4), r = .92 * t * k, h = .5 * Math.pow(1 - t, 1.25) * (1 - .18 * Math.exp(-t * t / .02)); p.set(r * Math.cos(a), h + (fbm(r * Math.cos(a) * 7, 3, r * Math.sin(a) * 7, 3) - .5) * .05 * (1 - t), r * Math.sin(a)); }), powder, V(hx, .004, hz));
  add(new THREE.PlaneGeometry(5, 5).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false, map: canvasTex(512, 512, (x, w) => { x.clearRect(0, 0, w, w); const g = x.createRadialGradient(w / 2, w / 2, w * .1, w / 2, w / 2, w * .36); g.addColorStop(0, 'rgba(226,150,8,.3)'); g.addColorStop(.5, 'rgba(226,150,8,.09)'); g.addColorStop(1, 'rgba(226,150,8,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { const a = R() * TAU, r = (.13 + Math.pow(R(), 2.4) * .33) * w; x.fillStyle = `rgba(236,${150 + R() * 50},10,${.45 * (1 - r / (w * .5))})`; const s = .5 + R() * 1.1; x.fillRect(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r, s, s); } }) }), V(hx, .003, hz), { cast: false });
  instances(new THREE.IcosahedronGeometry(1, 0), std(0xffffff, 1), 900, (i, d, c) => { const a = R() * TAU, r = .86 + Math.pow(R(), 3) * .9; d.position.set(hx + Math.cos(a) * r, .006, hz + Math.sin(a) * r * .85); d.rotation.set(R() * 6, R() * 6, R() * 6); d.scale.setScalar(.003 + R() * R() * .011); hsl(c, .105 + R() * .02, .96, .44 + R() * .1); });
  // ---- turmeric root: ringed, knuckled fingers; one cut to show its colour
  const skinB = noiseTex(256, 40, 4), tm = std(0xffffff, .82, { vertexColors: true, bumpMap: skinB, bumpScale: .9 }), skin = std(0x80562a, .85, { bumpMap: skinB, bumpScale: .9 });
  const cutT = canvasTex(256, 256, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, '#f6a41c'); g.addColorStop(.55, '#ee8a08'); g.addColorStop(.68, '#c96300'); g.addColorStop(.74, '#f0940f'); g.addColorStop(.94, '#e88408'); g.addColorStop(1, '#8a5a26'); x.fillStyle = g; x.fillRect(0, 0, w, w); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(255,220,120,${R() * .12})`; x.fillRect(R() * w, R() * w, 2, 2); } });
  const cutM = std(0xffffff, .55, { map: cutT, emissive: 0x140700 }), end = v => Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, v * 6), 2)));
  const finger = (pos, ry, L, r0, cut, rz = 0) => { const nr = Math.round(L * 9), b1 = (R() - .5) * .9, b2 = (R() - .5) * .8, sd = R() * 50, g = new THREE.Group(); g.position.copy(pos).add(V(0, r0 * .92, 0)); g.rotation.set(0, ry, rz); world.add(g);
    add(round(30, 48, (ph, t, p, c) => { const tw = t + .035 * Math.sin(t * 23 + sd) + .02 * Math.sin(ph + sd), node = Math.exp(-Math.pow((fr(tw * nr + .5) - .5) / .09, 2)), kn = (fbm(t * 5 + sd, Math.cos(ph) * 1.3, Math.sin(ph) * 1.3, 3) - .5) * (cut ? 1 - sstep(.82, 1, t) : 1), r = r0 * end(t) * (cut ? 1 : end(1 - t)) * (.82 + .18 * Math.sin(PI * Math.pow(t, .7))) * (1 + .07 * node + .34 * kn);
      p.set((t - .5) * L, r * Math.sin(ph) + L * b1 * Math.sin(PI * t) * .12, r * Math.cos(ph) + L * b2 * Math.sin(PI * t * 1.6) * .12); const m = .72 + .56 * fbm(t * 16 + sd, ph * 2, 1, 3); const dirt = sstep(.5, .75, fbm(t * 7 + sd, ph * 1.5, 4, 3)) * .35; rgb(c, (.56 * m - .2 * node) * (1 - dirt), (.37 * m - .15 * node) * (1 - dirt), (.15 * m - .06 * node) * (1 - dirt * .8)); }), tm, null, { parent: g });
    for (let i = 0; i < 3; i++) { const t = .2 + R() * .6, ph = (R() - .5) * 2.4; add(round(12, 8, (q, v, p, c) => { const r = .5 * r0 * Math.sqrt(Math.max(0, 1 - v * v)); p.set(r * Math.cos(q), v * r0 * .6, r * Math.sin(q)); rgb(c, .5, .33, .15); }), tm, V((t - .5) * L, Math.cos(ph) * r0 * .78, Math.sin(ph) * r0 * .78), { parent: g, rot: [ph, 0, -.5] }); }
    if (cut) add(new THREE.CircleGeometry(r0 * .88, 40).rotateY(PI / 2), cutM, V(L / 2 + .001, 0, L * b2 * Math.sin(PI * 1.6) * .12), { parent: g, cast: false }); };
  finger(V(-3.0, 0, 1.15), -2.36, 1.25, .19, true); finger(V(-2.45, 0, 2.1), -.3, 1.0, .165, false); finger(V(-2.3, 0, .4), 2.6, .85, .15, false); finger(V(-3.3, 0, 2.5), .5, .8, .14, false);
  add(new THREE.CylinderGeometry(.16, .165, .07, 40, 1), [skin, cutM, cutM], V(-1.75, .035, 2.55), { rot: [0, .4, 0] });
  add(new THREE.CylinderGeometry(.15, .155, .06, 40, 1), [skin, cutM, cutM], V(-1.52, .075, 2.72), { rot: [.32, 1.1, 0] });
  // ---- amla: pale, faintly ribbed, a little light held under the skin
  const amT = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#bfcb6c'; x.fillRect(0, 0, w, h); for (let i = 0; i <= 6; i++) { const g = x.createLinearGradient(w * i / 6 - 5, 0, w * i / 6 + 5, 0); g.addColorStop(0, 'rgba(232,240,176,0)'); g.addColorStop(.5, 'rgba(236,243,186,.5)'); g.addColorStop(1, 'rgba(232,240,176,0)'); x.fillStyle = g; x.fillRect(w * i / 6 - 5, 0, 10, h); } for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${R() < .5 ? '240,245,190' : '120,130,40'},${R() * .25})`; x.fillRect(R() * w, R() * h, 1.5, 1.5); } });
  const amla = displace(new THREE.SphereGeometry(1, 60, 40), v => { const a = Math.atan2(v.z, v.x); v.multiplyScalar(1 - .014 * Math.pow(Math.abs(Math.cos(a * 3)), 16) - .1 * Math.exp(-(1 - v.y) * 26)); v.y *= .92; }), amM = new THREE.MeshPhysicalMaterial({ map: amT, roughness: .26, clearcoat: .6, clearcoatRoughness: .25, emissive: 0x2c3608, emissiveIntensity: .55, emissiveMap: amT });
  [[2.6, -.6, .27, 0], [3.14, -.6, .27, 0], [2.87, -1.07, .27, 0], [2.87, -.757, .26, .43], [2.1, -.1, .25, 0], [3.6, -.12, .26, 0]].forEach(([x, z, s, up]) => add(amla, amM, V(x, s * .92 + up, z), { scale: s, rot: [(R() - .5) * .8, R() * 6, (R() - .5) * .8] }));
  // ---- tulsi: a cut sprig, leaves in facing pairs, its flower spike, a few leaves let fall
  const tt = leafTex('#2f5a26', '#4a7f38', 'rgba(176,206,138,.6)', 6), tl = new THREE.MeshPhysicalMaterial({ map: tt, roughness: .55, side: THREE.DoubleSide, bumpMap: tt, bumpScale: .5, sheen: .5, sheenColor: new THREE.Color(0x9fd070), emissiveMap: tt, emissive: 0xffffff, emissiveIntensity: .03 });
  const lo = { droop: .22, fold: .4, wave: .45, tip: .72, serr: .09, nu: 10, nv: 28 }, tg = leafGeo(.52, .34, lo), tg2 = leafGeo(.52, .34, { ...lo, droop: -.1 });
  const stem = new THREE.CatmullRomCurve3([V(-1.35, .04, 2.75), V(-.6, .14, 2.45), V(.15, .2, 2.4), V(.85, .3, 2.62)]);
  add(tubeG(stem, 40, 8, t => .026 - .01 * t), std(0x4a3a3a, .7), null);
  for (let i = 0; i < 6; i++) { const t = .12 + i * .15, p = stem.getPointAt(t), T = stem.getTangentAt(t), side = V().crossVectors(T, UP).normalize(), up = V().crossVectors(side, T).normalize(), s = .72 + i * .06 - (i > 4 ? .3 : 0);
    for (const sd of [-1, 1]) { const roll = sd * (i % 2 ? .6 : 1.36) + (R() - .5) * .3, rad = up.clone().multiplyScalar(Math.cos(roll)).addScaledVector(side, Math.sin(roll)); orient(add(tg, tl, p, { scale: s }), rad.addScaledVector(T, .45), UP.clone().addScaledVector(T, .5)); } }
  { const p = stem.getPoint(1), d = stem.getTangent(1), q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().add(V(0, .35, 0)).normalize());
    instances(budGeo(), std(0xffffff, .7, { vertexColors: true }), 72, (i, o, c) => { const wh = Math.floor(i / 6), j = i % 6, a = j / 6 * TAU + wh * .5, y = .05 + wh * .05; o.position.set(Math.cos(a) * .02, y, Math.sin(a) * .02).applyQuaternion(q).add(p); o.quaternion.copy(q).multiply(new THREE.Quaternion().setFromUnitVectors(UP, V(Math.cos(a), .45, Math.sin(a)).normalize())); o.scale.set(.03, .06 - wh * .003, .03); hsl(c, .8, .22, .36 + R() * .1); });
    add(tubeG(new THREE.LineCurve3(p, p.clone().add(V(0, .68, 0).applyQuaternion(q))), 6, 6, t => .012 - .006 * t), std(0x4a3a3a, .7), null); }
  [[1.2, 3.25, .4], [-2.0, 3.1, 2.2], [.2, 3.35, 4.1], [3.4, 2.4, 1.2]].forEach(([x, z, r]) => add(tg2, tl, V(x, .012, z), { rot: [0, r, 0], scale: .85 }));
}

// =================================================================================================================
// NINE BEADS: a small mala for the Numerology section. Nine rudraksha for the nine numbers, knotted on red thread, the bead of
// the person's own number cast in gold, and the sumeru: the great bead where counting begins and ends, with its crown and tassel.
// =================================================================================================================
function worley(x, y, z) { // distance to the nearest and second nearest of a set of scattered points, and which one was nearest
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let f1 = 9, f2 = 9, id = 0;
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = xi + i, b = yi + j, c = zi + k, h = h3(a, b, c), dx = a + h - x, dy = b + h3(b, c, a + 17) - y, dz = c + h3(c, a, b + 31) - z, d = dx * dx + dy * dy + dz * dz; if (d < f1) { f2 = f1; f1 = d; id = h; } else if (d < f2) f2 = d; }
  return [Math.sqrt(f1), Math.sqrt(f2), id];
}
function rudraksha(seed, { nu = 460, nv = 300, mukhi = 5, worn = 0 } = {}) { // the stone of the rudraksha fruit: five clefts pole to pole, and between them a knotted, thorny relief worn smooth on top
  const g = round(nu, nv, (ph, t, p, c) => {
    const la = (t - .5) * PI, cl = Math.cos(la), sl = Math.sin(la), X = cl * Math.cos(ph), Y = sl, Z = cl * Math.sin(ph), o = seed * 7.31;
    const u = ph * mukhi / TAU + (n3(X * 1.4 + o, Y * 1.6, Z * 1.4) - .5) * .1 + (n3(X * 7 + o, Y * 8, Z * 7) - .5) * .045, dg = Math.abs(u - Math.round(u)) * TAU / mukhi * Math.max(.25, cl);
    const wx = (fbm(X * 3 + o, Y * 3, Z * 3, 3) - .5) * .55, wy = (fbm(X * 3 + 9, Y * 3 + o, Z * 3, 3) - .5) * .55, wz = (fbm(X * 3, Y * 3 + 5, Z * 3 + o, 3) - .5) * .55;
    const [a1, a2, id] = worley((X + wx) * 3.7 + o, (Y + wy) * 3.0, (Z + wz) * 3.7), [b1, b2] = worley((X + wx * .6) * 8.5 + 3, (Y + wy * .6) * 7.5 + o, (Z + wz * .6) * 8.5);
    const cell = Math.pow(sstep(0, .5, a2 - a1), .62), thorn = sstep(.75, .05, a1), small = Math.pow(sstep(0, .42, b2 - b1), .7), fine = fbm(X * 19 + o, Y * 19, Z * 19, 3) - .5;
    const cleft = Math.exp(-Math.pow(dg / .026, 2)), lip = Math.exp(-Math.pow((dg - .08) / .042, 2)), far = sstep(.02, .15, dg);
    const h = far * (cell * (.066 + .03 * id) + thorn * .018 + small * .022 * (1 - worn)) + lip * .05 * (.75 + .5 * small * (1 - worn)) - cleft * .1 + (fine * .017 + (n3(X * 46 + o, Y * 46, Z * 46) - .5) * .0075) * (1 - worn);
    const pole = sstep(.8, 1, Math.abs(sl)), r = .885 + h * (1 - .75 * pole);
    // the ends sink towards the hole the thread runs through
    const sink = .2 * Math.pow(sstep(.86, 1, Math.abs(sl)), 1.4) * Math.sign(sl), hole = Math.max(.085, r * cl);
    p.set(hole * Math.cos(ph), (r * sl * .95 - sink), hole * Math.sin(ph));
    const hi = clamp((h + .02) / .145), cav = (.26 + .74 * sstep(-.02, .07, h)) * (.5 + .5 * Math.max(cell, lip)) * (.7 + .3 * small) * (1 - .5 * cleft), tone = .86 + .28 * fbm(X * 1.7 + o, Y * 1.7 + 4, Z * 1.7, 3) , pale = pole * .3;
    rgb(c, (lerp(.36, .69, hi) + pale) * cav * tone, (lerp(.12, .335, hi) + pale * .8) * cav * tone, (lerp(.06, .17, hi) + pale * .6) * cav * tone);
  });
  return g;
}
function cordG(curve, seg, r, turns, plies = 3) { // thread laid up from three strands: each strand shows as a rounded ridge that winds along it
  return tubeG(curve, seg, 27, (t, ph) => { const w = Math.abs(Math.cos((ph - t * turns * TAU / plies * 1) * plies / 2)); return r * (.66 + .37 * Math.pow(w, .5)); },
    (t, ph, c) => { const w = Math.abs(Math.cos((ph - t * turns * TAU / plies) * plies / 2)), k = .3 + .7 * Math.pow(w, .6); rgb(c, .74 * k, .02 * k, .05 * k); });
}
function beads() {
  const R = rng(41); S.exposure = 1.0; S.bloom = [0, 0];
  look(24, V(.2, 28.2, 17.4), V(.2, .1, 2.02), V(.1, 1.3, 2.0), .08);
  keyLight(0xfff0dc, 2700, V(-7.2, 17.5, -2.2), V(0, 0, 1.4), { angle: .62, pen: 1, size: 2.0 });
  sun(0xffe2c4, .55, V(.8, .42, .5), { spread: .35, ext: 9 }); sun(0xdfe6ff, .5, V(.35, .5, -.8), { spread: .3, ext: 9, k: 10 }); dome(0xfff4e8, 1.25, { ext: 9, minY: .12 });
  world.traverse(o => { if (o.isLight && o.shadow) { o.shadow.normalBias = .004; o.shadow.bias = -.0005; } });
  const NUM = +(Q.get('num') || 2);                                                        // the number whose bead is gold
  // ---- the thread's path: out of the sumeru's crown, round the ring, and back into it
  const A = 4.42, B = 2.72, zc = -1.55, y0 = .9, zS = zc + B + 1.02, pts = [];
  pts.push(V(.03, 1.36, zS + .3), V(.1, 1.3, zS));
  for (let i = 0; i <= 26; i++) { const d = lerp(.36, TAU - .36, i / 26), e = Math.exp(-Math.pow(Math.min(d, TAU - d) / .5, 2)); pts.push(V(A * Math.sin(d) * (1 - .22 * e) + (R() - .5) * .07, y0 + .1 * e, zc + B * Math.cos(d) + .34 * e + (R() - .5) * .07)); }
  pts.push(V(-.1, 1.3, zS), V(-.03, 1.36, zS + .3));
  const path = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = path.getLength(), s0 = 2.02, pitch = (L - 2 * s0) / 8;
  const threadM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .62, sheen: .6, sheenRoughness: .45, sheenColor: new THREE.Color(0xd8202a), bumpMap: noiseTex(256, 60, 3), bumpScale: .5 });
  add(cordG(path, 5200, .104, L / .092), threadM);
  // stray fibres, the way spun cotton always has them
  { const hair = new THREE.CylinderGeometry(1, .4, 1, 3, 1).translate(0, .5, 0), hm = std(0xffffff, .7);
    instances(hair, hm, 2600, (i, d, c) => { const t = R(), P = path.getPointAt(t), T = path.getTangentAt(t), n = V(R() - .5, R() - .5, R() - .5).cross(T).normalize(); d.position.copy(P).addScaledVector(n, .075); d.quaternion.setFromUnitVectors(UP, n.multiplyScalar(.6 + R()).addScaledVector(T, (R() - .5) * 2.4).normalize()); d.scale.set(.0028, .05 + R() * .09, .0028); hsl(c, .985, .88, .3 + R() * .12); }); }
  // ---- nine beads, each one its own stone, a knot between every two
  const wood = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .54, clearcoat: .16, clearcoatRoughness: .4, specularIntensity: .5, bumpMap: (t => { t.repeat.set(3, 2); return t; })(noiseTex(512, 110, 4)), bumpScale: 1.5, envMap: ENV, envMapIntensity: .4 });
  const goldM = o => new THREE.MeshPhysicalMaterial({ color: 0xe9a53c, metalness: 1, roughness: .25, envMap: ENV, envMapIntensity: 1.25, ...o });
  const stones = Array.from({ length: 5 }, (_, i) => rudraksha(i + 1)), frame = (o, P, T, roll) => { o.position.copy(P); o.quaternion.setFromUnitVectors(UP, T); o.rotateY(roll); return o; };
  for (let i = 0; i < 9; i++) { const t = (s0 + pitch * i) / L, P = path.getPointAt(t), T = path.getTangentAt(t), own = i + 1 === NUM, s = 1.0 + (R() - .5) * .07;
    let g = stones[i % 5]; if (own) { g = rudraksha(8, { worn: .8 }); g.deleteAttribute('color'); }
    const m = add(g, own ? goldM({ bumpMap: noiseTex(256, 70, 3), bumpScale: .1, roughness: .27 }) : wood, null, { scale: [s, s * (.96 + R() * .06), s] }); frame(m, P, T.clone().add(V((R() - .5) * .08, (R() - .5) * .08, (R() - .5) * .08)).normalize(), R() * TAU); }
  const trefoil = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * TAU; return V((2 + Math.cos(3 * a)) * Math.cos(2 * a) * .52, Math.sin(3 * a) * .82, (2 + Math.cos(3 * a)) * Math.sin(2 * a) * .52); }), true);
  const knot = tubeG(trefoil, 720, 24, (t, ph) => .84 * (.68 + .35 * Math.pow(Math.abs(Math.cos((ph - t * 92) * 1.5)), .5)), (t, ph, c) => { const k = .3 + .7 * Math.pow(Math.abs(Math.cos((ph - t * 92) * 1.5)), .6); rgb(c, .74 * k, .02 * k, .05 * k); }, true);
  const tie = (P, T, s = 1) => frame(add(knot, threadM, null, { scale: .112 * s }), P, T, R() * TAU);
  for (let i = -1; i < 9; i++) { const t = (s0 + pitch * (i + .5)) / L; tie(path.getPointAt(t), path.getTangentAt(t), .94 + R() * .14); }
  // ---- the sumeru
  const G = new THREE.Group(), dir = V(.05, -.235, 1).normalize(); G.position.set(0, 1.43, zS + .02); G.quaternion.setFromUnitVectors(UP, dir); world.add(G);
  const inG = (g, m, y = 0, o = {}) => add(g, m, V(0, y, 0), { parent: G, ...o }), gold = goldM({ bumpMap: noiseTex(256, 50, 3), bumpScale: .1 }), deep = goldM({ color: 0xd8902c, roughness: .34 });
  const pearls = (r, y, n, s, m = gold, sy = 1) => { const g = new THREE.SphereGeometry(s, 18, 14); for (let i = 0; i < n; i++) { const a = i / n * TAU; add(g, m, V(r * Math.cos(a), y, r * Math.sin(a)), { parent: G, scale: [1, sy, 1] }); } };
  const wire = (r, y, s, m = gold) => inG(new THREE.TorusGeometry(r, s, 14, 120).rotateX(PI / 2), m, y);
  const rope = (r, y, s, n) => inG(tubeG(new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => V(r * Math.cos(i / 48 * TAU), 0, r * Math.sin(i / 48 * TAU))), true), n * 8, 14, (t, ph) => s * (.7 + .34 * Math.abs(Math.cos((ph - t * n * PI)))), null, true), gold, y);
  // its crown: Meru in three steps, the thread going in at the peak
  inG(lathe([[.1, -.2], [.2, -.2], [.225, -.17], [.215, -.12], [.19, -.1], [.3, -.075], [.335, -.05], [.335, -.01], [.3, .02], [.42, .045], [.455, .075], [.455, .115], [.42, .14], [.54, .17], [.57, .2], [.57, .24], [.5, .27], [.3, .28]], 128), gold); pearls(.335, -.03, 26, .034); pearls(.572, .22, 46, .034);
  const RB = 1.24, yB = .26 + RB * .86;                                                      // the great bead
  const big = rudraksha(11, { nu: 640, nv: 420 }); inG(big, wood, yB, { scale: RB, rot: [0, 1.1, 0] });
  // lotus cups that hold it: raised petals over a plain shell, a line of granules at the lip
  const cup = (y, up) => { const n = 12, a0 = .06, a1 = .86;
    const shell = round(n * 16, 60, (ph, t, p) => { const u = fr(ph * n / TAU) - .5, edge = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u) * 2, 2.2))), a = lerp(a0, a1 * (.83 + .17 * edge), t), rib = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u) * 2, 3)), .5), vein = Math.exp(-Math.pow(u / .05, 2)) * .02, r = 1.085 + .05 * rib * Math.sin(PI * Math.min(1, t * 1.15) * .9) + vein * sstep(.1, .5, t) * (1 - sstep(.8, 1, t)) + .02 * sstep(.93, 1, t); p.set(r * Math.sin(a) * Math.cos(ph) * RB, -r * Math.cos(a) * RB * .95 * up, r * Math.sin(a) * Math.sin(ph) * RB); });
    const m = goldM({ side: THREE.DoubleSide, bumpMap: noiseTex(256, 60, 3), bumpScale: .1, roughness: .22 }); inG(shell, m, y);
    const g = new THREE.SphereGeometry(.03, 14, 10); for (let i = 0; i < n * 9; i++) { const ph = i / (n * 9) * TAU, u = fr(ph * n / TAU) - .5, edge = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u) * 2, 2.2))), a = a1 * (.83 + .17 * edge) + .012, r = 1.125; add(g, gold, V(r * Math.sin(a) * Math.cos(ph) * RB, y - r * Math.cos(a) * RB * .95 * up, r * Math.sin(a) * Math.sin(ph) * RB), { parent: G }); } };
  cup(yB + .07, 1); cup(yB - .02, -1);
  // below it the bell, stepped like the crown, engraved with standing petals
  const yN = yB + RB * .93; rope(.36, yN + .0, .055, 26); inG(lathe([[.28, -.06], [.31, 0], [.3, .05], [.25, .09], [.25, .13], [.33, .16]], 96), gold, yN); pearls(.31, yN + .125, 24, .04);
  { const prof = [[.3, 0], [.4, .03], [.47, .1], [.52, .2], [.56, .34], [.6, .5], [.655, .64], [.72, .74], [.745, .78], [.735, .83], [.69, .85], [.6, .83], [.5, .7]], cv = new THREE.CatmullRomCurve3(prof.map(([r, y]) => V(r, y, 0)), false, 'centripetal'), n = 16;
    inG(round(n * 18, 160, (ph, t, p) => { const q = cv.getPointAt(t), u = fr(ph * n / TAU) - .5, yy = q.y, w = .46 * Math.pow(Math.max(0, 1 - Math.pow((yy - .12) / .46, 2)), .6), k = yy > .1 && yy < .6 && t < .7 ? sstep(w, w - .1, Math.abs(u)) * .03 - Math.exp(-Math.pow((Math.abs(u) - w) / .045, 2)) * .02 : 0; p.set((q.x + k) * Math.cos(ph), q.y, (q.x + k) * Math.sin(ph)); }), goldM({ side: THREE.DoubleSide, bumpMap: noiseTex(256, 60, 3), bumpScale: .1 }), yN + .15); }
  const yM = yN + .15; wire(.665, yM + .635, .016);
  { const ruby = new THREE.MeshPhysicalMaterial({ color: 0x5e000c, roughness: .08, clearcoat: 1, clearcoatRoughness: .04, envMap: ENV, envMapIntensity: .8, emissive: 0x1c0003 }), st = new THREE.SphereGeometry(1, 20, 14), bz = new THREE.TorusGeometry(1, .2, 10, 28), set = (r, y, n, k, lean) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, o = new THREE.Group(); o.position.set(r * Math.cos(a), y, r * Math.sin(a)); o.quaternion.setFromUnitVectors(V(0, 0, 1), V(Math.cos(a), lean, Math.sin(a)).normalize()); o.scale.setScalar(k); G.add(o); add(st, ruby, null, { parent: o, scale: [.95, .95, .6] }); add(bz, gold, null, { parent: o }); } };
    set(.697, yM + .69, 26, .052, -.75); set(.43, .11, 20, .034, -.2); } pearls(.755, yM + .795, 52, .042); wire(.742, yM + .752, .014);
  // ---- the tassel: some two thousand silk threads, bound with gold where they leave the bell
  { const M = V(0, yM + .74, 0).applyMatrix4(new THREE.Matrix4().compose(G.position, G.quaternion, V(1, 1, 1))), f = V(dir.x, 0, dir.z).normalize(), side = V(f.z, 0, -f.x), parts = [], I = new THREE.Matrix4(), nT = 2100, LT = 3.35, bend = .62;
    for (let i = 0; i < nT; i++) { const al = R() * TAU, rho = Math.sqrt(R()) * .56, up = Math.sin(al) * rho / .56, lat = Math.cos(al) * rho, len = LT * (.93 + R() * .1) * (1 - .05 * Math.abs(lat)), w1 = R() * 6, w2 = (R() - .5) * .11, w3 = (R() - .5) * .16, tone = .55 + .5 * R() , n = 22, P = [];
      const strand = .1 * Math.sin(lat * 23 + 1.3) * (1 - .3 * R());                       // the threads hang in locks, not one by one
      for (let k = 0; k <= n; k++) { const t = k / n, x = lat * (1 + .75 * t + .25 * t * t) + strand * t * .7 + bend * t * t + w2 * Math.sin(t * 5 + w1) * t + w3 * t * t, h = .62 * (1 - .52 * t) * Math.sqrt(Math.max(0, 1 - Math.pow(lat / .6, 2) * .85)), yy = lerp(M.y + up * .5, .022 + h * (.5 + .5 * up), sstep(0, .5, t)) + .012 * Math.sin(t * 9 + w1); P.push(M.clone().addScaledVector(f, len * t).addScaledVector(side, x).setY(Math.max(.014, yy))); }
      const cv = { }, r = .0105 + R() * .004; const pos = P, g = grid(5, n, (s, t, p, c) => { const k = Math.round(t * n), a = pos[Math.max(0, k - 1)], b = pos[Math.min(n, k + 1)], T = b.clone().sub(a).normalize(), N = V(T.z, 0, -T.x).normalize(), Bn = V().crossVectors(T, N), ph = s * PI; p.copy(pos[k]).addScaledVector(N, r * Math.cos(ph)).addScaledVector(Bn, -r * Math.sin(ph)); const dk = tone * (.62 + .38 * sstep(0, .22, t)) * (.75 + .25 * (up * .5 + .5)); rgb(c, .74 * dk, .018 * dk, .055 * dk); });
      parts.push([closeSeam(g, 5, n), I]); }
    add(merge(parts), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .36, sheen: .6, sheenRoughness: .35, sheenColor: new THREE.Color(0xe02030), envMap: ENV, envMapIntensity: .45 })); }
}

// ---------------------------------------------------------------- film: many renders averaged, then glow, tone and grain
const T0 = Date.now(), tick = () => new Promise(r => setTimeout(r, 0));
({ varmala, shoot, banyan, apothecary, beads })[which]();
if (MATTE) { world.traverse(o => { if (o.isSpotLight) { o.shadow.camera.near = o.position.distanceTo(o.target.position) * .5; o.shadow.camera.updateProjectionMatrix(); } if (o.isDirectionalLight || o.isSpotLight) { o.shadow.normalBias = Math.min(o.shadow.normalBias, .008); } });
  scene.fog = null; scene.background = null; scene.environmentIntensity = Math.max(scene.environmentIntensity, .5); scene.add(new THREE.HemisphereLight(0xfff6ea, 0xf2d9b0, 1.1)); }
else if (!scene.fog) scene.fog = new THREE.Fog(0x000000, 11, 25);
camera.updateProjectionMatrix(); camera.updateMatrixWorld();
const gl = renderer.getContext(), floatOK = renderer.extensions.has('EXT_color_buffer_float'), RT = (w, h, type, depth, filter = THREE.LinearFilter) => new THREE.WebGLRenderTarget(w, h, { type, format: THREE.RGBAFormat, minFilter: filter, magFilter: filter, depthBuffer: depth });
const rtScene = RT(W, H, THREE.HalfFloatType, true), rtRefl = RT(W >> 1, H >> 1, THREE.HalfFloatType, true), accT = floatOK ? THREE.FloatType : THREE.HalfFloatType;
let accA = RT(W, H, accT, false, THREE.NearestFilter), accB = RT(W, H, accT, false, THREE.NearestFilter); const rtRes = RT(W, H, THREE.HalfFloatType, false), bw = W >> 2, bh = H >> 2, b0 = RT(bw, bh, THREE.HalfFloatType, false), b1 = RT(bw, bh, THREE.HalfFloatType, false), b2 = RT(bw, bh, THREE.HalfFloatType, false);
FU.tRefl.value = rtRefl.texture;
const fsS = new THREE.Scene(), fsC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsQ = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); fsQ.frustumCulled = false; fsS.add(fsQ);
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
const pass = (m, target, u) => { for (const k in u) m.uniforms[k].value = u[k]; fsQ.material = m; renderer.setRenderTarget(target); renderer.render(fsS, fsC); };
const accM = mk('uniform sampler2D a, b; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(a, vUv).rgb + min(texture2D(b, vUv).rgb, vec3(60.)), 1.); }', { a: { value: null }, b: { value: null } });
const resM = mk('uniform sampler2D a; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(a, vUv).rgb * k, 1.); }', { a: { value: null }, k: { value: 1 } });
const briM = mk('uniform sampler2D a; uniform vec2 px; uniform float th; varying vec2 vUv; void main(){ vec3 c = (texture2D(a, vUv + px * vec2(-1., -1.)).rgb + texture2D(a, vUv + px * vec2(1., -1.)).rgb + texture2D(a, vUv + px * vec2(-1., 1.)).rgb + texture2D(a, vUv + px).rgb) * .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th * 2.5, l), 1.); }', { a: { value: null }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, th: { value: 1 } });
const blurM = mk('uniform sampler2D a; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(a, vUv).rgb * .227027; c += (texture2D(a, vUv + d * 1.3846).rgb + texture2D(a, vUv - d * 1.3846).rgb) * .316216; c += (texture2D(a, vUv + d * 3.2308).rgb + texture2D(a, vUv - d * 3.2308).rgb) * .07027; gl_FragColor = vec4(c, 1.); }', { a: { value: null }, d: { value: new THREE.Vector2() } });
const finM = mk(`uniform sampler2D a, t1, t2; uniform float ex, g1, g2, vig; varying vec2 vUv;
vec3 fit(vec3 v){ vec3 p = v * (v + .0245786) - .000090537, q = v * (.983729 * v + .432951) + .238081; return p / q; }
vec3 aces(vec3 c){ c *= ex / .6; c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = fit(c); c = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c; return clamp(c, 0., 1.); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec3 c = texture2D(a, vUv).rgb + texture2D(t1, vUv).rgb * g1 + texture2D(t2, vUv).rgb * g2;
  float d = length((vUv - vec2(.5, .5)) / vec2(.6, .72)); c *= 1. - vig * smoothstep(.6, 1., d);              // fall away into the black of the page
  c = aces(c); c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
  c += (hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx * 1.7) - 1.) * .011; gl_FragColor = vec4(c, 1.); }`, { a: { value: null }, t1: { value: null }, t2: { value: null }, ex: { value: 1 }, g1: { value: 0 }, g2: { value: 0 }, vig: { value: 1 } });

const base = camera.position.clone(), right = V(1, 0, 0).applyQuaternion(camera.quaternion), upv = V(0, 1, 0).applyQuaternion(camera.quaternion), fwd = V(0, 0, -1).applyQuaternion(camera.quaternion), fd = S.focus.clone().sub(base).dot(fwd);
const PR = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41], R0 = rng(99), rot = PR.map(() => R0()), hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
let tris = 0;
if (MATTE) await matte();
else {
renderer.setRenderTarget(accA); renderer.clear();
for (let i = 0; i < NF; i++) {
  const u = k => fr(hal(i + 1, PR[k]) + rot[k]), tent = v => v < .5 ? Math.sqrt(2 * v) - 1 : 1 - Math.sqrt(2 - 2 * v);
  for (const f of rig) f(u);
  const lr = Math.sqrt(u(2)) * S.aperture, la = u(3) * TAU, ox = lr * Math.cos(la), oy = lr * Math.sin(la);
  camera.position.copy(base).addScaledVector(right, ox).addScaledVector(upv, oy); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  const e = camera.projectionMatrix.elements; e[8] -= ox * e[0] / fd + 2 * tent(u(0)) * .8 / W; e[9] -= oy * e[5] / fd + 2 * tent(u(1)) * .8 / H; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  if (S.refl) { const bg = scene.background; world.scale.y = -1; S.floor.visible = false; scene.background = null; renderer.setRenderTarget(rtRefl); renderer.render(scene, camera); world.scale.y = 1; S.floor.visible = true; scene.background = bg;
    const r = Math.sqrt(u(11)), a = u(12) * TAU; FU.uJit.value.set(r * Math.cos(a) * .0016, r * Math.sin(a) * .0055); }
  renderer.setRenderTarget(rtScene); renderer.render(scene, camera); tris = renderer.info.render.triangles;
  pass(accM, accB, { a: accA.texture, b: rtScene.texture }); [accA, accB] = [accB, accA];
  if (i % 4 === 3) { gl.finish(); await tick(); }
}
pass(resM, rtRes, { a: accA.texture, k: 1 / NF });
pass(briM, b0, { a: rtRes.texture, th: S.bloomTh }); pass(blurM, b1, { a: b0.texture, d: new THREE.Vector2(1 / bw, 0) }); pass(blurM, b0, { a: b1.texture, d: new THREE.Vector2(0, 1 / bh) });
pass(blurM, b1, { a: b0.texture, d: new THREE.Vector2(2 / bw, 0) }); pass(blurM, b2, { a: b1.texture, d: new THREE.Vector2(0, 2 / bh) });
for (const st of [4, 8]) { pass(blurM, b1, { a: b2.texture, d: new THREE.Vector2(st / bw, 0) }); pass(blurM, b2, { a: b1.texture, d: new THREE.Vector2(0, st / bh) }); }
pass(finM, null, { a: rtRes.texture, t1: b0.texture, t2: b2.texture, ex: S.exposure, g1: S.bloom[0], g2: S.bloom[1], vig: S.vig });
gl.finish();
{ const dbg = gl.getExtension('WEBGL_debug_renderer_info'), lg = document.getElementById('log'); if (lg) lg.textContent += `ok ${which} n=${NF} ${W}x${H} float=${floatOK} tris=${tris} ms=${Date.now() - T0} gpu=${dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '?'}`; }
}
document.title = 'done';

// ---------------------------------------------------------------- a cut-out: the things with their own edges, and the shadow they lay on whatever is under them
// Three averages are kept: the things alone (with coverage), the things on a white ground, and the bare white ground. The second less the first is
// the ground as seen; divided by the third it is how much light the shadow leaves. That holds on any paper, whatever its colour.
async function matte() {
  const tri = () => new THREE.WebGLRenderTarget(W, H, { type: accT, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  let O = [accA, accB], F = [tri(), tri()], E = [tri(), tri()]; for (const t of [...O, ...F, ...E]) { renderer.setClearColor(0, 0); renderer.setRenderTarget(t); renderer.clear(); }
  const sum = mk('uniform sampler2D a, b; varying vec2 vUv; void main(){ vec4 v = texture2D(b, vUv); gl_FragColor = texture2D(a, vUv) + vec4(min(v.rgb, vec3(40.)), v.a); }', { a: { value: null }, b: { value: null } });
  const gm = new THREE.MeshLambertMaterial({ color: 0xffffff }), ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300).rotateX(-PI / 2), gm), bare = new THREE.Mesh(ground.geometry, gm); ground.receiveShadow = true; ground.visible = bare.visible = false; scene.add(ground, bare);
  const keep = (P, src) => { pass(sum, P[1], { a: P[0].texture, b: src }); P.reverse(); };
  for (let i = 0; i < NF; i++) {
    const u = k => fr(hal(i + 1, PR[k]) + rot[k]), tent = v => v < .5 ? Math.sqrt(2 * v) - 1 : 1 - Math.sqrt(2 - 2 * v);
    for (const f of rig) f(u);
    const lr = Math.sqrt(u(2)) * S.aperture, la = u(3) * TAU, ox = lr * Math.cos(la), oy = lr * Math.sin(la);
    camera.position.copy(base).addScaledVector(right, ox).addScaledVector(upv, oy); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    const e = camera.projectionMatrix.elements; e[8] -= ox * e[0] / fd + 2 * tent(u(0)) * .8 / W; e[9] -= oy * e[5] / fd + 2 * tent(u(1)) * .8 / H; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const shot = P => { renderer.setClearColor(0, 0); renderer.setRenderTarget(rtScene); renderer.clear(); renderer.render(scene, camera); keep(P, rtScene.texture); };
    renderer.shadowMap.autoUpdate = true; shot(O); tris = renderer.info.render.triangles; renderer.shadowMap.autoUpdate = false;
    ground.visible = true; shot(F); ground.visible = false;
    world.traverse(o => { if (o.isMesh || o.isSprite || o.isPoints) { o.userData.v = o.visible; o.visible = false; } }); bare.visible = true; shot(E); bare.visible = false; world.traverse(o => { if (o.userData.v !== undefined) o.visible = o.userData.v; });
    if (i % 2 === 1) { gl.finish(); await tick(); }
  }
  const out = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false });
  const fin = mk(`uniform sampler2D o, f, g; uniform float k, ex, sh; uniform vec3 tint; varying vec2 vUv;
vec3 fit(vec3 v){ vec3 p = v * (v + .0245786) - .000090537, q = v * (.983729 * v + .432951) + .238081; return p / q; }
vec3 aces(vec3 c){ c *= ex / .6; c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = fit(c); c = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c; return clamp(c, 0., 1.); }
void main(){ vec4 O = texture2D(o, vUv) * k; float a = clamp(O.a, 0., 1.); vec3 F = texture2D(f, vUv).rgb * k, E = texture2D(g, vUv).rgb * k, Y = vec3(.2126, .7152, .0722);
  vec3 c = aces(O.rgb / max(a, 1e-4)); c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
  float s = a > .996 || dot(E, Y) < .002 ? 1. : clamp(dot(max(F - O.rgb, 0.), Y) / max(dot(E, Y), 1e-4) / (1. - a), 0., 1.), d = (1. - pow(s, sh / 2.2)) * (1. - a), A = a + d;
  gl_FragColor = vec4((c * a + tint * d) / max(A, 1e-4), A); }`, { o: { value: null }, f: { value: null }, g: { value: null }, k: { value: 1 }, ex: { value: 1 }, sh: { value: 1 }, tint: { value: new THREE.Vector3(.27, .1, .04) } });
  pass(fin, out, { o: O[0].texture, f: F[0].texture, g: E[0].texture, k: 1 / NF, ex: S.exposure, sh: +(Q.get('sh') || 1) });
  const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(out, 0, 0, W, H, px);
  const dbg = gl.getExtension('WEBGL_debug_renderer_info'); say2(`ok ${which} matte n=${NF} ${W}x${H} tris=${tris} ms=${Date.now() - T0} gpu=${dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '?'}`);
  if (Q.get('post')) await fetch(`${Q.get('post')}?w=${W}&h=${H}&note=${encodeURIComponent(document.getElementById('log').textContent)}`, { method: 'POST', mode: 'no-cors', body: new Blob([px]) });
}
function say2(m) { const l = document.getElementById('log'); if (l) l.textContent += m; }
