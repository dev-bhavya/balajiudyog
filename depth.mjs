// Background depth: the home page drawn as a section through an induction-furnace lining.
// Scrolling down = moving from the melt outwards through the wall:
//   01 melt (hero) → 02 sintered layer → 03 unsintered ramming mass → 04 mica / coil coat → 05 copper coil
// Each layer gets one faint texture of the real material. All patterns are generated here at build time
// from fixed seeds, so every build gives the same files. No runtime JS, no dependencies.
//
// Output: site/assets/img/depth/*.svg and site/assets/css/depth.css (both generated: edit this file, not them).
// Veto a layer: set on:false below and rebuild. Strength of each texture: `o` (opacity). Raised 20% on 2026-12-28 (owner).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const LAYERS = {
  melt:   { on: true, n: '01', tag: 'Melt · 1600 °C', o: 0.19 },
  sinter: { on: true, n: '02', tag: 'Sintered layer', o: 0.09 },
  grain:  { on: true, n: '03', tag: 'Unsintered ramming mass', o: 0.24 },
  mica:   { on: true, n: '04', tag: 'Mica · coil coat', o: 0.12 },
  coil:   { on: true, n: '05', tag: 'Water-cooled copper coil', o: 0.19 },
  shell:  { on: true, n: '06', tag: 'Steel shell', o: 0.12 },        // the quote band: outermost layer of the furnace
};
const INK = '#7A3000'; // deep kesari (--kdd)

// ---------- helpers ----------
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const f = (n) => Math.round(n * 10) / 10;
const pts = (a) => a.map(([x, y]) => `${f(x)} ${f(y)}`).join(' ');
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const OFFS = [-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => [i, j]));

// ---------- 01 melt: isotherms around the pour photo ----------
// Heat field around a hot rectangle: near the photo the lines are rounded rectangles, further out they relax
// into ellipses, stretched upwards because heat rises. Labelled lines are index isotherms, the others are thinner.
function melt({ a = 246, b = 186, d0 = 26, sq = 2.4 } = {}) { // sq: how boxy the first lines are (0 = round)   // a, b: half-size of the hot source; d0: gap before the first line
  const W = 1600, H = 1200, cx = W / 2, cy = H / 2;
  // default source = the hero photo box (about 470 x 352 on desktop) + margin; the drawn hero uses a small round source (the pour)
  const R = rng(1974);
  const harm = [2, 3, 5].map(m => [m, R() * Math.PI * 2]);
  const labels = { 0: ['1500 °C', 0.47], 3: ['1300 °C', 0.43], 6: ['1100 °C', 0.40], 9: ['900 °C', 0.375] }; // [text, position along the line 0..1]
  let out = '';
  const pi = (a) => a.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join(' '); // 1 px precision is plenty at 1:1
  for (let k = 0; k < 15; k++) {
    const d = d0 + 15 * k + 1.5 * k * k;     // gaps widen outwards: steep gradient at the hot face
    const n = 2.05 + sq * Math.exp(-d / 170);   // superellipse exponent: boxy near the photo, oval far out
    const A = a + d, B = b + d, amp = 0.045 * d / 540, plume = 0.32 * d / 540;
    const P = [];
    for (let i = 0; i <= 240; i++) {
      const t = (i / 240) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      let x = A * Math.sign(c) * Math.abs(c) ** (2 / n), y = B * Math.sign(s) * Math.abs(s) ** (2 / n);
      if (y < 0) y *= 1 + plume * Math.abs(s) ** 1.5;
      const w = 1 + amp * harm.reduce((acc, [m, p]) => acc + Math.sin(m * t + p) / m, 0);
      P.push([cx + x * w, cy + y * w]);
    }
    const op = f(1 - 0.05 * k), idx = k in labels;
    if (!idx) { out += `<polyline points="${pi(P)}" fill="none" stroke="${INK}" stroke-opacity="${op}" stroke-width=".8" stroke-dasharray="${k % 2 ? '1 0' : '6 4'}"/>`; continue; }
    // index line: leave a gap for the label and set the label along the line
    const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const [txt, at] = labels[k], sL = L[L.length - 1] * at, half = 30;
    const before = P.filter((_, i) => L[i] < sL - half), after = P.filter((_, i) => L[i] > sL + half);
    const j = L.findIndex(v => v >= sL), [x1, y1] = P[j - 1], [x2, y2] = P[j + 1];
    let ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI; if (ang > 90 || ang < -90) ang += 180;
    out += `<polyline points="${pi(after)} ${pi(before)}" fill="none" stroke="${INK}" stroke-opacity="${op}" stroke-width="1.25"/>`;
    out += `<text x="${f(P[j][0])}" y="${f(P[j][1])}" transform="rotate(${f(ang)} ${f(P[j][0])} ${f(P[j][1])})" fill="${INK}" fill-opacity="${op}" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="11" letter-spacing=".6" text-anchor="middle" dominant-baseline="central">${txt}</text>`;
  }
  return svg(W, H, out);
}

