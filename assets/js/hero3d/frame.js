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
