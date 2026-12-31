// The hero object: a cutaway induction furnace whose wall layers are Balaji Udyog's products.
// Outside in: steel shell + yoke > copper induction coil > Coilcoat > ramming-mass lining > molten steel.
// Top collar and spout are castable. The cut wedge faces the isometric camera (azimuth 45°).
import { THREE, C, clay, rbox, cyl, sphere, torus, lathe, group, canvasTex, easeOutCubic, clamp01 } from './kit.js?v=0a54e15e';

const D2R = Math.PI / 180;
const W12 = Math.PI * 2 / 12;                // angular frequency of one cycle per 12 s
// Lathe angle φ: point = (r sin φ, y, r cos φ). Camera direction (+x,+z) is φ = 45°.
const CUT = 104 * D2R;                       // width of the removed wedge
const TH0 = 45 * D2R + CUT / 2;              // lathe starts at the far edge of the cut...
const THL = Math.PI * 2 - CUT;               // ...and runs the long way round to the near edge
const TH1 = TH0 + THL;

// Furnace dimensions (local, base of the body at y=0.55 on top of the platform)
const Y0 = 0.55, Y1 = 3.15;                  // body bottom / top
const R_MELT = 0.80, R_RAM = 1.14, R_CC = 1.19, R_COIL = 1.31, R_SHELL_IN = 1.45, R_SHELL = 1.53;
const Y_FLOOR = Y0 + 0.42;                   // cavity floor (thick rammed base)
const Y_MELT = 2.95;                         // melt surface (world y; platform top is at y=0.55 already)

