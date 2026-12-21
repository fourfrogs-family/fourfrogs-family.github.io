/* Four Frogs Family app launcher (Android first, 21 Dec 2026).
   The installed app always starts here (manifest start_url). It opens the family this phone picked last time,
   or asks once. Only the family's address is kept on the phone (localStorage "ff-app-family"); nothing private.
   /app/?choose shows the list again. The service worker gives an offline page; it never stores family content. */
(function () {
  var KEY = 'ff-app-family';
  var FAMILIES = [
    { path: '/georgeson-hiam/', name: 'Georgeson–Hiam family' },
    { path: '/harris-ledford-archive/', name: 'Harris–Ledford family' },
    { path: '/mustermann-vandersample/', name: 'Example family (Mustermann–Vandersample)' }
  ];
  function known(p) { for (var i = 0; i < FAMILIES.length; i++) if (FAMILIES[i].path === p) return true; return false; }
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(p) { try { localStorage.setItem(KEY, p); } catch (e) {} }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
  }

  var q = location.search;
  var saved = get();
  if (!/[?&]choose\b/.test(q) && saved && known(saved)) {
    location.replace(saved);   // replace: Android Back from the family never lands on this page
    return;
  }
  document.addEventListener('DOMContentLoaded', function () {
    var list = document.getElementById('fams');
    FAMILIES.forEach(function (f) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.className = 'btn fam'; a.href = f.path; a.textContent = f.name;
      if (f.path === saved) a.setAttribute('aria-current', 'true');
      a.addEventListener('click', function (ev) { ev.preventDefault(); set(f.path); location.replace(f.path); });
      li.appendChild(a); list.appendChild(li);
    });
    document.getElementById('opening').hidden = true;
    document.getElementById('choose').hidden = false;
    document.getElementById('chooseH').focus();
  });
})();
