// Shared style kit for the 3D hero diorama: palette, clay materials, primitive helpers, easing.
// Every module (furnace, people, props, fx) builds ONLY with these so the scene reads as one toy-like world.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };

// Palette: brand heat colours + steel blue structure + soft clay neutrals (see docs/IdentityImprovisation.md).
export const C = {
  bgTop: '#FFE3BC', bgMid: '#FFF1DF', bgBottom: '#FFFFFF',
  island: '#CFE2F6', islandRim: '#7FA3D3', islandEdge: '#2560A8',
  floorLine: '#C4D4EA',
  steel: '#6F89A8', steelLight: '#B9C9DC', steelDark: '#34475E', steelBlue: '#2560A8',
  ember: '#E66A12', emberDeep: '#C2481A', orange: '#FF8A1F', sun: '#FFC53D', cream: '#FFF1DE',
  copper: '#D9822B', copperDark: '#A65A1C',
  ramming: '#EAD7BB', rammingDots: '#C9A57E', coilcoat: '#F7E4C8', castable: '#EBC6B1',
  melt: '#FFB02E', meltHot: '#FFE9A6', carbon: '#2B2522',
  skin: '#F1C09A', skinShade: '#D99E78', hatWhite: '#F6F6F2', hatYellow: '#FFC53D',
  vest: '#FF7A1A', vestStripe: '#F2F5F5', shirt: '#2F5D8C', pants: '#2B4462', boots: '#3B2C24',
  wood: '#D8A86C', woodDark: '#B7864E', bagWhite: '#F4F1EA', bagGrey: '#E4E1DA',
  panel: '#3A4A5E', ledGreen: '#4CD98A', ledRed: '#FF5A4A', ledAmber: '#FFC53D',
  truck: '#F07A1A', truckCab: '#E8EEF5', tyre: '#2D2A2A', glass: '#9FC4E8',
};

const matCache = new Map();
// Clay look: high roughness, no metalness, soft. emissive for glowing parts (melt, LEDs, sparks).
export function clay(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color), roughness: opts.rough ?? 0.62, metalness: opts.metal ?? 0,
    emissive: new THREE.Color(opts.emissive ?? '#000000'), emissiveIntensity: opts.ei ?? 1,
    transparent: !!opts.opacity, opacity: opts.opacity ?? 1, side: opts.side ?? THREE.FrontSide,
    map: opts.map ?? null, flatShading: !!opts.flat,
  });
  if (opts.map) m.map.colorSpace = THREE.SRGBColorSpace;
  if (!opts.unique) matCache.set(key, m);
  return m;
}

function mesh(geo, mat, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; return m;
}
// Rounded box (w along x, h along y, d along z), sitting on y=0 unless center:true.
export function rbox(w, h, d, r, color, opts = {}) {
  const g = new RoundedBoxGeometry(w, h, d, opts.seg ?? 3, Math.min(r, w / 2, h / 2, d / 2) - 1e-4);
  if (!opts.center) g.translate(0, h / 2, 0);
  return mesh(g, typeof color === 'string' ? clay(color, opts) : color, opts);
}
export function cyl(rt, rb, h, color, opts = {}) {
  const g = new THREE.CylinderGeometry(rt, rb, h, opts.seg ?? 32, 1, !!opts.open, opts.thetaStart ?? 0, opts.thetaLength ?? Math.PI * 2);
  if (!opts.center) g.translate(0, h / 2, 0);
  return mesh(g, typeof color === 'string' ? clay(color, opts) : color, opts);
}
export function sphere(r, color, opts = {}) {
  const g = new THREE.SphereGeometry(r, opts.seg ?? 24, opts.seg2 ?? 16, 0, Math.PI * 2, 0, opts.thetaLength ?? Math.PI);
  return mesh(g, typeof color === 'string' ? clay(color, opts) : color, opts);
}
export function capsule(r, len, color, opts = {}) {
  const g = new THREE.CapsuleGeometry(r, len, 6, 16);
  if (!opts.center) g.translate(0, len / 2 + r, 0);
  return mesh(g, typeof color === 'string' ? clay(color, opts) : color, opts);
}
export function torus(R, r, color, opts = {}) {
  const g = new THREE.TorusGeometry(R, r, opts.radial ?? 12, opts.tubular ?? 48, opts.arc ?? Math.PI * 2);
  return mesh(g, typeof color === 'string' ? clay(color, opts) : color, opts);
}
// Lathe from [[r,y],...] profile; arc opens a cutaway wedge (thetaStart/thetaLength in radians).
export function lathe(points, color, opts = {}) {
  const g = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), opts.seg ?? 64, opts.thetaStart ?? 0, opts.thetaLength ?? Math.PI * 2);
  return mesh(g, typeof color === 'string' ? clay(color, { side: THREE.DoubleSide, ...opts }) : color, opts);
}
export const group = (...children) => { const g = new THREE.Group(); children.forEach(c => c && g.add(c)); return g; };
export const at = (obj, x = 0, y = 0, z = 0, ry = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; return obj; };

// Canvas texture helper (labels on bags, signs). draw(ctx, w, h).
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// Image texture from the site's assets (bag photos), path relative to the page.
const loader = new THREE.TextureLoader();
export function imgTex(url) { const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// Easing + timing helpers. Intro clock: ctx.intro01(delay, dur) returns 0..1 eased progress since load.
export const clamp01 = v => Math.min(1, Math.max(0, v));
export const easeOutBack = (x, s = 1.6) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
export const easeOutCubic = x => 1 - Math.pow(1 - x, 3);
export const easeInOut = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const lerp = (a, b, t) => a + (b - a) * t;
