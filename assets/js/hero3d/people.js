// Workers for the 3D hero diorama: five chibi "clay" foundry workers in hard hats and hi-vis vests,
// each with a small looping job around the furnace. makeWorker() builds one rig (pivots at hips,
// shoulders, elbows and neck); hands are placed with a small two-bone IK so they stay on their tools.
import { THREE, C, clay, rbox, cyl, group, at, canvasTex, clamp01 } from './kit.js?v=0a54e15e';

const TAU = Math.PI * 2;
const W12 = TAU / 12;   // one cycle per 12 s: every job loop divides 12 s so the phone video loops seamlessly (scene.js ?video=1)
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
// 0..1..0 bump inside [a, b] of a looping phase, with soft ramps of width w
const window01 = (x, a, b, w) => smooth((x - a) / w) * (1 - smooth((x - (b - w)) / w));
function shade(hex, k) { return '#' + new THREE.Color(hex).multiplyScalar(k).getHexString(); }

function mk(geo, color, opts = {}) {
  const m = new THREE.Mesh(geo, typeof color === 'string' ? clay(color, opts) : color);
  m.castShadow = opts.cast ?? true; m.receiveShadow = true; return m;
}
// low-poly helpers (centered at origin) so five workers stay well under the triangle budget
const ball = (r, color, ws = 14, hs = 10, opts) => mk(new THREE.SphereGeometry(r, ws, hs), color, opts);
const cap = (r, len, color, opts = {}) => mk(new THREE.CapsuleGeometry(r, len, opts.cs ?? 4, opts.rs ?? 12), color, opts);
const box = (w, h, d, r, color, opts = {}) => rbox(w, h, d, r, color, { seg: 1, center: true, ...opts });
// a ring of the torso's rounded-rect section, extruded upward from y=0 (vest reflective bands)
function band(w, d, r, h, color) {
  const s = new THREE.Shape(), x = w / 2, z = d / 2;
  s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.absarc(x - r, -z + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, z - r); s.absarc(x - r, z - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, z); s.absarc(-x + r, z - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -z + r); s.absarc(-x + r, -z + r, r, Math.PI, Math.PI * 1.5, false);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);
  return mk(g, color, { rough: 0.35 });
}

// ---------- the worker rig ----------
// Local frame: feet on y=0, facing +z, the worker's left hand on +x. Height ~1.55 incl. hat.
const L1 = 0.225, L2 = 0.215;                 // upper arm, forearm (shoulder->elbow, elbow->hand centre)
const HIP_Y = 0.58, SH = V3(0.235, 0.36, 0);  // hip height (root), shoulder offset (torso)

