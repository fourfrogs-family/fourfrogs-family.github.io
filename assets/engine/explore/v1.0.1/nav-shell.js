/* One navigation for every archive page: "Family Home" (Council navigation review; Halley picked A, 14 Dec 2026).
   - The logo and the family's name go Home. Home, Family Wheel, Map, Finds and More, in words. Account always top right.
   - Under it, one quiet line: "You're exploring: Everyone in the family · Change" (explore.js owns the choice).
   - Phone (760 px and narrower): Home, Wheel, Map, Finds and More are five fixed tabs at the bottom; no branch buttons.
   Each page's old header stays in the page, out of sight, because its scripts still write to it (and its branch
   buttons are how explore.js tells the page what to show). Account and Bigger text are moved in, not copied, so
   they keep their own behaviour. The section the page belongs to is read from the old header's current tab.
   Load with defer, after explore.js:  <script src="/assets/engine/explore/v1.0.1/nav-shell.js" defer></script>
   The archive's own title comes from window.FF_SHELL_SITE = { title: '...' }. */
(function () {
  'use strict';
  var path = location.pathname, base = path.slice(0, path.lastIndexOf('/') + 1), page = path.slice(base.length) || 'index.html';
  var view = new URLSearchParams(location.search).get('view') || '';
  var SITE = window.FF_SHELL_SITE || {};
  function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  var ICON = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    finds: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="m21 17-5-5-8 7"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'
  };
  function ic(k) { return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + '</svg>'; }
  var MAIN = [
    { k: 'home', t: 'Home', s: 'Home', href: 'index.html' },
    { k: 'wheel', t: 'Family Wheel', s: 'Wheel', href: 'wheel.html' },
    { k: 'map', t: 'Map', s: 'Map', href: 'storymap.html' },
    { k: 'finds', t: 'Finds', s: 'Finds', href: 'discoveries.html' }
  ];
  var MORE = [
    { k: 'timeline', t: 'Timeline', d: 'Every event in order', href: 'storymap.html?view=timeline' },
    { k: 'calendar', t: 'Family Calendar', d: 'Birthdays and anniversaries by day', href: 'calendar.html' },
    { k: 'mysteries', t: 'Family Mysteries', d: 'Questions the family can help answer', href: 'mysteries.html' },
    { k: 'add-date', t: 'Add a date', d: 'Tell us about a birthday or anniversary', href: 'add-date.html' }
  ];
  // which section this page belongs to: its own name first, then the old header's current tab
  function section() {
    if (page === 'index.html') return 'home';
    if (page === 'storymap.html') return view === 'timeline' ? 'timeline' : 'map';
    var byPage = { 'wheel.html': 'wheel', 'discoveries.html': 'finds', 'calendar.html': 'calendar', 'mysteries.html': 'mysteries', 'add-date.html': 'add-date' };
    if (byPage[page]) return byPage[page];
    var cur = document.querySelector('nav.site-nav .is-current, nav.site-nav [aria-current="page"]');
    var t = cur ? (cur.textContent || '').toLowerCase() : '';
    if (/tree|wheel/.test(t)) return 'wheel';
    if (/map/.test(t)) return 'map';
    if (/timeline/.test(t)) return 'timeline';
    if (/calendar/.test(t)) return 'calendar';
    if (/finds|discover/.test(t)) return 'finds';
    return '';
  }
  // links into the Wheel carry the person being explored, so the Wheel opens on them
  function href(h) { var p = window.FFExplore && FFExplore.person(); return p && h === 'wheel.html' ? h + '?person=' + encodeURIComponent(p) : h; }

  var CSS = ''
    + 'header:has(nav.site-nav):not(#ffs *),.sitebar:not(#ffs *),.fam-phone:not(#ffs *),.ff-sticky-head:has(nav.site-nav){display:none!important}'
    + '#ffs .ff-textsize,#ffs .ff-acct-w,#ffs .ff-acct{position:relative!important;left:auto!important;right:auto!important;top:auto!important;margin:0!important;transform:none!important;order:0!important}'
    + '#ffs .ff-textsize{width:auto!important;min-width:44px;height:44px!important}'
    + '#ffs .ffx-done{color:#fff!important}'
    + '.ffs{--ink:#2a1a2c;--hair:#e4dccf;--paper:#fbf8f2;font:400 15px/1.35 Inter,system-ui,sans-serif;color:var(--ink);background:var(--paper);border-bottom:1px solid var(--hair);position:relative;z-index:1100;flex:none}'
    + '.ffs a,.ffs button{color:inherit}.ffs :focus-visible{outline:3px solid var(--ink);outline-offset:2px}'
    + '.ffs-row{display:flex;align-items:center;gap:12px;padding:6px 20px;min-height:56px;box-sizing:border-box}'
    + '.ffs-brand{display:inline-flex;align-items:center;gap:10px;min-height:44px;text-decoration:none;color:var(--ink);min-width:0;flex:0 1 auto;overflow:hidden}'
    + '.ffs-brand img{width:36px;height:36px;flex:none}.ffs-brand .n{display:flex;flex-direction:column;min-width:0}'
    + '.ffs-brand b{font:700 17px/1.15 "Playfair Display",Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ffs-brand small{font:500 13px/1.2 Inter,system-ui,sans-serif;color:#5c5262;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.ffs-nav{display:flex;align-items:center;gap:2px;margin-left:auto;flex:none}'
    + '@media (max-width:1180px){#ffs .ff-textsize{padding:0 10px!important;font-size:0!important;gap:0!important}#ffs .ff-textsize .aa{font-size:16px!important}.ffs-nav a,.ffs-nav button.ffs-more-b{padding:0 10px}}'
    + '.ffs-nav a,.ffs-nav button.ffs-more-b{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:999px;text-decoration:none;font:600 15px Inter,system-ui,sans-serif;border:0;background:none;cursor:pointer;white-space:nowrap}'
    + '.ffs-nav a:hover,.ffs-nav button:hover{background:#f1ebe0}.ffs-nav [aria-current="page"],.ffs-nav button.ffs-more-b[aria-current="page"]{background:var(--ink);color:#fff!important}'
    + '.ffs-end{display:flex;align-items:center;gap:6px;flex:none}.ffs .ff-acct-w{position:relative}'
    + '.ffs-ctx{display:flex;align-items:center;gap:12px;padding:4px 20px 6px;min-height:48px;box-sizing:border-box;border-top:1px solid #efe8dc}'
    + '.ffs-more{position:relative}.ffs-mpan{position:absolute;right:0;top:calc(100% + 4px);z-index:1300;width:300px;background:#fff;border:1px solid #d8cfc0;border-radius:14px;box-shadow:0 12px 32px rgba(42,26,44,.2);padding:8px;list-style:none;margin:0}'
    + '.ffs-mpan[hidden]{display:none}.ffs-mpan a{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;text-align:left;min-height:52px;padding:4px 12px;border-radius:10px;text-decoration:none;font-weight:600}'
    + '.ffs-mpan a span{font-weight:400;font-size:14px;color:#5c5262}.ffs-mpan a:hover{background:#f6f1e8}.ffs-mpan a[aria-current="page"]{background:#f3ede3}'
    + '.ffs-tabs{display:none}'
    + '@media (max-width:899px){'
    + ' .ffs-nav{display:none}.ffs-row{padding:4px 12px}.ffs-ctx{padding:2px 12px 4px}'
    + ' .ffs-brand small{display:none}.ffs-brand b{overflow:hidden;text-overflow:ellipsis}.ffs-brand{flex:1 1 auto}'
    + ' #ffs .ff-textsize{padding:0 10px!important;font-size:0!important;gap:0!important}#ffs .ff-textsize .aa{font-size:16px!important}'
    + ' #ffs .ffx{flex-wrap:wrap;row-gap:0}#ffs .ffx-eyebrow{display:none}#ffs .ffx-now{flex:0 1 auto;min-width:0;max-width:100%}#ffs .ffx-now .t{min-width:0}#ffs .ffx-now::before{content:"Exploring:";font-weight:500;color:#5c5262;margin-right:2px}'
    + ' #ffs .ffx-tmp{order:9;flex:1 0 100%;font-size:14px;padding-bottom:4px}#ffs .ffx-back{white-space:nowrap;margin-left:auto}'
    + ' .ffs-tabs{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;left:0;right:0;bottom:0;z-index:1250;background:#fff;border-top:1px solid #d8cfc0;padding:0 0 env(safe-area-inset-bottom)}'
    + ' .ffs-tabs a,.ffs-tabs button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:60px;border:0;background:none;text-decoration:none;font:600 13px Inter,system-ui,sans-serif;color:var(--ink);cursor:pointer}'
    + ' .ffs-tabs [aria-current="page"]{background:#f3ede3;box-shadow:inset 0 3px 0 var(--ink)}'
    + ' html.ffs-has-tabs body{padding-bottom:var(--ffs-tabh,64px)!important}html.ffs-has-tabs{--ffx-bottom:var(--ffs-tabh,64px)}'
    + ' .ffs-tabs .ffs-mpan{position:fixed;left:8px;right:8px;bottom:calc(var(--ffs-tabh,64px) + 8px);top:auto;width:auto}'
    + '}'
    + '@media print{.ffs-tabs,.ffs-ctx{display:none!important}}'
    // v1.0.1: the old phone branch row (.fam-phone) is hidden like the pills; an archive with no icon link uses /favicon.svg.
    // Also: while a page's own dialog is open (picture viewer, trading card, lightbox, share box), the header
    // drops under it and the phone tabs step aside, so the dialog's Back/Close and tools can be touched.
    + 'html.ffs-modal #ffs{z-index:auto!important}html.ffs-modal .ffs-tabs{display:none!important}html.ffs-modal.ffs-has-tabs body{padding-bottom:0!important}';

  function build() {
    if (document.getElementById('ffs')) return;
    var here = section();
    var hereMore = MORE.filter(function (m) { return m.k === here; })[0] || null;
    var FAMILY = (window.FFExplore ? FFExplore.order() : []).join(' · ');
    var st = document.createElement('style'); st.id = 'ffs-css'; st.textContent = CSS; document.head.appendChild(st);
    var icon = (document.querySelector('link[rel="icon"][type="image/svg+xml"]') || {}).href || '/favicon.svg'; // an archive without its own icon link uses the Four Frogs icon
    var cur = function (k) { return k === here ? ' aria-current="page"' : ''; };
    function morePanel(id) {
      return '<ul class="ffs-mpan" id="' + id + '" hidden>' + MORE.map(function (m) { return '<li><a href="' + esc(m.href) + '"' + cur(m.k) + '>' + esc(m.t) + '<span>' + esc(m.d) + '</span></a></li>'; }).join('') + '</ul>';
    }
    var h = '<div class="ffs-row"><a class="ffs-brand" href="index.html" aria-label="' + esc((SITE.title || 'Family archive') + ', Home') + '"' + cur('home') + '><img src="' + esc(icon) + '" alt=""><span class="n"><b>' + esc(SITE.title || 'Family Archive') + '</b><small>' + esc(FAMILY) + '</small></span></a>'
      + '<nav class="ffs-nav" aria-label="Main">' + MAIN.map(function (m) { return '<a href="' + esc(href(m.href)) + '"' + cur(m.k) + '>' + esc(m.t) + '</a>'; }).join('')
      + '<span class="ffs-more"><button type="button" class="ffs-more-b" aria-expanded="false" aria-controls="ffs-mpan"' + (hereMore ? ' aria-current="page"' : '') + '>' + (hereMore ? esc(hereMore.t) : 'More') + ' <span aria-hidden="true">&#9662;</span></button>' + morePanel('ffs-mpan') + '</span></nav>'
      + '<div class="ffs-end"></div></div><div class="ffs-ctx"></div>'
      + '<nav class="ffs-tabs" aria-label="Main">' + MAIN.map(function (m) { return '<a href="' + esc(href(m.href)) + '"' + cur(m.k) + '>' + ic(m.k) + esc(m.s) + '</a>'; }).join('')
      + '<span class="ffs-more" style="display:contents"><button type="button" class="ffs-more-b" aria-expanded="false" aria-controls="ffs-mpan2"' + (hereMore ? ' aria-current="page"' : '') + '>' + ic('more') + 'More</button>' + morePanel('ffs-mpan2') + '</span></nav>';
    var el = document.createElement('div'); el.id = 'ffs'; el.className = 'ffs'; el.innerHTML = h;
    document.body.insertBefore(el, document.body.firstChild);
    document.documentElement.classList.add('ffs-has-tabs');
    // Page padding follows the tab bar's real height (Bigger text makes it taller), so nothing sits under it.
    var tabs = el.querySelector('.ffs-tabs');
    function tabH() { var hh = tabs.offsetHeight; if (hh) document.documentElement.style.setProperty('--ffs-tabh', Math.ceil(hh) + 'px'); else document.documentElement.style.removeProperty('--ffs-tabh'); }
    tabH(); if (window.ResizeObserver) new ResizeObserver(tabH).observe(tabs); addEventListener('resize', tabH);
    if (window.FFExplore) FFExplore.control(el.querySelector('.ffs-ctx'));
    var modalT = 0;
    function modalCheck() {
      modalT = 0;
      var on = [].some.call(document.querySelectorAll('[aria-modal="true"]'), function (d) {
        if (el.contains(d) || d.hidden || !d.getClientRects().length) return false;
        var cs = getComputedStyle(d); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0;
      });
      document.documentElement.classList.toggle('ffs-modal', on);
    }
    function modalSoon() { if (!modalT) modalT = setTimeout(modalCheck, 30); }
    ['click', 'keyup', 'popstate', 'hashchange'].forEach(function (t) { addEventListener(t, modalSoon, true); });
    if (window.MutationObserver) new MutationObserver(modalSoon).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'open', 'class', 'style', 'aria-modal'] });
    modalCheck();
    var end = el.querySelector('.ffs-end');
    function move() {
      var tx = document.querySelector('body > :not(#ffs) .ff-textsize'), ac = document.querySelector('body > :not(#ffs) .ff-acct-w');
      if (tx) end.appendChild(tx); if (ac) end.appendChild(ac);
      return !!ac;
    }
    if (!move()) { var n = 0, iv = setInterval(function () { if (move() || ++n > 40) clearInterval(iv); }, 100); }
    function closeAll(back) {
      el.querySelectorAll('.ffs-mpan').forEach(function (p) { if (!p.hidden && back) { var b = el.querySelector('[aria-controls="' + p.id + '"]'); if (b) b.focus(); } p.hidden = true; });
      el.querySelectorAll('.ffs-more-b').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    }
    el.addEventListener('click', function (ev) {
      var mb = ev.target.closest('.ffs-more-b'); if (!mb) return;
      var p = document.getElementById(mb.getAttribute('aria-controls')), o = p.hidden; closeAll(); p.hidden = !o; mb.setAttribute('aria-expanded', String(o));
      if (o) { var a = p.querySelector('a'); if (a) a.focus(); }
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closeAll(true); });
    document.addEventListener('pointerdown', function (ev) { if (!ev.target.closest('.ffs-more')) closeAll(false); }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
