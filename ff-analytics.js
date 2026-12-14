/* Four Frogs Family: consent-based Google Analytics 4 for a reviewed list of public pages (brand site only).
   Direct GA4 (gtag.js), no Tag Manager. Founder approval 8 Dec 2026; held OFF by the founder's handoff the same day.
   Page list and event dictionary: Marketing (G7) and Product & Experience returns of 13 Dec 2026 (handbook
   inbox/to-claude/2026-12-13-from-marketing-g7-to-cto-analytics-events-reply.md and ...-coo-inline-product-review-...).
   Banner and notice wording: Counsel (G4) return of 13 Dec 2026 (...-secret-counsel-outgoing-g4-...).

   Rules this file enforces:
   - Nothing is sent to Google until the visitor presses "Allow". Before that, and after "No thanks" or a withdrawal,
     gtag.js is never requested. A browser that sends Global Privacy Control or Do Not Track counts as "No thanks".
   - Runs only on https://fourfrogs.family, only on the exact paths listed below. A new page is never added by a
     pattern: it has to be reviewed and written into the list. Family archives (served under this same host), memoirs,
     /hello/, sign-in, invitations, the question form (/faq/ask/), admin, tools, resources and trial pages are not listed.
   - What is sent is fixed here, not taken from the page: a fixed page address and fixed page title (every help page is
     sent as /faq/ "Help"), the referring site only if it is on a reviewed list (otherwise nothing), and no query text
     at all (campaign tags only once Marketing has reviewed their exact values; none yet).
   - Event names, parameter names and parameter values are fixed lists. Anything else is dropped, never sent.
   - No advertising features: Google signals and ad personalization off, ad consent types always denied, no user ID.
   - The choice lives in this browser's local storage ("ff-analytics"), not a cookie, and is asked again after 12 months.
     Withdraw any time: "Analytics choices" in the footer, or the switch on /privacy/#analytics.
   Pages call window.FFAnalytics.track(name, params); calls before consent are dropped, not queued. */
