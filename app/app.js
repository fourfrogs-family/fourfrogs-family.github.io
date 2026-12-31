/* Four Frogs Family app launcher (Android first, 21 Dec 2026).
   The installed app always starts here (manifest start_url). It opens the family this phone opened last,
   or asks for the family's link or codeword. Only the family's address is kept on the phone (localStorage
   "ff-app-family"); nothing private. No family is named here unless this phone has already opened it (31 Dec 2026).
   /app/?choose shows the choices again. The service worker gives an offline page; it never stores family content. */
(function () {
  var KEY = 'ff-app-family', EXAMPLE = '/mustermann-vandersample/';
  function ok(p) { return /^\/[a-z0-9][a-z0-9-]*\/$/.test(p || ''); }
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(p) { try { localStorage.setItem(KEY, p); } catch (e) {} }
  function nameOf(p) {   // from the address itself, so this file lists nobody
    return p.replace(/\//g, '').replace(/-archive$/, '').split('-').map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join('\u2013') + ' family';
  }
  function opened(saved) {   // archives this phone has opened: the last one, and any that kept a view here
    var seen = [];
    function add(p) { if (ok(p) && p !== EXAMPLE && seen.indexOf(p) < 0) seen.push(p); }
    add(saved);
    try { [localStorage, sessionStorage].forEach(function (s) { Object.keys(s).forEach(function (k) {
      var m = k.match(/^ff-(?:entry|share|explore|family-lines):(\/[a-z0-9-]+\/)$/); if (m) add(m[1]); }); }); } catch (e) {}
    return seen;
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
  }

  var saved = get();
  if (!/[?&]choose\b/.test(location.search) && ok(saved)) {
    location.replace(saved);   // replace: Android Back from the family never lands on this page
    return;
  }
  document.addEventListener('DOMContentLoaded', function () {
    var list = document.getElementById('fams'), mine = opened(saved);
    mine.forEach(function (p) {
      var li = document.createElement('li'), a = document.createElement('a');
      a.className = 'btn fam'; a.href = p; a.textContent = nameOf(p);
      if (p === saved) a.setAttribute('aria-current', 'true');
      a.addEventListener('click', function (ev) { ev.preventDefault(); set(p); location.replace(p); });
      li.appendChild(a); list.appendChild(li);
    });
    list.hidden = !mine.length;
    document.getElementById('opening').hidden = true;
    document.getElementById('choose').hidden = false;
    document.getElementById('chooseH').focus();
  });
})();
