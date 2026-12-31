// Loads the 3D hero politely (docs/HANDOFF.md, "Home hero"):
//  - the text paints first; the poster still is placed to match the live camera exactly (frame.js);
//  - three.js loads only on capable devices, after first paint, when the browser is idle;
//  - first visit in the session + quick load -> build-up intro; otherwise the poster shows and the live
//    scene cross-fades in on the finished state; any failure leaves the poster.
// Test params: ?hx=poster (never load 3D), ?hxdelay=3000 (slow load), ?intro=1|0 (force), ?hxdeadline=ms.
import { solve, posterBox, textBox, stageBox } from './frame.js?v=7daeb58d';

const host = document.querySelector('[data-hero3d]');
if (host) {
  const poster = host.querySelector('.hx3-poster');
  const textEl = host.querySelector('.hx3-t');
  const q = new URLSearchParams(location.search);
  const DEADLINE = +(q.get('hxdeadline') || 1600); // ms after navigation: later than this, skip the intro (param for tests)
  let ready = false, deadlinePassed = false;

  // --- poster placement (same solver as the camera) ---
  function place() {
    if (!poster) return;
    const hr = host.getBoundingClientRect(), text = textBox(host, textEl);
    const hdr = document.querySelector('.hdr'); const navBottom = hdr ? hdr.getBoundingClientRect().bottom - hr.top : 92;
    const b = posterBox(solve(host.clientWidth, host.clientHeight, text, navBottom, stageBox(host)));
    Object.assign(poster.style, { left: b.left.toFixed(1) + 'px', top: b.top.toFixed(1) + 'px', width: b.width.toFixed(1) + 'px', height: b.height.toFixed(1) + 'px' });
  }
  place(); addEventListener('resize', place);
  const showPoster = () => host.classList.add('poster-on');

  // --- can this device run it? ---
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const conn = navigator.connection || {};
  const lowData = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
  const lowMem = navigator.deviceMemory !== undefined && navigator.deviceMemory < 2;
  let gl = false; try { const c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { }
  const capable = gl && !reduce && !lowData && !lowMem && q.get('hx') !== 'poster';

  let seen = false; try { seen = sessionStorage.getItem('hx3-intro') === '1'; } catch { }
  const wantIntro = q.has('intro') ? q.get('intro') === '1' : !seen;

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
    const go = () => setTimeout(() => import('./scene.js?v=7daeb58d').catch(e => { console.warn('[hero3d]', e); showPoster(); }), +(q.get('hxdelay') || 0));
    const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
    // after the first paint (module scripts run after parsing), not after 'load': fonts and images must not hold it back
    requestAnimationFrame(() => requestAnimationFrame(() => idle(go, { timeout: 500 })));
  }
}
