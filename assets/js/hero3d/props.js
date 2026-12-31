// Props for the 3D hero diorama: the three product stations (ramming mass, castables, carbon additives),
// the coil power cabinet, the dispatch truck, an overhead crane with a swinging ladle, and small floor details.
// Built only from kit.js so it matches the rest of the toy-clay world. build(ctx) -> { group, update, anchors }.
// Island: rounded rectangle 12.6 x 11.8 (corner r 2.7); props stay inside x in [-5.9,5.9], z in [-5.5,5.5].
import { THREE, C, clay, rbox, cyl, sphere, capsule, torus, lathe, canvasTex, clamp01, easeOutCubic, easeInOut, lerp } from './kit.js?v=0a54e15e';

const PI = Math.PI;
const W12 = PI * 2 / 12;   // one cycle per 12 s: every loop here repeats within 12 s (seamless phone video, scene.js ?video=1)
const UP = new THREE.Vector3(0, 1, 0);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const shade = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const mk = (geo, mat) => shade(new THREE.Mesh(geo, typeof mat === 'string' ? clay(mat) : mat));
// lighter defaults than kit (fewer segments) so the many small props stay inside the triangle budget
const rb = (w, h, d, r, col, o = {}) => rbox(w, h, d, r, col, { seg: 1, ...o });
const cy = (rt, rbt, h, col, o = {}) => cyl(rt, rbt, h, col, { seg: 18, ...o });
function put(obj, x, y, z, rx = 0, ry = 0, rz = 0) { obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz); return obj; }
const grp = (...c) => { const g = new THREE.Group(); c.forEach(o => o && g.add(o)); return g; };

// seeded random so every load (and every screenshot) looks the same
let seed = 1974;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const jit = s => (rnd() - 0.5) * 2 * s;

// cylinder rod between two points
function rod(a, b, r, col, seg = 8) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const m = mk(new THREE.CylinderGeometry(r, r, L, seg), col);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}
// instanced copies of one geometry; list items are [x, y, z, ry, rx, rz]
function inst(geo, mat, list) {
  const im = new THREE.InstancedMesh(geo, typeof mat === 'string' ? clay(mat) : mat, list.length);
  const o = new THREE.Object3D();
  list.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(p[4] || 0, p[3] || 0, p[5] || 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.instanceMatrix.needsUpdate = true;
  return im;
}
// merge indexed / non-indexed geometries that share one material (position, normal, uv)
function merge(geos) {
  const pos = [], nor = [], uv = [], idx = []; let off = 0;
  for (const g of geos) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off);
    else for (let i = 0; i < p.count; i++) idx.push(i + off);
    off += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx);
  return out;
}
// flat label / decal material (canvas or image texture), pulled slightly toward the camera to avoid z-fighting
function decalMat(tex, o = {}) {
  return new THREE.MeshStandardMaterial({ map: tex, roughness: o.rough ?? 0.72, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    emissive: new THREE.Color(o.emissive ? '#ffffff' : '#000000'), emissiveMap: o.emissive ? tex : null, emissiveIntensity: o.emissive ?? 1 });
}
function plane(w, h, mat) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; }
// curved label on a cylinder (r), centred on angle th (0 = +z, PI/2 = +x), spanning arc radians, from y0 to y1
function cylLabel(r, y0, y1, th, arc, mat) {
  const g = new THREE.CylinderGeometry(r, r, y1 - y0, 16, 1, true, th - arc / 2, arc); g.translate(0, (y0 + y1) / 2, 0);
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
function fitText(g, text, x, y, maxW, font, size) {
  let s = size; g.font = font.replace('{s}', s);
  while (g.measureText(text).width > maxW && s > 8) { s -= 2; g.font = font.replace('{s}', s); }
  g.fillText(text, x, y);
}
const SANS = '800 {s}px "Arial Black", "Helvetica Neue", Arial, sans-serif';
const SANS7 = '700 {s}px "Helvetica Neue", Arial, sans-serif';

// ---------- woven bags: superellipsoid "pillow" + printed decal that follows the pillow top ----------
const spow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
function bagType(a, b, c, e1 = 0.7, e2 = 0.32, flaps = true) {
  const g = new THREE.SphereGeometry(1, 18, 10);
  const p = g.attributes.position, n = g.attributes.normal, nn = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i), ny = p.getY(i), nz = p.getZ(i), ce = Math.hypot(nx, nz);
    const cw = ce > 1e-6 ? nx / ce : 1, sw = ce > 1e-6 ? nz / ce : 0;
    p.setXYZ(i, a * spow(ce, e1) * spow(cw, e2), b + b * spow(ny, e1), c * spow(ce, e1) * spow(sw, e2));
    nn.set(spow(ce, 2 - e1) * spow(cw, 2 - e2) / a, spow(ny, 2 - e1) / b, spow(ce, 2 - e1) * spow(sw, 2 - e2) / c).normalize();
    n.setXYZ(i, nn.x, nn.y, nn.z);
  }
  const parts = [g];
  if (flaps) [-1, 1].forEach(s => { const f = new THREE.BoxGeometry(a * 1.62, b * 0.22, 0.07); f.translate(0, b, s * (c + 0.012)); parts.push(f); });
  const body = merge(parts); body.computeBoundingSphere();
  // decal: subdivided plane lifted onto the top surface y(x,z) of the superellipsoid
  const fw = 0.8, fd = 0.82, dg = new THREE.PlaneGeometry(2 * a * fw, 2 * c * fd, 8, 10); dg.rotateX(-PI / 2);
  const dp = dg.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i), z = dp.getZ(i);
    const R = Math.pow(Math.pow(Math.abs(x / a), 2 / e2) + Math.pow(Math.abs(z / c), 2 / e2), e2 / e1);
    dp.setY(i, b + b * Math.pow(Math.max(0, 1 - R), e1 / 2) + 0.003);
  }
  dg.computeVertexNormals();
  return { a, b, c, body, decal: dg };
}
// one bag lying flat, base on y=0, long side along z; print image top points to -z
function bag(T, col, printMat) {
  const g = grp(mk(T.body, clay(col, { rough: 0.8 })));
  if (printMat) { const d = new THREE.Mesh(T.decal, printMat); d.receiveShadow = true; g.add(d); }
  return g;
}
// a bag standing up, print facing +z (then yawed by ry), leaning back by `lean`
function uprightBag(T, col, printMat, x, z, ry, lean = 0.2) {
  const inner = bag(T, col, printMat); inner.position.y = -T.b;
  const tilt = grp(inner); tilt.rotation.x = PI / 2 - lean;
  const yaw = grp(tilt); yaw.position.set(x, T.c * Math.cos(lean) + T.b * Math.sin(lean) - 0.02, z); yaw.rotation.y = ry;
  return yaw;
}
// real Balaji bag print: crop the product photo's printed face onto a canvas (white until the image loads)
function printTex(url) {
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 576;
  const g = cv.getContext('2d'); g.fillStyle = '#F5F3EE'; g.fillRect(0, 0, cv.width, cv.height);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  // ImageLoader goes through THREE.DefaultLoadingManager, so the scene can re-render on its onLoad (reduced motion)
  new THREE.ImageLoader().load(url, img => { g.drawImage(img, 128, 78, 712, 1150, 0, 0, cv.width, cv.height); t.needsUpdate = true; });
  return t;
}
// Orient Ceratech 25 kg bag face: simple blue ring mark + product word (no other logos)
function castTex(word) {
  return canvasTex(256, 384, (g, w, h) => {
    g.fillStyle = '#F7F5F0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1F5FAE'; g.fillRect(0, 0, w, 16); g.fillRect(0, h - 16, w, 16);
    g.lineWidth = 15; g.strokeStyle = '#1F5FAE'; g.beginPath(); g.arc(w / 2, 118, 56, 0, PI * 2); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.arc(w / 2, 118, 30, 0, PI * 2); g.stroke();
    g.fillStyle = '#1B3F73'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, word, w / 2, 236, w - 30, SANS, 46);
    g.fillStyle = '#1F5FAE'; g.fillRect(30, 270, w - 60, 6);
    g.fillStyle = '#1B3F73'; fitText(g, '25 KG', w / 2, 318, w - 60, SANS7, 34);
  });
}
// carbon sack patch label
function carbonTex(word, sub) {
  return canvasTex(256, 384, (g, w, h) => {
    g.fillStyle = '#2B2522'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#F4EFE6'; g.beginPath(); g.roundRect(20, 70, w - 40, h - 140, 22); g.fill();
    g.fillStyle = '#E66A12'; g.fillRect(20, 92, w - 40, 14); g.fillRect(20, h - 106, w - 40, 14);
    g.fillStyle = '#2B2522'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, word, w / 2, 186, w - 64, SANS, 64);
    g.fillStyle = '#6B5A50'; fitText(g, sub, w / 2, 236, w - 64, SANS7, 24);
  });
}