export function makeWorker(o = {}) {
  const skin = o.skin ?? C.skin;
  const hatCol = o.hat === 'yellow' ? C.hatYellow : C.hatWhite;
  const glove = o.gloves ? (o.gloveColor ?? '#55657A') : skin;
  const shirt = o.shirt ?? C.shirt, pants = o.pants ?? C.pants;
  const dark = '#2A1E1A';

  const root = new THREE.Group(); root.name = 'worker';
  const rig = new THREE.Group(); rig.name = 'rig'; root.add(rig);

  // hips + belt (belong to the rig so legs hang from them)
  const hips = box(0.34, 0.17, 0.23, 0.08, pants, { seg: 2 }); hips.position.y = HIP_Y - 0.03; rig.add(hips);
  const belt = band(0.37, 0.25, 0.1, 0.06, '#3B2A20'); belt.position.y = HIP_Y - 0.005; rig.add(belt);
  const buckle = box(0.07, 0.05, 0.02, 0.008, C.steelLight, { metal: 0.3, rough: 0.35 }); buckle.position.set(0, HIP_Y + 0.025, 0.127); rig.add(buckle);

  // legs: pivot at the hip joint
  function leg(side) {
    const g = new THREE.Group(); g.position.set(side * 0.095, HIP_Y, 0);
    const thigh = cap(0.086, 0.36, pants); thigh.position.y = -0.24; g.add(thigh);
    const cuff = mk(new THREE.CylinderGeometry(0.085, 0.088, 0.06, 14), shade(C.boots, 1.15)); cuff.position.y = -0.46; g.add(cuff);
    const boot = box(0.155, 0.115, 0.245, 0.05, C.boots, { seg: 2 }); boot.position.set(0, -HIP_Y + 0.085, 0.035); g.add(boot);
    const toe = ball(0.072, C.boots, 10, 7); toe.scale.set(1.05, 0.8, 0.9); toe.position.set(0, -HIP_Y + 0.075, 0.12); g.add(toe);
    const sole = box(0.165, 0.035, 0.26, 0.015, '#1F1612'); sole.position.set(0, -HIP_Y + 0.0175, 0.04); g.add(sole);
    rig.add(g); return g;
  }
  const legL = leg(1), legR = leg(-1); legL.name = 'legL'; legR.name = 'legR';

  // torso: pivot at the hips so it can lean; the vest is the torso, shirt shows at collar and sleeves
  const torso = new THREE.Group(); torso.name = 'torso'; torso.position.y = HIP_Y; rig.add(torso);
  const vestCol = o.vest === false ? shirt : (o.vestColor ?? C.vest);
  const chest = rbox(0.4, 0.45, 0.26, 0.1, vestCol, { seg: 3 }); chest.position.y = 0.0; torso.add(chest);
  if (o.vest !== false) {
    [0.1, 0.205].forEach(y => { const b = band(0.408, 0.268, 0.104, 0.042, C.vestStripe); b.position.y = y; torso.add(b); });
    [-1, 1].forEach(s => {
      const st = box(0.045, 0.2, 0.014, 0.006, C.vestStripe, { rough: 0.35 }); st.position.set(s * 0.115, 0.33, 0.131); torso.add(st);
      const bk = box(0.045, 0.2, 0.014, 0.006, C.vestStripe, { rough: 0.35 }); bk.position.set(s * 0.115, 0.33, -0.131); torso.add(bk);
    });
    // ID badge on the chest + a dark zip line
    const badge = box(0.06, 0.075, 0.012, 0.01, '#FFFFFF'); badge.position.set(-0.045, 0.31, 0.134); torso.add(badge);
    const bstripe = box(0.06, 0.02, 0.014, 0.006, C.steelBlue); bstripe.position.set(-0.045, 0.335, 0.135); torso.add(bstripe);
    const zip = box(0.012, 0.3, 0.012, 0.005, shade(vestCol, 0.72)); zip.position.set(0.02, 0.13, 0.132); torso.add(zip);
  }
  // shirt collar + neck
  const collar = mk(new THREE.TorusGeometry(0.075, 0.03, 8, 16), shirt); collar.rotation.x = Math.PI / 2; collar.position.y = 0.42; torso.add(collar);
  const neck = mk(new THREE.CylinderGeometry(0.066, 0.07, 0.09, 12), shade(skin, 0.9)); neck.position.y = 0.46; torso.add(neck);

  // head: pivot at the neck
  const head = new THREE.Group(); head.name = 'head'; head.position.y = 0.47; torso.add(head);
  const HC = 0.2; // head centre above the neck pivot
  const skull = ball(0.205, skin, 18, 12); skull.position.y = HC; head.add(skull);
  const hair = ball(0.211, o.hair ?? '#231915', 14, 9); hair.position.set(0, HC + 0.02, -0.03); head.add(hair);
  [-1, 1].forEach(s => { const e = ball(0.045, skin, 10, 8); e.scale.set(0.55, 1, 0.85); e.position.set(s * 0.2, HC - 0.01, 0); head.add(e); });
  const eyes = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * 0.074, HC - 0.005, 0.183);
    const e = ball(0.029, dark, 10, 8, { rough: 0.35 }); e.scale.set(0.85, 1.2, 0.6); g.add(e);
    const hl = ball(0.008, '#FFFFFF', 6, 4, { cast: false, rough: 0.2 }); hl.position.set(s * 0.006 + 0.004, 0.012, 0.014); g.add(hl);
    head.add(g); return g;
  });
  [-1, 1].forEach(s => { const b = box(0.06, 0.016, 0.02, 0.007, o.hair ?? '#231915'); b.position.set(s * 0.077, HC + 0.058, 0.184); b.rotation.z = s * -0.12; b.rotation.x = -0.25; head.add(b); });
  const nose = ball(0.03, shade(skin, 0.94), 10, 8); nose.scale.set(1, 0.9, 0.9); nose.position.set(0, HC - 0.035, 0.2); head.add(nose);
  [-1, 1].forEach(s => { const c = ball(0.034, '#E08A6E', 8, 6, { cast: false, opacity: 0.35 }); c.scale.set(1, 0.7, 0.4); c.position.set(s * 0.115, HC - 0.06, 0.163); head.add(c); });
  if (o.mustache) {
    const m = cap(0.019, 0.075, o.hair ?? '#231915', { cs: 3, rs: 8 }); m.rotation.z = Math.PI / 2; m.position.set(0, HC - 0.072, 0.188); head.add(m);
  } else {
    const smile = mk(new THREE.TorusGeometry(0.03, 0.007, 4, 10, Math.PI), dark); smile.rotation.z = Math.PI; smile.position.set(0, HC - 0.068, 0.192); smile.rotation.x = -0.2; head.add(smile);
  }
  // hard hat: dome + twin ribs + peaked brim + logo dot
  const hatG = new THREE.Group(); hatG.position.set(0, HC + 0.072, -0.012); hatG.rotation.x = -0.16; head.add(hatG);
  const dome = mk(new THREE.SphereGeometry(0.228, 18, 7, 0, TAU, 0, Math.PI / 2), hatCol, { rough: 0.38 }); dome.scale.set(1, 0.92, 1.05); hatG.add(dome);
  const brim = mk(new THREE.CylinderGeometry(0.248, 0.256, 0.028, 22), hatCol, { rough: 0.38 }); brim.scale.set(1, 1, 1.12); brim.position.set(0, 0.0, 0.028); hatG.add(brim);
  [-1, 1].forEach(s => {
    const rr = Math.sqrt(0.228 ** 2 - 0.068 ** 2);
    const rib = mk(new THREE.TorusGeometry(rr, 0.02, 6, 16, Math.PI), shade(hatCol, 0.96), { rough: 0.38 });
    rib.rotation.y = Math.PI / 2; rib.scale.set(1, 0.92, 1.05); rib.position.x = s * 0.068; hatG.add(rib);
  });
  const logo = mk(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 14), o.hat === 'yellow' ? C.steelBlue : C.ember);
  { const a = 0.55; logo.position.set(0, 0.228 * 0.92 * Math.sin(a), 0.228 * 1.05 * Math.cos(a)); logo.rotation.x = Math.PI / 2 - a; hatG.add(logo); }

  // arms: shoulder group -> elbow group -> hand group
  function arm(side) {
    const sh = new THREE.Group(); sh.position.set(side * SH.x, SH.y, SH.z);
    const delt = ball(0.074, shirt, 10, 7); sh.add(delt);
    const up = cap(0.062, 0.16, shirt); up.position.y = -L1 / 2; sh.add(up);
    const el = new THREE.Group(); el.position.y = -L1; sh.add(el);
    const fore = cap(0.056, 0.14, shirt); fore.position.y = -L2 / 2 + 0.01; el.add(fore);
    const cuff = mk(new THREE.CylinderGeometry(0.06, 0.06, 0.035, 12), shade(shirt, 0.82)); cuff.position.y = -L2 + 0.065; el.add(cuff);
    const hand = new THREE.Group(); hand.position.y = -L2; el.add(hand);
    const fist = ball(0.06, glove, 10, 8); fist.scale.set(0.95, 1, 1.05); hand.add(fist);
    const thumb = ball(0.026, glove, 8, 6); thumb.position.set(-side * 0.0, 0.01, 0.05); hand.add(thumb);
    torso.add(sh); return { sh, el, hand, side };
  }
  const aL = arm(1), aR = arm(-1);
  aL.sh.name = 'armL'; aR.sh.name = 'armR'; aL.hand.name = 'handL'; aR.hand.name = 'handR';
  // rest pose: arms hang slightly out
  aL.sh.rotation.z = 0.1; aR.sh.rotation.z = -0.1; aL.el.rotation.x = aR.el.rotation.x = -0.15;

  const parts = { root, rig, torso, head, armL: aL.sh, armR: aR.sh, elbowL: aL.el, elbowR: aR.el, handL: aL.hand, handR: aR.hand, legL, legR, eyes, hat: hatG, tool: null, aL, aR };
  Object.assign(root, { parts });
  return root;
}

