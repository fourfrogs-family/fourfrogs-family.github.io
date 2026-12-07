/* Four Frogs site buttons: wording and links come from the "Site buttons" sheet.
   The page's own buttons stay if the sheet can't be reached. */
(function () {
  var s = document.currentScript, ep = s && s.getAttribute('data-endpoint');
  if (!ep || !window.fetch) return;
  var els = document.querySelectorAll('[data-btn]');
  var ok = function (u) { return /^https:\/\/[^\s<>"]+$/.test(u) || /^\/(?!\/)[^\s<>"]*$/.test(u) || /^mailto:ribbit@fourfrogs\.family(\?[^\s<>"]*)?$/.test(u); };
  fetch(ep).then(function (r) { return r.json(); }).then(function (d) {
    if (!d || !d.buttons) return;
    window.FFButtons = d.buttons;
    for (var i = 0; i < els.length; i++) {
      var a = els[i], b = d.buttons[a.getAttribute('data-btn')];
      if (!b) continue;
      if (b.on === false) { a.style.display = 'none'; continue; }
      if (b.t) a.textContent = b.t;
      if (b.u && ok(b.u)) a.setAttribute('href', b.u);
    }
  }).catch(function () {});
})();
