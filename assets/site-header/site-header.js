/* The main site's header (tools/site_header.py writes the markup). Phone menu, Bigger text, Preferences, and
   "My account" in place of "Sign in" for someone signed in on this browser (no network call; /account/ checks). */
(function () {
  var root = document.documentElement, KEY = 'ff-bigger-text';
  root.classList.add('ffh-js');
  try { if (localStorage.getItem(KEY) === '1') root.classList.add('ff-big'); } catch (e) { /* storage off */ }
  function setBig(on) {
    if (window.FFPrefs) window.FFPrefs.set({ big: on });
    else { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* storage off */ } root.classList.toggle('ff-big', on); window.dispatchEvent(new Event('resize')); }
  }
  document.addEventListener('DOMContentLoaded', function () {
    var h = document.getElementById('ffh'); if (!h) return;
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