// ---------- pallet (instanced slats / blocks), top deck at y = 0.175 ----------
function pallet(w, d) {
  const g = new THREE.Group(), n = 5, sw = w / 7.2;
  const xs = Array.from({ length: n }, (_, i) => -w / 2 + sw / 2 + i * (w - sw) / (n - 1));
  const zs = [-d / 2 + 0.065, 0, d / 2 - 0.065], bx = [-w / 2 + 0.07, 0, w / 2 - 0.07];
  g.add(inst(rbox(sw, 0.035, d, 0.012, C.wood, { seg: 1 }).geometry, C.wood, xs.map(x => [x, 0.14, 0, jit(0.006)])));
  g.add(inst(rbox(w, 0.03, 0.12, 0.01, C.woodDark, { seg: 1 }).geometry, C.woodDark, zs.map(z => [0, 0.11, z])));
  g.add(inst(rbox(w, 0.03, 0.12, 0.01, C.wood, { seg: 1 }).geometry, C.wood, zs.map(z => [0, 0, z])));
  const blocks = []; bx.forEach(x => zs.forEach(z => blocks.push([x, 0.03, z])));
  g.add(inst(rbox(0.13, 0.08, 0.12, 0.016, C.woodDark, { seg: 1 }).geometry, C.woodDark, blocks));
  return g;
}

