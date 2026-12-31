// 3D hero diorama: renderer, isometric camera, lights, island, module loading, labels, animation loop.
// Modules (furnace.js, people.js, props.js, fx.js) each export build(ctx) -> { group, update(t, dt), anchors? }.
// Coordinates: y up, island top at y=0, island spans x,z in [-6.5, 6.5]. Camera looks from +x,+y,+z (isometric),
// so on screen: +x goes right-down, +z goes left-down, -z goes right-up, -x goes left-up (kept clear for the headline).
import { THREE, C, clay, rbox, canvasTex, clamp01, easeOutBack, easeOutCubic } from './kit.js?v=0a54e15e';
import { solve, textBox, stageBox, VIDEO, videoFrame, videoBackground } from './frame.js?v=0a54e15e';

const host = document.querySelector('[data-hero3d]');
const canvas = host.querySelector('canvas');
const labelsEl = host.querySelector('.hx-labels');
const textEl = host.querySelector('.hx3-t');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const POSTER_MODE = params.has('poster');          // renders the still used as the loading poster (docs/HANDOFF.md)
// ?video=1 renders the phone video frames (docs/tools/hero3d-video.mjs): fixed VIDEO.w x VIDEO.h frame at DPR 1,
// phone framing, the phone hero background baked in, no labels, no camera drift. Phones play that video instead of this scene.
const VIDEO_MODE = params.has('video');
const OFFLINE = POSTER_MODE || VIDEO_MODE;          // frames rendered for files, not for a visitor: full quality, no throttles
const SETTLED_T = 7;                                // a moment after the intro: poster and repeat visits start here
const fine = matchMedia('(pointer: fine)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(VIDEO_MODE ? 1 : Math.min(devicePixelRatio, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// shadows are redrawn every 2nd rendered frame (tick), not every frame: the shadow pass is a big share of the GPU time
renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;

const scene = new THREE.Scene();

// Lights: warm key with soft shadows, sky/ground fill, small warm rim from the furnace side.
scene.add(new THREE.HemisphereLight('#FFF4E4', '#C6D5EA', 1.55));
const key = new THREE.DirectionalLight('#FFF1DC', 2.4);
key.position.set(7, 14, 9); key.castShadow = true;
key.shadow.mapSize.setScalar(VIDEO_MODE ? 2048 : 1024);   // 1024 live (and in the poster, so the swap matches); the video is offline
Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
scene.add(key);
const fill = new THREE.DirectionalLight('#DDE8FF', 0.55); fill.position.set(-9, 6, 4); scene.add(fill);

// Camera: orthographic, true isometric angles, slight drift + pointer parallax.
const cam = new THREE.OrthographicCamera(-10, 10, 6, -6, 0.1, 100);
const target = new THREE.Vector3(0, 0.9, 0);
const base = { az: Math.PI / 4, el: Math.atan(1 / Math.SQRT2) };
const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
// Furnace reference point and its offset from the camera target, projected on the isometric screen axes.
const P_FURN = new THREE.Vector3(0.5, 1.6, -0.35);
const SX = (P_FURN.x - target.x + (target.z - P_FURN.z)) / Math.SQRT2;                       // · (1,0,-1)/√2
const SY = (-(P_FURN.x - target.x) + 2 * (P_FURN.y - target.y) - (P_FURN.z - target.z)) / Math.sqrt(6); // · (-1,2,-1)/√6
let F = { pxu: 60, Fx: 0, Fy: 0 }, W = 1, H = 1, textR = null, scrollP = 0;
const measureText = () => textBox(host, textEl);
function layout() {
  if (VIDEO_MODE) {
    W = VIDEO.w; H = VIDEO.h; renderer.setSize(W, H, false);
    // the frame sits alone in the top-left corner of the page, above everything (outside the hero's stacking context),
    // so the capture clip is exactly the canvas
    if (canvas.parentNode !== document.body) document.body.appendChild(canvas);
    Object.assign(canvas.style, { position: 'fixed', left: '0', top: '0', width: W + 'px', height: H + 'px', zIndex: '2147483647', opacity: '1', transform: 'none', transition: 'none' });
    F = videoFrame(); frameCamera(); return;
  }
  W = host.clientWidth; H = host.clientHeight;
  renderer.setSize(W, H, false);
  textR = measureText();
  const hdr = document.querySelector('.hdr'); const navBottom = hdr ? hdr.getBoundingClientRect().bottom - host.getBoundingClientRect().top : 92;
  F = POSTER_MODE ? { pxu: +(params.get('pxu') || 72), Fx: +(params.get('fx') || 860), Fy: +(params.get('fy') || 640) } : solve(W, H, textR, navBottom, stageBox(host));
  if (params.has('zoom')) F = { pxu: H / (2 * (+params.get('zoom') || 3)), Fx: W * .5, Fy: H * .55 };   // inspection close-up
  frameCamera();
}
// Orthographic frustum that puts the furnace point at (Fx, Fy) px at scale pxu; scroll eases the camera back ~6%.
function frameCamera() {
  const pxu = F.pxu / (1 + 0.06 * scrollP);
  const left = SX - F.Fx / pxu, top = SY + F.Fy / pxu;
  Object.assign(cam, { left, right: left + W / pxu, top, bottom: top - H / pxu });
  cam.updateProjectionMatrix();
}
function placeCamera(t) {
  const drift = reduce || VIDEO_MODE ? 0 : Math.sin(t * 0.12) * 0.035;   // no drift in the video: its labels are fixed HTML
  const az = base.az + drift + pointer.sx * 0.05, el = base.el + pointer.sy * 0.03;
  const d = 30;
  cam.position.set(target.x + d * Math.cos(el) * Math.sin(az), target.y + d * Math.sin(el), target.z + d * Math.cos(el) * Math.cos(az));
  cam.lookAt(target);
}

// Island: a soft rounded platform with a darker rim band, plus a blurred contact shadow below it.
const island = new THREE.Group();
// Factory floor that fills the hero and fades into the page: no island edge (owner: full screen, no columns).
// Warm concrete with faint tile joints; an alpha mask fades it out toward the screen edges and the headline.
const floorTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#F4EFE7'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(150,130,110,.16)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(120,100,80,${Math.random() * .06})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } });
floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(9, 9);
const fadeTex = canvasTex(512, 512, (g, w, h) => { const r = g.createRadialGradient(w * .5, h * .5, w * .08, w * .5, h * .5, w * .5);
  r.addColorStop(0, '#fff'); r.addColorStop(.62, '#fff'); r.addColorStop(.86, '#5a5a5a'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
const floorMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', map: floorTex, alphaMap: fadeTex, transparent: true, roughness: .9 });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.set(1.2, 0, 0.2); floor.receiveShadow = true; island.add(floor);
// painted walkway lines (safety yellow) around the furnace bay
const lineMat = clay('#F3C84B', { rough: 0.7 });
[[0, -2.85, 6.2, 0.08], [0, 2.15, 6.2, 0.08], [-3.05, -0.35, 0.08, 5.1], [3.05, -0.35, 0.08, 5.1]].forEach(([x, z, w, d]) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), lineMat); m.position.set(x + 0.5, 0.008, z); m.receiveShadow = true; island.add(m);
});
scene.add(island);
// video: the phone hero background (style.css .pg-home .hx3 gradient + bottom white fade) is baked in, so the opaque video blends into the page
if (VIDEO_MODE) scene.background = videoBackground(THREE);

// ---- shared context for modules ----
const ctx = {
  THREE, scene, island, reduce,
  // eased intro progress for a part that starts at `delay` s and takes `dur` s
  intro01(delay, dur, t) { return reduce ? 1 : clamp01((t - delay) / dur); },
  pop(obj, p) { const s = p <= 0 ? 0.0001 : easeOutBack(p); obj.scale.setScalar(s); obj.visible = p > 0; },
  drop(obj, p, y0, h = 3) { const e = easeOutCubic(p); obj.position.y = y0 + (1 - e) * h; obj.visible = p > 0; },
  anchors: [], heat: 0.5,
  // site root relative to the page: set by the page (window.HERO3D.root); the prototype in art/hero3d/ points at ../../site/
  root: window.HERO3D?.root ?? '../../site/',
  assets(path) { return this.root + 'assets/' + path; },
  href(slug) { return this.root + 'products/' + slug + '/' + (window.HERO3D?.root === undefined ? 'index.html' : ''); },
  // shared points modules agree on
  points: { chuteOut: new THREE.Vector3(1.05, 3.75, -1.0), meltCenter: new THREE.Vector3(0.5, 2.95, -0.35), furnace: new THREE.Vector3(0.5, 0, -0.35),
    tub: { x: 4.9, z: -0.5 }, truck: { x: 2.6, z: 4.6 }, bagPallet: { x: -0.6, z: 5.9 } },
};

const parts = [];
async function load(name) {
  try { const m = await import(`./${name}.js?v=0a54e15e`); const p = m.build(ctx); if (p) { parts.push(p); if (p.group) scene.add(p.group); (p.anchors || []).forEach(a => ctx.anchors.push(a)); } }
  catch (e) { console.warn('[hero3d] module', name, 'not loaded:', e.message); }
}

// ---- labels: HTML pills pinned to 3D anchors ----
const pins = [];
function makePins() {
  ctx.anchors.forEach((a, i) => {
    const el = document.createElement('a');
    el.className = 'hx-pin'; el.href = a.href || (a.slug ? ctx.href(a.slug) : '#'); el.style.setProperty('--i', i);
    el.innerHTML = `<span class="hx-pin-dot"></span><span class="hx-pin-t"><b>${a.label}</b>${a.sub ? `<small>${a.sub}</small>` : ''}</span>`;
    labelsEl.appendChild(el); pins.push({ el, a, v: new THREE.Vector3() });
  });
}
function placePins(t) {
  const w = host.clientWidth, h = host.clientHeight;
  pins.forEach((p, i) => {
    p.v.copy(p.a.pos).project(cam);
    const px = (p.v.x + 1) / 2 * w, py = (1 - p.v.y) / 2 * h, pw = p.el.offsetWidth || 180;
    const flip = px + pw + 12 > w; p.el.classList.toggle('flip', flip);
    // flipped pins keep the dot on the anchor and put the label to its left
    p.el.style.transform = `translate(${(flip ? px - pw : px).toFixed(1)}px,${py.toFixed(1)}px)`;
    const on = reduce || t > 2.2 + i * 0.25;
    const ph = p.el.offsetHeight || 40, x0 = flip ? px - pw : px;
    const hits = y => textR && x0 < textR.right + 16 && x0 + pw > textR.left - 16 && y < textR.bottom + 16 && y + ph > textR.top - 16;
    // touching the text? slide the label just below it if that is a short move, otherwise hide it
    let y = py; if (hits(y)) { const below = textR.bottom + 18; if (below - py < 70 && !hits(below)) y = below; }
    const blocked = hits(y);
    if (y !== py) p.el.style.transform = `translate(${x0.toFixed(1)}px,${y.toFixed(1)}px)`;
    p.el.classList.toggle('in', on && !blocked);
    // highlight cycle: one product at a time, 2.6 s each
    p.el.classList.toggle('hot', !reduce && t > 3.5 && Math.floor((t - 3.5) / 2.6) % pins.length === i);
  });
}

// ---- stay out of the way of input (desktop) ----
// While a pointer button or key is down, and for 250 ms after, no frame is rendered: the click, menu or page change gets
// the CPU and GPU. Devices with <= 4 cores render at most 30 frames a second.
let inputUntil = 0;
const MIN_FRAME = (navigator.hardwareConcurrency || 8) <= 4 ? 1000 / 30 - 2 : 0;
// held: paused up to 1.5 s (a release outside the window can't leave it stuck); released: 250 ms more
const inputOn = () => { inputUntil = performance.now() + 1500; }, inputOff = () => { inputUntil = performance.now() + 250; };
if (!OFFLINE) {
  document.addEventListener('pointerdown', inputOn, { capture: true, passive: true }); document.addEventListener('keydown', inputOn, { capture: true, passive: true });
  ['pointerup', 'pointercancel', 'keyup'].forEach(ev => document.addEventListener(ev, inputOff, { capture: true, passive: true }));
  addEventListener('blur', inputOff);
}

// ---- loop ----
let last = performance.now(), running = true, tOverride = null, clock0 = performance.now(), frameN = 0, lastDraw = -1e9;
function tick(now) {
  const frozen = tOverride !== null;
  if (!frozen && !reduce && (now < inputUntil || now - lastDraw < MIN_FRAME)) { if (running) requestAnimationFrame(tick); return; }
  lastDraw = now;
  const t = tOverride ?? (now - clock0) / 1000, dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  pointer.sx += (pointer.x - pointer.sx) * 0.05; pointer.sy += (pointer.y - pointer.sy) * 0.05;
  floorMat.opacity = ctx.intro01(0, 0.7, t);
  parts.forEach(p => p.update && p.update(t, dt));
  if (scrollP !== lastScrollP) { lastScrollP = scrollP; frameCamera(); }
  if (frozen || reduce || OFFLINE || (frameN & 1) === 0) renderer.shadowMap.needsUpdate = true;
  placeCamera(t); renderer.render(scene, cam); if (!VIDEO_MODE) placePins(t);
  // CSS hooks: --heat (melt glow, lights the headline), --px/--py (shared parallax). Every 2nd frame is plenty.
  if ((frameN++ & 1) === 0 && !VIDEO_MODE) {
    host.style.setProperty('--heat', (ctx.heat ?? 0.5).toFixed(3));
    if (fine) { host.style.setProperty('--px', pointer.sx.toFixed(3)); host.style.setProperty('--py', pointer.sy.toFixed(3)); }
  }
  if (running && !reduce && tOverride === null) requestAnimationFrame(tick);
}

addEventListener('resize', () => { layout(); if (!VIDEO_MODE) onScroll(); });
// Scroll hand-off: the canvas and pins drift up at 0.6x, the camera eases back, pins fade (owner choice 2026-12-30).
let lastScrollP = 0;
function onScroll() {
  const r = host.getBoundingClientRect();
  // stacked (phone) layout: the scene sits below the text, so no scroll drift or fade; it must stay fully visible
  if (F.mode === 'stacked') { scrollP = 0; canvas.style.transform = labelsEl.style.transform = ''; labelsEl.style.opacity = ''; host.style.setProperty('--sp', 0); return; }
  scrollP = clamp01(-r.top / Math.max(1, r.height));
  const y = (scrollP * r.height * 0.4).toFixed(1);
  canvas.style.transform = labelsEl.style.transform = `translate3d(0,${y}px,0)`;
  labelsEl.style.opacity = (1 - clamp01(scrollP / 0.3)).toFixed(3);
  host.style.setProperty('--sp', scrollP.toFixed(3));
}
if (!OFFLINE) addEventListener('scroll', onScroll, { passive: true });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); running = false; host.dispatchEvent(new CustomEvent('hero3d:lost')); });
if (fine) host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); pointer.x = (e.clientX - r.left) / r.width * 2 - 1; pointer.y = (e.clientY - r.top) / r.height * 2 - 1; });
host.addEventListener('pointerleave', () => { pointer.x = pointer.y = 0; });
new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting; if (running && !was && !reduce) requestAnimationFrame(tick); }).observe(host);
document.addEventListener('visibilitychange', () => { const was = running; running = !document.hidden; if (running && !was && !reduce) requestAnimationFrame(tick); });

