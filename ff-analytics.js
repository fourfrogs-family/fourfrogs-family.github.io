/* Four Frogs Family: consent-based Google Analytics 4 for public marketing pages (brand site only).
   Founder approval, 8 Dec 2026, 10:16 am PT. Direct GA4 (gtag.js), no Tag Manager, one tag per page.

   Rules this file enforces:
   - Nothing is sent to Google until the visitor presses "Allow". Before that, and after "No thanks" or a withdrawal,
     gtag.js is never requested. A browser that sends Global Privacy Control or Do Not Track counts as "No thanks".
   - Runs only on https://fourfrogs.family on the paths in ALLOW. Every family archive (the archive repos are served
     under this same host), memoir, invitation, support form, admin, tool and trial page is outside it, so even if this
     file were added there by mistake it would do nothing.
   - No advertising features: Google signals and ad personalization off, ad consent types always denied, no user ID.
   - Addresses are trimmed before sending: only the path and utm_* campaign tags; never other query text or #hash.
     A referrer from inside this site that isn't on the allowlist (an archive page, say) is cut to the bare host.
   - Event parameters are short fixed words (button keys, link host, error category). Never form contents or email.
   - The choice lives in this browser's local storage ("ff-analytics"), not a cookie, and is asked again after 12 months.
     Withdraw any time: "Analytics choices" in the footer, or the switch on /privacy/#analytics.

   Pages call window.FFAnalytics.track(name, params) for their own events; calls before consent are dropped, not queued.
   Events (all names fixed here; see the README in tools/analytics/):
     page_view (automatic), cta_click {cta_id}, outbound_click {link_domain}, email_click,
     waitlist_form_start, waitlist_submit_attempt, waitlist_signup, waitlist_error {error_category},
     language_selected {language}, country_selected {country}, preference_clear, site_error {error_category}.
   Proposed, awaiting Marketing + Product & Experience definitions: demo_start, demo_complete, institutional_interest. */
