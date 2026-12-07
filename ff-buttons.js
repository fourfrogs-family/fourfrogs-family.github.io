/* Four Frogs site buttons: wording and links come from the "Site buttons" sheet.
   The page's own buttons stay if the sheet can't be reached.
   Safeguards (prelaunch QC, 7 Dec 2026):
   - Waitlist buttons (keys ending "-waitlist" that point at the form) can't be hidden or sent elsewhere by the sheet.
   - Links may only go to a page on this site, the company email, or the founder's LinkedIn profile.
   - An element marked hidden in the page (an optional feature slot) shows only when its sheet row is on and has a valid link. */
(function () {
  var s = document.currentScript, ep = s && s.getAttribute('data-endpoint');
  if (!ep || !window.fetch) return;
  var els = document.querySelectorAll('[data-btn]');
  var ok = function (u) {
    return /^\/(?!\/)[^\s<>"]*$/.test(u) || /^https:\/\/fourfrogs\.family\/[^\s<>"]*$/.test(u) ||
      /^mailto:ribbit@fourfrogs\.family(\?[^\s<>"]*)?$/.test(u) || u === 'https://www.linkedin.com/in/mrshalleyg';
  };
  var locked = function (a) { return /-waitlist$/.test(a.getAttribute('data-btn')) && /#waitlist$/.test(a.getAttribute('href') || ''); };
  fetch(ep).then(function (r) { return r.json(); }).then(function (d) {
    if (!d || !d.buttons) return;
    window.FFButtons = d.buttons;
    for (var i = 0; i < els.length; i++) {
      var a = els[i], b = d.buttons[a.getAttribute('data-btn')];
      if (!b || locked(a)) continue;
      var slot = a.closest('[hidden]');
      if (slot) {
        if (b.on === true && b.t && b.u && ok(b.u)) { a.textContent = b.t; a.setAttribute('href', b.u); slot.hidden = false; }
        continue;
      }
      if (b.on === false) { a.style.display = 'none'; continue; }
      if (b.t) a.textContent = b.t;
      if (b.u && ok(b.u)) a.setAttribute('href', b.u);
    }
  }).catch(function () {});
})();