// ---------- two-bone IK: put the hand of arm `a` on a world-space point ----------
const _T = V3(), _D = V3(), _e2 = V3(), _u = V3(), _w = V3(), _x = V3(), _y = V3(), _m = new THREE.Matrix4();
function reach(a, worldPt, pole) {
  const torso = a.sh.parent;
  torso.worldToLocal(_T.copy(worldPt));
  _D.copy(_T).sub(a.sh.position);
  let d = _D.length(); _D.divideScalar(d || 1);
  d = Math.min(Math.max(d, 0.08), (L1 + L2) * 0.999);
  _e2.copy(pole).addScaledVector(_D, -pole.dot(_D)).normalize();
  const a1 = Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
  _u.copy(_D).multiplyScalar(Math.cos(a1)).addScaledVector(_e2, Math.sin(a1));     // upper arm direction
  _w.copy(_D).multiplyScalar(Math.sin(a1)).addScaledVector(_e2, -Math.cos(a1));    // bend direction
  _y.copy(_u).negate();
  _x.crossVectors(_y, _w);
  _m.makeBasis(_x, _y, _w); a.sh.quaternion.setFromRotationMatrix(_m);
  const cosE = Math.min(1, Math.max(-1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)));
  a.el.rotation.set(-(Math.PI - Math.acos(cosE)), 0, 0);
}
// orient a stick-like tool: local -y along dir, local x close to `right`, origin at A (parent space)
const _ty = V3(), _tx = V3(), _tz = V3();
function orientStick(obj, A, dir, right = V3(1, 0, 0)) {
  _ty.copy(dir).normalize().negate();
  _tx.copy(right).addScaledVector(_ty, -right.dot(_ty)).normalize();
  _tz.crossVectors(_tx, _ty);
  _m.makeBasis(_tx, _ty, _tz); obj.quaternion.setFromRotationMatrix(_m); obj.position.copy(A);
}
const wp = (obj, x, y, z) => obj.localToWorld(V3(x, y, z));