// ---------- 02 sintered layer: grain boundaries, as in a polished micrograph ----------
// Periodic Voronoi cells = fused silica grains. Each grain is inset and rounded (sintering rounds the corners),
// shaded slightly differently (grains differ under polarised light), with pores at some triple junctions.
function sinter() {
  const T = 420, N = 52, R = rng(1550);
  const P = []; const minD = T / Math.sqrt(N) * 0.78;
  const td = (p, q) => { let dx = Math.abs(p[0] - q[0]), dy = Math.abs(p[1] - q[1]); dx = Math.min(dx, T - dx); dy = Math.min(dy, T - dy); return Math.hypot(dx, dy); };
  // a few large grains (wide exclusion) first, then many smaller ones that fill the gaps
  const want = [[6, minD * 1.7], [10, minD * 1.1], [N, minD * 0.55]], rad = [];
  want.forEach(([n, md]) => { for (let tries = 0, c = 0; c < n && tries < 20000; tries++) { const p = [R() * T, R() * T]; if (P.every((q, i) => td(p, q) > Math.max(md, rad[i]))) { P.push(p); rad.push(md); c++; } } });
  const all = P.flatMap(p => OFFS.map(([i, j]) => [p[0] + i * T, p[1] + j * T]));
  const clip = (poly, m, nrm) => { // keep side where (x - m)·nrm <= 0
    const out = []; for (let i = 0; i < poly.length; i++) {
      const A = poly[i], B = poly[(i + 1) % poly.length];
      const da = (A[0] - m[0]) * nrm[0] + (A[1] - m[1]) * nrm[1], db = (B[0] - m[0]) * nrm[0] + (B[1] - m[1]) * nrm[1];
      if (da <= 0) out.push(A);
      if ((da < 0) !== (db < 0) && da !== db) { const t = da / (da - db); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); }
    } return out;
  };
  let grains = '', pores = '';
  P.forEach((p) => {
    let poly = [[p[0] - T, p[1] - T], [p[0] + T, p[1] - T], [p[0] + T, p[1] + T], [p[0] - T, p[1] + T]];
    all.forEach(q => { if (q === p || (q[0] === p[0] && q[1] === p[1])) return; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > minD * 4.5) return;
      poly = clip(poly, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [q[0] - p[0], q[1] - p[1]]); });
    const c = poly.reduce((s, v) => [s[0] + v[0] / poly.length, s[1] + v[1] / poly.length], [0, 0]);
    const ins = poly.map(v => { const dx = v[0] - c[0], dy = v[1] - c[1], l = Math.hypot(dx, dy); const k = Math.max(0, 1 - 2.4 / l); return [c[0] + dx * k, c[1] + dy * k]; });
    const lerp = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
    let d = ''; ins.forEach((v, i) => { const nx = ins[(i + 1) % ins.length]; const s = lerp(v, nx, 0.2), e = lerp(v, nx, 0.8);
      d += i === 0 ? `M${f(s[0])} ${f(s[1])}L${f(e[0])} ${f(e[1])}` : `Q${f(v[0])} ${f(v[1])} ${f(s[0])} ${f(s[1])}L${f(e[0])} ${f(e[1])}`; });
    const v0 = ins[0], s0 = lerp(v0, ins[1], 0.2); d += `Q${f(v0[0])} ${f(v0[1])} ${f(s0[0])} ${f(s0[1])}Z`;
    const shade = f(R() ** 1.5 * 0.4);
    const xs = ins.map(v => v[0]), ys = ins.map(v => v[1]);
    OFFS.forEach(([i, j]) => { if (Math.max(...xs) + i * T < 0 || Math.min(...xs) + i * T > T || Math.max(...ys) + j * T < 0 || Math.min(...ys) + j * T > T) return;
      grains += `<path transform="translate(${i * T} ${j * T})" d="${d}" fill="${INK}" fill-opacity="${shade}" stroke="${INK}" stroke-opacity=".55" stroke-width=".7"/>`; });
    // pores at some cell corners (triple junctions)
    poly.forEach(v => { if (R() < 0.09) { const r = f(1.2 + R() * 1.8); OFFS.forEach(([i, j]) => { const x = v[0] + i * T, y = v[1] + j * T; if (x > -4 && y > -4 && x < T + 4 && y < T + 4) pores += `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${INK}"/>`; }); } });
  });
  return svg(T, T, grains + pores);
}