(function () {
  if (window.FFAnalytics) return;
  // ACTIVATION GATE (founder handoff, 8 Dec 2026, 11:18 am PT): production collection stays OFF until Counsel clears it,
  // the deferred GA settings are done and the founder authorizes activation. While false: no bar, no switch, no gtag.js.
  var ACTIVE = false;
  var ID = 'G-NY44GRYRX8', KEY = 'ff-analytics', INTERNAL = 'ff-analytics-internal', VERSION = 1, MAX_AGE_DAYS = 365;
  var HOST = 'fourfrogs.family';
  // Explicit allowlist of approved public marketing pages. Anything not matched here is never measured.
  var ALLOW = [
    /^\/$/,                                   // home
    /^\/your-family\/$/,                      // waitlist
    /^\/our-philosophy\/$/,
    /^\/privacy\/$/,
    /^\/migrations\/$/, /^\/migrations\/[a-z0-9-]+\/$/,   // public history globe and its close-ups (no family data)
    /^\/silly-gilly\/$/,
    /^\/faq\/$/, /^\/faq\/(?!ask\/)[a-z0-9-]+\/$/, /^\/faq\/q\/[a-z0-9-]+\/$/   // Support Center; /faq/ask/ (a question form) excluded
  ];
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id'];

  function norm(p) { return String(p || '/').replace(/index\.html$/, ''); }
  function allowed(p) { p = norm(p); for (var i = 0; i < ALLOW.length; i++) if (ALLOW[i].test(p)) return true; return false; }
  var onSite = location.protocol === 'https:' && location.hostname === HOST;
  var measured = ACTIVE && onSite && allowed(location.pathname);
  var refused = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1';

  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!c || c.v !== VERSION || (c.choice !== 'granted' && c.choice !== 'denied')) return null;
      if (Date.now() - Date.parse(c.t) > MAX_AGE_DAYS * 864e5) return null;
      return c.choice;
    } catch (e) { return null; }
  }
  function write(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, choice: choice, t: new Date().toISOString().slice(0, 10) })); } catch (e) {}
  }
  function state() { return refused ? 'denied' : read(); }
  // Internal traffic: our own visits carry traffic_type=internal, which GA's "Internal Traffic" data filter drops.
  // Turn on in a browser with #ff-internal=on on any measured page (#ff-internal=off to stop). Nothing personal.
  try {
    var m = /[#&]ff-internal=(on|off)\b/.exec(location.hash);
    if (m) { if (m[1] === 'on') localStorage.setItem(INTERNAL, '1'); else localStorage.removeItem(INTERNAL); history.replaceState(null, '', location.pathname + location.search); }
  } catch (e) {}
  function internal() { try { return localStorage.getItem(INTERNAL) === '1'; } catch (e) { return false; } }

  // ---------- Sending (only after consent, only on allowlisted pages) ----------
  var started = false, errors = 0;
  function cleanLocation() {
    var q = new URLSearchParams(location.search), out = new URLSearchParams();
    UTM.forEach(function (k) { var v = q.get(k); if (v) out.set(k, v.slice(0, 100)); });
    var s = out.toString();
    return 'https://' + HOST + norm(location.pathname) + (s ? '?' + s : '');
  }
  function cleanReferrer() {
    if (!document.referrer) return '';
    try {
      var r = new URL(document.referrer);
      if (r.hostname === HOST) return 'https://' + HOST + (allowed(r.pathname) ? norm(r.pathname) : '/');
      return r.protocol + '//' + r.hostname + '/';
    } catch (e) { return ''; }
  }
  function start() {
    if (started || !measured || state() !== 'granted') return;
    started = true;
    window['ga-disable-' + ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    // Everything defaults to denied; only analytics_storage is granted, and only because the visitor just chose Allow.
    // (gtag.js is not even requested before that, so there are no cookieless pings either.)
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', functionality_storage: 'denied', personalization_storage: 'denied', security_storage: 'denied' });
    gtag('consent', 'update', { analytics_storage: 'granted' });
    gtag('set', { allow_google_signals: false, allow_ad_personalization_signals: false, ads_data_redaction: true, url_passthrough: false });
    gtag('js', new Date());
    var cfg = {
      page_location: cleanLocation(), page_referrer: cleanReferrer(), page_title: document.title.slice(0, 100),
      allow_google_signals: false, allow_ad_personalization_signals: false,
      // Fixed lifetime: the cookie is set once for 13 months and NOT renewed by later visits (cookie_update false).
      cookie_expires: 60 * 60 * 24 * 395, cookie_update: false, cookie_flags: 'SameSite=Lax;Secure'
    };
    if (internal()) cfg.traffic_type = 'internal';
    gtag('config', ID, cfg);
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }
  function stop() {
    window['ga-disable-' + ID] = true;
    if (window.gtag && started) window.gtag('consent', 'update', { analytics_storage: 'denied' });
    // Remove the GA cookies this site set (_ga, _ga_<id>) on this host and its parent domain.
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (/^_ga(_|$)/.test(n)) ['', '; domain=' + HOST, '; domain=.' + HOST].forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }
  var WORD = /^[a-z0-9_.-]{1,60}$/;
  function track(name, params) {
    if (!started || window['ga-disable-' + ID] || !/^[a-z_]{1,40}$/.test(name)) return;
    var p = {};
    for (var k in params || {}) if (Object.prototype.hasOwnProperty.call(params, k)) {
      var v = String(params[k]).toLowerCase();
      if (WORD.test(v)) p[k] = v;           // anything that isn't a short plain word is dropped, never sent
    }
    window.gtag('event', name, p);
  }

  // ---------- Consent controls ----------
  var CSS = '.ffa-bar{position:fixed;left:12px;right:12px;bottom:12px;z-index:900;max-width:760px;margin:0 auto;display:flex;flex-wrap:wrap;' +
    'align-items:center;gap:8px 14px;padding:12px 14px;background:#351f38;color:#f1e7cf;border:1px solid #8a6a8d;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.28);' +
    'font:400 15px/1.45 Inter,system-ui,sans-serif}' +
    '.ffa-bar p{margin:0;flex:1 1 300px}.ffa-bar a{color:#f1e7cf;text-decoration:underline}' +
    '.ffa-btns{display:flex;gap:8px;flex:0 0 auto}' +
    '.ffa-b{min-height:44px;min-width:104px;padding:0 16px;border-radius:999px;border:2px solid #cad942;font:600 15px/1 Inter,system-ui,sans-serif;cursor:pointer}' +
    '.ffa-yes{background:#cad942;color:#351f38}.ffa-no{background:transparent;color:#f1e7cf}' +
    '.ffa-bar a:focus-visible,.ffa-b:focus-visible{outline:3px solid #d9982b;outline-offset:3px}' +
    '@media (max-width:480px){.ffa-bar{left:8px;right:8px;bottom:8px;padding:10px 12px;font-size:14px;gap:8px}.ffa-btns{flex:1 1 100%}.ffa-b{flex:1}}' +
    '@media print{.ffa-bar{display:none}}';
  var bar = null;
  function css() { if (document.getElementById('ffa-css')) return; var s = document.createElement('style'); s.id = 'ffa-css'; s.textContent = CSS; document.head.appendChild(s); }
  // While the bar shows, the page gets room below it so nothing focused or scrolled to ends up hidden under it
  // (WCAG 2.4.11, 06 QC on PR 53). The bar is the first thing in the page, so it is also the first Tab stop.
  var ro = null, padB = '', spB = '';
  function room() { if (!bar) return; var h = Math.ceil(bar.getBoundingClientRect().height) + 16 + 'px'; document.body.style.paddingBottom = h; document.documentElement.style.scrollPaddingBottom = h; }
  function hideBar() {
    if (!bar) return;
    if (ro) { ro.disconnect(); ro = null; } window.removeEventListener('resize', room);
    document.body.style.paddingBottom = padB; document.documentElement.style.scrollPaddingBottom = spB;
    bar.remove(); bar = null;
  }
  function showBar() {
    if (bar || !measured || refused) return;
    css();
    bar = document.createElement('section');
    bar.className = 'ffa-bar'; bar.setAttribute('aria-label', 'Analytics choice');
    bar.innerHTML = '<p>May we count your visit with Google Analytics? No ads, no tracking across sites, never on family archives. ' +
      '<a href="/privacy/#analytics">Details</a></p>' +
      '<div class="ffa-btns"><button type="button" class="ffa-b ffa-yes">Allow</button><button type="button" class="ffa-b ffa-no">No thanks</button></div>';
    bar.querySelector('.ffa-yes').addEventListener('click', function () { choose('granted'); });
    bar.querySelector('.ffa-no').addEventListener('click', function () { choose('denied'); });
    document.body.insertBefore(bar, document.body.firstChild);
    padB = document.body.style.paddingBottom; spB = document.documentElement.style.scrollPaddingBottom;
    room();
    if (window.ResizeObserver) { ro = new ResizeObserver(room); ro.observe(bar); } else window.addEventListener('resize', room);
  }
  var listeners = [];
  function choose(choice) {
    var had = !!bar && bar.contains(document.activeElement);
    write(choice); hideBar();
    if (choice === 'granted') start(); else stop();
    listeners.forEach(function (f) { try { f(state()); } catch (e) {} });
    if (had) { var m = document.querySelector('main') || document.body; if (!m.hasAttribute('tabindex')) m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); }
  }

  // "Analytics choices" in the shared footer's link list (added here, so ff-footer.js stays byte-identical everywhere).
  function addFooterLink(root) {
    var lists = (root || document).querySelectorAll('footer.ffcf nav ul');
    for (var i = 0; i < lists.length; i++) {
      if (lists[i].querySelector('.ffa-li')) continue;
      var li = document.createElement('li'); li.className = 'ffa-li';
      li.innerHTML = '<a href="/privacy/#analytics">Analytics choices</a>';
      lists[i].appendChild(li);
    }
  }

  // ---------- What gets measured (delegated, so pages need no per-link code) ----------
  function onClick(e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a || !started) return;
    var href = a.getAttribute('href') || '';
    if (/^mailto:/i.test(href)) { track('email_click'); return; }
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.protocol === 'https:' || u.protocol === 'http:') {
      if (u.hostname !== HOST) { track('outbound_click', { link_domain: u.hostname.replace(/^www\./, '') }); return; }
    }
    var key = a.getAttribute('data-btn') || (/#waitlist$/.test(href) ? 'waitlist-link' : '');
    if (key) track('cta_click', { cta_id: key });
  }
  function onLocale(e) {
    var d = e.detail || {};
    if (d.type === 'language') track('language_selected', { language: d.value });
    else if (d.type === 'country') track('country_selected', { country: d.value || 'not-chosen' });
    else if (d.type === 'clear') track('preference_clear');
  }
  function onError(e) {
    if (!started || errors >= 3) return;
    var t = e && e.target, cat = 'script';
    if (e && e.type === 'unhandledrejection') cat = 'promise';
    else if (t && t !== window && t.tagName) cat = 'resource_' + t.tagName.toLowerCase();   // img, script, link: never the URL
    errors++; track('site_error', { error_category: cat });
  }

  window.FFAnalytics = {
    track: track,
    state: state,            // 'granted' | 'denied' | null (not asked yet)
    refusedBySignal: function () { return refused; },
    measured: function () { return measured; },
    active: function () { return ACTIVE; },
    choose: choose,
    onChange: function (f) { listeners.push(f); }
  };

  function init() {
    if (!ACTIVE) return;   // activation gate: nothing on the page at all
    addFooterLink();
    if (window.MutationObserver) new MutationObserver(function () { addFooterLink(); }).observe(document.body, { childList: true, subtree: false });
    if (!measured) return;
    document.addEventListener('click', onClick, true);
    document.addEventListener('ff:locale', onLocale);
    window.addEventListener('error', onError, true);
    window.addEventListener('unhandledrejection', onError);
    var s = state();
    if (s === 'granted') start(); else if (s === null) showBar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
