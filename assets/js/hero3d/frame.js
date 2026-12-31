// Screen-space framing for the 3D hero, shared by loader.js (poster placement) and scene.js (camera).
// No three.js here: it must run before the 3D code loads.
//
// The solver answers: how many CSS px per world unit (pxu), and where the furnace centre sits on screen (Fx, Fy),
// for a hero of size w x h with the text block at `text` (rect relative to the hero).
// Desktop: furnace right of the text, scene clear of the navbar. Phone/tablet: scene below the text.

// Scene extents measured from the furnace centre point (world units, on screen, isometric camera):
export const EXT = { up: 4.06, upCrane: 5.6, down: 4.4, left: 6.0, right: 6.4, furnaceR: 2.0 }; // upCrane: crane post top, right of the furnace

// The pre-rendered poster (site/assets/img/hero3d-poster.webp): its size, px per unit, and furnace position.
// Rendered at 1800x1250, pxu 72, furnace (860, 640) with ?poster=1, then scaled to 1440x1000 (x0.8) for weight (79 KB).
export const POSTER = { w: 1440, h: 1000, pxu: 57.6, fx: 688, fy: 512 };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Stacked layout (phones, portrait tablets): same test as the CSS media query in style.css.
export const STACKED_MQ = '(max-width: 860px), (max-aspect-ratio: 23/20)';

export function solve(w, h, text, navBottom = 92, stage = null) {
  if (!stage) {
    // desktop / landscape: scale from height, furnace at 64% unless the text needs more room
    let pxu = clamp(h / 12.4, 52, 88);
    const textRight = text ? text.right : w * 0.42;
    let Fx = Math.max(w * 0.64, textRight + 40 + EXT.furnaceR * pxu);
    if (Fx + EXT.right * pxu > w + pxu) { pxu = (w - textRight - 40) / (EXT.furnaceR + EXT.right); Fx = textRight + 40 + EXT.furnaceR * pxu; }
    let Fy = h * 0.50;                                          // owner 2026-12-30: scene slightly higher
    Fy = Math.max(Fy, navBottom + 16 + EXT.upCrane * pxu);      // crane and hopper stay below the navbar
    Fy = Math.min(Fy, h - (EXT.down - 0.6) * pxu);               // truck may bleed a little into the bottom fade
    return { pxu, Fx, Fy, mode: 'wide' };
  }
  // stacked: the scene fits completely inside the .hx3-stage area under the text (owner 2026-12-31: nothing cropped on phones)
  const pad = 16, bottom = 40;                                   // room above the crane / below the truck (bottom fade)
  const pxu = Math.min(w / 12.6, (stage.height - pad - bottom) / (EXT.up + EXT.down));
  return { pxu, Fx: w * 0.5 + 0.2 * pxu, Fy: stage.top + pad + EXT.up * pxu, mode: 'stacked' };
}

// Where to draw the poster so its furnace lands on (Fx, Fy) at scale pxu.
export function posterBox(f) {
  const s = f.pxu / POSTER.pxu;
  return { left: f.Fx - POSTER.fx * s, top: f.Fy - POSTER.fy * s, width: POSTER.w * s, height: POSTER.h * s };
}

// Tight box round the actual text (not the 560px block), so labels only hide where they would really touch it.
// The stage area (host-relative) in the stacked layout, or null on wide screens.
export function stageBox(host) {
  const st = host.querySelector('.hx3-stage'); if (!st || !matchMedia(STACKED_MQ).matches) return null;
  const hr = host.getBoundingClientRect(), r = st.getBoundingClientRect(); return r.height ? { top: r.top - hr.top, height: r.height } : null;
}
export function textBox(host, textEl) {
  if (!textEl) return null; const hr = host.getBoundingClientRect(); let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
  for (const el of textEl.children) { const rg = document.createRange(); rg.selectNodeContents(el); const q = rg.getBoundingClientRect(); if (!q.width) continue;
    l = Math.min(l, q.left); r = Math.max(r, q.right); t = Math.min(t, q.top); b = Math.max(b, q.bottom); }
  return l < r ? { left: l - hr.left, right: r - hr.left, top: t - hr.top, bottom: b - hr.top } : null;
}

// ---- Phone video (owner, 2026-12-31): phones play a pre-rendered 12 s loop instead of the live scene ----
// Rendered by docs/tools/hero3d-video.mjs from scene.js ?video=1 (t = 7 -> 19 s). The frame is the phone layout at a
// reference width of 390 css px, scaled up to VIDEO.w: it starts `top` ref px above .hx3-stage and runs to the hero bottom.
// pins: where each label anchor lands, as fractions of the frame (from __hero.pinFractions() at t = 7; re-copy after
// moving a station or anchor). bg: the phone hero box at 390 px (style.css .pg-home .hx3 background), baked into the frame.
export const VIDEO = {
  w: 1080, h: 1080, refW: 390, top: -56,   // 1080 px: sharp on 3x phones at 390 css px, still ~1 MB
  src: 'assets/video/hero3d-phone.mp4', poster: 'assets/video/hero3d-phone-poster.webp',
  bg: { heroH: 761.6, stageTop: 428.3, fade: 48 },
  pins: [
    { label: 'Coilcoat', sub: 'Protects the coil', slug: 'coilcoat', fx: 0.4414, fy: 0.5112 },
    { label: 'Ramming mass', sub: 'Silica and premix', slug: 'silica-ramming-mass', fx: 0.1034, fy: 0.6964 },
    { label: 'Castables', sub: 'Coilcoat and Ashheat', slug: 'ashheat-castables', fx: 0.8694, fy: 0.6429 },
    { label: 'Carbon additives', sub: 'CPC, carburizer, graphite', slug: 'calcined-petroleum-coke', fx: 0.8835, fy: 0.165 },
  ],
};
// Camera framing for the video frame (video px): the stacked solve() at the reference width, scaled to VIDEO.w.
export function videoFrame() {
  const k = VIDEO.w / VIDEO.refW, refH = VIDEO.h / k;
  const f = solve(VIDEO.refW, refH, null, 0, { top: -VIDEO.top, height: refH + VIDEO.top });
  return { pxu: f.pxu * k, Fx: f.Fx * k, Fy: f.Fy * k, mode: 'video' };
}
// The phone hero background as a texture for the frame: radial-gradient(ellipse 72% 78% at 64% 56%, #FFE9C9 0%,
// #FFF4E6 46%, #FFFFFF 84%) over the whole hero box, then the .hx3::after white fade over the last 48 px.
export function videoBackground(THREE) {
  const k = VIDEO.w / VIDEO.refW, { heroH, stageTop, fade } = VIDEO.bg, W = VIDEO.refW, y0 = stageTop + VIDEO.top;
  const c = document.createElement('canvas'); c.width = VIDEO.w; c.height = VIDEO.h; const g = c.getContext('2d');
  g.scale(k, k); g.translate(0, -y0);
  g.fillStyle = '#FFFFFF'; g.fillRect(0, y0, W, heroH);
  g.save(); g.translate(0.64 * W, 0.56 * heroH); g.scale(0.72 * W, 0.78 * heroH);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, '#FFE9C9'); r.addColorStop(0.46, '#FFF4E6'); r.addColorStop(0.84, '#FFFFFF'); r.addColorStop(1, '#FFFFFF');
  g.fillStyle = r; g.fillRect(-2, -2, 4, 4); g.restore();
  const l = g.createLinearGradient(0, heroH - fade, 0, heroH); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(1, '#FFFFFF');
  g.fillStyle = l; g.fillRect(0, heroH - fade, W, fade + y0 + VIDEO.h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