// ---------- 03 unsintered ramming mass: loose graded grains ----------
// Crushed quartzite is angular. Three size fractions, a few coarse, more medium, many fines (a graded mix packs dense).
function grain() {
  const T = 320, R = rng(98);
  const classes = [{ n: 6, r: [5.5, 7.5], v: [6, 8] }, { n: 20, r: [2.6, 4], v: [5, 7] }, { n: 70, r: [0.9, 1.7], v: [4, 5] }];
  const placed = [];
  const td = (p, q) => { let dx = Math.abs(p[0] - q[0]), dy = Math.abs(p[1] - q[1]); dx = Math.min(dx, T - dx); dy = Math.min(dy, T - dy); return Math.hypot(dx, dy); };
  let out = '';
  classes.forEach(({ n, r: [r0, r1], v: [v0, v1] }) => {
    for (let c = 0, tries = 0; c < n && tries < 5000; tries++) {
      const r = r0 + R() * (r1 - r0), p = [R() * T, R() * T];
      if (!placed.every(q => td(p, q) > r + q[2] + 3)) continue;
      placed.push([p[0], p[1], r]); c++;
      const k = v0 + Math.floor(R() * (v1 - v0 + 1)), rot = R() * Math.PI * 2, step = Math.PI * 2 / k;
      const poly = Array.from({ length: k }, (_, i) => { const t = rot + i * step + (R() - 0.5) * step * 0.7, rr = r * (0.6 + R() * 0.45); return [Math.cos(t) * rr, Math.sin(t) * rr]; });
      const op = f(0.35 + R() * 0.45), coarse = r > 2.4;
      OFFS.forEach(([i, j]) => { const x = p[0] + i * T, y = p[1] + j * T; if (x < -r1 || y < -r1 || x > T + r1 || y > T + r1) return;
        out += `<polygon points="${pts(poly.map(([a, b]) => [a + x, b + y]))}" fill="${INK}" fill-opacity="${coarse ? f(op * 0.35) : op}"${coarse ? ` stroke="${INK}" stroke-opacity="${op}" stroke-width=".8" stroke-linejoin="round"` : ''}/>`; });
    }
  });
  return svg(T, T, out);
}

// ---------- 04 mica / coil coat: mica flakes ----------
// Mica in section: thin, flat flakes lying almost flat, a few stacked into small "books". Short, tapered and
// scattered, so it never reads as continuous grain lines.
function mica() {
  const T = 360, R = rng(2019);
  let out = '';
  const lens = (x, y, len, th, ang) => { // tapered flake centred on x,y
    const c = Math.cos(ang), s = Math.sin(ang), h = len / 2;
    const P = (u, v) => [x + u * c - v * s, y + u * s + v * c];
    const [a, b, m1, m2] = [P(-h, 0), P(h, 0), P(0, -th), P(0, th)];
    return `M${f(a[0])} ${f(a[1])}Q${f(m1[0])} ${f(m1[1])} ${f(b[0])} ${f(b[1])}Q${f(m2[0])} ${f(m2[1])} ${f(a[0])} ${f(a[1])}Z`;
  };
  for (let k = 0; k < 34; k++) {
    const x = R() * T, y = R() * T, len = 12 + R() * 34, ang = (R() - 0.5) * 0.32, stack = R() < 0.4 ? 2 + Math.floor(R() * 3) : 1, op = f(0.45 + R() * 0.55);
    let d = '';
    for (let i = 0; i < stack; i++) d += lens(x + (R() - 0.5) * 6, y + i * 3.2, len * (0.75 + R() * 0.35), 0.9 + R() * 0.8, ang + (R() - 0.5) * 0.06);
    OFFS.forEach(([i, j]) => { const X = x + i * T, Y = y + j * T; if (X < -40 || Y < -20 || X > T + 40 || Y > T + 20) return;
      out += `<path transform="translate(${i * T} ${j * T})" d="${d}" fill="${INK}" fill-opacity="${op}"/>`; });
  }
  return svg(T, T, out);
}

