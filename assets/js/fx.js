/* Light visual effects. ~1 KB, no libraries.
   - cursor glow behind content (desktop, fine pointer only)
   - spotlight on cards under the cursor
   - sections fade up when they scroll into view
   All off when the user prefers reduced motion. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var root = document.documentElement;

  // Scroll reveal
  var secs = document.querySelectorAll('main > section, .sec, .strip, .band');
  if (reduce || !('IntersectionObserver' in window)) {
    root.classList.remove('js');
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    secs.forEach(function (s) { s.classList.add('rv'); io.observe(s); });
  }
  if (reduce || !fine) return;

  // Cursor glow + card spotlight, batched into one frame
  var glow = document.querySelector('.fx-glow');
  var x = 0, y = 0, card = null, queued = false;
  var CARDS = '.feat,.pc,.about-feat,.steps li,.card,.mii,.ftr-cta';
  function frame() {
    queued = false;
    if (glow) glow.style.transform = 'translate3d(' + (x - 300) + 'px,' + (y - 300) + 'px,0)';
    if (card) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (x - r.left) + 'px');
      card.style.setProperty('--my', (y - r.top) + 'px');
    }
  }
  document.addEventListener('pointermove', function (e) {
    x = e.clientX; y = e.clientY;
    card = e.target.closest ? e.target.closest(CARDS) : null;
    if (glow) glow.classList.add('on');
    if (!queued) { queued = true; requestAnimationFrame(frame); }
  }, { passive: true });
  document.addEventListener('pointerleave', function () { if (glow) glow.classList.remove('on'); });
})();

/* Home product explorer: vertical tabs (arrow keys, Home/End). Independent of motion settings. */
(function () {
  var menu = document.querySelector('.px-menu');
  if (!menu) return;
  var tabs = [].slice.call(menu.querySelectorAll('[role=tab]'));
  var px = menu.parentNode; px.classList.add('px-on');
  function show(t, focus) {
    tabs.forEach(function (b) {
      var on = b === t, p = document.getElementById(b.getAttribute('aria-controls'));
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
      if (on) { p.removeAttribute('data-hidden'); p.classList.remove('px-in'); void p.offsetWidth; p.classList.add('px-in'); }
      else p.setAttribute('data-hidden', '');
    });
    if (focus) t.focus();
    if (phone()) {
      menu.scrollTo({ left: t.offsetLeft - (menu.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' });
      if (!fromSwipe) { var p = document.getElementById(t.getAttribute('aria-controls')); syncing = true; stage.scrollTo({ left: p.offsetLeft - stage.offsetLeft, behavior: 'smooth' }); setTimeout(function () { syncing = false; }, 600); }
    }
  }
  // Phones: panels sit side by side and swipe; the pill row follows the swipe.
  var stage = px.querySelector('.px-stage'), syncing = false, fromSwipe = false, st;
  function phone() { return window.matchMedia('(max-width: 860px)').matches; }
  stage.addEventListener('scroll', function () {
    if (!phone() || syncing) return;
    clearTimeout(st); st = setTimeout(function () {
      var i = Math.round(stage.scrollLeft / stage.clientWidth), t = tabs[Math.max(0, Math.min(tabs.length - 1, i))];
      if (t.getAttribute('aria-selected') !== 'true') { fromSwipe = true; show(t); fromSwipe = false; }
    }, 90);
  }, { passive: true });
  menu.addEventListener('click', function (e) { var t = e.target.closest('[role=tab]'); if (t) show(t); });
  menu.addEventListener('keydown', function (e) {
    var i = tabs.indexOf(document.activeElement); if (i < 0) return;
    var k = e.key, n = null;
    if (k === 'ArrowDown' || k === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
    else if (k === 'ArrowUp' || k === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
    else if (k === 'Home') n = tabs[0]; else if (k === 'End') n = tabs[tabs.length - 1];
    if (n) { e.preventDefault(); show(n, true); }
  });
})();

/* Home scroll rail (trial): a molten line that fills as you scroll, a glowing dot at the tip,
   a tick per section and the current section name beside the dot. One rAF per scroll frame. */
(function () {
  var rail = document.querySelector('.rail');
  if (!rail) return;
  var fill = rail.querySelector('.rail-fill'), dot = rail.querySelector('.rail-dot'), label = rail.querySelector('.rail-label');
  var secs = [].slice.call(document.querySelectorAll('main > section')).filter(function (s) { return s.querySelector('h1,h2'); });
  var ticks = [], H = 0, max = 1, queued = false, current = '';
  function name(s) { var h = s.querySelector('h2') || s.querySelector('h1'); return s.classList.contains('hero') ? 'Start' : (h.textContent || '').trim(); }
  function layout() {
    H = rail.clientHeight; max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    ticks.forEach(function (t) { t.el.remove(); }); ticks = [];
    secs.forEach(function (s) {
      var y = s.getBoundingClientRect().top + scrollY, f = Math.min(1, Math.max(0, (y - 120) / max));
      var el = document.createElement('i'); el.className = 'rail-tick'; el.style.transform = 'translateY(' + (f * H) + 'px)';
      rail.insertBefore(el, dot); ticks.push({ el: el, f: f, name: name(s) });
    });
    update();
  }
  function update() {
    queued = false;
    var p = Math.min(1, Math.max(0, scrollY / max));
    fill.style.transform = 'scaleY(' + p + ')';
    dot.style.transform = 'translateY(' + (p * H) + 'px)';
    var now = ticks.length ? ticks[0].name : '';
    ticks.forEach(function (t) { var on = p >= t.f - 0.002; t.el.classList.toggle('on', on); if (on) now = t.name; });
    if (now !== current) { current = now; label.textContent = now; label.classList.remove('swap'); void label.offsetWidth; label.classList.add('swap'); }
  }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', layout);
  addEventListener('load', layout);
  layout();
})();

/* Phone carousels ([data-carousel]): swipe with snap, dots show position and are tappable. */
(function () {
  [].forEach.call(document.querySelectorAll('[data-carousel]'), function (c) {
    var items = [].slice.call(c.children), dots = document.createElement('div');
    dots.className = 'cdots'; dots.setAttribute('aria-hidden', 'true');
    items.forEach(function (it, i) { var b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1;
      b.addEventListener('click', function () { c.scrollTo({ left: it.offsetLeft - c.offsetLeft, behavior: 'smooth' }); }); dots.appendChild(b); });
    c.parentNode.insertBefore(dots, c.nextSibling);
    function mark() { var w = items[0].getBoundingClientRect().width || 1, gap = parseFloat(getComputedStyle(c).columnGap) || 0;
      var i = Math.round(c.scrollLeft / (w + gap)); [].forEach.call(dots.children, function (d, k) { d.classList.toggle('on', k === i); }); }
    c.addEventListener('scroll', function () { requestAnimationFrame(mark); }, { passive: true });
    mark();
  });
})();