// ---------- props held by the workers ----------
function makeBag() {
  // a 50 kg bag folded over the shoulder: two halves drooping front and back
  const g = new THREE.Group();
  const halves = [1, -1].map(s => {
    const h = rbox(0.38, 0.2, 0.33, 0.09, C.bagWhite, { seg: 2, center: true, rough: 0.8 });
    h.position.set(0, -0.03, s * 0.14); h.rotation.x = s * 0.4; g.add(h); return h;
  });
  const lab = rbox(0.386, 0.206, 0.11, 0.08, C.orange, { seg: 2, center: true }); lab.position.set(0, 0, 0.0); halves[0].add(lab);
  const print = rbox(0.12, 0.01, 0.07, 0.004, C.steelBlue, { seg: 1, center: true }); print.position.set(0, 0.103, -0.0); lab.add(print);
  [1, -1].forEach(s => { const seam = rbox(0.36, 0.16, 0.03, 0.014, C.bagGrey, { seg: 1, center: true }); seam.position.z = s * 0.16; halves[s > 0 ? 0 : 1].add(seam); });
  return g;
}
function makePaddle() {
  const g = new THREE.Group();
  const shaft = mk(new THREE.CylinderGeometry(0.021, 0.021, 1.22, 8), C.woodDark); shaft.position.y = -0.37; g.add(shaft); // y +0.24 .. -0.98
  const grip = mk(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 8), C.wood); grip.rotation.z = Math.PI / 2; grip.position.y = 0.24; g.add(grip);
  const blade = rbox(0.15, 0.24, 0.03, 0.014, C.steel, { seg: 1, center: true, rough: 0.45 }); blade.position.y = -0.9; g.add(blade);
  const mud = ball(0.07, C.castable, 10, 6); mud.scale.set(1.2, 1.3, 0.6); mud.position.y = -0.94; g.add(mud);
  return g;
}
function makeShovel() {
  const g = new THREE.Group();
  const shaft = mk(new THREE.CylinderGeometry(0.02, 0.02, 0.84, 8), C.wood); shaft.position.y = -0.42; g.add(shaft);
  const d = mk(new THREE.TorusGeometry(0.045, 0.014, 6, 12), C.steelDark); d.position.y = 0.04; g.add(d);
  const neck = mk(new THREE.CylinderGeometry(0.024, 0.03, 0.08, 8), C.steelDark); neck.position.y = -0.86; g.add(neck);
  const blade = rbox(0.24, 0.27, 0.022, 0.03, C.steel, { seg: 2, center: true, rough: 0.4, metal: 0.2 }); blade.position.y = -1.02; g.add(blade);
  [-1, 1].forEach(s => { const lip = rbox(0.02, 0.24, 0.05, 0.008, C.steel, { seg: 1, center: true }); lip.position.set(s * 0.115, -1.02, 0.018); g.add(lip); });
  // heap of carbon granules on the blade face (+z)
  const heap = ball(0.1, C.carbon, 10, 6, { rough: 0.9 }); heap.scale.set(1, 1.1, 0.42); heap.position.set(0, -1.03, 0.03); g.add(heap);
  const gr = new THREE.IcosahedronGeometry(0.028, 0);
  const grains = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.035 + (i % 3) * 0.025;
    const m = mk(gr, i % 3 ? C.carbon : '#3A332F', { flat: true, rough: 0.7, cast: false });
    m.position.set(Math.cos(a) * r, -1.03 + Math.sin(a) * r * 1.1, 0.06 + (i % 2) * 0.012); m.rotation.set(i, i * 2, 0); m.scale.setScalar(0.8 + (i % 3) * 0.25);
    g.add(m); grains.push(m);
  }
  g.userData.grains = grains;
  return g;
}
function makeTablet() {
  const g = new THREE.Group();
  const body = rbox(0.3, 0.02, 0.21, 0.02, C.panel, { seg: 1, center: true }); g.add(body);
  const tex = canvasTex(256, 180, (c, w, h) => {
    c.fillStyle = '#163052'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#21436E'; c.fillRect(10, 10, w - 20, 34);
    c.fillStyle = C.ledGreen; c.beginPath(); c.arc(28, 27, 8, 0, TAU); c.fill();
    c.fillStyle = '#CFE2F7'; c.fillRect(46, 20, 90, 14);
    c.strokeStyle = C.orange; c.lineWidth = 6; c.beginPath();
    for (let i = 0; i <= 10; i++) { const x = 16 + i * 22.4, y = 130 - Math.sin(i * 0.7) * 26 - i * 4; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
    c.fillStyle = C.sun; c.fillRect(16, 150, 60, 16); c.fillStyle = '#4C79B0'; c.fillRect(90, 150, 60, 16); c.fillRect(164, 150, 76, 16);
  });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.18), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0.55, roughness: 0.3 }));
  scr.rotation.x = -Math.PI / 2; scr.position.y = 0.0105; g.add(scr);
  return g;
}
function makeClipboard() {
  const g = new THREE.Group();
  const board = rbox(0.24, 0.32, 0.016, 0.02, C.woodDark, { seg: 1, center: true }); g.add(board);
  const tex = canvasTex(128, 160, (c, w, h) => {
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#9DB4D2'; for (let i = 0; i < 8; i++) c.fillRect(14, 30 + i * 15, (i % 3 === 2 ? 60 : 98), 4);
    c.fillStyle = C.ember; c.fillRect(14, 12, 40, 7);
    c.strokeStyle = C.ledGreen; c.lineWidth = 4; [0, 1, 2].forEach(i => { c.beginPath(); c.moveTo(100, 34 + i * 15); c.lineTo(105, 39 + i * 15); c.lineTo(114, 28 + i * 15); c.stroke(); });
  });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.26), clay('#FFFFFF', { map: tex, rough: 0.8 }));
  paper.position.set(0, -0.015, 0.0085); g.add(paper);
  const clip = rbox(0.1, 0.035, 0.03, 0.01, C.steelLight, { seg: 1, center: true, metal: 0.4, rough: 0.35 }); clip.position.set(0, 0.14, 0.012); g.add(clip);
  return g;
}
function makePen() {
  const g = new THREE.Group();
  const p = mk(new THREE.CylinderGeometry(0.011, 0.008, 0.13, 6), C.steelBlue); p.position.y = -0.045; g.add(p);
  const tip = mk(new THREE.ConeGeometry(0.008, 0.02, 6), '#222222'); tip.position.y = -0.12; tip.rotation.x = Math.PI; g.add(tip);
  return g;
}

