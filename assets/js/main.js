(function () {
  'use strict';
  var C = window.BU_CONFIG || {};
  var ROOT = new URL('../../', document.currentScript.src).href;
  var dl = (window.dataLayer = window.dataLayer || []);
  function gtag() { dl.push(arguments); }
  function load(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }

  // ---- Analytics (only if IDs are set) ----
  if (C.gtmId) {
    dl.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    load('https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(C.gtmId));
  } else if (C.ga4Id) {
    load('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.ga4Id));
    gtag('js', new Date()); gtag('config', C.ga4Id);
  }
  if (C.metaPixelId) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', C.metaPixelId); window.fbq('track', 'PageView');
  }

  // ---- Event tracking ----
  var map = { linkedin: ['click_linkedin', 'Contact'], call: ['click_call', 'Contact'], whatsapp: ['click_whatsapp', 'Contact'], email: ['click_email', 'Contact'], catalogue: ['download_catalogue', 'Lead'] };
  function track(name, fb) {
    dl.push({ event: name });
    if (C.ga4Id && !C.gtmId) gtag('event', name);
    if (window.fbq && fb) window.fbq('track', fb);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-track]');
    if (!a) return;
    var m = map[a.getAttribute('data-track')];
    if (m) track(m[0], m[1]);
  });

  // ---- Consent note ----
  var box = document.getElementById('consent');
  if (box && !localStorage.getItem('bu_ok')) {
    box.hidden = false;
    document.getElementById('consent-ok').addEventListener('click', function () { localStorage.setItem('bu_ok', '1'); box.hidden = true; });
  }

  // ---- Forms ----
  var params = new URLSearchParams(location.search);
  var utm = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'].map(function (k) { return params.get(k) ? k + '=' + params.get(k) : ''; }).filter(Boolean).join('&');
  if (utm) { try { sessionStorage.setItem('bu_utm', utm); } catch (e) {} }
  try { utm = utm || sessionStorage.getItem('bu_utm') || ''; } catch (e) {}

  document.querySelectorAll('[data-lead-form]').forEach(function (f) {
    var key = f.querySelector('[data-key]');
    if (key) key.value = C.web3formsKey || '';
    f.elements.page.value = location.href;
    f.elements.utm.value = utm;
    var want = params.get('product');
    if (want) {
      [].forEach.call(f.querySelectorAll('input[name=product]'), function (r) {
        if (r.value === want) r.checked = true;
      });
    }
    var st = f.querySelector('[data-status]');
    function say(msg, cls) { st.className = 'qf-status' + (cls ? ' ' + cls : ''); st.textContent = msg; }

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = new FormData(f);
      if (d.get('botcheck')) return; // honeypot
      if (!d.get('product')) { say('Please choose a product.', 'err'); f.querySelector('input[name=product]').focus(); return; }
      var phone = f.elements.phone, name = f.elements.name;
      if (!name.value.trim()) { say('Please add your name.', 'err'); name.focus(); return; }
      if (!phone.checkValidity() || phone.value.replace(/\D/g, '').length < 10) { say('Please enter a 10-digit mobile number.', 'err'); phone.focus(); return; }

      var via = (e.submitter && e.submitter.value) || 'whatsapp';
      var qty = (d.get('quantity') || '').trim();
      var lines = [
        'Hello Balaji Udyog, I need a quote.',
        'Product: ' + d.get('product'),
        qty ? 'Quantity: ' + qty + ' ' + d.get('unit') : '',
        'Name: ' + d.get('name'),
        d.get('company') ? 'Company: ' + d.get('company') : '',
        d.get('city') ? 'City: ' + d.get('city') : '',
        'Phone: ' + d.get('phone'),
        d.get('message') ? 'Note: ' + d.get('message') : ''
      ].filter(Boolean);
      track('generate_lead', 'Lead');

      // Email copy through Web3Forms (free plan) when a key is configured. keepalive lets it finish after navigation.
      if (C.web3formsKey) {
        d.set('message', lines.join('\n'));
        fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { Accept: 'application/json' }, body: d, keepalive: true }).catch(function () {});
      }

      var waNum = (f.getAttribute('data-wa') || C.whatsapp || '').replace(/\D/g, '');
      if (via !== 'email' && waNum) {
        var url = 'https://wa.me/' + waNum + '?text=' + encodeURIComponent(lines.join('\n'));
        var w = window.open(url, '_blank'); // ('noopener' would make open() return null)
        if (w) w.opener = null; else location.href = url; // popup blocked: open in this tab
        say('WhatsApp opened with your inquiry. Press send there to finish.', 'ok');
        return;
      }
      if (C.web3formsKey) {
        say('Sent. We will reply the same working day.', 'ok');
        setTimeout(function () { location.href = ROOT + (C.thankYouPath || 'thank-you/'); }, 900);
      } else {
        location.href = 'mailto:' + (C.email || '') + '?subject=' + encodeURIComponent('Inquiry: ' + d.get('product')) + '&body=' + encodeURIComponent(lines.join('\n'));
        say('Your email app opened. Press send to finish.', 'ok');
      }
    });
  });
})();

/* ---- Faster page changes (owner, 2026-12-31) ----
   1. Tap on a link to another page of the site: show the progress bar at once (html.is-leaving, CSS).
   2. Fetch ahead: Chrome/Edge prerender via <script type="speculationrules"> (in the page head).
      Other browsers (Safari): warm the cache when a finger or mouse lands on a link, and fetch the
      main nav pages once when the browser is idle. Skipped on Save-Data / 2G. */
(function () {
  'use strict';
  var root = document.documentElement, done = {};
  var conn = navigator.connection || {};
  var light = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
  var spec = window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules');
  var canPrefetch = (function () { try { return document.createElement('link').relList.supports('prefetch'); } catch (e) { return false; } })();
  function sitePage(a) {
    if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download')) return null;
    var u; try { u = new URL(a.href, location.href); } catch (e) { return null; }
    if (u.origin !== location.origin || !/^https?:$/.test(u.protocol)) return null;
    if (/\.(pdf|webp|png|jpe?g|svg|zip)$/i.test(u.pathname)) return null;
    if (u.pathname === location.pathname && u.search === location.search) return null; // same page / #anchor
    return u;
  }
  function warm(u) {
    var k = u.pathname + u.search; if (done[k] || light || spec) return; done[k] = 1;
    if (canPrefetch) { var l = document.createElement('link'); l.rel = 'prefetch'; l.href = u.href; document.head.appendChild(l); }
    else { try { fetch(u.href, { credentials: 'same-origin', priority: 'low' }).catch(function () {}); } catch (e) {} }
  }
  function intent(e) { var u = sitePage(e.target.closest && e.target.closest('a')); if (u) warm(u); }
  document.addEventListener('touchstart', intent, { passive: true, capture: true });
  document.addEventListener('mouseover', intent, { passive: true, capture: true });
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (sitePage(e.target.closest && e.target.closest('a'))) root.classList.add('is-leaving');
  });
  // back/forward cache: the page comes back exactly as it was left, so clear the bar
  addEventListener('pageshow', function () { root.classList.remove('is-leaving'); });
  // idle: fetch the main nav pages once so the first menu tap is instant
  var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 1500); };
  addEventListener('load', function () { idle(function () { [].forEach.call(document.querySelectorAll('.nav a'), function (a) { var u = sitePage(a); if (u) warm(u); }); }); });
})();