// ---------- 05 copper coil: stacked turns, as in a furnace cross-section drawing ----------
// One turn = rectangular copper tube with a round water bore. Stacked vertically they read as the coil
// seen on each side of the lining in every induction-furnace section drawing.
function coil() {
  const W = 30, H = 28;
  const tube = 'M2 4a2 2 0 0 1 2-2h22a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM15 7a6 6 0 1 0 0 12a6 6 0 1 0 0-12z';
  return svg(W, H, `<path d="${tube}" fill="${INK}" fill-opacity=".2" fill-rule="evenodd" stroke="${INK}" stroke-width=".9"/>`);
}

// ---------- 06 steel shell: diamond tread plate ----------
// The furnace's steel casing / platform plate: raised lugs in alternating diagonals.
function shell() {
  const T = 36, lug = (cx, cy, ang) => `<rect x="${cx - 7.5}" y="${cy - 2.2}" width="15" height="4.4" rx="2.2" transform="rotate(${ang} ${cx} ${cy})"/>`;
  return svg(T, T, `<g fill="${INK}">${lug(9, 9, 45)}${lug(27, 27, -45)}</g>`);
}

// ---------- markup (used by build.mjs) ----------
export const tag = (k) => `<span class="dl-tag"><i>${LAYERS[k].n}</i>${LAYERS[k].tag}</span>`;
/** Layer for a whole section: put as the section's first child. */
export const layer = (k) => LAYERS[k]?.on ? `<div class="dl dl-${k}" aria-hidden="true"><div class="dl-tex"></div><div class="wrap dl-w">${tag(k)}</div></div>` : '';
/** Hero: isotherms centred on the photo, plus its label. Put inside .hero-i, before the image (label after). */
export const meltField = (pour = false) => LAYERS.melt.on ? `<div class="dl-melt${pour ? ' dl-melt--pour' : ''}" aria-hidden="true"></div>` : ''; // pour: drawn hero, lines radiate from the ladle
export const meltTag = () => LAYERS.melt.on ? `<div class="dl-htag" aria-hidden="true">${tag('melt')}</div>` : '';