// ---------- scene placement + idle loops ----------
const headingTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

export function build(ctx) {
  const rootG = new THREE.Group(); rootG.name = 'people';
  const reduce = !!ctx.reduce;
  const POLE_L = V3(0.9, -0.35, -0.45), POLE_R = V3(-0.9, -0.35, -0.45);
  const POLE_LF = V3(0.8, -0.6, -0.1), POLE_RF = V3(-0.8, -0.6, -0.1);   // hands in front of the chest

  // spots shared with props.js; the lead can override any of them through ctx.points
  const pts = ctx.points || {};
  const pt = (k, x, z) => (pts[k] ? V3(pts[k].x, 0, pts[k].z) : V3(x, 0, z));
  const crew = [];
  function add(w, x, z, ry, upd) { at(w, x, 0, z, ry); rootG.add(w); crew.push({ w, p: w.parts, upd, x, z, blinkOff: crew.length * 1.37 }); return w; }

  // 1. Bag carrier: shoulders a ramming-mass bag from the pallet to the furnace and back.
  const pallet = pt('bagPallet', -1.4, 4.6);
  const A = pallet.clone().add(V3(0.5, 0, -0.85)), B = V3(0.3, 0, 2.6);
  const carrier = makeWorker({ hat: 'white', skin: '#C68A5E', gloves: true, mustache: true });
  const bag = makeBag(); bag.position.set(-0.27, 0.53, -0.01); bag.rotation.set(0, 0, -0.2); carrier.parts.torso.add(bag); carrier.parts.tool = bag;
  const hAB = headingTo(A, B), LEN = A.distanceTo(B);
  add(carrier, A.x, A.z, hAB, (p, t) => {
    // walk W, stand H (drop / pick up the bag), turn T, and back: 2 * (3.8 + 1.3 + 0.9) = 12 s
    const W = 3.8, H = 1.3, T = 0.9, P = 2 * (W + H + T), ph = ((t % P) + P) % P;
    let s, heading, phi, amp;            // s: 0 at A, 1 at B; phi: gait phase in cycles
    const leg = ph < P / 2 ? 0 : 1, q = ph - leg * P / 2, h0 = hAB + leg * Math.PI;
    if (q < W) { const u = q / W; s = 0.5 - 0.5 * Math.cos(Math.PI * u); phi = leg * 5 + s * 4; if (leg) s = 1 - s; heading = h0; amp = Math.sqrt(Math.sin(Math.PI * u)); }
    else if (q < W + H) { s = 1 - leg; heading = h0; phi = leg * 5 + 4; amp = 0; }
    else { const k = (q - W - H) / T; s = 1 - leg; heading = h0 + Math.PI * smooth(k); phi = leg * 5 + 4 + k; amp = 0.45 * Math.sin(Math.PI * k); }
    const f = Math.sin(phi * TAU);
    p.root.position.x = A.x + (B.x - A.x) * s; p.root.position.z = A.z + (B.z - A.z) * s; p.root.rotation.y = heading;
    p.legL.rotation.x = 0.5 * amp * f; p.legR.rotation.x = -0.5 * amp * f;
    p.rig.position.y = 0.03 * amp * (1 - Math.abs(Math.cos(phi * TAU)));
    p.torso.rotation.set(0.07 * amp + 0.03, 0.06 * amp * f, 0.07 + 0.025 * amp * f);
    p.armL.rotation.set(-0.45 * amp * f, 0, 0.14);
    p.elbowL.rotation.x = -0.25 - 0.2 * amp * Math.max(0, f);
    p.head.rotation.set(0.02, 0, 0.12);
    bag.rotation.z = -0.2 - 0.03 * amp * f;
    return () => reach(p.aR, wp(bag, -0.13, 0.14, 0.12), POLE_R);
  });

  // 2. Castables mixer: stirs the mixing tub with a long paddle.
  const tub = pt('tub', -3.6, -3.6), mPos = tub.clone().add(V3(0.6, 0, 1.0));
  { const d = mPos.clone().sub(tub).normalize(); mPos.copy(tub).addScaledVector(d, 0.95); }
  const mixer = makeWorker({ hat: 'white', skin: '#B97A50', gloves: true });
  const paddle = makePaddle(); mixer.parts.rig.add(paddle); mixer.parts.tool = paddle;
  add(mixer, mPos.x, mPos.z, headingTo(mPos, tub), (p, t) => {
    const th = t * W12 * 5;           // 2.4 s per stir
    const c = Math.cos(th), s = Math.sin(th);
    p.torso.rotation.set(0.24 + 0.05 * s, 0.12 * c, 0.03 * c);
    p.head.rotation.set(-0.12 + 0.04 * s, -0.08 * c, 0);
    p.rig.position.y = 0.006 * s;
    const low = V3(0.04 + 0.035 * c, 0.84 + 0.02 * s, 0.4 + 0.03 * s);
    const tip = V3(-0.05 + 0.12 * c, 0.2, 0.92 + 0.1 * s);
    orientStick(paddle, low, tip.clone().sub(low), V3(1, 0, 0));
    p.legL.rotation.x = -0.12; p.legR.rotation.x = 0.16;
    return () => { reach(p.aL, wp(paddle, 0, 0, 0), POLE_LF); reach(p.aR, wp(paddle, 0, 0.23, 0), POLE_RF); };
  });

  // 3. Carbon worker: holds a loaded shovel under the carbon chute, looks up, lifts it every few seconds.
  const carbonW = makeWorker({ hat: 'white', skin: '#A9714A', gloves: true, mustache: true, hair: '#1B1311' });
  const shovel = makeShovel(); carbonW.parts.rig.add(shovel); carbonW.parts.tool = shovel;
  const cPos = pt('hopper', 3.4, -4.0).add(V3(-1.1, 0, 1.4));
  add(carbonW, cPos.x, cPos.z, 0.45, (p, t) => {
    const P = 4, ph = ((t % P) + P) % P;
    const L = window01(ph, 2.09, 3.74, 0.48);         // 0 = holding, 1 = lifted
    const br = Math.sin(t * W12 * 4) * 0.5 + 0.5;
    const top = V3(-0.17, 0.8 - 0.14 * L, 0.2 - 0.08 * L);
    const low = V3(0.15 - 0.01 * L, 0.66 + 0.38 * L + 0.01 * br, 0.42 - 0.06 * L);
    orientStick(shovel, top, low.clone().sub(top), V3(-0.2, 1, 0.1));
    p.torso.rotation.set(0.08 - 0.12 * L, -0.1 + 0.05 * L, 0.0);
    p.head.rotation.set(-0.42 - 0.18 * L, 0.1, 0.05);
    p.rig.position.y = 0.012 * L;
    p.legL.rotation.x = -0.1; p.legR.rotation.x = 0.12;
    shovel.userData.grains.forEach((g, i) => { g.position.z = 0.06 + (i % 2) * 0.012 + 0.012 * L * Math.sin(t * W12 * 17 + i); });
    return () => { reach(p.aR, wp(shovel, 0, -0.02, 0), POLE_R); reach(p.aL, wp(shovel, 0, -0.38, 0), POLE_L); };
  });

  // 4. Operator: checks the furnace on a tablet in front of the control cabinet.
  const cab = pt('cabinet', 3.6, 0.8), opPos = cab.clone().add(V3(-0.7, 0, 0.9));
  const operator = makeWorker({ hat: 'white', skin: '#D9A27A' });
  const tablet = makeTablet(); operator.parts.torso.add(tablet); operator.parts.tool = tablet;
  add(operator, opPos.x, opPos.z, headingTo(opPos, cab), (p, t) => {
    const P = 6, ph = ((t % P) + P) % P;
    const up = window01(ph, 3.68, 5.28, 0.36);         // glance up at the cabinet
    const tapP = (t % 1.5) / 1.5, tap = Math.max(0, Math.sin(Math.min(1, tapP / 0.22) * Math.PI)) * (1 - up);
    p.torso.rotation.set(0.06, 0, 0);
    tablet.position.set(0.02, 0.28, 0.26); tablet.rotation.set(-0.75 + 0.15 * up, 0.0, -0.05);
    p.head.rotation.set(0.2 - 0.34 * up + 0.04 * Math.sin(t * W12 * 5) * (1 - up), 0.1 * up, 0);
    p.legL.rotation.x = 0.0; p.legR.rotation.x = 0.06;
    const sx = -0.04 + 0.05 * Math.sin(Math.floor(t / 1.5) * TAU * 3 / 8); // 8 taps per 12 s
    return () => { reach(p.aL, wp(tablet, 0.15, 0.0, 0.04), POLE_LF); reach(p.aR, wp(tablet, sx, 0.06 + 0.06 * (1 - tap) + 0.05 * up, 0.0), POLE_RF); };
  });

  // 5. Supervisor (yellow hat): notes the delivery on a clipboard by the truck, glances around now and then.
  const supervisor = makeWorker({ hat: 'yellow', skin: '#C0855A', shirt: '#2A6FB0' });
  const board = makeClipboard(); supervisor.parts.torso.add(board); supervisor.parts.tool = board;
  const pen = makePen(); supervisor.parts.handR.add(pen); pen.rotation.set(0.5, 0, 0.3); pen.position.set(0, -0.02, 0.04);
  const sPos = pt('truck', 4.6, 4.4).add(V3(-1.2, 0, -1.0));
  add(supervisor, sPos.x, sPos.z, 0.55, (p, t) => {
    const P = 6, ph = ((t % P) + P) % P;
    const look = window01(ph, 3.7, 5.47, 0.44);
    const write = 1 - look;
    p.torso.rotation.set(0.05, 0.1 * look, 0);
    board.position.set(0.06, 0.25, 0.26); board.rotation.set(-0.55, 0.15, 0.08);
    p.head.rotation.set(0.14 * write - 0.08 * look, -0.75 * look + 0.04 * Math.sin(t * W12 * 6) * write, 0.06 * look);
    p.legL.rotation.x = -0.05; p.legR.rotation.x = 0.07;
    const wx = 0.05 * Math.sin(t * W12 * 14) + 0.03 * ((t * 2 / 3) % 1), wy = 0.06 - 0.03 * Math.floor((t * 2 / 3) % 4);
    return () => {
      reach(p.aL, wp(board, 0.12, -0.09, -0.03), POLE_LF);
      reach(p.aR, wp(board, wx * write - 0.02 - 0.08 * look, wy * write - 0.12 * look, 0.1 + 0.05 * look + 0.012 * Math.abs(Math.sin(t * W12 * 28.5)) * write), POLE_RF);
    };
  });

  const ik = [];
  function update(t) {
    const tt = reduce ? 3.1 : t;
    crew.forEach((c, i) => {
      const p = c.p;
      ik[i] = c.upd(p, tt);
      // intro: drop from above, then a little squash on landing
      const d0 = 1.2 + i * 0.15, dur = 0.6;
      ctx.drop(p.root, ctx.intro01(d0, dur, t), 0, 3);
      const e = reduce ? 1 : (t - d0 - dur) / 0.42;
      const sq = e > 0 && e < 1 ? Math.sin(e * Math.PI) * 0.16 * (1 - e) : 0;
      const breathe = 1 + 0.012 * Math.sin(tt * W12 * 4 + i);
      p.rig.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
      p.torso.scale.set(1, breathe, 1);
      // blink every 4 s
      const bl = ((tt + c.blinkOff) % 4) < 0.12 ? 0.12 : 1;
      p.eyes.forEach(g => { g.scale.y = bl; });
    });
    rootG.updateMatrixWorld(true);
    ik.forEach(f => f && f());
  }
  update(reduce ? 1e6 : 0);
  return { group: rootG, update, workers: crew.map(c => c.w) };
}
