/* The main site's header (tools/site_header.py writes the markup). Phone menu, Bigger text, Preferences, and
   "My account" in place of "Sign in" for someone signed in on this browser (no network call; /account/ checks). */
(function () {
  var root = document.documentElement, KEY = 'ff-bigger-text';
  root.classList.add('ffh-js');
  try { if (localStorage.getItem(KEY) === '1') root.classList.add('ff-big'); } catch (e) { /* storage off */ }
  /* Someone who came here from a family's site gets one button back to the exact place they left (Council 2-4, 31 Dec 2026).
     The family page's address stays in this tab only, and is never shown. Not on the example archive for now. */
  var FROM = 'ff-from', FAM = /^\/(georgeson-hiam|harris-ledford-archive)\//, from = '';
  (function () {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0], r = null;
    try { r = new URL(document.referrer); if (r.origin !== location.origin) r = null; } catch (e) { r = null; }
    try {
      from = sessionStorage.getItem(FROM) || '';
      if (!nav || nav.type === 'navigate') {
        if (r && FAM.test(r.pathname)) from = r.pathname + r.search;
        else if (!r && sessionStorage.getItem(FROM + '-go') !== location.pathname) from = '';   // typed in, or from another site: a fresh visit
      }
      if (r && r.pathname.indexOf('/account/') === 0 && !(localStorage.getItem('fff-signin') || sessionStorage.getItem('fff-signin'))) from = '';   // signed out
      if (!FAM.test(from)) from = '';
      sessionStorage.removeItem(FROM + '-go');
      if (from) sessionStorage.setItem(FROM, from); else sessionStorage.removeItem(FROM);
    } catch (e) { from = ''; }
    if (from) root.classList.add('ffh-has-from');
    // Sign in sends no referrer on, so a link followed there leaves the next page's name for it
    if (from) document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.origin !== location.origin) return;
      try { sessionStorage.setItem(FROM + '-go', a.pathname); } catch (x) { /* storage off */ }
    });
  })();
  function goBack() {
    // the family page as it was left (an open card, a question, a place on the map), however many pages ago
    var n = window.navigation;
    try {
      var at = n.currentEntry.index, l = n.entries();
      for (var i = at - 1; i >= 0; i--) if (l[i].url && FAM.test(new URL(l[i].url).pathname)) { n.traverseTo(l[i].key); return; }
    } catch (e) { /* older browser */ }
    if (document.referrer && history.length > 1 && !n) { try { if (FAM.test(new URL(document.referrer).pathname)) { history.back(); return; } } catch (e) { /* below */ } }
    location.href = from;
  }
  function setBig(on) {
    if (window.FFPrefs) window.FFPrefs.set({ big: on });
    else { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* storage off */ } root.classList.toggle('ff-big', on); window.dispatchEvent(new Event('resize')); }
  }
  document.addEventListener('DOMContentLoaded', function () {
    var h = document.getElementById('ffh'); if (!h) return;
    var own = document.getElementById('backLink');   // Add something and Join have their own way back
    if (from && (!own || location.pathname.indexOf('/create-account/') === 0)) {
      var bk = document.createElement('button'); bk.type = 'button'; bk.className = 'ffh-from';
      bk.innerHTML = '<span aria-hidden="true">\u2190\u00a0</span><span class="ffh-from-l">Back to the family site</span><span class="ffh-from-s" aria-hidden="true">Family site</span>';
      bk.setAttribute('aria-label', 'Back to the family site'); bk.addEventListener('click', goBack);
      h.insertBefore(bk, h.querySelector('.ffh-brand').nextSibling);
    } else root.classList.remove('ffh-has-from');
    var menu = h.querySelector('.ffh-menu'), big = h.querySelector('[data-ffh=big]'), prefs = h.querySelector('[data-ffh=prefs]'), sign = h.querySelector('.ffh-in');
    function open(on) { h.classList.toggle('ffh-open', on); menu.setAttribute('aria-expanded', String(on)); }
    if (menu) {
      menu.addEventListener('click', function () { open(menu.getAttribute('aria-expanded') !== 'true'); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && h.classList.contains('ffh-open')) { open(false); menu.focus(); } });
      document.addEventListener('click', function (e) { if (!h.contains(e.target)) open(false); });
      h.addEventListener('focusout', function (e) { if (e.relatedTarget && !h.contains(e.relatedTarget)) open(false); });
    }
    if (big) {
      var sync = function () { big.setAttribute('aria-pressed', String(root.classList.contains('ff-big'))); };
      big.addEventListener('click', function () { setBig(!root.classList.contains('ff-big')); sync(); });
      new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] }); sync();
    }
    if (prefs) prefs.addEventListener('click', function () { if (window.FFPrefs) { if (menu) { open(false); if (menu.offsetParent) menu.focus(); } window.FFPrefs.open(); } });
    var signed = false; try { signed = !!(localStorage.getItem('fff-signin') || sessionStorage.getItem('fff-signin')); } catch (e) { /* storage off */ }
    if (sign && signed) { sign.textContent = 'Account'; sign.setAttribute('aria-label', 'My account'); sign.href = '/account/?from=' + encodeURIComponent(location.pathname); }
  });
})();