export function build(ctx) {
  const root = new THREE.Group(); root.name = 'props';
  const anchors = [];
  const P = ctx.points || {};
  const BAG50 = bagType(0.265, 0.1, 0.41, 0.7, 0.32);
  const BAG25 = bagType(0.2, 0.08, 0.3, 0.7, 0.32);
  const SACK = bagType(0.22, 0.12, 0.33, 0.85, 0.42);
  const silica = decalMat(printTex(ctx.assets('img/silica-bag.webp')));
  const premix = decalMat(printTex(ctx.assets('img/premix-bag.webp')));
  const coilcoat = decalMat(castTex('COILCOAT')), ashheat = decalMat(castTex('ASHHEAT'));
  const cpc = decalMat(carbonTex('CPC', 'CALCINED COKE')), graphite = decalMat(carbonTex('GRAPHITE', 'CARBURIZER'));

  // ================= 1. RAMMING MASS station (pallet the bag carrier picks from) =================
  const ramAt = P.bagPallet ? v3(P.bagPallet.x, 0, P.bagPallet.z) : v3(-1.4, 0, 4.6);
  const ram = new THREE.Group(); ram.position.copy(ramAt);
  ram.add(pallet(1.14, 0.92));
  for (let L = 0; L < 3; L++) for (let k = 0; k < 2; k++) {
    const top = L === 2, b = bag(BAG50, (L + k) % 3 === 1 ? C.bagGrey : C.bagWhite, top ? (k ? premix : silica) : null);
    b.position.set((k ? 0.272 : -0.272) + jit(0.015), 0.165 + L * 0.176, jit(0.02)); b.rotation.y = jit(0.05);
    ram.add(b);
  }
  // two bags stood against the stack so the real print faces the camera
  ram.add(uprightBag(BAG50, C.bagWhite, silica, -0.3, 0.62, 0.62, 0.2));
  ram.add(uprightBag(BAG50, C.bagWhite, premix, 0.3, 0.6, 0.42, 0.22));
  anchors.push({ label: 'Ramming mass', sub: 'Silica and premix', slug: 'silica-ramming-mass', pos: ramAt.clone().add(v3(0, 1.25, 0)) });

  // ================= 2. CASTABLES: 25 kg bag pallet + mixing tub (tub centre = ctx.points.tub) =================
  const castPal = new THREE.Group(); castPal.position.set(5.25, 0, -1.9);
  castPal.add(pallet(0.86, 0.66));
  for (let L = 0; L < 4; L++) for (let k = 0; k < 2; k++) {
    const top = L === 3, b = bag(BAG25, C.bagWhite, top ? (k ? ashheat : coilcoat) : null);
    b.position.set((k ? 0.205 : -0.205) + jit(0.012), 0.165 + L * 0.14, jit(0.015)); b.rotation.y = jit(0.05);
    castPal.add(b);
  }
  castPal.add(uprightBag(BAG25, C.bagWhite, coilcoat, -0.2, 0.43, 0.5, 0.2));
  castPal.add(uprightBag(BAG25, C.bagWhite, ashheat, 0.22, 0.42, 0.3, 0.22));
  const openBag = bag(BAG25, C.bagGrey, coilcoat); openBag.position.set(-0.75, 0, 0.3); openBag.rotation.y = 0.9; castPal.add(openBag);
  const spill = sphere(0.16, C.coilcoat, { seg: 10, seg2: 6, flat: true }); spill.scale.set(1, 0.3, 1.2); spill.position.set(-0.55, 0, 0.6); castPal.add(spill);
  anchors.push({ label: 'Castables', sub: 'Coilcoat and Ashheat', slug: 'ashheat-castables', pos: v3(5.25, 1.1, -1.9) });

  const tubAt = P.tub ? v3(P.tub.x, 0, P.tub.z) : v3(4.9, 0, -0.5);
  const castTub = new THREE.Group(); castTub.position.copy(tubAt);
  const tub = new THREE.Group(); castTub.add(tub);
  tub.add(lathe([[0, 0], [0.33, 0], [0.36, 0.02], [0.41, 0.34], [0.44, 0.36], [0.445, 0.385], [0.42, 0.395], [0.39, 0.37], [0.35, 0.05], [0, 0.05]], C.steelLight, { seg: 36, rough: 0.45 }));
  tub.add(put(torus(0.395, 0.016, C.steel, { radial: 6, tubular: 40 }), 0, 0.22, 0, PI / 2));
  const slurry = mk(new THREE.CircleGeometry(0.385, 32), clay('#C9A7A0', { rough: 0.9 })); slurry.rotation.x = -PI / 2; slurry.position.y = 0.3; tub.add(slurry);
  [[0.12, 0.05, 0.08], [-0.1, -0.12, 0.06], [-0.05, 0.15, 0.05]].forEach(([x, z, r]) => { const s = sphere(r, '#BE9A92', { seg: 10, seg2: 6 }); s.scale.y = 0.45; s.position.set(x, 0.3, z); tub.add(s); });
  const trowel = grp(rb(0.26, 0.012, 0.12, 0.006, C.steelLight), rod(v3(-0.11, 0.01, 0), v3(-0.2, 0.06, 0), 0.008, C.steelDark), put(capsule(0.022, 0.1, C.wood, { center: true }), -0.26, 0.07, 0, 0, 0, PI / 2));
  trowel.position.set(0.14, 0.32, 0.11); trowel.rotation.set(0, 2.5, -0.3); tub.add(trowel);
  // water bucket beside the tub
  const bucket = grp(lathe([[0, 0], [0.15, 0], [0.18, 0.26], [0.19, 0.27], [0.17, 0.27], [0.14, 0.02], [0, 0.02]], C.steelBlue, { seg: 24 }));
  const water = mk(new THREE.CircleGeometry(0.16, 20), clay('#8FC0E8', { rough: 0.2 })); water.rotation.x = -PI / 2; water.position.y = 0.22; bucket.add(water);
  bucket.add(put(torus(0.17, 0.008, C.steelDark, { radial: 4, tubular: 20, arc: PI }), 0, 0.27, 0, 0, 0.4, 0));
  bucket.position.set(-0.68, 0, -0.32); castTub.add(bucket);

  // ================= 3. CARBON ADDITIVES: hopper + chute to the furnace mouth =================
  const carb = new THREE.Group(); carb.position.set(3.4, 0, -4.0);
  const FR = -0.664; // frame turned so the chute leaves through a side and the ladder faces the camera
  const frame = new THREE.Group(); frame.rotation.y = FR; carb.add(frame);
  const LEG = 0.56, LEGH = 5.35, corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [x * LEG, z * LEG]);
  corners.forEach(([x, z]) => {
    frame.add(put(cy(0.07, 0.075, LEGH, C.steelBlue, { seg: 12 }), x, 0, z));
    frame.add(put(rb(0.22, 0.05, 0.22, 0.02, C.steelDark), x, 0, z));
  });
  const levels = [0.18, 1.8, 3.55, 4.95];
  for (let i = 0; i < 4; i++) {
    const [x0, z0] = corners[i], [x1, z1] = corners[(i + 1) % 4];
    const chuteSide = i === 2; // +z side: the chute passes through its top bay
    levels.slice(1).forEach(y => frame.add(rod(v3(x0, y, z0), v3(x1, y, z1), 0.04, C.steelBlue, 8)));
    for (let k = 0; k < 3; k++) {
      if (chuteSide && k === 2) continue;
      const ya = levels[k] + 0.06, yb = levels[k + 1] - 0.06;
      frame.add(rod(v3(x0, ya, z0), v3(x1, yb, z1), 0.022, C.steel, 6));
      frame.add(rod(v3(x1, ya, z1), v3(x0, yb, z0), 0.022, C.steel, 6));
    }
  }
  // ladder with safety cage on the camera-facing side (frame +x)
  const LX = 0.92, rungs = [];
  [-0.17, 0.17].forEach(z => frame.add(put(cy(0.028, 0.028, 6.2, C.sun, { seg: 8 }), LX, 0, z)));
  for (let y = 0.3; y < 6.0; y += 0.28) rungs.push([LX, y, 0, 0, PI / 2]);
  frame.add(inst(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 6), C.sun, rungs));
  [1.8, 3.55, 4.95].forEach(y => [-0.17, 0.17].forEach(z => frame.add(rod(v3(LEG, y, z), v3(LX, y, z), 0.02, C.steelDark, 6))));
  for (let y = 2.4; y <= 6.0; y += 0.6) { const h = torus(0.3, 0.016, C.sun, { radial: 5, tubular: 18, arc: PI }); h.rotation.order = 'YXZ'; h.rotation.set(PI / 2, PI / 2, 0); h.position.set(LX, y, 0); frame.add(h); }
  [[LX + 0.3, 0], [LX + 0.21, 0.21], [LX + 0.21, -0.21]].forEach(([x, z]) => frame.add(rod(v3(x, 2.4, z), v3(x, 6.0, z), 0.012, C.sun, 5)));
  // outlet + slide gate + cone + bin + lid (round, so not part of the turned frame)
  carb.add(put(cy(0.13, 0.13, 0.14, C.steelDark, { seg: 14 }), 0, 4.48, 0));
  carb.add(put(rb(0.36, 0.08, 0.36, 0.025, C.steelBlue), 0, 4.6, 0));
  carb.add(put(cy(0.025, 0.025, 0.3, C.ledRed, { seg: 6 }), 0.17, 4.64, 0, 0, 0, -PI / 2));
  carb.add(lathe([[0.14, 4.66], [0.16, 4.68], [0.8, 5.3], [0.8, 5.32]], C.steel, { seg: 36 }));
  carb.add(put(cy(0.8, 0.8, 0.66, C.steel, { seg: 36 }), 0, 5.3, 0));
  [5.33, 5.93].forEach(y => carb.add(put(torus(0.81, 0.032, C.steelBlue, { radial: 6, tubular: 44 }), 0, y, 0, PI / 2)));
  const lid = sphere(0.8, C.steelLight, { seg: 32, seg2: 8, thetaLength: PI / 2 }); lid.scale.y = 0.22; lid.position.y = 5.95; carb.add(lid);
  carb.add(put(rb(0.34, 0.07, 0.28, 0.03, C.steelBlue), -0.18, 6.08, -0.1, 0, 0.5, 0));
  carb.add(put(cy(0.05, 0.05, 0.24, C.steelDark, { seg: 10 }), 0.35, 6.0, -0.3));
  carb.add(put(cy(0.08, 0.08, 0.04, C.steelDark, { seg: 10 }), 0.35, 6.24, -0.3));
  const signTex = canvasTex(384, 192, (g, w, h) => {
    g.fillStyle = '#2560A8'; g.fillRect(0, 0, w, h); g.fillStyle = '#FF8A1F'; g.fillRect(0, h - 30, w, 14);
    g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'CARBON', w / 2, 70, w - 50, SANS, 92);
    g.fillStyle = '#CFE0F5'; fitText(g, 'CPC · GRAPHITE', w / 2, 132, w - 70, SANS7, 34);
  });
  carb.add(cylLabel(0.806, 5.4, 5.86, 0.02, 1.05, decalMat(signTex)));
  // chute: U-channel from just behind the outlet to EXACTLY ctx.points.chuteOut (end of its floor centre line)
  const S = v3(0.12, 4.42, -0.155), E = P.chuteOut.clone().sub(carb.position);
  const cdir = E.clone().sub(S), CL = cdir.length(); cdir.normalize();
  const zA = new THREE.Vector3().crossVectors(cdir, UP).normalize(), yA = new THREE.Vector3().crossVectors(zA, cdir);
  const chute = new THREE.Group(); chute.position.copy(S); chute.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(cdir, yA, zA)); carb.add(chute);
  chute.add(put(rb(CL + 0.02, 0.04, 0.42, 0.015, C.steelLight), CL / 2 - 0.01, -0.04, 0));
  [-0.2, 0.2].forEach(z => { chute.add(put(rb(CL, 0.2, 0.035, 0.012, C.steel), CL / 2, -0.04, z)); chute.add(put(rb(CL, 0.03, 0.07, 0.012, C.steelBlue), CL / 2, 0.15, z)); });
  chute.add(put(rb(0.04, 0.2, 0.44, 0.012, C.steel), 0.02, -0.04, 0));
  // carbon flowing down the chute (scrolling granule texture)
  seed = 77;
  const flowTex = canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#2B2522'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) { g.fillStyle = rnd() < 0.5 ? '#51463F' : '#16110F'; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1.5 + rnd() * 3.2, 0, 7); g.fill(); }
  });
  flowTex.wrapS = flowTex.wrapT = THREE.RepeatWrapping; flowTex.repeat.set((CL - 0.3) / 0.45, 1);
  const flow = new THREE.Mesh(new THREE.PlaneGeometry(CL - 0.3, 0.3), new THREE.MeshStandardMaterial({ map: flowTex, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  flow.rotation.x = -PI / 2; flow.position.set(0.3 + (CL - 0.3) / 2, 0.004, 0); flow.receiveShadow = true; chute.add(flow);
  // vibro feeder motor under the chute and a strut down to the frame
  chute.add(put(rb(0.34, 0.14, 0.26, 0.04, C.steelBlue, { center: true }), 0.75, -0.15, 0));
  chute.add(put(cy(0.07, 0.07, 0.3, C.steelDark, { seg: 12, center: true }), 0.75, -0.25, 0, PI / 2));
  const strutTop = S.clone().addScaledVector(cdir, 0.78); strutTop.y -= 0.08;
  const strutBase = v3(0.56 * Math.sin(FR), 3.55, 0.56 * Math.cos(FR));
  carb.add(rod(strutBase, strutTop, 0.035, C.steelBlue, 8));
  // dark sacks at the hopper foot: a pair lying, one standing open with granules
  const sackA = bag(SACK, C.carbon, cpc); sackA.position.set(-0.1, 0, 1.4); sackA.rotation.y = 0.35; carb.add(sackA);
  const sackB = bag(SACK, '#3A322E', graphite); sackB.position.set(-0.06, 0.2, 1.38); sackB.rotation.y = 0.1; carb.add(sackB);
  const openSack = new THREE.Group(); openSack.position.set(-0.68, 0, 0.88); carb.add(openSack);
  openSack.add(lathe([[0, 0], [0.18, 0], [0.22, 0.05], [0.235, 0.28], [0.22, 0.46], [0.24, 0.5]], '#352D29', { seg: 20, rough: 0.9 }));
  openSack.add(put(torus(0.235, 0.03, '#2B2522', { radial: 6, tubular: 24 }), 0, 0.5, 0, PI / 2));
  const heap = sphere(0.21, C.carbon, { seg: 12, seg2: 6, flat: true, thetaLength: PI / 2 }); heap.scale.y = 0.5; heap.position.y = 0.44; openSack.add(heap);
  openSack.add(cylLabel(0.238, 0.12, 0.38, PI / 4, 1.25, decalMat(carbonTex('CPC', 'CARBURIZER'))));
  [[0.3, 0.05, 0.1], [0.24, -0.08, 0.06], [0.36, 0.18, 0.05]].forEach(([x, z, r]) => { const s = sphere(r, C.carbon, { seg: 8, seg2: 5, flat: true }); s.scale.y = 0.4; s.position.set(x, 0, z); openSack.add(s); });
  anchors.push({ label: 'Carbon additives', sub: 'CPC, carburizer, graphite', slug: 'calcined-petroleum-coke', pos: v3(3.4, 6.5, -4.0) });

  // ================= 4. CONTROL CABINET (coil power), front faces +z =================
  const cab = new THREE.Group(); cab.position.set(3.6, 0, 0.8);
  cab.add(rb(1.42, 0.1, 0.7, 0.03, C.steelDark));
  cab.add(put(rb(1.3, 1.6, 0.6, 0.07, C.panel, { seg: 2 }), 0, 0.1, 0));
  cab.add(put(rb(1.38, 0.08, 0.68, 0.03, C.steelDark), 0, 1.68, 0));
  [-0.32, 0.32].forEach(x => cab.add(put(rb(0.6, 1.42, 0.03, 0.02, '#475B72'), x, 0.18, 0.3)));
  [-0.045, 0.045].forEach(x => cab.add(put(capsule(0.017, 0.16, C.steelLight), x, 0.7, 0.325)));
  // screen with live readout
  cab.add(put(rb(0.48, 0.34, 0.03, 0.02, '#1C2532'), -0.32, 1.1, 0.32));
  const scrTex = canvasTex(256, 160, () => {});
  const scr = plane(0.42, 0.26, new THREE.MeshStandardMaterial({ map: scrTex, emissive: new THREE.Color('#ffffff'), emissiveMap: scrTex, emissiveIntensity: 0.9, roughness: 0.35 }));
  scr.position.set(-0.32, 1.27, 0.337); cab.add(scr);
  function drawScreen(T) {
    const g = scrTex.image.getContext('2d'), w = 256, h = 160;
    g.fillStyle = '#0D2233'; g.fillRect(0, 0, w, h);
    const pw = Math.round(80 + 6 * Math.sin(T * W12 * 2) + 3 * Math.sin(T * W12 * 4));
    g.textBaseline = 'top'; g.textAlign = 'left'; g.fillStyle = '#7FB7E6'; g.font = '700 17px Arial, sans-serif'; g.fillText('COIL POWER', 12, 10);
    g.textAlign = 'right'; g.fillStyle = '#CFE6F7'; g.fillText(pw + '%', w - 12, 10);
    g.textAlign = 'left'; g.fillStyle = '#FFC53D'; g.font = '800 44px Arial, sans-serif'; g.fillText((1640 + Math.round(8 * Math.sin(T * W12))) + '°C', 12, 34);
    g.fillStyle = '#1F3B52'; g.fillRect(12, 90, w - 24, 14); g.fillStyle = '#4CD98A'; g.fillRect(12, 90, (w - 24) * pw / 100, 14);
    g.strokeStyle = '#4CD98A'; g.lineWidth = 3; g.beginPath();
    for (let i = 0; i <= 30; i++) { const x = 12 + i * (w - 24) / 30, tt = T - (30 - i) * 0.2, y = 146 - 26 * (0.5 + 0.32 * Math.sin(tt * W12 * 2) + 0.16 * Math.sin(tt * W12 * 4)); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke(); scrTex.needsUpdate = true;
  }
  drawScreen(0);
  // knobs + labels under the screen
  [-0.45, -0.19].forEach(x => {
    cab.add(put(cy(0.05, 0.055, 0.05, '#222B36', { seg: 16 }), x, 0.9, 0.315, PI / 2));
    cab.add(put(rb(0.012, 0.045, 0.012, 0.005, '#FFFFFF', { seg: 1, center: true }), x, 0.92, 0.37, 0, 0, 0.6));
    cab.add(put(rb(0.12, 0.035, 0.01, 0.004, C.cream, { seg: 1 }), x, 0.8, 0.318));
  });
  // LED rows (blink in update)
  cab.add(put(rb(0.5, 0.36, 0.02, 0.012, '#2A3747'), 0.32, 1.04, 0.32));
  const ledGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.03, 12); ledGeo.rotateX(PI / 2);
  const leds = [];
  ['ggggg', 'gagga', 'ggrgg'].forEach((row, r) => [...row].forEach((ch, c) => {
    const col = ch === 'g' ? C.ledGreen : ch === 'a' ? C.ledAmber : C.ledRed;
    const m = new THREE.Mesh(ledGeo, clay(col, { emissive: col, ei: 1.4, unique: true, rough: 0.3 }));
    m.position.set(0.32 - 0.18 + c * 0.09, 1.32 - r * 0.1, 0.337); cab.add(m);
    leds.push({ m, ch, ph: rnd() * 6.28, sp: W12 * Math.max(1, Math.round((0.6 + rnd() * 2.2) / W12)) }); // n cycles per 12 s (video loop)
  }));
  // emergency stop: yellow plate + red mushroom
  cab.add(put(cy(0.12, 0.12, 0.02, C.sun, { seg: 24 }), 0.32, 0.72, 0.315, PI / 2));
  cab.add(put(cy(0.04, 0.04, 0.05, '#8E1E14', { seg: 12 }), 0.32, 0.72, 0.325, PI / 2));
  cab.add(put(sphere(0.075, C.ledRed, { seg: 18, seg2: 8, thetaLength: PI / 2, emissive: '#5A0E08' }), 0.32, 0.72, 0.37, PI / 2));
  // side louvres, beacon, header sign, cable gland
  cab.add(inst(rbox(0.02, 0.03, 0.4, 0.01, C.steelDark, { seg: 1 }).geometry, C.steelDark, [0.3, 0.4, 0.5, 0.6, 0.7].map(y => [0.652, y, 0])));
  cab.add(put(cy(0.07, 0.08, 0.06, C.steelDark, { seg: 14 }), 0.5, 1.76, -0.1));
  const beaconMat = clay(C.ledAmber, { emissive: C.orange, ei: 1, unique: true, rough: 0.3 });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 8, 0, PI * 2, 0, PI / 2), beaconMat); beacon.scale.y = 1.4; beacon.position.set(0.5, 1.82, -0.1); cab.add(beacon);
  const signCab = canvasTex(320, 64, (g, w, h) => {
    g.fillStyle = '#FFC53D'; g.fillRect(0, 0, w, h); g.fillStyle = '#2A1A10';
    for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(i * 20 + 10, 0); g.lineTo(i * 20 + 22, 0); g.lineTo(i * 20 + 2, h); g.lineTo(i * 20 - 10, h); g.fill(); }
    g.beginPath(); g.moveTo(w - 30, 8); g.lineTo(w - 44, 34); g.lineTo(w - 34, 34); g.lineTo(w - 40, 58); g.lineTo(w - 20, 26); g.lineTo(w - 30, 26); g.closePath(); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'COIL POWER', w / 2 + 2, h / 2 + 2, w - 110, SANS, 34);
  });
  cab.add(put(rb(0.82, 0.17, 0.03, 0.02, C.steelDark), -0.18, 1.76, 0.2));
  const sc = plane(0.78, 0.15, decalMat(signCab)); sc.position.set(-0.18, 1.845, 0.217); cab.add(sc);
  cab.add(put(rb(0.12, 0.24, 0.36, 0.03, C.steelDark), -0.7, 0.06, -0.1));
  // two water-cooled power cables on the floor to the furnace base (world 1.8, 0.1, 0.2)
  const endL = v3(1.8, 0.1, 0.2).sub(cab.position);
  [[0.02, '#2A2F38', 0], [-0.16, '#3B4352', 0.12]].forEach(([z0, col, o]) => {
    const pts = [v3(-0.72, 0.17, z0), v3(-0.95, 0.075, z0 + 0.06), v3(-1.25 + o * 0.5, 0.075, z0 - 0.1 - o), v3(-1.55 + o, 0.075, endL.z + 0.18 - o), v3(endL.x + o * 0.4, endL.y + 0.02, endL.z - o)];
    const curve = new THREE.CatmullRomCurve3(pts);
    cab.add(mk(new THREE.TubeGeometry(curve, 40, 0.058, 10, false), clay(col, { rough: 0.55 })));
    const lug = mk(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 12), C.copper);
    lug.position.copy(curve.getPoint(1)); lug.quaternion.setFromUnitVectors(UP, curve.getTangent(1)); cab.add(lug);
    [0.25, 0.55].forEach(s => { const band = mk(new THREE.CylinderGeometry(0.066, 0.066, 0.03, 12), C.sun); band.position.copy(curve.getPoint(s)); band.quaternion.setFromUnitVectors(UP, curve.getTangent(s)); cab.add(band); });
  });

  // ================= 5. DISPATCH truck (cab at +x, side faces +z); reverses in from off-island =================
  const TRX = 2.6, TRZ = 4.6;
  const truck = new THREE.Group(); truck.position.set(TRX, 0, TRZ);
  const tBody = new THREE.Group(); truck.add(tBody);
  const tyreGeo = new THREE.LatheGeometry([[0.12, -0.105], [0.19, -0.112], [0.228, -0.096], [0.246, -0.05], [0.25, 0], [0.246, 0.05], [0.228, 0.096], [0.19, 0.112], [0.12, 0.105]].map(([r, y]) => new THREE.Vector2(r, y)), 22);
  tyreGeo.rotateX(PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.135, 0.135, 0.2, 18); hubGeo.rotateX(PI / 2);
  const capGeo = new THREE.CylinderGeometry(0.07, 0.085, 0.232, 14); capGeo.rotateX(PI / 2);
  const nutGeo = merge([0, 1, 2, 3, 4].map(i => { const g = new THREE.SphereGeometry(0.016, 6, 4); g.translate(Math.cos(i * 1.2566) * 0.1, Math.sin(i * 1.2566) * 0.1, 0.105); return g; }));
  const nutGeoB = nutGeo.clone(); nutGeoB.scale(1, 1, -1);
  const tyreMat = clay(C.tyre, { rough: 0.85, side: THREE.DoubleSide }), WR = 0.25, wheels = [];
  [0.78, -0.5, -0.9].forEach(x => [-1, 1].forEach(s => {
    const w = grp(mk(tyreGeo, tyreMat), mk(hubGeo, C.truckCab), mk(capGeo, C.steelLight), mk(s > 0 ? nutGeo : nutGeoB, C.steelDark));
    w.position.set(x, WR, s * 0.41); truck.add(w); wheels.push(w);
  }));
  const glass = clay(C.glass, { rough: 0.18, emissive: '#3B5D80', ei: 0.25 });
  tBody.add(put(rb(2.3, 0.14, 0.6, 0.04, C.steelDark), 0, 0.34, 0));
  tBody.add(put(rb(0.82, 0.9, 0.92, 0.16, C.truckCab, { seg: 3 }), 0.79, 0.5, 0));
  tBody.add(put(rb(0.14, 0.16, 0.98, 0.05, C.steelDark), 1.2, 0.3, 0));
  tBody.add(put(rb(0.04, 0.24, 0.5, 0.02, '#3A4450'), 1.2, 0.56, 0));
  [-0.065, 0, 0.065].forEach(y => tBody.add(put(rb(0.02, 0.025, 0.46, 0.008, '#5B6878', { seg: 1 }), 1.222, 0.67 + y, 0)));
  tBody.add(put(rb(0.03, 0.32, 0.78, 0.03, glass), 1.19, 1.0, 0));
  tBody.add(put(rb(0.012, 0.05, 0.36, 0.01, '#FFFFFF', { seg: 1, opacity: 0.55 }), 1.208, 1.18, -0.12, 0.5, 0, 0));
  [-1, 1].forEach(s => {
    tBody.add(put(rb(0.4, 0.26, 0.02, 0.03, glass), 0.78, 0.96, s * 0.455));
    tBody.add(put(rb(0.62, 0.08, 0.02, 0.01, C.truck), 0.79, 0.74, s * 0.462));
    tBody.add(put(rb(0.08, 0.025, 0.02, 0.01, C.steelDark, { seg: 1 }), 0.62, 0.86, s * 0.468));
    const hl = mk(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 16), clay(C.cream, { emissive: '#FFE7B0', ei: 0.8 })); hl.rotation.z = PI / 2; hl.position.set(1.215, 0.72, s * 0.33); tBody.add(hl);
    tBody.add(put(rb(0.03, 0.05, 0.08, 0.012, C.ledAmber, { seg: 1, emissive: C.orange, ei: 0.4 }), 1.2, 0.58, s * 0.4));
    tBody.add(put(rb(0.8, 0.04, 0.26, 0.02, C.steelDark), -0.7, 0.52, s * 0.41));
    tBody.add(rod(v3(1.05, 1.04, s * 0.46), v3(1.08, 1.04, s * 0.6), 0.012, C.steelDark, 5));
    tBody.add(put(rb(0.04, 0.16, 0.08, 0.015, C.steelDark), 1.08, 0.94, s * 0.62));
  });
  tBody.add(put(rb(0.03, 0.08, 0.26, 0.01, '#FFD54A', { seg: 1 }), 1.29, 0.3, 0));
  tBody.add(put(rb(0.14, 0.05, 0.42, 0.02, C.ledAmber, { emissive: C.orange, ei: 0.3 }), 0.88, 1.39, 0));
  tBody.add(put(cy(0.1, 0.1, 0.3, C.steelLight, { seg: 14, center: true }), 0.1, 0.36, 0.36, 0, 0, PI / 2));
  tBody.add(put(cy(0.035, 0.035, 1.12, C.steelLight, { seg: 10 }), 0.32, 0.5, -0.38));
  tBody.add(put(cy(0.048, 0.04, 0.08, C.steelDark, { seg: 10 }), 0.32, 1.6, -0.38));
  // flatbed
  tBody.add(put(rb(1.56, 0.08, 0.96, 0.03, C.truck, { seg: 2 }), -0.42, 0.52, 0));
  [-1, 1].forEach(s => tBody.add(put(rb(1.56, 0.24, 0.05, 0.02, C.truck), -0.42, 0.6, s * 0.455)));
  tBody.add(put(rb(0.05, 0.24, 0.96, 0.02, C.truck), -1.18, 0.6, 0));
  tBody.add(put(rb(0.06, 0.74, 0.96, 0.025, C.steelDark), 0.33, 0.6, 0));
  [-1.16, 0.3].forEach(x => [-1, 1].forEach(s => tBody.add(put(rb(0.05, 0.3, 0.06, 0.015, C.steelDark, { seg: 1 }), x, 0.56, s * 0.475))));
  const sideTex = canvasTex(640, 88, (g, w, h) => {
    g.fillStyle = '#F07A1A'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle';
    g.beginPath(); g.arc(40, h / 2, 24, 0, PI * 2); g.fillStyle = '#FFC53D'; g.fill();
    g.fillStyle = '#FFFFFF'; g.textAlign = 'left'; fitText(g, 'BALAJI UDYOG', 80, h / 2 + 2, 330, SANS, 44);
    g.fillStyle = '#FFF1DE'; g.textAlign = 'right'; fitText(g, 'SAME-DAY DISPATCH', w - 20, h / 2 + 2, 190, SANS7, 24);
  });
  const side = plane(1.28, 0.176, decalMat(sideTex)); side.position.set(-0.43, 0.72, 0.4815); tBody.add(side);
  // load of Balaji bags
  [[-0.86, 0, 0.6, null], [-0.31, 0, 0.6, null], [-0.85, 1, 0.772, silica], [-0.3, 1, 0.772, premix], [-0.58, 2, 0.944, silica]].forEach(([x, L, y, m], i) => {
    const b = bag(BAG50, i % 2 ? C.bagGrey : C.bagWhite, m); b.position.set(x + jit(0.02), y, jit(0.015)); b.rotation.y = L === 2 ? 0.22 : jit(0.04); tBody.add(b);
  });
  // exhaust puffs
  const puffs = [0, 1, 2].map(() => { const p = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 7), clay('#E9E3DC', { opacity: 0.5, unique: true, rough: 1 })); p.material.depthWrite = false; truck.add(p); return p; });

  // ================= 6. OVERHEAD CRANE: beam on two posts behind the furnace, trolley + swinging ladle =================
  const pA = v3(-2.2, 0, -4.6), pB = v3(1.6, 0, -3.6), M = pA.clone().add(pB).multiplyScalar(0.5);
  const crane = new THREE.Group(); crane.position.copy(M);
  const H = 4.2, bd = pB.clone().sub(pA), blen = bd.length(); bd.normalize();
  [pA, pB].forEach(p => {
    const q = p.clone().sub(M);
    crane.add(put(rb(0.56, 0.06, 0.56, 0.02, C.steelDark), q.x, 0, q.z));
    crane.add(inst(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 6), C.steelLight, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [q.x + x * 0.2, 0.08, q.z + z * 0.2])));
    crane.add(put(rb(0.28, H - 0.06, 0.28, 0.07, C.steelBlue), q.x, 0.06, q.z));
    crane.add(put(rb(0.3, 0.12, 0.3, 0.03, C.sun), q.x, 0.5, q.z));
  });
  const beam = new THREE.Group(); beam.position.y = H; beam.rotation.y = -Math.atan2(bd.z, bd.x); crane.add(beam);
  const BL = blen + 0.5;
  beam.add(rb(BL, 0.06, 0.34, 0.025, C.sun));
  beam.add(put(rb(BL, 0.3, 0.09, 0.03, C.sun), 0, 0.05, 0));
  beam.add(put(rb(BL, 0.06, 0.34, 0.025, C.sun), 0, 0.34, 0));
  [-1, 1].forEach(s => {
    beam.add(put(rb(0.08, 0.38, 0.36, 0.03, C.steelDark), s * (BL / 2 - 0.04), 0.01, 0));
    beam.add(put(rb(0.42, 0.05, 0.42, 0.02, C.steelDark), s * blen / 2, -0.05, 0));
    beam.add(rod(v3(s * blen / 2, -0.95, 0), v3(s * (blen / 2 - 0.8), 0, 0), 0.04, C.steelBlue, 8));
  });
  const swlTex = canvasTex(256, 96, (g, w, h) => { g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2A1A10'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#2A1A10'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'SWL 2 T', w / 2, h / 2 + 2, w - 40, SANS, 54); });
  const swl = plane(0.5, 0.19, decalMat(swlTex)); swl.position.set(-0.2, 0.2, 0.047); beam.add(swl);
  // trolley
  const trolley = new THREE.Group(); beam.add(trolley);
  [-1, 1].forEach(s => trolley.add(put(rb(0.5, 0.34, 0.04, 0.02, C.ember), 0, -0.2, s * 0.21)));
  trolley.add(inst(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), C.steelDark, [[-0.14, 0.11, 0.17], [0.14, 0.11, 0.17], [-0.14, 0.11, -0.17], [0.14, 0.11, -0.17]].map(p => [...p, 0, PI / 2])));
  trolley.add(put(rb(0.54, 0.22, 0.44, 0.07, C.orange), 0, -0.44, 0));
  trolley.add(put(cy(0.09, 0.09, 0.5, C.steelLight, { seg: 14, center: true }), 0, -0.33, 0, 0, 0, PI / 2));
  trolley.add(put(cy(0.1, 0.1, 0.16, C.steelBlue, { seg: 14, center: true }), 0.34, -0.33, 0, 0, 0, PI / 2));
  const hang = new THREE.Group(); hang.position.y = -0.44; trolley.add(hang);
  const LC = 0.45;
  [-0.05, 0.05].forEach(x => hang.add(put(cy(0.012, 0.012, LC, C.steelDark, { seg: 5 }), x, -LC, 0)));
  hang.add(put(rb(0.22, 0.2, 0.13, 0.05, C.sun), 0, -LC - 0.2, 0));
  hang.add(put(torus(0.055, 0.017, C.steelDark, { radial: 6, tubular: 16, arc: PI * 1.5 }), 0, -LC - 0.26, 0, 0, PI / 2, PI * 0.75));
  const ladle = new THREE.Group(); ladle.position.y = -LC - 0.31 - 0.71; hang.add(ladle);
  ladle.add(lathe([[0, 0], [0.21, 0], [0.25, 0.03], [0.3, 0.46], [0.33, 0.48], [0.34, 0.52], [0.31, 0.535]], C.orange, { seg: 30 }));
  ladle.add(lathe([[0.31, 0.535], [0.27, 0.5], [0.23, 0.12], [0, 0.12]], C.ramming, { seg: 30 }));
  [0.16, 0.36].forEach(y => ladle.add(put(torus(0.25 + y * 0.11, 0.02, C.emberDeep, { radial: 5, tubular: 30 }), 0, y, 0, PI / 2)));
  const melt = mk(new THREE.CircleGeometry(0.27, 24), clay(C.melt, { emissive: C.melt, ei: 1.2 })); melt.rotation.x = -PI / 2; melt.position.y = 0.44; ladle.add(melt);
  ladle.add(put(rb(0.16, 0.06, 0.14, 0.03, C.orange), 0.33, 0.47, 0, 0, 0, 0.35));
  [-1, 1].forEach(s => ladle.add(put(cy(0.05, 0.05, 0.08, C.steelDark, { seg: 12, center: true }), 0, 0.36, s * 0.345, PI / 2)));
  ladle.add(put(torus(0.36, 0.024, C.steelDark, { radial: 6, tubular: 22, arc: PI }), 0, 0.36, 0, 0, PI / 2));
  // travel range keeps the ladle clear of the furnace and short of where the beam passes over the chute
  const u0 = (-1.45 - M.x) / bd.x, u1 = (0.95 - M.x) / bd.x;
  const trolleyU = T => {
    const ph = (((T - 2) % 12) + 12) % 12 / 12;
    const f = ph < 0.5 ? easeInOut(clamp01((ph - 0.05) / 0.4)) : 1 - easeInOut(clamp01((ph - 0.55) / 0.4));
    return lerp(u0, u1, f);
  };

  // ================= 7. small floor details =================
  const details = [];
  const addD = (obj, x, z, ry = 0) => { obj.position.set(x, 0, z); obj.rotation.y = ry; details.push(obj); return obj; };
  const cone = () => {
    const g = grp(rb(0.36, 0.04, 0.36, 0.02, C.steelDark), put(cy(0.028, 0.14, 0.5, C.orange, { seg: 16 }), 0, 0.04, 0));
    [[0.17, 0.25], [0.31, 0.37]].forEach(([y0, y1]) => { const r0 = 0.14 - 0.112 * (y0 - 0.04) / 0.5, r1 = 0.14 - 0.112 * (y1 - 0.04) / 0.5; g.add(put(cy(r1 + 0.004, r0 + 0.004, y1 - y0, '#FFFFFF', { seg: 16, open: true }), 0, y0, 0)); });
    return g;
  };
  [[5.65, 1.75], [5.7, 3.25], [-2.9, 5.2], [5.0, -4.3], [-1.55, -5.15]].forEach(([x, z]) => addD(cone(), x, z, rnd()));
  // fire extinguisher by the cabinet
  const ext = grp(capsule(0.085, 0.3, '#D93A2B'), put(cy(0.088, 0.088, 0.07, '#FFFFFF', { seg: 16, open: true }), 0, 0.2, 0),
    put(cy(0.03, 0.035, 0.08, C.steelDark, { seg: 10 }), 0, 0.46, 0), put(rb(0.14, 0.025, 0.04, 0.01, C.steelDark, { seg: 1 }), 0.04, 0.53, 0, 0, 0, -0.25));
  ext.add(mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0.03, 0.5, 0), v3(0.12, 0.45, 0.02), v3(0.11, 0.25, 0.06), v3(0.09, 0.14, 0.08)]), 12, 0.014, 6), C.steelDark));
  addD(ext, 4.5, 0.85, 0.5);
  // toolbox near the hopper
  const tool = grp(rb(0.46, 0.18, 0.24, 0.03, '#D9412B'), put(rb(0.48, 0.05, 0.26, 0.02, '#B8321F'), 0, 0.18, 0), put(torus(0.08, 0.014, C.steelDark, { radial: 5, tubular: 12, arc: PI }), 0, 0.23, 0));
  [-0.16, 0.16].forEach(x => tool.add(put(rb(0.05, 0.05, 0.02, 0.01, C.steelLight, { seg: 1 }), x, 0.15, 0.125)));
  addD(tool, 4.3, -2.75, 0.35);
  // cable reel
  const reel = new THREE.Group();
  [-0.19, 0.19].forEach(z => reel.add(put(cy(0.32, 0.32, 0.04, C.wood, { seg: 22, center: true }), 0, 0.32, z, PI / 2)));
  reel.add(put(cy(0.24, 0.24, 0.34, '#E8962A', { seg: 22, center: true }), 0, 0.32, 0, PI / 2));
  [-0.215, 0.215].forEach(z => reel.add(put(cy(0.06, 0.06, 0.02, C.steelDark, { seg: 10, center: true }), 0, 0.32, z, PI / 2)));
  reel.add(mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0.2, 0.15, 0.1), v3(0.38, 0.04, 0.2), v3(0.62, 0.035, 0.05), v3(0.8, 0.035, 0.25)]), 16, 0.03, 6), '#E8962A'));
  addD(reel, 5.15, -3.15, 0.9);
  // pallet jack by the ramming station
  const jack = new THREE.Group();
  [-0.17, 0.17].forEach(z => { jack.add(put(rb(0.95, 0.06, 0.15, 0.025, C.ember), -0.12, 0.03, z)); jack.add(put(cy(0.035, 0.035, 0.1, C.steelDark, { seg: 10, center: true }), -0.52, 0.035, z, PI / 2)); });
  jack.add(put(rb(0.22, 0.18, 0.5, 0.05, C.ember), 0.44, 0.05, 0));
  jack.add(put(cy(0.05, 0.05, 0.2, C.steelLight, { seg: 10 }), 0.44, 0.23, 0));
  [-0.12, 0.12].forEach(z => jack.add(put(cy(0.075, 0.075, 0.06, C.tyre, { seg: 14, center: true }), 0.48, 0.075, z, PI / 2)));
  jack.add(rod(v3(0.46, 0.4, 0), v3(0.72, 1.05, 0), 0.025, C.steelDark));
  jack.add(put(capsule(0.025, 0.24, C.tyre, { center: true }), 0.73, 1.07, 0, PI / 2));
  addD(jack, 0.25, 5.1, -0.25);
  // drums along the back edge, right of the furnace's shadow line
  const drum = col => { const g = grp(cy(0.22, 0.22, 0.62, col, { seg: 22 })); [0.2, 0.42].forEach(y => g.add(put(torus(0.224, 0.014, C.steelDark, { radial: 4, tubular: 26 }), 0, y, 0, PI / 2))); g.add(put(cy(0.2, 0.2, 0.012, C.steelLight, { seg: 20 }), 0, 0.62, 0)); g.add(put(cy(0.03, 0.03, 0.02, C.steelDark, { seg: 8 }), 0.1, 0.63, 0.04)); return g; };
  addD(drum(C.steelBlue), -0.85, -5.1); addD(drum(C.ember), -0.38, -5.25);
  // ramming mass in use near the furnace: an opened bag, a heap and a shovel
  const inUse = new THREE.Group();
  const lb = bag(BAG50, C.bagWhite, silica); lb.rotation.y = 0.5; inUse.add(lb);
  const heapR = sphere(0.26, C.ramming, { seg: 12, seg2: 6, flat: true, thetaLength: PI / 2 }); heapR.scale.y = 0.5; heapR.position.set(0.55, 0, -0.25); inUse.add(heapR);
  const shovel = grp(rb(0.2, 0.02, 0.24, 0.01, C.steelLight, { center: true }), rod(v3(0, 0, -0.1), v3(0, 0, -0.95), 0.018, C.wood));
  shovel.position.set(0.55, 0.12, -0.25); shovel.rotation.set(-0.9, 0.9, 0); inUse.add(shovel);
  addD(inUse, -0.8, 1.95, 0);
  // bags waiting for the next truck + a platform scale reading 50.00 kg
  const wait = grp(); [[0, 0, 0.3, silica], [0.03, 0.172, 0.42, premix]].forEach(([x, y, r, m]) => { const b = bag(BAG50, C.bagWhite, m); b.position.set(x, y, 0); b.rotation.y = r; wait.add(b); });
  addD(wait, 4.85, 3.4, PI / 2);
  const scale = new THREE.Group();
  scale.add(rb(0.64, 0.07, 0.54, 0.025, C.steelLight));
  scale.add(put(rb(0.58, 0.015, 0.48, 0.01, C.steel), 0, 0.07, 0));
  scale.add(rod(v3(-0.3, 0.07, -0.22), v3(-0.3, 0.95, -0.22), 0.022, C.steelDark));
  scale.add(put(rb(0.28, 0.16, 0.08, 0.03, C.steelBlue), -0.3, 0.92, -0.2));
  const lcd = canvasTex(160, 64, (g, w, h) => { g.fillStyle = '#123A2A'; g.fillRect(0, 0, w, h); g.fillStyle = '#7CFFB0'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.font = '700 40px "Courier New", monospace'; g.fillText('50.00', w - 12, h / 2 + 2); });
  const lcdP = plane(0.22, 0.09, decalMat(lcd, { emissive: 0.8 })); lcdP.position.set(-0.3, 1.0, -0.159); scale.add(lcdP);
  const sb = bag(BAG50, C.bagGrey, premix); sb.position.y = 0.085; sb.rotation.y = PI / 2 + 0.08; sb.scale.setScalar(0.98); scale.add(sb);
  addD(scale, 4.65, 2.45, -0.2);

  const stations = [ram, castPal, castTub, carb, cab, crane];
  stations.forEach(s => root.add(s)); details.forEach(d => root.add(d)); root.add(truck);

  let lastScr = -1;
  function update(t) {
    stations.forEach((s, i) => ctx.pop(s, ctx.intro01(0.5 + i * 0.12, 0.6, t)));
    details.forEach((d, i) => ctx.pop(d, ctx.intro01(1.0 + i * 0.06, 0.5, t)));
    const T = ctx.reduce ? 5 : t;
    // control cabinet: LEDs, beacon, screen readout
    leds.forEach(l => {
      const s = Math.sin(T * l.sp + l.ph);
      const on = l.ch === 'g' ? s > -0.85 : l.ch === 'a' ? Math.sin(T * W12 * 8 + l.ph) > 0 : s > 0.2;
      l.m.material.emissiveIntensity = on ? 1.5 : 0.06;
    });
    beaconMat.emissiveIntensity = 0.4 + 1.2 * Math.pow(0.5 + 0.5 * Math.sin(T * W12 * 10), 3);
    const sk = Math.floor(T * 5); if (sk !== lastScr) { lastScr = sk; drawScreen(sk / 5); } // 5 redraws/s, sampled on the grid so the video loops
    // carbon sliding down the chute
    flowTex.offset.x = -T * 7 / 12;
    // crane: trolley travel, ladle swing from acceleration + a little free sway
    const u = trolleyU(T), h = 0.08, acc = (trolleyU(T + h) - 2 * u + trolleyU(T - h)) / (h * h);
    trolley.position.x = u;
    hang.rotation.z = Math.max(-0.2, Math.min(0.2, acc * 0.07)) + (ctx.reduce ? 0 : 0.03 * Math.sin(T * W12 * 4));
    hang.rotation.x = ctx.reduce ? 0 : 0.025 * Math.sin(T * W12 * 2 + 1);
    // truck: reverses in from off-island (ease-out), then idles
    const p = ctx.intro01(1.4, 1.2, t), e = easeOutCubic(p), X0 = TRX + 10.5;
    truck.visible = p > 0; truck.position.x = lerp(X0, TRX, e);
    const spin = (X0 - truck.position.x) / WR; wheels.forEach(w => { w.rotation.z = spin; });
    const since = t - 2.6, nod = ctx.reduce || since < 0 ? 0 : 0.035 * Math.exp(-since * 3.5) * Math.sin(since * 11);
    tBody.position.y = ctx.reduce ? 0 : 0.006 * Math.sin(T * W12 * 40) + 0.003 * Math.sin(T * W12 * 26);
    tBody.rotation.z = nod + (p < 1 ? -0.02 * (1 - e) : 0);
    puffs.forEach((pf, i) => {
      const ph = ((T * 10 / 12 + i / 3) % 1 + 1) % 1;
      pf.visible = !ctx.reduce;
      pf.position.set(0.32 - ph * 0.25, 1.66 + ph * 0.55 + tBody.position.y, -0.38 - ph * 0.05); pf.scale.setScalar(0.04 + 0.11 * ph);
      pf.material.opacity = 0.45 * (1 - ph) * Math.min(1, ph * 6);
    });
  }
  update(0);
  return { group: root, update, anchors };
}
