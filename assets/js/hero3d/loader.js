// Loads the 3D hero politely (docs/HANDOFF.md, "Home hero"):
//  - the text paints first; the poster still is placed to match the live camera exactly (frame.js);
//  - PHONES (stacked layout or a touch screen) never load three.js: they get a pre-rendered 12 s video loop of the
//    scene (frame.js VIDEO) with the same HTML labels, playing only while the hero is in view. Reduced motion,
//    Save-Data or 2G: the video's still frame only. Live WebGL kept phones too busy to answer taps quickly.
//  - desktop: three.js loads only on capable devices, after first paint, when the browser is idle;
//    first visit in the session + quick load -> build-up intro; otherwise the poster shows and the live
//    scene cross-fades in on the finished state; any failure leaves the poster.
// Test params: ?hx=poster (never load 3D), ?hxdelay=3000 (slow load), ?intro=1|0 (force), ?hxdeadline=ms,
// ?hx=video (phone video path on any screen), ?video=1 (video frame render mode, docs/tools/hero3d-video.mjs).
import { solve, posterBox, textBox, stageBox, STACKED_MQ, VIDEO, videoFrame } from './frame.js?v=0a54e15e';

const host = document.querySelector('[data-hero3d]');
if (host) {
  const poster = host.querySelector('.hx3-poster');
  const textEl = host.querySelector('.hx3-t');
  const q = new URLSearchParams(location.search);
  const RENDER_VIDEO = q.has('video');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const conn = navigator.connection || {};
  const lowData = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
  const navBottom = () => { const hdr = document.querySelector('.hdr'); return hdr ? hdr.getBoundingClientRect().bottom - host.getBoundingClientRect().top : 92; };
  // phone video: the stacked (phone / portrait) layout only. Landscape tablets get the live 3D, which throttles itself.
  const phone = !RENDER_VIDEO && (q.get('hx') === 'video' || matchMedia(STACKED_MQ).matches);
  const afterPaint = f => requestAnimationFrame(() => requestAnimationFrame(() => (window.requestIdleCallback || (g => setTimeout(g, 200)))(f, { timeout: 500 })));

  if (phone) phoneHero(); else desktopHero();

  // ======================= phones: pre-rendered video + HTML labels =======================
  function phoneHero() {
    const root = host.dataset.root ?? './';
    const canvas = host.querySelector('.hx3-gl'); if (canvas) canvas.style.display = 'none';
    const labelsEl = host.querySelector('.hx-labels');
    const still = root + VIDEO.poster;
    const motion = !reduce && !lowData && q.get('hx') !== 'poster';
    // the still frame: reuse the poster <img> (it already has the right layer and fade-in)
    if (poster) { poster.removeAttribute('srcset'); if (!(poster.currentSrc || poster.src).includes('hero3d-phone-poster')) poster.src = still; Object.assign(poster.style, { right: 'auto', maxWidth: 'none' }); }
    let video = null;
    if (motion) {
      video = document.createElement('video');
      video.className = 'hx3-vid';
      video.muted = true; video.defaultMuted = true; video.playsInline = true; video.loop = true; video.preload = 'none';
      ['muted', 'playsinline', 'loop', 'disablepictureinpicture', 'disableremoteplayback'].forEach(a => video.setAttribute(a, ''));
      video.setAttribute('preload', 'none'); video.setAttribute('aria-hidden', 'true'); video.setAttribute('tabindex', '-1'); video.poster = still;
      const src = document.createElement('source'); src.src = root + VIDEO.src; src.type = 'video/mp4'; video.appendChild(src);
      Object.assign(video.style, { position: 'absolute', zIndex: '2', display: 'block', maxWidth: 'none', objectFit: 'fill', pointerEvents: 'none', opacity: '0', transition: 'opacity .45s ease', background: 'transparent' });
      (poster ? poster.closest('picture') || poster : host.firstChild).after(video);
      video.addEventListener('playing', () => { video.style.opacity = '1'; });
    }
    // pins: same markup and classes as scene.js makePins(), placed from VIDEO.pins fractions of the video box
    const pins = VIDEO.pins.map((a, i) => {
      const el = document.createElement('a'); el.className = 'hx-pin'; el.href = root + 'products/' + a.slug + '/'; el.style.setProperty('--i', i);
      el.innerHTML = `<span class="hx-pin-dot"></span><span class="hx-pin-t"><b>${a.label}</b>${a.sub ? `<small>${a.sub}</small>` : ''}</span>`;
      labelsEl.appendChild(el); return { el, a };
    });
    // where the video sits: stacked = full hero width, its top VIDEO.top ref px above .hx3-stage;
    // wide touch screens (landscape tablets) = furnace on the desktop framing point, edges faded into the page
    function place() {
      const w = host.clientWidth, h = host.clientHeight, st = stageBox(host), text = textBox(host, textEl);
      let b, edge;
      if (st) { const s = w / VIDEO.refW; b = { left: 0, top: st.top + VIDEO.top * s, width: w, height: w * VIDEO.h / VIDEO.w }; edge = 'top'; }
      else {
        const f = solve(w, h, text, navBottom(), null), v = videoFrame(), s = f.pxu / v.pxu;
        b = { left: f.Fx - v.Fx * s, top: f.Fy - v.Fy * s, width: VIDEO.w * s, height: VIDEO.h * s }; edge = 'all';
      }
      // soft edges: the frame's baked background matches the hero at 390 px; a short fade hides any difference elsewhere
      const fadeV = 'linear-gradient(180deg,transparent 0,#000 ' + (edge === 'all' ? '6%,#000 92%,transparent 100%)' : '4%,#000 100%)');
      const mask = edge === 'all' ? fadeV + ',linear-gradient(90deg,transparent 0,#000 11%,#000 92%,transparent 100%)' : fadeV;
      const css = { left: b.left.toFixed(1) + 'px', top: b.top.toFixed(1) + 'px', width: b.width.toFixed(1) + 'px', height: b.height.toFixed(1) + 'px',
        webkitMaskImage: mask, maskImage: mask, webkitMaskComposite: edge === 'all' ? 'source-in' : '', maskComposite: edge === 'all' ? 'intersect' : '' };
      [poster, video].forEach(el => el && Object.assign(el.style, css));
      // labels: flip left near the right edge; touching the text? slide just below it if that is a short move, else hide
      pins.forEach(({ el, a }) => {
        const px = b.left + a.fx * b.width, py = b.top + a.fy * b.height, pw = el.offsetWidth || 160, ph = el.offsetHeight || 32;
        const flip = px + pw + 12 > w; el.classList.toggle('flip', flip);
        const x0 = flip ? px - pw : px;
        const hits = y => text && x0 < text.right + 16 && x0 + pw > text.left - 16 && y < text.bottom + 16 && y + ph > text.top - 16;
        let y = py; if (hits(y)) { const below = text.bottom + 18; if (below - py < 70 && !hits(below)) y = below; }
        el.style.transform = `translate(${x0.toFixed(1)}px,${y.toFixed(1)}px)`;
        el.dataset.blocked = hits(y) ? '1' : '';
        if (el.classList.contains('in') && hits(y)) el.classList.remove('in');
      });
    }
    place(); addEventListener('resize', place);
    if (document.fonts) document.fonts.ready.then(place);   // label widths and the text box change when the web fonts arrive
    // show the still once the phone image is in (not the desktop poster the <img> may have started with)
    const showStill = () => host.classList.add('poster-on');
    if (!poster || (poster.complete && poster.naturalWidth && (poster.currentSrc || poster.src).includes('hero3d-phone-poster'))) showStill();
    else { poster.addEventListener('load', showStill, { once: true }); poster.addEventListener('error', showStill, { once: true }); }
    // labels fade in one after another; then one product at a time is highlighted, 2.6 s each (as on desktop)
    pins.forEach(({ el }, i) => setTimeout(() => { if (!el.dataset.blocked) el.classList.add('in'); }, reduce ? 0 : 300 + i * 250));
    if (!reduce && pins.length) { let k = 0; setInterval(() => { if (document.hidden) return; pins.forEach(({ el }, i) => el.classList.toggle('hot', i === k % pins.length)); k++; }, 2600); }
    if (!video) return;
    // play only while the hero is on screen (and the tab visible); a refused play() keeps the still frame
    let inView = true;
    const sync = () => { if (inView && !document.hidden) { const p = video.play(); if (p) p.catch(() => { }); } else video.pause(); };
    afterPaint(() => {
      new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }).observe(host);
      document.addEventListener('visibilitychange', sync);
    });
  }

  // ======================= desktop: live three.js scene =======================
  function desktopHero() {
    const DEADLINE = +(q.get('hxdeadline') || 1600); // ms after navigation: later than this, skip the intro (param for tests)
    let ready = false, deadlinePassed = false;

    // --- poster placement (same solver as the camera) ---
    function place() {
      if (!poster) return;
      const text = textBox(host, textEl);
      const b = posterBox(solve(host.clientWidth, host.clientHeight, text, navBottom(), stageBox(host)));
      Object.assign(poster.style, { left: b.left.toFixed(1) + 'px', top: b.top.toFixed(1) + 'px', width: b.width.toFixed(1) + 'px', height: b.height.toFixed(1) + 'px' });
    }
    place(); addEventListener('resize', place);
    const showPoster = () => host.classList.add('poster-on');

    // --- can this device run it? ---
    const lowMem = navigator.deviceMemory !== undefined && navigator.deviceMemory < 2;
    let gl = false; try { const c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { }
    const capable = RENDER_VIDEO || (gl && !reduce && !lowData && !lowMem && q.get('hx') !== 'poster');

    let seen = false; try { seen = sessionStorage.getItem('hx3-intro') === '1'; } catch { }
    const wantIntro = RENDER_VIDEO ? false : q.has('intro') ? q.get('intro') === '1' : !seen;

    window.HERO3D = {
      root: host.dataset.root ?? '../../site/',
      // called by scene.js once its modules are built: intro only if wanted and still early
      decide() {
        const intro = wantIntro && !deadlinePassed;
        if (intro) { ready = true; try { sessionStorage.setItem('hx3-intro', '1'); } catch { } host.classList.add('intro'); } // committed: the deadline can no longer show the poster
        return intro ? 'intro' : 'settled';
      },
    };

    if (!capable || !wantIntro) showPoster();
    if (capable) {
      if (wantIntro) setTimeout(() => { deadlinePassed = true; if (!ready) showPoster(); }, Math.max(0, DEADLINE - performance.now()));
      host.addEventListener('hero3d:ready', () => { ready = true; host.classList.add('live'); });
      host.addEventListener('hero3d:lost', () => { host.classList.remove('live'); showPoster(); });
      const go = () => setTimeout(() => import('./scene.js?v=0a54e15e').catch(e => { console.warn('[hero3d]', e); showPoster(); }), +(q.get('hxdelay') || 0));
      // after the first paint (module scripts run after parsing), not after 'load': fonts and images must not hold it back
      afterPaint(go);
    }
  }
}