// re-render once textures (bag prints) finish loading: needed for reduced motion and frozen frames
THREE.DefaultLoadingManager.onLoad = () => { if (reduce) tick(performance.now() + 1e7); else if (tOverride !== null) tick(performance.now()); };
layout(); if (!VIDEO_MODE) onScroll();
await Promise.all(['furnace', 'props', 'people', 'fx'].map(load));
if (!VIDEO_MODE) makePins();
if (POSTER_MODE) document.documentElement.classList.add('hx-poster');
// intro (first visit in the session and the scene was quick to load) or straight to the finished scene
const mode = POSTER_MODE ? 'poster' : VIDEO_MODE ? 'video' : (window.HERO3D?.decide?.() ?? 'intro');
clock0 = performance.now() - (mode === 'intro' ? 0 : SETTLED_T * 1000);
// screenshot hook: window.__hero.at(seconds) renders one frozen frame at that time
window.__hero = { scene, parts, mode, at(t) { tOverride = t; tick(performance.now()); return t; }, ready: true,
  // video mode: where each label anchor lands, as fractions of the frame (copied into VIDEO.pins in frame.js)
  pinFractions() { placeCamera(tOverride ?? 7); cam.updateMatrixWorld(); const v = new THREE.Vector3();
    return ctx.anchors.map(a => { v.copy(a.pos).project(cam); return { label: a.label, sub: a.sub, slug: a.slug, fx: +((v.x + 1) / 2).toFixed(4), fy: +((1 - v.y) / 2).toFixed(4) }; }); } };
if (OFFLINE) window.__hero.at(SETTLED_T);
else if (params.has('t')) window.__hero.at(+params.get('t'));
else requestAnimationFrame(tick);
if (reduce) tick(performance.now() + 1e7);
requestAnimationFrame(() => requestAnimationFrame(() => host.dispatchEvent(new CustomEvent('hero3d:ready', { detail: { mode } }))));
