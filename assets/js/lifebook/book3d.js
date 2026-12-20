/* The Life Book, in three dimensions: a case-bound A4 book on a studio floor.
   Boards in cloth, a rounded spine, a block of 76 pages with finished edges, headbands, a silk ribbon and
   endpapers, all drawn per edition (editions.js). It stands, turns, lies down, opens to its endpapers, and opens
   in the middle to two real pages of the book.
   State-driven: the page says which edition and which view, and where on the screen the book should sit;
   the book moves there slowly. Nothing here knows about slides.

     const book = await createBook({ canvas, pages: [leftUrl, rightUrl] });
     book.setEdition('agni');                // dhruva | agni | chandra
     book.setView('spine', rect);            // hero | cover | spine | detail | back | open | spread
     book.pause(true);                       // stop drawing while it is off screen

   Units are millimetres. The floor is y = 0; the camera looks at the book from +z. */
import * as THREE from '../../vendor/three.module.min.js';
import { DIM, MARGIN, S_LEN, WRAP, PANEL, EDITIONS, paintEdition, CPU } from './editions.js';

const { W: WB, H, T, bt: BT, bulge: BULGE, x0: X0 } = DIM;
const BX0 = DIM.block.x0, BX1 = DIM.block.x1, BH = DIM.block.h, BZ = T / 2 - BT - .2; // the block's half thickness
const D2R = Math.PI / 180;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const lerp = (a, b, t) => a + (b - a) * t;
const OPEN = (180 + Math.asin((T - BT / 2) / WB) / D2R) * D2R; // the front board, fully open, resting on the floor

// ---- views: where the book is, how open, and where the camera stands (azimuth, elevation, what must fit)
export const VIEWS = {
  hero: { pose: 'stand', yaw: 30, open: 0, az: 0, el: 8, fit: [250, 345], ty: 150, key: 32 },
  cover: { pose: 'stand', yaw: 18, open: 0, az: 0, el: 6, fit: [240, 340], ty: 151, key: 30 },
  spine: { pose: 'stand', yaw: 70, open: 0, az: 0, el: 24, fit: [210, 360], ty: 165, key: 60 },
  detail: { pose: 'stand', yaw: 5, open: 0, az: 0, el: 3, fit: [118, 118], detail: true, key: 0, sweep: true },
  back: { pose: 'stand', yaw: 204, open: 0, az: 0, el: 7, fit: [250, 345], ty: 150, key: -30 },
  open: { pose: 'lie', yaw: 0, open: 1, az: 0, el: 60, fit: [470, 335], ty: 0, key: 25 },
  spread: { model: 'spread', az: 0, el: 64, fit: [470, 335], ty: 0, key: 20 },
};

// ---- geometry helpers
function setUV(geo, fn) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const r = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); uv.setXY(i, r[0], r[1]); }
  uv.needsUpdate = true;
}
const wu = xw => xw / WRAP.w, wv = yw => 1 - yw / WRAP.h;

