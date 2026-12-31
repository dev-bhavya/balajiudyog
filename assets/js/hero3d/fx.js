// Motion graphics layer: sparks from the melt, carbon charges falling from the chute, heat haze, drifting embers.
import { THREE, canvasTex, clay } from './kit.js?v=0a54e15e';

const dotTex = (inner, outer) => canvasTex(64, 64, (g, w, h) => {
  const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  r.addColorStop(0, inner); r.addColorStop(.4, outer); r.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h);
});

// Every effect here is a pure function of t (no Math.random, no dt integration) and repeats every 12 s,
// so frozen frames are reproducible and the phone video (scene.js ?video=1) loops seamlessly.
const LOOP = 12;
// deterministic hash -> [0,1)
const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
// a particle life that fits a whole number of times into the 12 s loop, close to `want` seconds
const fitLife = want => LOOP / Math.max(1, Math.round(LOOP / want));

export function build(ctx) {
  const root = new THREE.Group();
  const M = ctx.points.meltCenter, OUT = ctx.points.chuteOut;
  const W12 = Math.PI * 2 / LOOP;

  // ---- sparks: points shot up from the melt, falling back with gravity ----
  // spark i lives sl[i] s (n launches per 12 s); each launch c gets its own direction from hash(i, c mod n)
  const NS = 70, sp = new Float32Array(NS * 3), sl = [], sn = [], so = [];
  const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sMat = new THREE.PointsMaterial({ size: 0.16, map: dotTex('rgba(255,255,235,1)', 'rgba(255,190,70,.9)'), transparent: true, depthWrite: false, sizeAttenuation: true });
  const sparks = new THREE.Points(sGeo, sMat); root.add(sparks);
  for (let i = 0; i < NS; i++) { sl[i] = fitLife(0.5 + hash(i, 1) * 0.8); sn[i] = Math.round(LOOP / sl[i]); so[i] = hash(i, 2); }
  const r = (i, c, k, a, b) => a + hash(i * 31 + k, c) * (b - a);

  // ---- carbon charge: dark granules from the chute outlet into the melt, in bursts ----
  const NC = 46;
  const cGeo = new THREE.DodecahedronGeometry(0.045, 0);
  const carbon = new THREE.InstancedMesh(cGeo, clay('#2B2522', { rough: .8 }), NC); carbon.castShadow = true; root.add(carbon);
  const cdelay = []; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
  for (let i = 0; i < NC; i++) cdelay.push(i / NC * 1.6 + hash(i, 3) * .15);
  const G = 0.5 * 9.8 * 0.55, hitT = Math.sqrt((OUT.y - M.y) / G);   // granule fall: y = OUT.y - G lt^2; it meets the melt at lt = hitT
  // splash sparks where granules hit: SPG per granule, launched at the hit and again every SPLASH_EVERY s until lt = 0.9
  const SPG = 3, SPLASH_EVERY = 0.1, NP = NC * SPG, pp = new Float32Array(NP * 3);
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const splash = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.12, map: dotTex('rgba(255,255,240,1)', 'rgba(255,200,90,.9)'), transparent: true, depthWrite: false }));
  root.add(splash);

  // ---- heat haze: soft warm blobs rising and fading over the mouth ----
  const hazeTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,190,110,.42)'); r.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const haze = [0, 1, 2, 3, 4].map(i => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: hazeTex, transparent: true, depthWrite: false, opacity: 0 })); root.add(s); return s; });

  // ---- drifting embers across the scene (ambient life): each rises for one 12 s life, fading in and out ----
  const NE = 26, ep = new Float32Array(NE * 3), ea = new Float32Array(NE * 4).fill(1), e0 = [], ev = [], eo = [];
  for (let i = 0; i < NE; i++) {
    e0.push(new THREE.Vector3(-6 + 12 * hash(i, 4), 0.4 + 3.4 * hash(i, 5), -6 + 12 * hash(i, 6)));
    ev.push(new THREE.Vector3(-.05 + .1 * hash(i, 7), .12 + .18 * hash(i, 8), -.05 + .1 * hash(i, 9))); eo.push(hash(i, 10));
  }
  const eGeo = new THREE.BufferGeometry(); eGeo.setAttribute('position', new THREE.BufferAttribute(ep, 3)); eGeo.setAttribute('color', new THREE.BufferAttribute(ea, 4));
  const embers = new THREE.Points(eGeo, new THREE.PointsMaterial({ size: 0.09, map: dotTex('rgba(255,230,170,.9)', 'rgba(255,170,60,.5)'), transparent: true, depthWrite: false, opacity: .8, vertexColors: true }));
  root.add(embers);

  const CYCLE = 6; // a carbon charge every 6 s (two per 12 s loop)
  function update(t) {
    const live = ctx.intro01(2.0, 0.6, t);
    root.visible = live > 0;
    if (!live) return;
    const T = ctx.reduce ? 5 : t;
    // sparks
    for (let i = 0; i < NS; i++) {
      const u = T / sl[i] + so[i], c = ((Math.floor(u) % sn[i]) + sn[i]) % sn[i], a = (u - Math.floor(u)) * sl[i];
      const ang = r(i, c, 0, 0, Math.PI * 2), rad = r(i, c, 1, 0, 0.55);
      const vx = r(i, c, 2, -0.7, 0.7), vy = r(i, c, 3, 1.6, 3.4), vz = r(i, c, 4, -0.7, 0.7);
      sp[i * 3] = M.x + Math.cos(ang) * rad + vx * a; sp[i * 3 + 1] = M.y + 0.02 + vy * a - 3.25 * a * a; sp[i * 3 + 2] = M.z + Math.sin(ang) * rad + vz * a;
    }
    sGeo.attributes.position.needsUpdate = true;
    sMat.opacity = live * (0.75 + 0.25 * Math.sin(T * W12 * 17));
    // carbon: from the chute outlet in bursts; splash sparks where each granule meets the melt
    const ph = (((T - 2.4) % CYCLE) + CYCLE) % CYCLE, started = T >= 2.4;
    for (let i = 0; i < NC; i++) {
      const lt = ph - cdelay[i], seed = i * 12.9898, jx = Math.sin(seed) * .12, jz = Math.cos(seed * 1.7) * .12;
      const x = OUT.x + jx - 0.25 * lt, z = OUT.z + jz + 0.35 * lt, y = OUT.y - G * lt * lt;
      // splash: sparks launched at hitT, hitT + 0.1, ... up to lt 0.9; each shows its latest launch
      for (let k = 0; k < SPG; k++) {
        const j = (i * SPG + k) * 3; pp[j + 1] = -99;
        if (!started || lt < hitT || lt > 0.9 + 0.6) continue;
        const nL = Math.floor((Math.min(lt, 0.9) - hitT) / SPLASH_EVERY), la = lt - (hitT + nL * SPLASH_EVERY), life = 0.3 + 0.3 * hash(i * 7 + k, nL);
        if (la > life) continue;
        const hx = OUT.x + jx - 0.25 * (hitT + nL * SPLASH_EVERY), hz = OUT.z + jz + 0.35 * (hitT + nL * SPLASH_EVERY);
        const vx = -.8 + 1.6 * hash(i * 7 + k, nL + 50), vy = 1.2 + hash(i * 7 + k, nL + 90), vz = -.8 + 1.6 * hash(i * 7 + k, nL + 130);
        pp[j] = hx + vx * la; pp[j + 1] = M.y + .03 + vy * la - 3.5 * la * la; pp[j + 2] = hz + vz * la;
      }
      if (lt < 0 || lt > 0.9 || !started || y < M.y) { m4.makeScale(0, 0, 0); carbon.setMatrixAt(i, m4); continue; }
      e.set(lt * 6 + i, lt * 4, i); q.setFromEuler(e); m4.compose(pos.set(x, y, z), q, sc.setScalar(0.8 + (i % 3) * 0.25)); carbon.setMatrixAt(i, m4);
    }
    carbon.instanceMatrix.needsUpdate = true;
    pGeo.attributes.position.needsUpdate = true;
    // haze (period 3 s)
    haze.forEach((s, i) => { const k = ((T / 3 + i / haze.length) % 1); s.position.set(M.x + Math.sin(i * 2.1 + T * W12) * .25, M.y + 0.3 + k * 2.4, M.z + Math.cos(i * 1.3) * .2); s.scale.setScalar(0.9 + k * 1.6); s.material.opacity = live * 0.9 * Math.sin(k * Math.PI); });
    // embers
    for (let i = 0; i < NE; i++) {
      const a = ((T / LOOP + eo[i]) % 1) * LOOP;
      ep[i * 3] = e0[i].x + ev[i].x * a + 0.12 * Math.sin(T * W12 * 2 + i); ep[i * 3 + 1] = e0[i].y + ev[i].y * a; ep[i * 3 + 2] = e0[i].z + ev[i].z * a;
      ea[i * 4 + 3] = Math.min(1, a / 1.5, (LOOP - a) / 1.5);
    }
    eGeo.attributes.position.needsUpdate = true; eGeo.attributes.color.needsUpdate = true;
  }
  return { group: root, update };
}
