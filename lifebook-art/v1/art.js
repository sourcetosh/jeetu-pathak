// Life Book, life-area plates: four still lifes rendered as lit 3D scenes on the book's dark ground.
// art.html?s=varmala     Love & Partnership       two garlands, linked
// art.html?s=shoot       Creativity & Children    the first shoot
// art.html?s=banyan      Home, Mother & Roots     the banyan and its lamp
// art.html?s=apothecary  Health & Vitality        mortar, turmeric, tulsi, amla
import * as THREE from '../assets/vendor/three.module.min.js';
import { RoomEnvironment } from '../assets/vendor/RoomEnvironment.js';

const CHART = { su: 78 + 8 / 60, mo: 338 + 43 / 60 };          // only what the plates read from the chart: the Moon's phase
const PW = 1270, PH = 678, TAU = Math.PI * 2;

// ---------------------------------------------------------------- small maths
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const fr = v => v - Math.floor(v), h3 = (x, y, z) => fr(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
function n3(x, y, z) { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf), L = (a, b, t) => a + (b - a) * t; return L(L(L(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), L(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v), L(L(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), L(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w); }
function fbm(x, y, z, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * n3(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; } return s; }
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

// ---------------------------------------------------------------- stage
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(2); renderer.setSize(PW, PH, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030201);
const ENV = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
scene.environment = ENV; scene.environmentIntensity = .16;
const camera = new THREE.PerspectiveCamera(30, PW / PH, .1, 200);

function noiseTex(size, scale, oct, lo = 0, hi = 1, rep = 1) { // grey fractal noise, for bump and roughness
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), img = x.createImageData(size, size), d = img.data;
  for (let j = 0, i = 0; j < size; j++) for (let k = 0; k < size; k++, i += 4) { const v = lo + (hi - lo) * fbm(k / size * scale, j / size * scale, 3.1, oct), g = Math.max(0, Math.min(255, v * 255)); d[i] = d[i + 1] = d[i + 2] = g; d[i + 3] = 255; }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
}
function floor({ color = 0x0a0806, rough = .7, bump = .02, rep = 6 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, bumpMap: noiseTex(512, 40, 5), bumpScale: bump, roughnessMap: noiseTex(256, 9, 4, .8, 1, rep) }));
  m.material.bumpMap.repeat.set(rep, rep); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); return m;
}
function spot(color, intensity, pos, target, angle = .42, pen = .85, size = 4096) {
  const l = new THREE.SpotLight(color, intensity, 0, angle, pen, 2); l.position.copy(pos); l.target.position.copy(target); l.castShadow = true;
  l.shadow.mapSize.set(size, size); l.shadow.bias = -.0004; l.shadow.normalBias = .02; l.shadow.radius = 5; l.shadow.camera.near = 1; l.shadow.camera.far = 60; scene.add(l, l.target); return l;
}
function dirLight(color, intensity, pos, shadow = false, ext = 8) {
  const l = new THREE.DirectionalLight(color, intensity); l.position.copy(pos);
  if (shadow) { l.castShadow = true; l.shadow.mapSize.set(4096, 4096); const c = l.shadow.camera; c.left = -ext; c.right = ext; c.top = ext; c.bottom = -ext; c.near = 1; c.far = 80; l.shadow.bias = -.0004; l.shadow.normalBias = .03; l.shadow.radius = 4; }
  scene.add(l); return l;
}
const std = (color, roughness = .6, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const brass = (color = 0xc9973a, roughness = .3) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 1, envMap: ENV, envMapIntensity: 1.1 });
function add(geo, mat, pos, o = {}) { const m = new THREE.Mesh(geo, mat); if (pos) m.position.copy(pos); if (o.rot) m.rotation.set(...o.rot); if (o.scale) typeof o.scale === 'number' ? m.scale.setScalar(o.scale) : m.scale.set(...o.scale); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; (o.parent || scene).add(m); return m; }
function displace(geo, f) { const p = geo.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; }
function instances(geo, mat, n, place) { // place(i, dummy, color) -> false to skip
  const m = new THREE.InstancedMesh(geo, mat, n), d = new THREE.Object3D(), c = new THREE.Color(); let k = 0;
  for (let i = 0; i < n; i++) { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.setScalar(1); c.set(0xffffff); if (place(i, d, c) === false) continue; d.updateMatrix(); m.setMatrixAt(k, d.matrix); m.setColorAt(k, c); k++; }
  m.count = k; m.castShadow = m.receiveShadow = true; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); return m;
}
function glowSprite(pos, size, rgb, a = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.25, `rgba(${rgb},${a * .35})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.copy(pos); s.scale.setScalar(size); scene.add(s); return s;
}
function leafGeo(L, Wd, droop = .25, fold = .3, tip = .8) { // a leaf along +x, face up
  return displace(new THREE.PlaneGeometry(1, 1, 20, 8), v => { const u = v.x + .5, s = v.y * 2, w = Wd * .5 * Math.pow(Math.sin(Math.PI * Math.pow(u, tip)), .8); v.set(u * L, -droop * L * u * u + fold * Math.abs(s) * w, s * w); });
}
function lathe(pts, seg = 96) { return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg); }
function flame(pos, h = .3) {
  const g = displace(new THREE.SphereGeometry(1, 24, 24), v => { const t = (v.y + 1) / 2; const w = Math.sin(Math.PI * Math.pow(t, .55)) * .42 + .02; v.set(v.x * w, t * 1, v.z * w); });
  add(g, new THREE.MeshBasicMaterial({ color: 0xffd98a }), pos, { scale: h, cast: false, recv: false });
  add(g, new THREE.MeshBasicMaterial({ color: 0xfff6dc }), pos.clone().add(V(0, h * .08, 0)), { scale: h * .6, cast: false, recv: false });
  glowSprite(pos.clone().add(V(0, h * .5, 0)), h * 7, '255,170,70', .9); glowSprite(pos.clone().add(V(0, h * .45, 0)), h * 2.2, '255,235,190', 1);
}

// =================================================================================================================
// VARMALA: two wedding garlands, marigold and jasmine, each passing through the other. Two whole lives, linked.
// =================================================================================================================
function varmala() {
  const R = rng(7); floor();
  spot(0xffdcae, 620, V(-4.5, 11, 6.5), V(0, 0, 0), .5, .95); dirLight(0x8c9cff, .28, V(5, 4, -8)); dirLight(0xff9a58, .3, V(-8, 2.2, 3));
  camera.fov = 29; camera.position.set(0, 6.3, 11.2); camera.lookAt(0, .15, .2);
  const Rr = 2.25, off = 1.42, th0 = Math.acos(off / Rr);                                    // the two crossings sit at +-th0 on each ring
  const marigold = displace(new THREE.SphereGeometry(1, 26, 18), v => { const a = Math.atan2(v.z, v.x), r = 1 + .11 * Math.sin(a * 13 + v.y * 8) * (1 - Math.abs(v.y) * .6) + .14 * (fbm(v.x * 3, v.y * 3, v.z * 3, 3) - .5) + .08 * Math.sin(v.y * 26 + a * 4) - .22 * Math.max(0, v.y - .72) / .28; v.multiplyScalar(r); v.y *= .7; });
  const bud = displace(new THREE.SphereGeometry(1, 14, 12), v => { const t = (v.y + 1) / 2; const w = .7 + .3 * Math.sin(Math.PI * Math.pow(t, .8)); v.x *= w; v.z *= w; });
  const lift = (a, at, h) => { let d = Math.abs(((a - at + Math.PI * 3) % TAU) - Math.PI); return h * Math.exp(-d * d / .34); };
  const ring = (cx, at, tubeR, n, per, geo, mat, scaleFn, colorFn, liftH) => instances(geo, mat, n * per, (i, d, c) => {
    const k = Math.floor(i / per), j = i % per, a = (k + (j % 2) * .5 + (R() - .5) * .25) / n * TAU, phi = (j + (k % 2) * .5 + (R() - .5) * .3) / per * TAU;
    const rad = V(Math.cos(a), 0, Math.sin(a)), dir = rad.clone().multiplyScalar(Math.cos(phi)).add(UP.clone().multiplyScalar(Math.sin(phi)));
    const cen = V(cx + Rr * Math.cos(a), tubeR + .2 + lift(a, at, liftH), Rr * Math.sin(a));
    d.position.copy(cen).add(dir.clone().multiplyScalar(tubeR)); d.quaternion.setFromUnitVectors(UP, dir); d.rotateY(R() * TAU); const s = scaleFn(k, j); typeof s === 'number' ? d.scale.setScalar(s) : d.scale.set(...s); colorFn(k, j, c);
  });
  // marigold, on the left: lifts over the jasmine at the far crossing
  ring(-off, -th0, .23, 44, 5, marigold, std(0xffffff, .7), () => .34 + R() * .07, (k, j, c) => { const t = R(); c.setHSL(.052 + t * .04, 1, .34 + t * .1); if (R() < .15) c.setHSL(.035, 1, .3); }, .5);
  // jasmine with rose every tenth, on the right: lifts over the marigold at the near crossing
  const rose = k => k % 10 === 0;
  ring(off, Math.PI - th0, .17, 110, 7, bud, std(0xffffff, .5), (k) => rose(k) ? [.0001, .0001, .0001] : [.1 + R() * .02, .15 + R() * .03, .1 + R() * .02], (k, j, c) => c.setHSL(.11, .3, .74 + R() * .1), .88);
  ring(off, Math.PI - th0, .1, 110, 5, marigold, std(0xffffff, .55), (k) => rose(k) ? .2 + R() * .03 : .0001, (k, j, c) => c.setHSL(.985 + R() * .01, .9, .2 + R() * .05), .88);
  // loose petals on the stone
  const petal = displace(new THREE.SphereGeometry(1, 10, 8), v => { v.y *= .12 + .25 * v.x * v.x; v.z *= .62; });
  instances(petal, std(0xffffff, .7), 30, (i, d, c) => { const a = R() * TAU, r = 2.9 + R() * 1.3, sx = R() < .5 ? -off : off; d.position.set(sx + Math.cos(a) * r, .02, Math.sin(a) * r * .9 + .2); d.rotation.set((R() - .5) * .9, R() * TAU, (R() - .5) * .9); d.scale.set(.05 + R() * .04, .05, .03 + R() * .03); sx < 0 ? c.setHSL(.06 + R() * .03, 1, .38) : c.setHSL(.11, .25, .75); });
}

// =================================================================================================================
// THE FIRST SHOOT: a seed split open in a brass bowl of earth, one shoot rising, a drop of water on its leaf.
// =================================================================================================================
function shoot() {
  const R = rng(11); floor();
  spot(0xfff0d0, 430, V(-2.6, 9, 3.5), V(0, .6, 0), .36, .95); dirLight(0xa9bcff, .7, V(3.5, 2.2, -7)); dirLight(0xffc890, .22, V(-6, 2, 2));
  camera.fov = 26; camera.position.set(0, 2.75, 7.3); camera.lookAt(0, 1.22, 0);
  // the bowl
  add(lathe([[0, 0], [.55, 0], [.62, .04], [.66, .12], [.95, .3], [1.38, .62], [1.56, .9], [1.6, 1.0], [1.56, 1.03], [1.5, .99], [1.28, .76], [.86, .54], [0, .46]]), brass(0xc9973a, .26), V(0, 0, 0), { recv: false });
  add(new THREE.TorusGeometry(1.585, .035, 12, 120), brass(0xe0b458, .2), V(0, 1.005, 0), { rot: [Math.PI / 2, 0, 0] });
  // the earth
  const soilY = .8;
  add(displace(new THREE.CircleGeometry(1.3, 96, 0, TAU).rotateX(-Math.PI / 2), v => { const r = Math.hypot(v.x, v.z); v.y = (fbm(v.x * 2.2, 0, v.z * 2.2, 4) - .5) * .16 + .2 * Math.exp(-r * r / .5) - .12 * (r / 1.44) ** 3; }), std(0x241509, 1, { bumpMap: noiseTex(256, 60, 4), bumpScale: .05 }), V(0, soilY, 0));
  instances(new THREE.IcosahedronGeometry(1, 0), std(0xffffff, 1), 520, (i, d, c) => { const a = R() * TAU, r = Math.sqrt(R()) * 1.22; d.position.set(Math.cos(a) * r, soilY + (fbm(Math.cos(a) * r * 2.2, 0, Math.sin(a) * r * 2.2, 4) - .5) * .16 + .2 * Math.exp(-r * r / .5) - .12 * (r / 1.44) ** 3 + .01, Math.sin(a) * r); d.rotation.set(R() * 6, R() * 6, R() * 6); d.scale.setScalar(.015 + R() * R() * .06); c.setHSL(.07, .45, .05 + R() * .08); });
  // the seed, split
  const top = soilY + .2, half = displace(new THREE.SphereGeometry(1, 32, 20, 0, Math.PI), v => { v.x *= 1; v.y *= .62; v.z *= .5; }), seedM = std(0x6b3f1c, .55, { side: THREE.DoubleSide });
  add(half, seedM, V(-.05, top + .02, 0), { scale: .24, rot: [0, Math.PI / 2, .5] }); add(half, seedM, V(.05, top + .02, 0), { scale: .24, rot: [0, -Math.PI / 2, -.5] });
  // the shoot
  const curve = new THREE.CatmullRomCurve3([V(0, top - .05, 0), V(.02, top + .28, .01), V(-.07, top + .62, .02), V(-.03, top + .98, 0), V(.07, top + 1.28, -.01)]);
  const green = std(0x8fd04a, .42, { emissive: 0x16380a, emissiveIntensity: .9 });
  const tube = new THREE.TubeGeometry(curve, 80, .05, 14); { const p = tube.attributes.position, n = tube.attributes.normal, uv = tube.attributes.uv; for (let i = 0; i < p.count; i++) { const k = -.45 * uv.getX(i) * .05; p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k); } }
  add(tube, green, null); const tipP = curve.getPoint(1);
  const leafM = std(0x5dae2c, .38, { side: THREE.DoubleSide, emissive: 0x12300a, emissiveIntensity: .8 });
  const l1 = add(leafGeo(.98, .46, .22, .3, .66), leafM, tipP, { rot: [0, .2, .5] }), l2 = add(leafGeo(.86, .42, .2, .3, .66), leafM, tipP, { rot: [0, Math.PI - .25, .6] });
  add(leafGeo(.3, .13, -.3, .3, .7), leafM, tipP, { rot: [0, 1.6, 1.3] });
  // the drop
  l1.updateMatrixWorld(); const dp = V(.55, -.045, .03).applyMatrix4(l1.matrixWorld);
  add(new THREE.SphereGeometry(.062, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, metalness: 0, transmission: 1, ior: 1.33, thickness: .12, envMap: ENV, envMapIntensity: 2.2, specularIntensity: 1 }), dp.add(V(0, .04, 0)), { scale: [1, .86, 1] });
  glowSprite(tipP.clone().add(V(0, .05, 0)), 4.2, '170,230,120', .16);
}

// =================================================================================================================
// THE BANYAN: an old tree whose roots come back down to the ground, a lamp kept at its foot, the birth Moon above.
// =================================================================================================================
function banyan() {
  const R = rng(23);
  { const c = document.createElement('canvas'); c.width = 16; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#02040a'); g.addColorStop(.55, '#070b16'); g.addColorStop(.8, '#0a0a0e'); g.addColorStop(1, '#020202'); x.fillStyle = g; x.fillRect(0, 0, 16, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
  scene.fog = new THREE.FogExp2(0x04060c, .022); scene.environmentIntensity = .05;
  floor({ color: 0x120d08, rough: 1, bump: .12, rep: 14 });
  camera.fov = 31; camera.position.set(0, 2.1, 17.5); camera.lookAt(0, 3.55, 0);
  dirLight(0x8ea4ff, .95, V(-9, 12, -6), true, 12);
  const bark = std(0x3a2a1c, .95, { bumpMap: noiseTex(512, 26, 5), bumpScale: .5 }); bark.bumpMap.repeat.set(2, 9);
  const limb = (pts, r0, r1, seg = 60) => { const cv = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(cv, seg, 1, 10), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const t = uv.getX(i), r = r0 + (r1 - r0) * t; p.setXYZ(i, p.getX(i) + n.getX(i) * (r - 1), p.getY(i) + n.getY(i) * (r - 1), p.getZ(i) + n.getZ(i) * (r - 1)); } g.computeVertexNormals(); add(g, bark, null); return cv; };
  // trunk: many stems grown together
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + R() * .3, r = .55 + R() * .75, tw = a + .7 + R() * .5; limb([V(Math.cos(a) * r * 1.35, -.1, Math.sin(a) * r), V(Math.cos(a + .25) * r * .8, 1.1, Math.sin(a + .25) * r * .7), V(Math.cos(tw) * r * .55, 2.4, Math.sin(tw) * r * .5), V(Math.cos(tw + .3) * r * .5, 3.5, Math.sin(tw + .3) * r * .45)], .3 + R() * .16, .2 + R() * .1); }
  limb([V(0, 0, 0), V(.05, 1.8, 0), V(-.05, 3.6, 0)], .7, .55);
  // great limbs, and the roots that fall from them
  const hang = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + .35, len = 4.6 + R() * 2.6, sx = 1.25, e = V(Math.cos(a) * len * sx, 4.1 + R() * 1.3, Math.sin(a) * len * .62);
    const cv = limb([V(Math.cos(a) * .3, 3.2, Math.sin(a) * .3), V(Math.cos(a + .15) * len * .35 * sx, 3.9 + R() * .4, Math.sin(a + .15) * len * .22), V(Math.cos(a - .1) * len * .7 * sx, 4.3 + R() * .6, Math.sin(a - .1) * len * .45), e], .42, .1);
    for (let k = 0; k < 9; k++) hang.push(cv.getPoint(.3 + R() * .68));
  }
  hang.forEach((p, i) => { const prop = i % 7 === 0, bottom = prop ? -.05 : Math.max(.25, p.y - 1.2 - R() * 3.2), w = () => (R() - .5) * (prop ? .5 : .16); limb([p.clone(), V(p.x + w(), p.y - (p.y - bottom) * .35, p.z + w()), V(p.x + w(), p.y - (p.y - bottom) * .7, p.z + w()), V(p.x + w() * 1.6, bottom, p.z + w())], prop ? .1 : .022 + R() * .02, prop ? .17 : .012, 30); });
  // the crown
  const clump = displace(new THREE.SphereGeometry(1, 7, 5), v => { v.y *= .5; });
  instances(clump, std(0xffffff, .75), 9000, (i, d, c) => { const a = R() * TAU, r = Math.pow(R(), .55) * 6.9, h = Math.pow(R(), .7), top = 3.3 * (1 - (r / 7.5) ** 2), g = fbm(Math.cos(a) * r * .5, 2, Math.sin(a) * r * .5, 3); if (g < .4 && R() < .8) return false; d.position.set(Math.cos(a) * r * 1.22, 4.35 + h * top + (R() - .5) * .5, Math.sin(a) * r * .62); d.rotation.set(R() * 1.2 - .6, R() * TAU, R() * 1.2 - .6); d.scale.setScalar(.13 + R() * .2); c.setHSL(.29 + R() * .07, .55, .04 + R() * .08); });
  // the shrine at its foot
  const stone = std(0x3b3835, .85, { bumpMap: noiseTex(256, 30, 4), bumpScale: .2 });
  add(new THREE.BoxGeometry(2.3, .26, 1.1), stone, V(0, .13, 2.05)); add(new THREE.BoxGeometry(1.7, .2, .8), stone, V(0, .36, 2.05));
  add(displace(new THREE.SphereGeometry(1, 32, 24), v => { v.y *= 1.5; v.multiplyScalar(1 + .06 * (fbm(v.x * 3, v.y * 3, v.z * 3, 3) - .5)); }), std(0x1f1c1b, .45), V(-.42, .7, 1.95), { scale: .2 });
  add(new THREE.SphereGeometry(.05, 16, 12), new THREE.MeshBasicMaterial({ color: 0xd8301c }), V(-.42, .82, 2.14), { cast: false, scale: [1, 1, .35] });
  add(lathe([[0, 0], [.1, 0], [.2, .07], [.24, .13], [.21, .13], [.1, .05], [0, .05]], 48), brass(0xc9973a, .32), V(.3, .46, 2.15));
  const fp = V(.3, .56, 2.15); flame(fp, .2);
  const lamp = new THREE.PointLight(0xff8a30, 46, 30, 2); lamp.position.copy(fp).add(V(0, .16, .1)); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -.002; lamp.shadow.normalBias = .05; scene.add(lamp);
  const marigold = displace(new THREE.IcosahedronGeometry(1, 3), v => { v.multiplyScalar(1 + .14 * Math.sin(Math.atan2(v.z, v.x) * 9)); v.y *= .6; });
  instances(marigold, std(0xffffff, .6), 9, (i, d, c) => { d.position.set(-.75 + i * .14 + (R() - .5) * .05, .5, 2.3 + (R() - .5) * .16); d.rotation.set(R(), R() * 6, R()); d.scale.setScalar(.07); c.setHSL(.08 + R() * .03, .95, .45); });
  // the Moon as it stood at the birth
  { const e = ((CHART.mo - CHART.su) % 360 + 360) % 360 * Math.PI / 180, left = e > Math.PI, gib = (1 - Math.cos(e)) / 2 > .5, c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), r = 150;
    const g = x.createRadialGradient(256, 256, r * .9, 256, 256, 256); g.addColorStop(0, 'rgba(190,205,255,.34)'); g.addColorStop(1, 'rgba(190,205,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    x.fillStyle = '#10131c'; x.beginPath(); x.arc(256, 256, r, 0, TAU); x.fill();
    x.save(); x.beginPath(); x.arc(256, 256, r, -Math.PI / 2, Math.PI / 2, left); x.ellipse(256, 256, r * Math.abs(Math.cos(e)), r, 0, Math.PI / 2, -Math.PI / 2, left === gib); x.closePath(); x.clip();
    const img = x.getImageData(0, 0, 512, 512); x.fillStyle = '#f1eee2'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 46; i++) { const a = R() * TAU, q = Math.sqrt(R()) * r, s = 8 + R() * 44; x.fillStyle = `rgba(120,124,132,${.1 + R() * .2})`; x.beginPath(); x.ellipse(256 + Math.cos(a) * q, 256 + Math.sin(a) * q, s, s * (.6 + R() * .4), R() * 3, 0, TAU); x.fill(); }
    x.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.position.set(-14.5, 15.6, -24); s.scale.setScalar(5.6); scene.add(s); }
}

// =================================================================================================================
// THE APOTHECARY: a stone mortar and pestle, turmeric root and its powder, tulsi, amla. Health as something tended.
// =================================================================================================================
function apothecary() {
  const R = rng(5); floor({ color: 0x0d0a08, rough: .75, bump: .03 });
  spot(0xffe6c0, 760, V(-5, 10.5, 5), V(0, .3, 0), .44, .95); dirLight(0x8fa6ff, .45, V(5, 3.4, -7)); dirLight(0xffb878, .22, V(-7, 2, 3));
  camera.fov = 28; camera.position.set(0, 4.6, 9.6); camera.lookAt(0, .55, .1);
  const granite = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#5b5855'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 26000; i++) { const g = 40 + R() * 150; x.fillStyle = `rgba(${g},${g * .98},${g * .95},${.35 + R() * .5})`; const s = .6 + R() * 2.2; x.fillRect(R() * 512, R() * 512, s, s); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t; })();
  const stone = std(0xb0aca6, .82, { map: granite, bumpMap: noiseTex(512, 70, 4), bumpScale: .12 });
  // mortar
  const mx = -.55;
  add(lathe([[0, 0], [.78, 0], [.84, .05], [.8, .16], [.66, .3], [.7, .42], [1.02, .72], [1.22, 1.08], [1.28, 1.34], [1.25, 1.42], [1.14, 1.42], [1.08, 1.3], [.92, .98], [.6, .7], [0, .6]], 120), stone, V(mx, 0, -.2));
  // powder inside, and the pestle resting in it
  const yellow = std(0xe2a008, .95, { bumpMap: noiseTex(256, 90, 3), bumpScale: .05 });
  add(displace(new THREE.CircleGeometry(.98, 72).rotateX(-Math.PI / 2), v => { const r = Math.hypot(v.x, v.z); v.y = .16 * Math.exp(-((v.x + .25) ** 2 + v.z ** 2) / .25) + (fbm(v.x * 4, 0, v.z * 4, 3) - .5) * .08 - .1 * r * r; }), yellow, V(mx, 1.0, -.2));
  const pestle = add(lathe([[0, 0], [.2, .01], [.3, .12], [.33, .3], [.27, .6], [.17, 1.2], [.15, 2.2], [.19, 2.5], [.17, 2.62], [0, 2.66]], 64), stone, V(mx - .3, .98, -.15), { rot: [.12, 0, -.62] });
  // the heap of ground turmeric, and its dust
  add(displace(new THREE.ConeGeometry(.82, .56, 72, 24), v => { const t = (v.y + .28) / .56, r = Math.hypot(v.x, v.z); const k = 1 + .5 * (1 - t) * (fbm(v.x * 3, 1, v.z * 3, 3) - .35); v.x *= k; v.z *= k; v.y += (fbm(v.x * 6, v.y * 6, v.z * 6, 3) - .5) * .06 - .1 * t * t; }), yellow, V(1.75, .27, 1.15));
  instances(new THREE.IcosahedronGeometry(1, 0), std(0xffffff, 1), 900, (i, d, c) => { const a = R() * TAU, r = .6 + Math.pow(R(), 1.6) * 1.5; d.position.set(1.75 + Math.cos(a) * r, .008, 1.15 + Math.sin(a) * r * .8); d.scale.setScalar(.006 + R() * .016); c.setHSL(.115 + R() * .02, .95, .4 + R() * .12); });
  // turmeric root: knuckled fingers, one cut open
  const skin = std(0x8a5524, .85, { bumpMap: noiseTex(256, 18, 4), bumpScale: .35 }); skin.bumpMap.repeat.set(1, 4);
  const finger = (pos, ry, len, r, cut) => { const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = ry; scene.add(g);
    const body = displace(new THREE.CapsuleGeometry(r, len, 10, 32).rotateZ(Math.PI / 2), v => { const k = 1 + .07 * Math.pow(Math.abs(Math.sin(v.x * 11)), .5) + .05 * Math.sin(v.x * 34) + .3 * (fbm(v.x * 2.2, v.y * 4, v.z * 4, 3) - .5); v.y *= k; v.z *= k; v.y += .06 * Math.sin(v.x * 2.4); v.z += .05 * Math.sin(v.x * 3.3 + 1); }); add(body, skin, V(0, r, 0), { parent: g });
    add(displace(new THREE.CapsuleGeometry(r * .7, len * .3, 8, 24).rotateZ(Math.PI / 2), v => { v.y *= 1 + .12 * Math.sin(v.x * 16); }), skin, V(len * .1, r * .95, r * 1.15), { parent: g, rot: [0, .9, 0] });
    if (cut) { add(new THREE.CylinderGeometry(r * 1.02, r * 1.02, .03, 40).rotateZ(Math.PI / 2), std(0xf08a04, .5, { emissive: 0x4a1c00, emissiveIntensity: .5 }), V(len / 2 + r * .62, r, 0), { parent: g }); add(new THREE.CylinderGeometry(r * .5, r * .5, .034, 32).rotateZ(Math.PI / 2), std(0xff9d10, .5, { emissive: 0x4a1c00, emissiveIntensity: .5 }), V(len / 2 + r * .625, r, 0), { parent: g }); }
  };
  finger(V(-3.0, 0, 1.25), .5, 1.0, .17, true); finger(V(-2.55, 0, 2.0), -.25, .8, .15, false); finger(V(-3.35, 0, .55), 1.9, .7, .14, false);
  // amla
  const amla = displace(new THREE.SphereGeometry(1, 48, 32), v => { const a = Math.atan2(v.z, v.x); v.multiplyScalar(1 - .035 * Math.pow(Math.abs(Math.sin(a * 3)), 8) * (1 - v.y * v.y * .5)); v.y *= .93; }), amlaM = new THREE.MeshPhysicalMaterial({ color: 0xb5c25a, roughness: .32, clearcoat: .5, clearcoatRoughness: .3, emissive: 0x1c2206, emissiveIntensity: .5 });
  [[2.6, -.55, .27], [3.15, -.1, .25], [2.3, -1.05, .24], [3.0, -.95, .26], [2.72, -.6, .23]].forEach(([x, z, s], i) => { const y = i === 4 ? s + .4 : s; const m = add(amla, amlaM, V(x, y * .93, z), { scale: s, rot: [R() * .6, R() * 6, R() * .6] }); add(new THREE.CylinderGeometry(.012, .016, .07, 8), std(0x4a3a1c, .8), V(x, y * .93 + s * .92, z)); });
  // tulsi
  const leafM = std(0x2f6e22, .55, { side: THREE.DoubleSide, emissive: 0x081a06, emissiveIntensity: .5 }), lg = leafGeo(.48, .27, .12, .3, .62);
  const stem = new THREE.CatmullRomCurve3([V(-1.3, .04, 2.5), V(-.6, .08, 2.25), V(.1, .1, 2.2), V(.75, .16, 2.4)]); add(new THREE.TubeGeometry(stem, 40, .02, 8), std(0x5a6b2a, .7), null);
  for (let i = 0; i < 6; i++) { const p = stem.getPoint(.18 + i * .15), s = .75 + i * .06; for (const sd of [-1, 1]) add(lg, leafM, p, { rot: [sd * .25, sd * (1.25 + (R() - .5) * .3), .22], scale: s }); }
  { const p = stem.getPoint(1); for (let i = 0; i < 4; i++) add(lg, leafM, p, { rot: [0, i * 1.6 + .4, .6], scale: .55 }); }
  [[.9, 3.0, .4], [-1.9, 2.9, 2.2], [1.6, 2.6, 4.1]].forEach(([x, z, r]) => add(lg, leafM, V(x, .03, z), { rot: [0, r, 0], scale: .8 }));
}

// ---------------------------------------------------------------- run
const which = new URLSearchParams(location.search).get('s') || 'varmala';
({ varmala, shoot, banyan, apothecary })[which]();
if (!scene.fog) scene.fog = new THREE.Fog(0x030201, 13, 30);
camera.updateProjectionMatrix();
renderer.render(scene, camera); renderer.render(scene, camera);
document.title = 'done';
