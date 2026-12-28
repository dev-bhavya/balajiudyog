// Balaji Udyog logo, from the owner's hand sketch.
// v2 (2026-12-28, owner feedback): crescent tips end at the right edge of the U; BU fills most of the ring;
// flames redrawn as one even S-curve, alternating large/small, packed so there are no wide gaps between them.
// Flames are original drawing (inspired by, not traced from, a stock reference).
// Run: node art/logo-gen.mjs  → site/assets/img/logo-sun.svg (full sun, in use), site/assets/img/logo-sun-icon.svg (tab icon), art/logo-crescent.svg (crescent version, not used)
import fs from 'node:fs';
import path from 'node:path';
const DIR = path.dirname(new URL(import.meta.url).pathname);
const SITE_IMG = path.join(DIR, '../site/assets/img');
const f = (n) => Math.round(n * 10) / 10; // 0.1-unit precision
const rad = (d) => (d * Math.PI) / 180;
const C = [256, 256];

// ---------- letters: B and U inscribed in a circle ----------
// v3: the B's left edge and the U's right edge are arcs of one circle (radius RL, concentric with the sun), so the
// pair reads as a round form inside the ring. Strokes keep an even thickness along the arcs. The B's middle bar is
// as heavy as its stems (it read pale before). Coordinates are relative to the sun's centre C.
const RI = 150;                       // inner edge of the ring
const RL = 138;                       // the letters' outer arc
const HH = 84;                        // half the letter height
const SW = 34, BOWL = 36, BAR = 28, MID = 30, GAP = 13;
const xo = (r, y) => Math.sqrt(r * r - y * y);          // x of a circle of radius r at height y (positive side)
const arcPts = (cx, cy, r, a0, a1, n = 48) => Array.from({ length: n + 1 }, (_, k) => { const t = rad(a0 + (a1 - a0) * k / n); return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
// points along the letters' arc from y0 to y1; inset > 0 gives the inner edge: the same arc shifted inwards by a constant amount
const circleSide = (r, y0, y1, sign, n = 40, inset = 0) => Array.from({ length: n + 1 }, (_, k) => { const y = y0 + (y1 - y0) * k / n; return [sign * (xo(r, y) - inset), y]; });
const poly = (pts) => 'M' + pts.map(([x, y]) => `${f(C[0] + x)} ${f(C[1] + y)}`).join('L') + 'Z';

function letterPaths() {
  const xU0 = 2;                                         // U's left stem
  // ---- B ----
  const yMid = -4, r1 = (yMid + HH) / 2, r2 = (HH - yMid) / 2;
  const xl0 = xU0 - GAP - r2, xu0 = xl0 - 4;           // lower bowl slightly wider than the upper
  const outerB = [
    ...circleSide(RL, HH, -HH, -1),                      // left edge: up the arc
    [xu0, -HH], ...arcPts(xu0, -HH + r1, r1, -90, 90),   // top bar, upper bowl
    [xl0, yMid], ...arcPts(xl0, yMid + r2, r2, -90, 90), // lower bowl
  ];
  const counter = (yt, yb, xc0) => { const ri = (yb - yt) / 2, cx = xc0 - ri; return [...circleSide(RL, yb, yt, -1, 24, SW), [cx, yt], ...arcPts(cx, yt + ri, ri, -90, 90, 32)]; };
  const upper = counter(-HH + BAR, yMid - MID / 2, xu0 + r1 - BOWL);
  const lower = counter(yMid + MID / 2, HH - BAR, xl0 + r2 - BOWL);
  // ---- U ---- (right edge on the circle; round bottom that meets it)
  let yc = 10, ru = 0; for (let k = 0; k < 20; k++) { ru = (xo(RL, yc) - xU0) / 2; yc = HH - ru; }
  const xm = xU0 + ru, rin = ru - SW;
  const innerBowl = arcPts(xm, yc, rin, 180, 0);   // left → bottom → right (y grows downward)
  const outerBowl = arcPts(xm, yc, ru, 0, 180);    // right → bottom → left
  const Upts = [
    [xU0, -HH], [xU0 + SW, -HH], [xU0 + SW, yc], ...innerBowl,
    ...circleSide(RL, yc, -HH, 1, 40, SW),                // inner right edge: the outer arc shifted in by one stem
    ...circleSide(RL, -HH, yc, 1),                        // outer right edge: down the letters' arc
    ...outerBowl, [xU0, yc],
  ];
  return { B: poly(outerB) + poly(upper) + poly(lower), U: poly(Upts), right: xo(RL, HH) };
}
const L = letterPaths();
const LX = C[0] - RL, LY = C[1] - HH, W = 2 * RL, H = 2 * HH;  // letters' bounding box
const xRight = L.right;                                         // U's top-right corner, relative to centre: the tips end here
const ALPHA = Math.acos(Math.min(1, xRight / RI)) * 180 / Math.PI; // tip angle (deg from the +x axis)
const T = 46;                                                    // ring thickness at its widest (left)
const at = (r, deg) => [C[0] + r * Math.cos(rad(deg)), C[1] + r * Math.sin(rad(deg))];
const thick = (u) => T * Math.sin(Math.PI * u) ** 0.7;          // u: 0 at the top tip → 1 at the bottom tip
const span = 360 - 2 * ALPHA, degAt = (u) => -ALPHA - u * span; // walk from the top tip, round the left, to the bottom tip

const bbox = [1e9, 1e9, -1e9, -1e9];
const grow = ([x, y]) => { bbox[0] = Math.min(bbox[0], x); bbox[1] = Math.min(bbox[1], y); bbox[2] = Math.max(bbox[2], x); bbox[3] = Math.max(bbox[3], y); };

function smooth(pts) { // closed Catmull-Rom → cubic Bézier
  const n = pts.length, P = (i) => pts[(i + n) % n];
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}

// Ring: outer edge (inner radius + thickness) and inner arc, tapering to points at both tips.
function ring() {
  const N = 160, outer = [], inner = [];
  for (let k = 0; k <= N; k++) { const u = k / N, d = degAt(u); outer.push(at(RI + thick(u), d)); inner.unshift(at(RI, d)); }
  [...outer, ...inner].forEach(grow);
  return smooth([...outer, ...inner.slice(1, -1)]);
}

// Flames: all share one S-curve (same sway, same phase), so they read as an even rhythm.
// Large and small alternate; widths are set so neighbouring roots nearly touch (no wide white gaps).
const NF = 17;
function flame(i) {
  const u = 0.085 + (i / (NF - 1)) * 0.83, deg = degAt(u);   // stop short of the tips, where the ring is too thin to carry a flame
  const big = i % 2 === 1;
  const env = 0.55 + 0.45 * Math.sin(Math.PI * u) ** 1.3;         // longest at the left, shorter towards the tips
  const len = (big ? 120 : 62) * env, w0 = (big ? 40 : 30) * (0.7 + 0.3 * env);
  const base = RI + thick(u) - 8, N = 30, left = [], right = [];
  const dir = rad(deg), nx = -Math.sin(dir), ny = Math.cos(dir);
  for (let k = 0; k <= N; k++) {
    const t = k / N;
    const sway = Math.sin(t * Math.PI * 1.25) * len * 0.16;     // one smooth S: out, across, and back at the tip
    const r = base + len * t, cx = C[0] + r * Math.cos(dir) + nx * sway, cy = C[1] + r * Math.sin(dir) + ny * sway;
    const w = w0 * (1 - t) ** 0.95 * (1 + 0.3 * Math.sin(Math.PI * t)) + w0 * 0.9 * Math.exp(-t * 9); // flared root
    left.push([cx + nx * w / 2, cy + ny * w / 2]); right.unshift([cx - nx * w / 2, cy - ny * w / 2]);
  }
  const pts = [...left, ...right.slice(1, -1)]; pts.forEach(grow);
  return smooth(pts);
}

const letters = `<g fill="#A9290B" fill-rule="evenodd"><path d="${L.B}"/><path d="${L.U}"/></g>`;
const sun = `<g fill="url(#g)"><path d="${ring()}"/>${Array.from({ length: NF }, (_, i) => `<path d="${flame(i)}"/>`).join('')}</g>`;
grow([LX, LY]); grow([LX + W, LY + H]);
// square viewBox around everything, with a little air
const pad = 12, cx = (bbox[0] + bbox[2]) / 2, cy = (bbox[1] + bbox[3]) / 2, side = Math.max(bbox[2] - bbox[0], bbox[3] - bbox[1]) + 2 * pad;
const vb = `${f(cx - side / 2)} ${f(cy - side / 2)} ${f(side)} ${f(side)}`;
const grad = `<linearGradient id="g" x1="0" y1="${f(bbox[1])}" x2="0" y2="${f(bbox[3])}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFB23E"/><stop offset=".55" stop-color="#F7871F"/><stop offset="1" stop-color="#D9481A"/></linearGradient>`;
fs.writeFileSync(path.join(DIR, 'logo-crescent.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="1024" height="1024"><defs>${grad}</defs>${sun}${letters}</svg>`);
console.log('logo.svg', { tipAngle: f(ALPHA), lettersW: f(W), lettersH: f(H), viewBox: vb });

// ======================================================================================
// FULL SUN v2 (2026-12-28): depth and identity.
//  1. The disc is a furnace mouth: white-hot core → yellow → orange → ember edge (the B1 heat ramp). No outline.
//  2. Two flame layers: a longer, darker ember layer behind (fills every gap), gold/orange flames in front,
//     the large front flames carrying a lighter inner core like real fire.
//  3. (namam flame removed in v3 at the owner's request)
//  4. Letters in forged-iron red with a soft shadow, so they sit on top of the glow.
// Output: site/assets/img/logo-sun.svg
{
  const RD = 166, NF2 = 16, step = 360 / NF2;   // v3: 16 flames (was 24), calmer
  const bb = [1e9, 1e9, -1e9, -1e9];
  const g2 = ([x, y]) => { bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], y); bb[2] = Math.max(bb[2], x); bb[3] = Math.max(bb[3], y); };
  // one flame tongue rooted at radius `base`; k scales width (k < 1 = inner core of a flame)
  const tongue = (deg, len, w0, base, k = 1, track = true) => {
    const N = 18, left = [], right = [], dir = rad(deg), nx = -Math.sin(dir), ny = Math.cos(dir); // 18 samples: same curve, ~45% smaller file
    for (let j = 0; j <= N; j++) {
      const t = j / N, sway = Math.sin(t * Math.PI * 1.25) * len * 0.16, r = base + len * t;
      const cx = C[0] + r * Math.cos(dir) + nx * sway, cy = C[1] + r * Math.sin(dir) + ny * sway;
      const w = k * (w0 * (1 - t) ** 0.95 * (1 + 0.3 * Math.sin(Math.PI * t)) + w0 * 0.9 * Math.exp(-t * 9));
      left.push([cx + nx * w / 2, cy + ny * w / 2]); right.unshift([cx - nx * w / 2, cy - ny * w / 2]);
    }
    const pts = [...left, ...right.slice(1, -1)]; if (track) pts.forEach(g2); return smooth(pts);
  };
  const back = Array.from({ length: NF2 }, (_, i) => tongue(-90 + step / 2 + i * step, 74, 40, RD - 10)).map(d => `<path d="${d}"/>`).join('');
  const front = [], cores = [];
  for (let i = 0; i < NF2; i++) {
    const big = i % 2 === 0, deg = -90 + i * step, len = big ? 116 : 64, w0 = big ? 50 : 38;
    front.push(`<path d="${tongue(deg, len, w0, RD - 10)}"/>`);
    if (big) cores.push(`<path d="${tongue(deg, len * 0.62, w0 * 0.42, RD - 4, 1, false)}"/>`);
  }
  const circ = (r) => `M${C[0] - r} ${C[1]}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  g2([C[0] - RD, C[1] - RD]); g2([C[0] + RD, C[1] + RD]);
  const p2 = 10, cx2 = (bb[0] + bb[2]) / 2, cy2 = (bb[1] + bb[3]) / 2, side2 = Math.max(bb[2] - bb[0], bb[3] - bb[1]) + 2 * p2;
  const vb2 = `${f(cx2 - side2 / 2)} ${f(cy2 - side2 / 2)} ${f(side2)} ${f(side2)}`;
  const defs2 = `<defs>
    <radialGradient id="backG" cx="${C[0]}" cy="${C[1]}" r="${RD + 110}" gradientUnits="userSpaceOnUse"><stop offset=".55" stop-color="#F47A1C"/><stop offset="1" stop-color="#C8401A"/></radialGradient>
    <radialGradient id="frontG" cx="${C[0]}" cy="${C[1]}" r="${RD + 115}" gradientUnits="userSpaceOnUse"><stop offset=".55" stop-color="#FFB02E"/><stop offset=".8" stop-color="#F7871F"/><stop offset="1" stop-color="#E0561A"/></radialGradient>
    <radialGradient id="coreG" cx="${C[0]}" cy="${C[1]}" r="${RD + 70}" gradientUnits="userSpaceOnUse"><stop offset=".6" stop-color="#FFE7A0"/><stop offset="1" stop-color="#FFC24A" stop-opacity="0"/></radialGradient>
    <radialGradient id="disc" cx="${C[0] - 14}" cy="${C[1] - 22}" r="${RD * 1.08}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#FFFDF2"/><stop offset=".32" stop-color="#FFEBA8"/><stop offset=".62" stop-color="#FFC53D"/><stop offset=".86" stop-color="#F7871F"/><stop offset="1" stop-color="#E0561A"/></radialGradient>
    <linearGradient id="iron" x1="0" y1="${C[1] - HH}" x2="0" y2="${C[1] + HH}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8F2408"/><stop offset="1" stop-color="#5E1505"/></linearGradient>
    <filter id="lift" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#7A2A00" flood-opacity=".35"/></filter>
  </defs>`;
  const body = `<g fill="url(#backG)">${back}</g><g fill="url(#frontG)">${front.join('')}</g><g fill="url(#coreG)">${cores.join('')}</g>` +
    `<path d="${circ(RD)}" fill="url(#disc)"/>` +
    `<g filter="url(#lift)"><g fill="url(#iron)" fill-rule="evenodd"><path d="${L.B}"/><path d="${L.U}"/></g></g>`;
  fs.writeFileSync(path.join(SITE_IMG, 'logo-sun.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb2}" width="1024" height="1024">${defs2}${body}</svg>`);
  console.log('logo-full.svg', { viewBox: vb2 });
}

// ======================================================================================
// ICON (browser tab / app icon, 16–64 px): the full sun simplified. No back layer, no flame cores, 12 short flames,
// so the disc and BU fill more of the square and stay legible when tiny. Output: site/assets/img/logo-sun-icon.svg
{
  const RD = 166, NF = 12, step = 360 / NF, bb = [1e9, 1e9, -1e9, -1e9];
  const g3 = ([x, y]) => { bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], y); bb[2] = Math.max(bb[2], x); bb[3] = Math.max(bb[3], y); };
  const tongue = (deg, len, w0, base) => {
    const N = 16, left = [], right = [], dir = rad(deg), nx = -Math.sin(dir), ny = Math.cos(dir);
    for (let j = 0; j <= N; j++) {
      const t = j / N, sway = Math.sin(t * Math.PI * 1.25) * len * 0.14, r = base + len * t;
      const cx = C[0] + r * Math.cos(dir) + nx * sway, cy = C[1] + r * Math.sin(dir) + ny * sway;
      const w = w0 * (1 - t) ** 0.95 * (1 + 0.3 * Math.sin(Math.PI * t)) + w0 * 0.9 * Math.exp(-t * 9);
      left.push([cx + nx * w / 2, cy + ny * w / 2]); right.unshift([cx - nx * w / 2, cy - ny * w / 2]);
    }
    const pts = [...left, ...right.slice(1, -1)]; pts.forEach(g3); return smooth(pts);
  };
  const flames = Array.from({ length: NF }, (_, i) => `<path d="${tongue(-90 + i * step, i % 2 ? 46 : 74, i % 2 ? 54 : 66, RD - 12)}"/>`).join('');
  const circ = (r) => `M${C[0] - r} ${C[1]}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  g3([C[0] - RD, C[1] - RD]); g3([C[0] + RD, C[1] + RD]);
  const side = Math.max(bb[2] - bb[0], bb[3] - bb[1]) + 8, cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
  const vb = `${f(cx - side / 2)} ${f(cy - side / 2)} ${f(side)} ${f(side)}`;
  const defs = `<defs><radialGradient id="fl" cx="${C[0]}" cy="${C[1]}" r="${RD + 80}" gradientUnits="userSpaceOnUse"><stop offset=".6" stop-color="#FFB02E"/><stop offset="1" stop-color="#E0561A"/></radialGradient>
    <radialGradient id="dc" cx="${C[0] - 14}" cy="${C[1] - 22}" r="${RD * 1.08}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFFDF2"/><stop offset=".4" stop-color="#FFE7A0"/><stop offset=".75" stop-color="#FFC53D"/><stop offset="1" stop-color="#F7871F"/></radialGradient></defs>`;
  fs.writeFileSync(path.join(SITE_IMG, 'logo-sun-icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="512" height="512">${defs}<g fill="url(#fl)">${flames}</g><path d="${circ(RD)}" fill="url(#dc)"/><g fill="#7A1C06" fill-rule="evenodd"><path d="${L.B}"/><path d="${L.U}"/></g></svg>`);
  console.log('logo-icon.svg', { viewBox: vb });
}