// ---------- write files ----------
export function buildDepth(OUT) {
  const dir = path.join(OUT, 'assets/img/depth');
  fs.mkdirSync(dir, { recursive: true });
  const files = { melt: [melt(), 1600, 1200], pour: [melt({ a: 44, b: 36, d0: 70, sq: 0.15 }), 1600, 1200], shell: [shell(), 36, 36], sinter: [sinter(), 420, 420], grain: [grain(), 320, 320], mica: [mica(), 360, 360], coil: [coil(), 30, 28] };
  const url = {};
  for (const [k, [s]] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, `${k}.svg`), s);
    url[k] = `../img/depth/${k}.svg?v=${crypto.createHash('md5').update(s).digest('hex').slice(0, 8)}`;
  }
  const o = (k) => LAYERS[k].o;
  const css = `/* GENERATED by depth.mjs — edit that file and run node build.mjs. Do not edit by hand. */
/* Furnace-wall layers: decoration only (aria-hidden, no pointer events, no layout effect). */
.dl{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.dl~.wrap{position:relative}
.dl-tex{position:absolute;inset:0}
.dl-w{position:relative;height:100%}
.dl-tag{position:absolute;right:var(--pad);top:calc(var(--sec-y) / 2);transform:translateY(-50%);display:inline-flex;align-items:center;gap:10px;
  font:500 10.5px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.14em;text-transform:uppercase;color:rgba(122,48,0,.74);white-space:nowrap}
.dl-tag i{position:relative;font-style:normal;display:grid;place-items:center;width:22px;height:22px;margin-right:16px;border:1px solid rgba(122,48,0,.48);border-radius:50%;letter-spacing:0;font-size:9.5px}
.dl-tag i::after{content:"";position:absolute;left:calc(100% + 5px);top:50%;width:16px;height:1px;background:rgba(122,48,0,.42)}
/* 01 melt — isotherms centred on the hero photo, fading out towards the text */
.hero-t{position:relative;z-index:1}
.hero-i{isolation:isolate}
.dl-melt{position:absolute;left:50%;top:50%;width:1600px;height:1200px;margin:-600px 0 0 -800px;z-index:-1;pointer-events:none;
  background:url(${url.melt}) center/100% 100% no-repeat;opacity:${o('melt')};
  -webkit-mask-image:radial-gradient(ellipse 560px 440px at 50% 48%,#000 40%,transparent 100%);mask-image:radial-gradient(ellipse 560px 440px at 50% 48%,#000 40%,transparent 100%)}
.dl-htag{position:absolute;right:0;top:calc(100% + 16px)}
/* drawn hero: the heat radiates from the pour (ladle at about 57% / 67% of the drawing), with a clear centre so the drawing stays readable */
.dl-melt.dl-melt--pour{left:57%;top:67%;background-image:url(${url.pour});
  -webkit-mask-image:radial-gradient(ellipse 600px 470px at 50% 50%,transparent 0%,#000 24%,#000 50%,transparent 100%);mask-image:radial-gradient(ellipse 600px 470px at 50% 50%,transparent 0%,#000 24%,#000 50%,transparent 100%)}
.dl-htag .dl-tag{position:static;transform:none}
/* 02 sintered layer */
.dl-sinter .dl-tex{background:url(${url.sinter}) 0 0/420px 420px repeat;opacity:${o('sinter')}}
/* 03 unsintered ramming mass */
.dl-grain .dl-tex{background:url(${url.grain}) 0 0/320px 320px repeat;opacity:${o('grain')}}
/* 04 mica / coil coat */
.dl-mica .dl-tex{background:url(${url.mica}) 0 0/360px 360px repeat;opacity:${o('mica')}}
/* 05 copper coil — wide screens: a stack of turns in each side margin, like the coil in a section drawing.
   Narrower screens (no margin to spare): one faint row of turns along the bottom edge instead. */
.dl-coil .dl-tex{opacity:${o('coil')};background:url(${url.coil}) left max(12px, calc((100% - var(--wrap)) / 2 - 20px)) top 0/30px 28px repeat-y,url(${url.coil}) right max(12px, calc((100% - var(--wrap)) / 2 - 20px)) top 0/30px 28px repeat-y;
  -webkit-mask-image:linear-gradient(180deg,transparent,#000 22%,#000 78%,transparent);mask-image:linear-gradient(180deg,transparent,#000 22%,#000 78%,transparent)}
@media(max-width:1239px){
  .dl-coil .dl-tex{top:auto;bottom:calc(var(--sec-y) / 2 - 14px);height:28px;opacity:${f(o('coil') * 0.6)};background:url(${url.coil}) center 0/30px 28px repeat-x;
    -webkit-mask-image:linear-gradient(90deg,transparent,#000 20%,#000 80%,transparent);mask-image:linear-gradient(90deg,transparent,#000 20%,#000 80%,transparent)}
}
@media(min-width:861px) and (max-width:1120px){.dl-melt{transform:scale(.86)}} /* smaller photo on tablets: keep the first line close to it */
/* 06 steel shell — the quote band */
.qb{position:relative}
.dl-shell .dl-tex{background:url(${url.shell}) 0 0/36px 36px repeat;opacity:${o('shell')};
  -webkit-mask-image:linear-gradient(180deg,transparent,#000 16%,#000 84%,transparent);mask-image:linear-gradient(180deg,transparent,#000 16%,#000 84%,transparent)}
@media(max-width:860px){
  .dl-melt{transform:scale(.7)}
  .dl-htag{display:none}
  .dl-tag{font-size:9.5px;letter-spacing:.12em}
}
@media print{.dl,.dl-melt,.dl-htag{display:none}}
`;
  fs.writeFileSync(path.join(OUT, 'assets/css/depth.css'), css);
}
