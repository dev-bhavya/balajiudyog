// Motion graphics layer: sparks from the melt, carbon charges falling from the chute, heat haze, drifting embers.
import { THREE, canvasTex, clay } from './kit.js?v=f6700b26';

const dotTex = (inner, outer) => canvasTex(64, 64, (g, w, h) => {
  const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  r.addColorStop(0, inner); r.addColorStop(.4, outer); r.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h);
});

export function build(ctx) {
  const root = new THREE.Group();
  const M = ctx.points.meltCenter, OUT = ctx.points.chuteOut;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---- sparks: points shot up from the melt, falling back with gravity ----
  const NS = 70, sp = new Float32Array(NS * 3), sv = [], sl = [];
  const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sMat = new THREE.PointsMaterial({ size: 0.16, map: dotTex('rgba(255,255,235,1)', 'rgba(255,190,70,.9)'), transparent: true, depthWrite: false, sizeAttenuation: true });
  const sparks = new THREE.Points(sGeo, sMat); root.add(sparks);
  const resetSpark = i => {
    const a = rnd(0, Math.PI * 2), r = rnd(0, 0.55);
    sp[i * 3] = M.x + Math.cos(a) * r; sp[i * 3 + 1] = M.y + 0.02; sp[i * 3 + 2] = M.z + Math.sin(a) * r;
    sv[i] = new THREE.Vector3(rnd(-0.7, 0.7), rnd(1.6, 3.4), rnd(-0.7, 0.7)); sl[i] = rnd(0.5, 1.3);
  };
  for (let i = 0; i < NS; i++) { resetSpark(i); sl[i] = rnd(0, 1.3); }

  // ---- carbon charge: dark granules from the chute outlet into the melt, in bursts ----
  const NC = 46;
  const cGeo = new THREE.DodecahedronGeometry(0.045, 0);
  const carbon = new THREE.InstancedMesh(cGeo, clay('#2B2522', { rough: .8 }), NC); carbon.castShadow = true; root.add(carbon);
  const cp = [], cv = [], cdelay = []; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < NC; i++) { cp.push(new THREE.Vector3()); cv.push(new THREE.Vector3()); cdelay.push(i / NC * 1.6 + rnd(0, .15)); }
  // splash sparks where granules hit
  const NP = 24, pp = new Float32Array(NP * 3), pv = [], pl = [];
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const splash = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.12, map: dotTex('rgba(255,255,240,1)', 'rgba(255,200,90,.9)'), transparent: true, depthWrite: false }));
  root.add(splash);
  for (let i = 0; i < NP; i++) { pp[i * 3 + 1] = -99; pv.push(new THREE.Vector3()); pl.push(0); }
  let splashNext = 0;
  const kickSplash = (x, z) => { for (let k = 0; k < 3; k++) { const i = splashNext++ % NP; pp[i * 3] = x; pp[i * 3 + 1] = M.y + .03; pp[i * 3 + 2] = z; pv[i].set(rnd(-.8, .8), rnd(1.2, 2.2), rnd(-.8, .8)); pl[i] = rnd(.3, .6); } };

  // ---- heat haze: soft warm blobs rising and fading over the mouth ----
  const hazeTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,190,110,.42)'); r.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const haze = [0, 1, 2, 3, 4].map(i => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: hazeTex, transparent: true, depthWrite: false, opacity: 0 })); root.add(s); return s; });

  // ---- drifting embers across the scene (ambient life) ----
  const NE = 26, ep = new Float32Array(NE * 3), ev = [];
  for (let i = 0; i < NE; i++) { ep[i * 3] = rnd(-6, 6); ep[i * 3 + 1] = rnd(0.5, 6); ep[i * 3 + 2] = rnd(-6, 6); ev.push(new THREE.Vector3(rnd(-.05, .05), rnd(.12, .3), rnd(-.05, .05))); }
  const eGeo = new THREE.BufferGeometry(); eGeo.setAttribute('position', new THREE.BufferAttribute(ep, 3));
  const embers = new THREE.Points(eGeo, new THREE.PointsMaterial({ size: 0.09, map: dotTex('rgba(255,230,170,.9)', 'rgba(255,170,60,.5)'), transparent: true, depthWrite: false, opacity: .8 }));
  root.add(embers);

  const CYCLE = 5.5; // a carbon charge every 5.5 s
  function update(t, dt) {
    const live = ctx.intro01(2.0, 0.6, t);
    root.visible = live > 0;
    if (!live) return;
    const step = ctx.reduce ? 0 : Math.min(dt, 0.05) || 0.016;
    // sparks
    for (let i = 0; i < NS; i++) {
      sl[i] -= step; if (sl[i] <= 0) resetSpark(i);
      sv[i].y -= 6.5 * step;
      sp[i * 3] += sv[i].x * step; sp[i * 3 + 1] += sv[i].y * step; sp[i * 3 + 2] += sv[i].z * step;
    }
    sGeo.attributes.position.needsUpdate = true;
    sMat.opacity = live * (0.75 + 0.25 * Math.sin(t * 9));
    // carbon: deterministic from t so frozen frames are reproducible
    const ph = (t - 2.4) % CYCLE;
    for (let i = 0; i < NC; i++) {
      const lt = ph - cdelay[i];
      if (lt < 0 || lt > 0.9 || t < 2.4) { m4.makeScale(0, 0, 0); carbon.setMatrixAt(i, m4); continue; }
      const seed = i * 12.9898; const jx = Math.sin(seed) * .12, jz = Math.cos(seed * 1.7) * .12;
      const x = OUT.x + jx + (-0.25) * lt, z = OUT.z + jz + (0.35) * lt, y = OUT.y - 0.5 * 9.8 * lt * lt * 0.55;
      if (y < M.y) { m4.makeScale(0, 0, 0); carbon.setMatrixAt(i, m4); if (lt < 0.9 && step) kickSplash(x, z); continue; }
      e.set(lt * 6 + i, lt * 4, i); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, y, z), q, sc.setScalar(0.8 + (i % 3) * 0.25)); carbon.setMatrixAt(i, m4);
    }
    carbon.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NP; i++) { if (pl[i] <= 0) { pp[i * 3 + 1] = -99; continue; } pl[i] -= step; pv[i].y -= 7 * step; pp[i * 3] += pv[i].x * step; pp[i * 3 + 1] += pv[i].y * step; pp[i * 3 + 2] += pv[i].z * step; }
    pGeo.attributes.position.needsUpdate = true;
    // haze
    haze.forEach((s, i) => { const k = ((t * 0.32 + i / haze.length) % 1); s.position.set(M.x + Math.sin(i * 2.1 + t * .5) * .25, M.y + 0.3 + k * 2.4, M.z + Math.cos(i * 1.3) * .2); s.scale.setScalar(0.9 + k * 1.6); s.material.opacity = live * 0.9 * Math.sin(k * Math.PI); });
    // embers
    for (let i = 0; i < NE; i++) { ep[i * 3] += ev[i].x * step + Math.sin(t + i) * .002; ep[i * 3 + 1] += ev[i].y * step; ep[i * 3 + 2] += ev[i].z * step; if (ep[i * 3 + 1] > 7) ep[i * 3 + 1] = 0.4; }
    eGeo.attributes.position.needsUpdate = true;
  }
  return { group: root, update };
}