(function () {
  if (window.FFAnalytics) return;
  // ACTIVATION GATE (founder handoff, 8 Dec 2026, 11:18 am PT): stays false until Counsel clears the notice and banner,
  // Product & Experience answers, the live network test passes and the founder says go. While false: no bar, no switch,
  // no footer link, no gtag.js.
  var ACTIVE = false;
  var ID = 'G-NY44GRYRX8', KEY = 'ff-analytics', INTERNAL = 'ff-analytics-internal', VERSION = 1, MAX_AGE_DAYS = 365;
  var HOST = 'fourfrogs.family';

  // ---------- Reviewed page list (G7, 13 Dec 2026). Fixed address and title sent for each. ----------
  var CLOSEUPS = 'aotearoa argentina austronesian bantu beringia burkina doukhobors dust-bowl early-inuit first-australians freetown german-texas gold-mountain great-migration hadhrami huguenots inca-cochabamba irish-famine kasato-maru kerala-gulf koreans-1937 lebanon-brazil madagascar mauritius mimosa minas-gold nanyang nubia-aswan out-of-africa pale parsis partition-1947 polynesia-east robe-walk roma siberia sogdians south-america-first swedes-midwest trail-of-tears transatlantic-slave-trade turkey-germany uganda-railway vietnam-boats windrush witwatersrand'.split(' ');
  var TOPICS = 'accessibility-and-availability celebrations-and-continuing-stories contact-and-feedback everyday-memories exploring-history getting-started getting-your-history-together objects-and-heirlooms organizations-and-professionals participation-and-sharing printing-and-keeping-copies privacy-and-your-choices stories-and-research technical-help waitlist-and-early-access what-happens-if'.split(' ');
  var QUESTIONS = 'are-childhood-memories-worth-recording are-ordinary-routines-interesting-enough can-a-friend-share-a-memory can-a-historical-society-or-library-talk-to-you can-an-object-tell-a-family-story can-i-ask-something-that-isnt-listed-here can-i-bring-an-existing-family-tree can-i-change-my-waitlist-details can-i-change-the-language can-i-contribute-just-one-thing can-i-correct-or-remove-information-about-myself can-i-explore-the-town-where-my-family-lived can-i-explore-without-joining can-i-include-music-people-loved can-i-include-stories-without-documents can-i-invite-relatives can-i-keep-adding-memories-as-life-happens can-i-learn-about-everyday-life-in-another-century can-i-leave-the-waitlist can-i-plan-a-visit-to-an-ancestral-place can-i-preserve-a-family-tradition can-i-print-something-for-a-relative can-i-record-my-own-life-story can-i-see-what-an-archive-might-look-like can-i-suggest-an-idea can-i-take-a-phone-picture-of-an-old-photograph can-i-use-a-screen-reader can-i-use-records-from-another-website can-i-work-on-just-one-side-of-the-family can-my-siblings-help can-our-cemetery-church-or-museum-participate can-professional-genealogists-use-four-frogs-family can-schools-or-community-groups-use-this can-someone-abroad-take-part can-someone-help-me-use-the-site can-we-record-birthdays-and-anniversaries could-we-use-this-at-a-family-reunion do-i-need-a-family-tree do-i-need-to-be-a-genealogist do-recipes-count-as-family-history do-school-memories-belong does-joining-mean-i-have-to-buy-anything how-is-this-different-from-a-genealogy-website how-much-time-do-i-need how-much-will-it-cost how-should-i-photograph-an-heirloom is-four-frogs-family-available-in-my-country is-four-frogs-family-available-yet should-i-begin-with-myself-or-an-ancestor should-i-photograph-the-back-of-a-picture should-i-restore-a-damaged-picture-first should-i-scan-everything-now should-i-take-apart-an-old-album what-about-family-sayings-and-jokes what-about-letters-and-handwriting what-about-negatives-and-slides what-about-pets what-about-weddings-graduations-and-achievements what-can-occupations-tell-us what-if-a-name-is-written-in-another-language-or-script what-if-a-page-wont-load what-if-a-record-has-the-wrong-date what-if-a-relative-doesnt-want-to-participate what-if-an-answer-doesnt-sound-right what-if-i-cant-use-a-mouse-or-dont-want-to-type-much what-if-i-dont-know-when-a-photo-was-taken what-if-i-dont-know-where-an-heirloom-came-from what-if-i-dont-know-whos-in-a-photograph what-if-i-find-a-mistake what-if-i-find-something-upsetting what-if-i-have-several-copies-of-the-same-photograph what-if-i-know-a-place-but-not-the-route what-if-i-lose-access-to-my-account what-if-i-only-have-a-few-records what-if-i-only-know-what-someone-did-for-work what-if-i-want-to-leave-advice-or-a-message what-if-information-about-me-appears-in-someone-elses-archive what-if-my-family-doesnt-fit-a-typical-family-tree what-if-my-grandparent-isnt-comfortable-with-technology what-if-my-internet-connection-is-slow what-if-someone-dies what-if-there-are-several-people-in-one-photograph what-if-two-people-remember-things-differently what-is-a-discovery what-is-four-frogs-family what-is-the-waitlist-for what-should-i-collect-first whats-a-family-timeline-good-for when-will-you-launch why-do-sources-matter why-show-migrations-on-a-globe will-i-get-an-invitation will-there-be-larger-print-or-listening-options'.split(' ');
  var PAGES = { '/': 'Home', '/your-family/': 'Waitlist', '/our-philosophy/': 'Our philosophy', '/privacy/': 'Privacy',
    '/migrations/': 'Migrations', '/silly-gilly/': 'Silly Gilly', '/faq/': 'Help' };
  CLOSEUPS.forEach(function (s) { PAGES['/migrations/' + s + '/'] = 'Migration close-up'; });
  TOPICS.forEach(function (s) { PAGES['/faq/' + s + '/'] = 'Help'; });
  QUESTIONS.forEach(function (s) { PAGES['/faq/q/' + s + '/'] = 'Help'; });
  // Help pages are counted as "Help" only: which help topic someone read is never sent.
  function sentPath(p) { return /^\/faq\//.test(p) ? '/faq/' : p; }
  function norm(p) { p = String(p || '/'); return /\/index\.html$/.test(p) ? p.slice(0, -10) : p; }
  function listed(p) { return Object.prototype.hasOwnProperty.call(PAGES, norm(p)); }
  var path = norm(location.pathname);
  var onSite = location.protocol === 'https:' && location.hostname === HOST;
  var measured = ACTIVE && onSite && listed(path);
  // Checked every time, not once, so a signal turned on while the page is open stops sending.
  function signal() { return navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1'; }

  // Reviewed values. Empty lists mean "send nothing" until Marketing reviews exact values.
  var CAMPAIGN = {};        // e.g. { utm_source: ['newsletter'], utm_medium: ['email'] }
  var REFERRERS = [];       // other sites whose name may be sent as the referrer, e.g. ['linkedin.com']
  var OUTBOUND = [];        // link hosts for outbound_click; none are linked from the listed pages today
  var CTA = ['home-waitlist', 'home-migrations', 'philosophy-waitlist', 'privacy-waitlist', 'waitlist-link'];
  var INSTITUTIONAL = { '/faq/organizations-and-professionals/': 'organizations_topic_open',
    '/faq/q/can-our-cemetery-church-or-museum-participate/': 'institutional_question_open',
    '/faq/q/can-professional-genealogists-use-four-frogs-family/': 'institutional_question_open',
    '/faq/q/can-a-historical-society-or-library-talk-to-you/': 'institutional_question_open',
    '/faq/q/can-schools-or-community-groups-use-this/': 'institutional_question_open' };
  // waitlist_signup stays switched off until QA confirms on the real endpoint that an ok answer means a saved signup
  // (Product & Experience, 13 Dec). The page sends it only if consent held from the press of Join to the answer.
  var SIGNUP_READY = false;
  // Event dictionary: name -> { parameter: allowed values }. Nothing outside it is sent.
  var EVENTS = {
    cta_click: { cta_id: CTA },
    outbound_click: { link_domain: OUTBOUND },
    email_click: {},
    waitlist_form_start: {}, waitlist_submit_attempt: {}, waitlist_signup: {},
    waitlist_error: { error_category: ['invalid_email', 'busy', 'timeout', 'network', 'response', 'error'] },
    demo_start: { demo_id: ['migration_globe', 'migration_closeup', 'silly_gilly'] },
    institutional_interest: { action: ['organizations_topic_open', 'institutional_question_open'] },
    site_error: { error_category: ['script', 'promise', 'resource_img', 'resource_script', 'resource_link'] }
    // Reserved, not sent while the language picker is hidden: language_selected, country_selected, preference_clear.
    // Left out on purpose (G7): demo_complete; institutional_interest action institutional_contact_click.
  };

  // A stored choice counts only if it is well formed and dated today or earlier, within the last 12 months.
  // A broken, future-dated or old record is no choice at all, so the visitor is asked again and nothing is sent.
  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!c || c.v !== VERSION || (c.choice !== 'granted' && c.choice !== 'denied')) return null;
      if (typeof c.t !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(c.t)) return null;
      var age = Date.now() - Date.parse(c.t + 'T00:00:00Z');
      if (!(age >= -864e5 && age <= MAX_AGE_DAYS * 864e5)) return null;   // NaN fails too
      if (c.choice === 'granted' && !writable()) return null;   // can't confirm a later "No thanks" would stick: no analytics
      return c.choice;
    } catch (e) { return null; }
  }
  // A grant counts only where this browser can still save a choice, so a "No thanks" can always replace it.
  var canWrite = null;
  function writable() {
    if (canWrite === null) {
      try { localStorage.setItem(KEY + '-check', '1'); localStorage.removeItem(KEY + '-check'); canWrite = true; } catch (e) { canWrite = false; }
    }
    return canWrite;
  }
  // A "No thanks" that couldn't be saved is still kept for this tab (session storage) and this page, so a stored
  // "Allow" can't quietly come back. If even that fails, the page stays off and says the choice wasn't saved.
  var pageDenied = false;
  function sessionDenied() { try { return sessionStorage.getItem(KEY) === 'denied'; } catch (e) { return false; } }
  // Saves the choice and reads it back. Returns true only if the browser really kept it.
  function write(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, choice: choice, t: new Date().toISOString().slice(0, 10) })); } catch (e) {}
    if (read() === choice) { try { sessionStorage.removeItem(KEY); } catch (e) {} return true; }
    if (choice === 'denied') {
      try { localStorage.removeItem(KEY); } catch (e) {}
      try { sessionStorage.setItem(KEY, 'denied'); } catch (e) {}
    }
    return false;
  }
  function state() {
    if (signal() || pageDenied || sessionDenied()) return 'denied';
    return read();
  }
  // Internal traffic: our own visits carry traffic_type=internal, which GA's "Internal Traffic" data filter drops.
  // Turn on in a browser with #ff-internal=on on any listed page (#ff-internal=off to stop). Nothing personal.
  try {
    var mi = /[#&]ff-internal=(on|off)\b/.exec(location.hash);
    if (mi) { if (mi[1] === 'on') localStorage.setItem(INTERNAL, '1'); else localStorage.removeItem(INTERNAL); history.replaceState(null, '', location.pathname + location.search); }
  } catch (e) {}
  function internal() { try { return localStorage.getItem(INTERNAL) === '1'; } catch (e) { return false; } }

  // ---------- Sending (only after consent, only on listed pages) ----------
  var started = false, errors = 0, demoSent = false, epoch = 0;   // epoch changes with every choice, here or in another tab
  function cleanLocation() {
    var q = new URLSearchParams(location.search), out = new URLSearchParams();
    for (var k in CAMPAIGN) { var v = q.get(k); if (v && CAMPAIGN[k].indexOf(v) >= 0) out.set(k, v); }
    var s = out.toString();
    return 'https://' + HOST + sentPath(path) + (s ? '?' + s : '');
  }
  function cleanReferrer() {
    try {
      var r = new URL(document.referrer);
      if (r.hostname === HOST) return 'https://' + HOST + (listed(r.pathname) ? sentPath(norm(r.pathname)) : '/');
      var h = r.hostname.replace(/^www\./, '');
      return REFERRERS.indexOf(h) >= 0 ? 'https://' + h + '/' : '';
    } catch (e) { return ''; }
  }
  function start() {
    if (!measured || state() !== 'granted') return;
    if (started) { window['ga-disable-' + ID] = false; return; }   // allowed again on the same page: resume, replay nothing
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
      page_location: cleanLocation(), page_referrer: cleanReferrer(), page_title: PAGES[path],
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
    // ga-disable stops every hit at once. No consent message is sent to Google on the way out.
    window['ga-disable-' + ID] = true;
    // Remove the GA cookies this site set (_ga, _ga_<id>) on this host and its parent domain.
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (/^_ga(_|$)/.test(n)) ['', '; domain=' + HOST, '; domain=.' + HOST].forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }
  function track(name, params) {
    if (!started || window['ga-disable-' + ID] || state() !== 'granted') return false;
    if (!Object.prototype.hasOwnProperty.call(EVENTS, name)) return false;
    if (name === 'waitlist_signup' && !SIGNUP_READY) return false;
    var spec = EVENTS[name], p = {};
    for (var k in params || {}) {
      if (!Object.prototype.hasOwnProperty.call(params, k)) continue;
      if (!Object.prototype.hasOwnProperty.call(spec, k)) return false;   // unknown parameter: drop the whole event
      var v = String(params[k]);
      if (spec[k].indexOf(v) < 0) return false;                          // unreviewed value: drop the whole event
      p[k] = v;
    }
    for (var r in spec) if (!(r in p)) return false;                   // a required parameter is missing
    window.gtag('event', name, p);
    return true;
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
    if (bar || !measured || signal()) return;
    css();
    bar = document.createElement('section');
    bar.className = 'ffa-bar'; bar.setAttribute('aria-label', 'Analytics choice');
    bar.innerHTML = '<p>May we use Google Analytics to understand how our public website is used? This is optional. It uses cookies and does not run on family archives. You can change your choice later. ' +
      '<a href="/privacy/#analytics">Privacy details</a></p>' +
      '<div class="ffa-btns"><button type="button" class="ffa-b ffa-yes">Allow analytics</button><button type="button" class="ffa-b ffa-no">No thanks</button></div>';
    bar.querySelector('.ffa-yes').addEventListener('click', function () { choose('granted'); });
    bar.querySelector('.ffa-no').addEventListener('click', function () { choose('denied'); });
    document.body.insertBefore(bar, document.body.firstChild);
    padB = document.body.style.paddingBottom; spB = document.documentElement.style.scrollPaddingBottom;
    room();
    if (window.ResizeObserver) { ro = new ResizeObserver(room); ro.observe(bar); } else window.addEventListener('resize', room);
  }
  var listeners = [], lastSaved = true;
  // Counsel's status wording (G4, 13 Dec) for a choice the browser couldn't keep.
  var NOT_SAVED = { denied: 'Analytics is off on this page. We couldn\u2019t save your choice. You can keep using the website.',
    granted: 'We couldn\u2019t save your choice. Analytics is off. You can keep using the website.' };
  function notify() { listeners.forEach(function (f) { try { f(state()); } catch (e) {} }); }
  function choose(choice) {
    var had = !!bar && bar.contains(document.activeElement);
    epoch++;
    lastSaved = write(choice);
    if (!lastSaved && choice === 'denied') pageDenied = true;
    if (state() === 'granted') start(); else stop();     // a failed Allow is not permission
    if (bar && !lastSaved) {
      // Say so in the bar itself, then let the visitor close it. The page works the same either way.
      bar.innerHTML = '<p role="status">' + NOT_SAVED[choice] + '</p><div class="ffa-btns"><button type="button" class="ffa-b ffa-no">Close</button></div>';
      bar.querySelector('button').addEventListener('click', function () { hideBar(); var m = document.querySelector('main') || document.body; if (!m.hasAttribute('tabindex')) m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); });
      if (had) bar.querySelector('button').focus();
      notify(); return;
    }
    hideBar();
    notify();
    if (had) { var m = document.querySelector('main') || document.body; if (!m.hasAttribute('tabindex')) m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); }
  }
  // A choice made in another tab applies here at once: "No thanks" there stops this page too.
  window.addEventListener('storage', function (e) {
    if (e.key !== KEY && e.key !== null) return;
    epoch++;
    if (state() !== 'granted') stop(); else if (measured) { hideBar(); start(); }
    notify();
  });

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

  // ---------- What gets measured (delegated clicks; keyboard activation of links and buttons is a click too) ----------
  // demo_start: once per page, on the first deliberate pick of something to explore. Never on landing, autoplay,
  // zoom, spin, filter or replay, and never which journey or object was picked. Globe map taps are not counted
  // (the journey list and "Surprise me" are the same choice, and the list is the keyboard route).
  function demoOf(t) {
    if (path === '/migrations/') return t.closest('#mlist button[data-id], #surprise') ? 'migration_globe' : '';
    if (PAGES[path] === 'Migration close-up') return t.closest('#jlist button[data-id], #surprise, #replay, .j-pn button') ? 'migration_closeup' : '';
    if (path === '/silly-gilly/') return t.closest('#stage [data-k]') ? 'silly_gilly' : '';   // public stage objects only; the Wheel is not counted
    return '';
  }
  function onClick(e) {
    if (!started || !e.target || !e.target.closest) return;
    if (!demoSent) { var d = demoOf(e.target); if (d) { demoSent = true; track('demo_start', { demo_id: d }); return; } }
    var a = e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (/^mailto:/i.test(href)) { if (!/^\/(privacy|faq)\//.test(path)) track('email_click'); return; }   // never on privacy or help pages
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.hostname !== HOST) { track('outbound_click', { link_domain: u.hostname.replace(/^www\./, '') }); return; }
    var inst = INSTITUTIONAL[norm(u.pathname)];
    if (inst) { track('institutional_interest', { action: inst }); return; }
    var key = a.getAttribute('data-btn') || (/#waitlist$/.test(href) ? 'waitlist-link' : '');
    if (key) track('cta_click', { cta_id: key });
  }
  function onError(e) {
    if (!started || errors >= 3) return;
    var t = e && e.target, cat = 'script';
    if (e && e.type === 'unhandledrejection') cat = 'promise';
    else if (t && t !== window && t.tagName) cat = 'resource_' + t.tagName.toLowerCase();   // img, script, link: never the URL
    if (EVENTS.site_error.error_category.indexOf(cat) < 0) return;
    errors++; track('site_error', { error_category: cat });
  }

  window.FFAnalytics = {
    track: track,
    state: state,            // 'granted' | 'denied' | null (not asked yet)
    refusedBySignal: signal,
    saved: function () { return lastSaved; },   // false right after a choice the browser couldn't keep
    epoch: function () { return epoch; },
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
    window.addEventListener('error', onError, true);
    window.addEventListener('unhandledrejection', onError);
    var s = state();
    if (s === 'granted') start(); else if (s === null) showBar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