// a board, with its faces mapped onto the wrap: front (side 1) or back (side -1). Its fore-edge corners are rounded
// and every edge carries a small bevel, as cloth pulled over board does; the hinge side stays square in the joint.
// Material 0 is the cloth, material 1 the endpaper pasted inside.
function board(side) {
  const bev = .5, rc = 2.2, x0 = -WB / 2 + bev, x1 = WB / 2 - bev, y0 = -H / 2 + bev, y1 = H / 2 - bev;
  const sh = new THREE.Shape();
  sh.moveTo(x0, y0); sh.lineTo(x1 - rc, y0); sh.quadraticCurveTo(x1, y0, x1, y0 + rc);
  sh.lineTo(x1, y1 - rc); sh.quadraticCurveTo(x1, y1, x1 - rc, y1); sh.lineTo(x0, y1); sh.lineTo(x0, y0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: BT - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -(BT - 2 * bev) / 2);
  setUV(g, (x, y, z, nx, ny, nz) => {
    const bx = x + WB / 2, d = side > 0 ? (z + BT / 2) / BT : 1 - (z + BT / 2) / BT; // d: 1 at the outer face
    const xw = side > 0 ? PANEL.front + bx : PANEL.back + (WB - bx), yw = MARGIN + (H / 2 - y);
    const outer = side > 0 ? nz > .5 : nz < -.5, inner = side > 0 ? nz < -.5 : nz > .5;
    if (outer) return [wu(xw), wv(yw)];
    if (inner) return side > 0 ? [(1 - bx / WB) * .5, (y + H / 2) / H] : [.5 + bx / WB * .5, (y + H / 2) / H];
    if (ny > .5) return [wu(xw), wv(MARGIN - (1 - d) * BT)];
    if (ny < -.5) return [wu(xw), wv(MARGIN + H + (1 - d) * BT)];
    if (nx > .5) return [wu(side > 0 ? PANEL.front + WB + (1 - d) * BT : PANEL.back - (1 - d) * BT), wv(yw)];
    return [wu(xw), wv(yw)];
  });
  // sort the triangles: cloth first, then the endpaper face
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, n = pos.count / 3, cloth = [], paste = [];
  for (let t = 0; t < n; t++) { const i = t * 3, nz = (nor.getZ(i) + nor.getZ(i + 1) + nor.getZ(i + 2)) / 3; ((side > 0 ? nz < -.9 : nz > .9) ? paste : cloth).push(t); }
  const P = new Float32Array(pos.count * 3), N = new Float32Array(pos.count * 3), U = new Float32Array(pos.count * 2);
  let k = 0;
  for (const t of [...cloth, ...paste]) for (let j = 0; j < 3; j++, k++) { const i = t * 3 + j; P[k * 3] = pos.getX(i); P[k * 3 + 1] = pos.getY(i); P[k * 3 + 2] = pos.getZ(i); N[k * 3] = nor.getX(i); N[k * 3 + 1] = nor.getY(i); N[k * 3 + 2] = nor.getZ(i); U[k * 2] = uv.getX(i); U[k * 2 + 1] = uv.getY(i); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  out.addGroup(0, cloth.length * 3, 0); out.addGroup(cloth.length * 3, paste.length * 3, 1);
  g.dispose();
  return out;
}

// the rounded spine: outer cloth (on the wrap), the lining inside, and the two ends
function spine() {
  const N = 48, pos = [], nor = [], uv = [], idx = [];
  const a = T / 2, b = BULGE, ai = a - BT, bi = Math.max(.6, b - BT * .6);
  const arc = [0]; { let px = X0, pz = -a; for (let i = 1; i <= N; i++) { const th = -Math.PI / 2 + Math.PI * i / N, x = X0 - b * Math.cos(th), z = a * Math.sin(th); arc.push(arc[i - 1] + Math.hypot(x - px, z - pz)); px = x; pz = z; } }
  const ring = (rx, rz, out) => {
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const th = -Math.PI / 2 + Math.PI * i / N, x = X0 - rx * Math.cos(th), z = rz * Math.sin(th);
      let nx = -rz * Math.cos(th), nz = rx * Math.sin(th); const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      if (!out) { nx = -nx; nz = -nz; }
      const u = out ? wu(PANEL.spine + arc[i] / arc[N] * S_LEN) : wu(MARGIN * .4);
      pos.push(x, H / 2, z, x, -H / 2, z); nor.push(nx, 0, nz, nx, 0, nz);
      uv.push(u, wv(MARGIN), u, wv(MARGIN + H));
    }
    for (let i = 0; i < N; i++) { const p = base + i * 2; out ? idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2) : idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
  };
  ring(b, a, true); ring(bi, ai, false);
  // the ends, at head and tail
  for (const sy of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const th = -Math.PI / 2 + Math.PI * i / N;
      pos.push(X0 - b * Math.cos(th), sy * H / 2, a * Math.sin(th), X0 - bi * Math.cos(th), sy * H / 2, ai * Math.sin(th));
      nor.push(0, sy, 0, 0, sy, 0); const u = wu(PANEL.spine + i / N * S_LEN); uv.push(u, wv(sy > 0 ? MARGIN - 1 : MARGIN + H + 1), u, wv(sy > 0 ? MARGIN - 2.5 : MARGIN + H + 2.5));
    }
    for (let i = 0; i < N; i++) { const p = base + i * 2; sy > 0 ? idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3) : idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// a strip of silk along a centre line, its width across x
function ribbonGeo(pts, w) {
  const pos = [], nor = [], uv = [], idx = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[Math.min(n - 1, i + 1)], o = pts[Math.max(0, i - 1)];
    const t = new THREE.Vector3().subVectors(q, o).normalize(), s = new THREE.Vector3(1, 0, 0), nn = new THREE.Vector3().crossVectors(t, s).normalize();
    const cut = i === n - 1 ? 5 : 0; // a swallowtail at the end
    pos.push(p.x - w / 2, p.y, p.z, p.x + w / 2, p.y, p.z);
    if (cut) { const c = p.clone().addScaledVector(t, -cut); pos.push(c.x, c.y, c.z); }
    nor.push(nn.x, nn.y, nn.z, nn.x, nn.y, nn.z); if (cut) nor.push(nn.x, nn.y, nn.z);
    uv.push(0, i / (n - 1), 1, i / (n - 1)); if (cut) uv.push(.5, 1);
  }
  for (let i = 0; i < n - 1; i++) {
    const a = i * 2, b2 = (i + 1) * 2;
    if (i === n - 2) { idx.push(a, b2, b2 + 2, a, b2 + 2, a + 1, a + 1, b2 + 2, b2 + 1); }
    else idx.push(a, b2, a + 1, a + 1, b2, b2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// the edge of a block of leaves: fine lines, one per leaf, a little uneven
function edgeTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d', CPU);
  x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, 512, 256);
  const leaves = 40, step = 256 / leaves;
  for (let i = 0; i < leaves; i++) { x.fillStyle = `rgba(0,0,0,${.12 + Math.random() * .14})`; x.fillRect(0, i * step + step * .82, 512, Math.max(1, step * .18)); }
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .25})`; x.fillRect(Math.random() * 512, Math.random() * 256, 20 + Math.random() * 120, 1); }
  return c;
}
function stripeTexture(a, b) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 128; const x = c.getContext('2d', CPU);
  for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(0, i * 8, 16, 8); }
  return c;
}
function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', CPU);
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return c;
}

/* the studio the book is lit in, seen only in its reflections: a pale room, brighter above, and softboxes.
   The big one stands behind the camera, so foil facing us catches it and glows, falling off towards its edges;
   a tall strip on the left draws a line down the spine; a panel overhead lights the book when it lies open. */
function studio() {
  const s = new THREE.Scene();
  const g = new THREE.SphereGeometry(90, 48, 24), p = g.attributes.position, cols = [];
  // brighter above, and a pale sweep below, as in a real studio
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 90, c = y > 0 ? lerp(.55, .95, y) : lerp(.55, .42, -y); cols.push(c, c * .97, c * .93); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const soft = document.createElement('canvas'); soft.width = soft.height = 128;
  { const x = soft.getContext('2d', CPU), gr = x.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(.6, '#b8b8b8'); gr.addColorStop(1, '#3a3a3a'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }
  const softTex = new THREE.CanvasTexture(soft);
  const box = (w, h, pos, k, col = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: softTex, color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  box(120, 56, [0, 10, 62], 3.4);                // the main softbox, behind the camera
  box(16, 90, [-70, 12, 4], 2.6);                 // a strip on the left
  box(90, 90, [0, 76, -6], 2.2);                  // overhead
  box(26, 26, [62, 22, -30], 2.4, 0xffd9a8);      // a warm kicker, back right
  return s;
}

export async function createBook({ canvas, pages = [], edition = 'dhruva', view = 'hero', quality, preload } = {}) {
  const narrow = Math.min(innerWidth, innerHeight) < 700;
  const dpr = Math.min(devicePixelRatio || 1, narrow ? 2.5 : 2);
  const K = quality || (narrow ? ((navigator.deviceMemory || 4) >= 4 ? 6 : 4.5) : 7);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  const aniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio(), .025, .1, 200).texture;
  scene.environmentIntensity = .8;
  const camera = new THREE.PerspectiveCamera(28, 1, 5, 20000);

  // light: a soft key from the upper left that throws the shadow, and the room
  const key = new THREE.DirectionalLight(0xfff4e6, 2.1);
  key.castShadow = true; key.shadow.mapSize.set(narrow ? 1024 : 2048, narrow ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 10, far: 3000 });
  key.shadow.bias = -.0002; key.shadow.normalBias = .4; key.shadow.radius = 16; key.shadow.blurSamples = 24;
  scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd8cfc4, .55); scene.add(hemi);

  // the floor: only the shadow shows, tinted by the edition so nothing on the page is black
  const floorMat = new THREE.ShadowMaterial({ opacity: .26, color: 0x223355 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(400, 64), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const blobMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blobTexture()), transparent: true, depthWrite: false, opacity: .35, color: 0x223355 });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blobMat);
  blob.rotation.x = -Math.PI / 2; blob.position.y = .15; scene.add(blob);

  // ---- materials, filled per edition
  const coverMat = new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 1, sheen: .55, sheenRoughness: .5, normalScale: new THREE.Vector2(1, 1) });
  const endMat = new THREE.MeshStandardMaterial({ roughness: .86, metalness: 0 });
  const edgeTex = new THREE.CanvasTexture(edgeTexture()); edgeTex.wrapS = edgeTex.wrapT = THREE.RepeatWrapping; edgeTex.anisotropy = aniso;
  const edgeMat = new THREE.MeshPhysicalMaterial({ map: edgeTex, bumpMap: edgeTex, bumpScale: .25, roughness: .3, metalness: 1 });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xf3eee4, roughness: .9 });
  const bandMat = new THREE.MeshStandardMaterial({ roughness: .55 });
  const ribbonMat = new THREE.MeshPhysicalMaterial({ roughness: .38, sheen: 1, sheenRoughness: .3, side: THREE.DoubleSide });

  // ---- the closed book: boards, spine, block, headbands, ribbon. Its local frame has the spine at x = 0.
  const closed = new THREE.Group(), body = new THREE.Group(); closed.add(body);
  body.position.x = -(X0 - BULGE + X0 + WB) / 2; // centre the book on its own axis
  const castAll = o => o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const frontHinge = new THREE.Group(); frontHinge.position.set(X0, 0, T / 2 - BT / 2);
  const front = new THREE.Mesh(board(1), [coverMat, endMat]); front.position.x = WB / 2; frontHinge.add(front);
  const back = new THREE.Mesh(board(-1), [coverMat, endMat]); back.position.set(X0 + WB / 2, 0, -T / 2 + BT / 2);
  const spineMesh = new THREE.Mesh(spine(), coverMat);
  const blockGeo = new THREE.BoxGeometry(BX1 - BX0, BH, BZ * 2);
  setUV(blockGeo, (x, y, z, nx, ny, nz) => {
    const bx = x + (BX1 - BX0) / 2, fz = (z + BZ) / (BZ * 2);
    if (nz > .5) return [.5 + bx / (BX1 - BX0) * .5, (y + BH / 2) / BH];
    if (nz < -.5) return [(1 - bx / (BX1 - BX0)) * .5, (y + BH / 2) / BH];
    if (Math.abs(ny) > .5) return [bx / (BX1 - BX0) * 2, fz];
    return [(y + BH / 2) / BH * 2.8, fz];
  });
  const block = new THREE.Mesh(blockGeo, [edgeMat, paperMat, edgeMat, edgeMat, endMat, endMat]);
  block.position.x = (BX0 + BX1) / 2;
  const bandGeo = new THREE.CylinderGeometry(1.15, 1.15, BZ * 2 - .4, 16); bandGeo.rotateX(Math.PI / 2);
  const bands = [1, -1].map(s => { const m = new THREE.Mesh(bandGeo, bandMat); m.position.set(BX0 + 1.3, s * (BH / 2 + .55), 0); return m; });
  // the ribbon leaves the block at the tail and lies along the floor, out from under the front board
  const ry = -BH / 2, fl = -H / 2 + .25;
  const ribbonStand = new THREE.Mesh(ribbonGeo([
    new THREE.Vector3(0, ry + 4, .8), new THREE.Vector3(0, ry, .9), new THREE.Vector3(0, fl + 1.2, 1.6), new THREE.Vector3(0, fl, 4),
    new THREE.Vector3(0, fl, 12), new THREE.Vector3(1, fl, 22), new THREE.Vector3(3, fl, 32), new THREE.Vector3(4, fl, 42), new THREE.Vector3(3.5, fl, 52),
  ].map(v => v.add(new THREE.Vector3(66, 0, 0))), 7), ribbonMat);
  body.add(frontHinge, back, spineMesh, block, ...bands, ribbonStand);
  castAll(closed);
  scene.add(closed);

  // ---- the book open in the middle: two boards, two curved blocks of pages, the ribbon down the gutter
  const spread = new THREE.Group(); spread.visible = false; scene.add(spread);
  const WP = BX1 - BX0 + 1, rise = d => 1 + 5.8 * (1 - Math.exp(-d / 12)) + 1.2 * Math.sin(Math.PI * Math.min(d / WP, 1)) - 1.6 * Math.pow(d / WP, 2);
  const pageMats = [0, 1].map(() => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .62, metalness: 0 }));
  const loader = new THREE.TextureLoader();
  const pageTex = {};
  const pageLoad = url => pageTex[url] || (pageTex[url] = new Promise(res => loader.load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; res(t); }, undefined, () => res(null))));
  let pagesNow = '';
  async function setPages(pair) {
    if (!pair || pair.length < 2 || pair.join() === pagesNow) return;
    pagesNow = pair.join();
    const ts = await Promise.all(pair.slice(0, 2).map(pageLoad));
    if (pair.join() !== pagesNow) return;
    ts.forEach((t, i) => { if (t) { pageMats[i].map = t; pageMats[i].needsUpdate = true; } });
    draw();
  }
  setPages(pages);
  for (const side of [-1, 1]) {
    // board, cloth outside, pastedown inside
    const bg = new THREE.BoxGeometry(WB, BT, H); const bm = Array(6).fill(coverMat); bm[2] = endMat;
    setUV(bg, (x, y, z, nx, ny, nz) => ny > .5 ? [side > 0 ? .5 + (x + WB / 2) / WB * .5 : (x + WB / 2) / WB * .5, 1 - (z + H / 2) / H] : [wu(PANEL.front + (x + WB / 2)), wv(MARGIN - 1 - Math.abs(ny) * 0)]);
    const bmesh = new THREE.Mesh(bg, bm); bmesh.position.set(side * (WB / 2 + 1.2), BT / 2, 0); spread.add(bmesh);
    // the leaves: a curved top carrying the page, and three walls of finished edges
    const NX = 64, top = [], tuv = [], tix = [], walls = [], wuv = [], wix = [];
    for (let i = 0; i <= NX; i++) {
      const d = i / NX * WP, x = side * (1.6 + d), y = BT + rise(d), u = side > 0 ? d / WP : 1 - d / WP;
      top.push(x, y, -BH / 2, x, y, BH / 2); tuv.push(u, 1, u, 0);
    }
    for (let i = 0; i < NX; i++) { const p = i * 2; side > 0 ? tix.push(p, p + 1, p + 2, p + 1, p + 3, p + 2) : tix.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(top, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(tuv, 2)); tg.setIndex(tix); tg.computeVertexNormals();
    const pm = new THREE.Mesh(tg, pageMats[side > 0 ? 1 : 0]); spread.add(pm);
    // walls: head and tail follow the curve down to the board; the fore-edge stands straight
    const wall = (zz, flip) => {
      const base = walls.length / 3;
      for (let i = 0; i <= NX; i++) { const d = i / NX * WP, x = side * (1.6 + d), y = BT + rise(d); walls.push(x, y, zz, x, BT, zz); wuv.push(d / WP * 2, 1, d / WP * 2, 0); }
      for (let i = 0; i < NX; i++) { const p = base + i * 2; (flip ^ (side < 0)) ? wix.push(p, p + 1, p + 2, p + 1, p + 3, p + 2) : wix.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
    };
    wall(-BH / 2, false); wall(BH / 2, true);
    { const base = walls.length / 3, x = side * (1.6 + WP), y = BT + rise(WP); walls.push(x, y, -BH / 2, x, BT, -BH / 2, x, y, BH / 2, x, BT, BH / 2); wuv.push(0, 1, 0, 0, 2.8, 1, 2.8, 0); side > 0 ? wix.push(base, base + 2, base + 1, base + 1, base + 2, base + 3) : wix.push(base, base + 1, base + 2, base + 1, base + 3, base + 2); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(walls, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(wuv, 2)); wg.setIndex(wix); wg.computeVertexNormals();
    spread.add(new THREE.Mesh(wg, edgeMat));
  }
  { // headbands at the gutter, and the ribbon down it and off the tail onto the floor
    const hb = new THREE.CylinderGeometry(1.1, 1.1, 5, 12); hb.rotateZ(Math.PI / 2);
    [-1, 1].forEach(s => { const m = new THREE.Mesh(hb, bandMat); m.position.set(0, BT + 1.2, s * (BH / 2 + .5)); spread.add(m); });
    const pts = [];
    for (let i = 0; i <= 24; i++) { const z = -BH / 2 + 6 + i / 24 * (BH - 6), d = 5 + 9 * i / 24; pts.push(new THREE.Vector3(side1(d), BT + rise(d) + .35, z)); }
    pts.push(new THREE.Vector3(side1(15), BT + rise(14) - 2, BH / 2 + 2.2), new THREE.Vector3(side1(16), 2, BH / 2 + 4.6), new THREE.Vector3(side1(17), .25, BH / 2 + 9), new THREE.Vector3(side1(18), .25, BH / 2 + 24), new THREE.Vector3(side1(17), .25, BH / 2 + 40));
    function side1(d) { return 1.6 + d; }
    spread.add(new THREE.Mesh(ribbonGeo(pts, 7), ribbonMat));
  }
  castAll(spread);

  // ---- editions: paint once, keep the canvases, put only the current one on the GPU
  const painted = {}; let current = null, colTex = null, rmTex = null, nrmTex = null, endTex = null;
  async function load(keyName) {
    if (!painted[keyName]) painted[keyName] = paintEdition(keyName, { k: K });
    return painted[keyName];
  }
  function apply(p) {
    const ed = p.ed;
    [colTex, rmTex, nrmTex, endTex].forEach(t => t && t.dispose());
    colTex = new THREE.CanvasTexture(p.col); colTex.colorSpace = THREE.SRGBColorSpace; colTex.anisotropy = aniso;
    rmTex = new THREE.CanvasTexture(p.rm); rmTex.colorSpace = THREE.NoColorSpace; rmTex.anisotropy = aniso;
    nrmTex = new THREE.CanvasTexture(p.nrm); nrmTex.colorSpace = THREE.NoColorSpace; nrmTex.anisotropy = aniso;
    endTex = new THREE.CanvasTexture(p.endpaper); endTex.colorSpace = THREE.SRGBColorSpace; endTex.anisotropy = aniso;
    Object.assign(coverMat, { map: colTex, roughnessMap: rmTex, metalnessMap: rmTex, normalMap: nrmTex });
    coverMat.sheenColor.set(ed.sheen); coverMat.sheen = ed.sheenK ?? .5; coverMat.needsUpdate = true;
    endMat.map = endTex; endMat.needsUpdate = true;
    edgeMat.color.set(ed.edge.color); edgeMat.metalness = ed.edge.metal; edgeMat.roughness = ed.edge.rough;
    bandMat.map && bandMat.map.dispose(); bandMat.map = new THREE.CanvasTexture(stripeTexture(...ed.headband)); bandMat.map.colorSpace = THREE.SRGBColorSpace; bandMat.needsUpdate = true;
    ribbonMat.color.set(ed.ribbon); ribbonMat.sheenColor.set(ed.ribbon).offsetHSL(0, -.1, .2);
    const tint = new THREE.Color(ed.accent).offsetHSL(0, -.1, -.08);
    floorMat.color.copy(tint); blobMat.color.copy(tint);
    hemi.groundColor.set(ed.ground);
    current = ed.key;
  }

  // ---- the camera, the pose, the move between views
  const state = { az: 0, el: 8, dist: 1200, tx: 0, ty: 150, tz: 0, sx: 0, sy: 0, yaw: 30, lie: 0, open: 0, key: 30, model: 'closed' };
  let from = { ...state }, to = { ...state }, t0 = 0, dur = 1, box = null, curView = view, idle = 0;
  // a fade leaves the page its own transitions (it may be moving a clip on the canvas): only the time is handed over
  const fadeTo = (o, ms) => { canvas.style.setProperty('--fade', ms + 'ms'); canvas.style.opacity = o; };

  function target(name, rect) {
    const v = VIEWS[name], W = canvas.clientWidth || innerWidth, Hc = canvas.clientHeight || innerHeight;
    const r = rect || { left: 0, top: 0, width: W, height: Hc };
    const f = camera.fov * D2R, th = 2 * Math.tan(f / 2);
    const dist = Math.max(v.fit[1] / th * (Hc / r.height), v.fit[0] / th * (Hc / r.width));
    const o = { az: v.az, el: v.el, dist, sx: (r.left + r.width / 2) / W * 2 - 1, sy: 1 - (r.top + r.height / 2) / Hc * 2, key: v.key, model: v.model || 'closed' };
    if (o.model === 'closed') {
      o.yaw = v.yaw; o.lie = v.pose === 'lie' ? 1 : 0; o.open = v.open || 0;
      if (v.detail) { // look at the edition's chosen spot on the front board
        const ed = EDITIONS[current || 'dhruva'], px = X0 + ed.detail[0] * WB + body.position.x, py = H / 2 + (.5 - ed.detail[1]) * H;
        const yw = v.yaw * D2R; o.tx = px * Math.cos(yw) + (T / 2) * Math.sin(yw); o.ty = py; o.tz = -px * Math.sin(yw) + (T / 2) * Math.cos(yw);
      } else if (o.lie) { o.tx = 0; o.ty = 0; o.tz = 0; }
      else { o.tx = 0; o.ty = v.ty; o.tz = 0; }
    } else { o.yaw = 0; o.lie = 1; o.open = 0; o.tx = 0; o.ty = 0; o.tz = 0; }
    return o;
  }
  let edTok = 0, wanted = edition, fading = false;
  function go(name, rect, { instant = false } = {}) {
    if (!VIEWS[name]) return;
    curView = name; box = rect || null;
    clearTimeout(go._t); // a newer view always wins over a change still waiting for its fade
    const next = target(name, box);
    if (next.model !== state.model && !instant) {
      // a change of model is a breath: fade out, put the other book in place, fade back in
      fadeTo(0, 380);
      go._t = setTimeout(() => { Object.assign(state, next); from = { ...state }; to = { ...next }; t0 = performance.now(); dur = 1; fadeTo(1, 620); draw(); }, 400);
      return;
    }
    if (canvas.style.opacity === '0' && !fading) fadeTo(1, 500);
    from = { ...state }; to = next; t0 = performance.now(); dur = instant ? 1 : 2400;
    if (instant) Object.assign(state, next);
    draw();
  }

  // a finger or a mouse can turn the book a little; it settles back on its own
  let drag = null, spin = 0, spinV = 0;
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, s: spin }; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!drag) return; spin = Math.max(-50, Math.min(50, drag.s + (e.clientX - drag.x) * .25)); draw(); });
  const up = () => { drag = null; draw(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  // ---- every frame
  let raf = 0, paused = false, last = performance.now();
  function frame(now) {
    raf = 0; if (paused) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; idle += dt;
    const u = Math.min(1, (now - t0) / dur), e = ease(u);
    for (const k of ['az', 'el', 'dist', 'tx', 'ty', 'tz', 'sx', 'sy', 'yaw', 'lie', 'open', 'key']) state[k] = lerp(from[k], to[k], e);
    state.model = to.model;
    if (!drag) spin += (0 - spin) * Math.min(1, dt * 2.2);
    // the book
    const lie = state.lie, standing = state.model === 'closed';
    closed.visible = standing; spread.visible = !standing;
    if (standing) {
      const qs = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, state.yaw * D2R, 0));
      const ql = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0, 'YXZ'));
      closed.quaternion.copy(qs).slerp(ql, lie);
      closed.position.set(lerp(0, 105, lie), lerp(H / 2, T / 2, lie) + Math.sin(Math.PI * lie) * 70, 0);
      frontHinge.rotation.y = -OPEN * state.open;
      ribbonStand.visible = lie < .02;
      blob.scale.set(lerp(240, 470, lie), lerp(40, 330, lie), 1); blob.position.set(lerp(0, 0, lie), .15, lerp(4, 0, lie));
      blob.rotation.z = state.yaw * D2R * (1 - lie);
    } else { blob.scale.set(470, 330, 1); blob.position.set(0, .15, 0); blob.rotation.z = 0; }
    // the camera, round its target, with a slow drift so the book is never quite still
    const drift = Math.sin(idle * .17) * 1.8, az = (state.az + drift + spin) * D2R, el = state.el * D2R;
    const tgt = new THREE.Vector3(state.tx, state.ty, state.tz);
    camera.position.set(tgt.x + state.dist * Math.cos(el) * Math.sin(az), tgt.y + state.dist * Math.sin(el), tgt.z + state.dist * Math.cos(el) * Math.cos(az));
    camera.lookAt(tgt);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = -state.sx; camera.projectionMatrix.elements[9] = -state.sy;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    // the key light; in the close view it sweeps slowly so the foil catches and lets go
    const sweep = VIEWS[curView]?.sweep ? Math.sin(idle * .7) * 34 : 0, ka = (state.key + sweep - 38) * D2R;
    key.position.set(tgt.x + Math.sin(ka) * 900, tgt.y + 1100, tgt.z + Math.cos(ka) * 900);
    key.target.position.copy(tgt);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  function draw() { if (!raf && !paused) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (curView) { const t = target(curView, box); Object.assign(to, t); Object.assign(from, t); Object.assign(state, t); }
    draw();
  }
  addEventListener('resize', () => { clearTimeout(resize._t); resize._t = setTimeout(resize, 150); });

  apply(await load(edition));
  resize();
  go(view, null, { instant: true });
  // paint the other editions while the first one is admired
  // (preload: a list of editions to paint ahead, or [] for none; by default, all of them)
  setTimeout(() => (preload || Object.keys(EDITIONS)).forEach(k => load(k)), 1500);

  return {
    get edition() { return current; }, get view() { return curView; },
    async setEdition(k) {
      if (!EDITIONS[k] || k === wanted) return;
      const tok = ++edTok; wanted = k;
      const p = await load(k);
      if (tok !== edTok) return;
      fading = true; fadeTo(0, 300);
      await new Promise(r => setTimeout(r, 320));
      fading = false;
      if (tok !== edTok) return;
      apply(p);
      if (curView === 'detail') { const t = target('detail', box); Object.assign(state, t); from = { ...state }; to = { ...t }; }
      draw(); fadeTo(1, 520);
    },
    setView: go,
    setPages,
    setBox(rect) { box = rect; if (curView) go(curView, rect); },
    pause(p) { paused = !!p; if (!paused) draw(); },
    resize,
    renderer,
    _debug: { scene, camera, key, hemi, coverMat, edgeMat, endMat, floorMat, blobMat, state },
  };
}