function speckle(base, dots, n = 900, size = 256) {
  const t = canvasTex(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const r = Math.random() * 2.2 + .6; g.globalAlpha = .25 + Math.random() * .45;
      g.fillStyle = Math.random() < .7 ? dots : '#FFFFFF';
      g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// A flat cross-section cap for a layer: polygon in (r, y), placed on the cut plane at angle phi.
function cap(poly, mat, phi) {
  const s = new THREE.Shape(); poly.forEach(([r, y], i) => i ? s.lineTo(r, y) : s.moveTo(r, y));
  const g = new THREE.ShapeGeometry(s, 8);
  const m = new THREE.Mesh(g, mat); m.rotation.y = phi - Math.PI / 2; m.castShadow = false; m.receiveShadow = true;
  return m;
}
const both = (poly, mat) => group(cap(poly, mat, TH0), cap(poly, mat, TH1));

export function build(ctx) {
  const root = new THREE.Group(); root.position.copy(ctx.points.furnace);
  const body = new THREE.Group(); root.add(body);

  // ---------- platform and tilt frame ----------
  const plat = group(
    rbox(3.9, 0.32, 3.9, 0.16, C.steelDark),
    (() => { const m = rbox(3.6, 0.24, 3.6, 0.1, C.steel); m.position.y = 0.3; return m; })(),
  );
  // bolts round the platform edge
  const boltGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10);
  const bolts = new THREE.InstancedMesh(boltGeo, clay(C.steelLight), 16); let bi = 0; const m4 = new THREE.Matrix4();
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i === 0 || i === 3 || j === 0 || j === 3) { m4.makeTranslation(-1.6 + i * 1.07, 0.56, -1.6 + j * 1.07); bolts.setMatrixAt(bi++, m4); }
  bolts.count = bi; bolts.castShadow = true; plat.add(bolts);
  root.add(plat);

  // trunnion pillars on the screen-left / screen-right sides (axis along (1,0,-1))
  const ax = new THREE.Vector3(1, 0, -1).normalize();
  [-1, 1].forEach(sgn => {
    const p = group(rbox(0.42, 2.05, 0.62, 0.12, C.steelBlue), (() => { const h = cyl(0.26, 0.26, 0.2, C.steelLight, { center: true }); h.rotation.z = Math.PI / 2; h.position.set(sgn * -0.12, 1.8, 0); return h; })());
    p.position.set(ax.x * sgn * 1.92, 0.54, ax.z * sgn * 1.92); p.rotation.y = Math.atan2(ax.x, ax.z) + Math.PI / 2;
    // pivot pin into the shell
    const pin = cyl(0.12, 0.12, 0.5, C.steelDark, { center: true }); pin.rotation.z = Math.PI / 2; pin.position.set(sgn * -0.34, 1.8, 0); p.add(pin);
    root.add(p);
  });
  // hydraulic tilt cylinder at the back
  const hyd = group(cyl(0.11, 0.11, 1.3, C.steelLight), (() => { const r = cyl(0.06, 0.06, 0.9, '#D7DEE8', { metal: .3, rough: .35 }); r.position.y = 1.2; return r; })());
  hyd.position.set(-0.95, 0.55, -0.95); hyd.rotation.set(0.25, 0, -0.25); root.add(hyd);

  // ---------- materials ----------
  const ramTex = speckle(C.ramming, C.rammingDots, 1400); ramTex.repeat.set(3, 2);
  const ramCapTex = speckle(C.ramming, C.rammingDots, 1200); ramCapTex.repeat.set(1.4, 1.4);
  const mRam = clay(C.ramming, { map: ramTex, side: THREE.DoubleSide, rough: .9, unique: true });
  const mRamCap = clay('#F1E2CB', { map: ramCapTex, side: THREE.DoubleSide, rough: .95, unique: true });
  const mCC = clay(C.coilcoat, { side: THREE.DoubleSide, rough: .7 });
  const mCCcap = clay('#FFEFD6', { side: THREE.DoubleSide, rough: .7, emissive: '#FFB25A', ei: 0.06 });
  const mShell = clay(C.steel, { side: THREE.DoubleSide, rough: .55 });
  const mShellCap = clay(C.steelDark, { side: THREE.DoubleSide });
  const castTex = speckle('#EDB9A1', '#B86A4C', 700); castTex.repeat.set(4, 1);
  const mCast = clay('#EDB9A1', { map: castTex, side: THREE.DoubleSide, rough: .85, unique: true });
  // molten steel: vertical heat gradient (white-hot surface -> amber -> deep orange at the floor), self-lit
  const grad = () => canvasTex(8, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h);
    l.addColorStop(0, '#FFF6C8'); l.addColorStop(.18, '#FFD25A'); l.addColorStop(.55, '#FF9A22'); l.addColorStop(1, '#E8560E'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  const gLathe = grad(), gCap = grad();
  gCap.wrapT = THREE.ClampToEdgeWrapping; gCap.repeat.set(1, 1 / (Y_MELT - Y_FLOOR)); gCap.offset.set(0, -Y_FLOOR / (Y_MELT - Y_FLOOR));
  const mMelt = new THREE.MeshStandardMaterial({ color: '#FFFFFF', map: gLathe, emissive: new THREE.Color('#FFFFFF'), emissiveMap: gLathe, emissiveIntensity: 0.9, roughness: .3, side: THREE.DoubleSide });
  const mMeltCap = new THREE.MeshStandardMaterial({ color: '#FFFFFF', map: gCap, emissive: new THREE.Color('#FFFFFF'), emissiveMap: gCap, emissiveIntensity: 0.9, roughness: .35, side: THREE.DoubleSide });
  const mMeltTop = new THREE.MeshStandardMaterial({ color: '#FFF1B8', emissive: new THREE.Color('#FFC84A'), emissiveIntensity: 1.6, roughness: .2 });

  // ---------- body layers (lathes with the cut) ----------
  const L = (pts, mat, seg = 72) => lathe(pts, mat, { seg, thetaStart: TH0, thetaLength: THL });
  // steel shell (outer + inner face + top/bottom rims)
  body.add(L([[R_SHELL, Y0], [R_SHELL, Y1]], mShell));
  body.add(L([[R_SHELL_IN, Y1], [R_SHELL_IN, Y0]], mShell));
  body.add(both([[R_SHELL_IN, Y0], [R_SHELL, Y0], [R_SHELL, Y1], [R_SHELL_IN, Y1]], mShellCap));
  [Y0 + 0.12, (Y0 + Y1) / 2, Y1 - 0.1].forEach(y => body.add(L([[R_SHELL + 0.035, y - 0.06], [R_SHELL + 0.035, y + 0.06]], clay(C.steelDark, { side: THREE.DoubleSide }))));
  body.add(L([[R_SHELL + 0.05, Y1 - 0.02], [R_SHELL + 0.05, Y1 + 0.02]], clay('#2A3A4E', { side: THREE.DoubleSide })));
  // vertical yoke bars round the shell (skipped inside the cut)
  for (let i = 0; i < 12; i++) {
    const phi = i / 12 * Math.PI * 2; let rel = ((phi - TH0) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    if (rel > THL - 0.05) continue;
    const bar = rbox(0.16, Y1 - Y0 - 0.2, 0.14, 0.05, C.steelBlue); bar.position.set(Math.sin(phi) * (R_SHELL + 0.06), Y0 + 0.1, Math.cos(phi) * (R_SHELL + 0.06)); bar.rotation.y = phi; body.add(bar);
  }
  // copper coil rings (arc the same as the cut), with glowing current pulse
  const coilMats = [];
  const coilY = []; for (let y = Y0 + 0.38; y <= Y1 - 0.3; y += 0.19) coilY.push(y);
  coilY.forEach((y, i) => {
    const m = new THREE.MeshStandardMaterial({ color: C.copper, roughness: .38, metalness: .35, emissive: new THREE.Color('#FF7A1A'), emissiveIntensity: 0 });
    coilMats.push(m);
    const tg = new THREE.TorusGeometry(R_COIL, 0.07, 10, 64, THL); // torus arc starts on +x in its XY plane
    const ring = new THREE.Mesh(tg, m); ring.castShadow = ring.receiveShadow = true;
    ring.rotation.x = Math.PI / 2;                // lie flat: XY -> XZ, arc runs from +x toward +z
    ring.rotation.z = Math.PI / 2 - TH1;          // torus arc runs the other way in φ: start it at TH1 so it covers [TH0, TH1]
    ring.position.y = y; body.add(ring);
    [TH0, TH1].forEach(ph => { const s = sphere(0.07, m, { seg: 12, seg2: 8 }); s.position.set(Math.sin(ph) * R_COIL, y, Math.cos(ph) * R_COIL); body.add(s); });
  });
  // insulation backing between coil and shell (dark, thin) so the coil reads against something
  body.add(L([[1.40, Y0 + 0.2], [1.40, Y1 - 0.15]], clay('#8D7B6A', { side: THREE.DoubleSide, rough: .9 })));
  // Coilcoat layer
  body.add(L([[R_CC, Y0 + 0.25], [R_CC, Y1 - 0.05]], mCC));
  body.add(both([[R_RAM, Y0 + 0.25], [R_CC, Y0 + 0.25], [R_CC, Y1 - 0.05], [R_RAM, Y1 - 0.05]], mCCcap));
  // ramming-mass lining: outer wall, inner wall, rounded cavity floor
  const inner = [[0.001, Y_FLOOR], [R_MELT - 0.16, Y_FLOOR], [R_MELT - 0.04, Y_FLOOR + 0.05], [R_MELT, Y_FLOOR + 0.18], [R_MELT, Y1]];
  body.add(L([[R_RAM, Y0 + 0.08], [R_RAM, Y1]], mRam));
  body.add(L(inner.slice().reverse(), mRam));
  body.add(both([[0.001, Y0 + 0.08], [R_RAM, Y0 + 0.08], [R_RAM, Y1], [R_MELT, Y1], [R_MELT, Y_FLOOR + 0.18], [R_MELT - 0.04, Y_FLOOR + 0.05], [R_MELT - 0.16, Y_FLOOR], [0.001, Y_FLOOR]], mRamCap));

  // ---------- castable top collar + spout ----------
  const collar = new THREE.Group(); body.add(collar);
  collar.add(L([[R_MELT, Y1], [R_SHELL + 0.04, Y1], [R_SHELL + 0.04, Y1 + 0.12], [R_MELT + 0.05, Y1 + 0.15], [R_MELT, Y1 + 0.12], [R_MELT, Y1]], mCast));
  collar.add(both([[R_MELT, Y1], [R_SHELL + 0.04, Y1], [R_SHELL + 0.04, Y1 + 0.12], [R_MELT + 0.05, Y1 + 0.15], [R_MELT, Y1 + 0.12]], clay('#E9B9A2', { side: THREE.DoubleSide, rough: .85 })));
  const SP = -78 * D2R; // spout direction (screen left-down, outside the cut)
  const spout = group(
    (() => { const m = rbox(0.62, 0.22, 0.5, 0.08, C.castable); m.position.set(0, 0, 0); return m; })(),
    (() => { const m = rbox(0.5, 0.08, 0.22, 0.04, '#F7B04A', { emissive: '#FF9A2A', ei: .6 }); m.position.set(0.04, 0.2, 0); return m; })(),
  );
  spout.position.set(Math.sin(SP) * (R_SHELL + 0.25), Y1 + 0.02, Math.cos(SP) * (R_SHELL + 0.25)); spout.rotation.y = SP - Math.PI / 2; spout.rotation.z = -0.12; body.add(spout);

  // ---------- molten steel ----------
  const meltG = new THREE.Group(); body.add(meltG);
  const meltProfile = [[0.001, Y_FLOOR + 0.002], [R_MELT - 0.16, Y_FLOOR + 0.002], [R_MELT - 0.045, Y_FLOOR + 0.05], [R_MELT - 0.004, Y_FLOOR + 0.18], [R_MELT - 0.004, Y_MELT]];
  meltG.add(L(meltProfile, mMelt, 64));
  meltG.add(both([...meltProfile, [0.001, Y_MELT]], mMeltCap));
  const topGeo = new THREE.CircleGeometry(R_MELT - 0.004, 64, 0, THL); // circle angle from +x in XY
  const meltTop = new THREE.Mesh(topGeo, mMeltTop);
  meltTop.rotation.x = -Math.PI / 2; meltTop.rotation.z = TH0 - Math.PI / 2; meltTop.position.y = Y_MELT; meltG.add(meltTop);
  // surface ripples: thin bright rings
  const ripples = [0, 1, 2].map(i => { const r = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.24, 48, 1, 0, THL), new THREE.MeshBasicMaterial({ color: '#FFFBE6', transparent: true, opacity: .0, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.rotation.z = TH0 - Math.PI / 2; r.position.y = Y_MELT + 0.006; meltG.add(r); return r; });
  // warm light from the melt onto everything round it
  const glowLight = new THREE.PointLight('#FF9A3A', 0, 9, 1.6); glowLight.position.set(0, Y_MELT + 0.5, 0); body.add(glowLight);
  // halo sprite above the mouth
  const haloTex = canvasTex(256, 256, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,214,120,.85)'); r.addColorStop(.35, 'rgba(255,160,60,.35)'); r.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, opacity: 0 }));
  halo.scale.set(2.4, 2.4, 1); halo.position.set(0, Y_MELT + 1.0, 0); body.add(halo);

  // ---------- swing-arm lid, raised open behind the mouth ----------
  const LP = 205 * D2R; // post position (back, screen-up)
  const post = group(cyl(0.12, 0.14, 2.9, C.steelBlue), (() => { const c = cyl(0.2, 0.2, 0.16, C.steelDark); c.position.y = 2.85; return c; })());
  post.position.set(Math.sin(LP) * 1.95, 0.55, Math.cos(LP) * 1.95); root.add(post);
  const lid = new THREE.Group(); lid.position.set(post.position.x, 3.55, post.position.z); root.add(lid);
  const arm = rbox(1.25, 0.12, 0.16, 0.05, C.steelDark); arm.position.set(0.55, 0, 0); lid.add(arm);
  const disc = group(cyl(0.95, 1.0, 0.18, C.steel, { center: true }), (() => { const u = cyl(0.82, 0.82, 0.06, '#E7B19A', { center: true }); u.position.y = -0.11; return u; })(), (() => { const h = torus(0.22, 0.04, C.steelDark); h.rotation.x = Math.PI / 2; h.position.y = 0.11; return h; })());
  disc.position.set(1.25, -0.05, 0); disc.rotation.z = 0.5; lid.add(disc);
  lid.rotation.y = Math.atan2(-post.position.x, -post.position.z) - Math.PI / 2 + 0.95; // arm swung aside, lid tipped up
  // step ladder up to the platform on the front-right (screen right)
  const stairs = new THREE.Group(); for (let i = 0; i < 3; i++) { const st = rbox(0.7, 0.12, 0.3, 0.04, C.steelLight); st.position.set(0, 0.1 + i * 0.16, -i * 0.26); stairs.add(st); }
  stairs.position.set(2.35, 0, 0.6); stairs.rotation.y = -Math.PI / 4 - Math.PI / 2; root.add(stairs);

  // ---------- busbars and water hoses (detail on the back side) ----------
  const bus = new THREE.Group(); body.add(bus);
  [[-0.2, 0.9], [0.2, 0.9]].forEach(([o, h]) => {
    const phi = 200 * D2R + o; const b = rbox(0.12, 1.5, 0.08, 0.03, C.copper, { metal: .3, rough: .4 });
    b.position.set(Math.sin(phi) * (R_SHELL + 0.18), Y0 + 0.05, Math.cos(phi) * (R_SHELL + 0.18)); b.rotation.y = phi; bus.add(b);
  });
  const hoseMat = clay('#2F3B4C', { rough: .5 });
  [[210, 2.6], [228, 2.2]].forEach(([deg, y]) => {
    const phi = deg * D2R; const p0 = new THREE.Vector3(Math.sin(phi) * R_SHELL, y, Math.cos(phi) * R_SHELL);
    const p3 = new THREE.Vector3(Math.sin(phi) * 2.2, 0.6, Math.cos(phi) * 2.2);
    const curve = new THREE.CatmullRomCurve3([p0, p0.clone().multiplyScalar(1.25).setY(y + 0.1), p3.clone().setY(1.2), p3]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.05, 8), hoseMat); tube.castShadow = true; bus.add(tube);
  });

  // ---------- anchors (HTML pins) ----------
  const ccPoint = new THREE.Vector3(Math.sin(TH1) * R_CC, 2.05, Math.cos(TH1) * R_CC).add(root.position);
  const anchors = [{ label: 'Coilcoat', sub: 'Protects the coil', slug: 'coilcoat', pos: ccPoint }];

  // ---------- animation ----------
  function update(t) {
    const pIn = ctx.intro01(0.3, 0.8, t);
    ctx.pop(root, pIn);
    // melt fills up after the furnace lands, then breathes
    const fill = easeOutCubic(ctx.intro01(1.1, 1.0, t));
    meltG.visible = fill > 0.01;
    meltG.scale.y = Math.max(0.01, fill); meltG.position.y = (1 - fill) * Y_FLOOR * 0; // scale from y=0 keeps the floor in place
    // every loop below has a period that divides 12 s (the phone video is a seamless 12 s loop, scene.js ?video=1)
    const breathe = ctx.reduce ? 0.5 : 0.5 + 0.5 * Math.sin(t * W12 * 4);          // 3 s
    ctx.heat = breathe * fill;   // drives the warm light behind the headline (--heat)
    mMeltTop.emissiveIntensity = (1.35 + 0.45 * breathe) * fill;
    mMelt.emissiveIntensity = mMeltCap.emissiveIntensity = (0.85 + 0.25 * breathe) * fill;
    glowLight.intensity = (5 + 2.5 * breathe) * fill;
    halo.material.opacity = (0.32 + 0.14 * breathe) * fill;
    halo.scale.setScalar(2.2 + 0.3 * breathe);
    // ripples expand and fade
    ripples.forEach((r, i) => { const ph = ctx.reduce ? .4 : ((t * 5 / 12 + i / 3) % 1); r.scale.setScalar(0.6 + ph * 2.6); r.material.opacity = 0.6 * (1 - ph) * fill; });
    // induction current: a glow that travels up the coil
    coilMats.forEach((m, i) => { m.emissiveIntensity = ctx.reduce ? 0.15 : 0.05 + 0.55 * Math.pow(Math.max(0, Math.sin(t * W12 * 6 - i * 0.55)), 6); });
  }
  return { group: root, update, anchors };
}
