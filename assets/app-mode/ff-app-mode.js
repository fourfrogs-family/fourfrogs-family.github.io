/* Four Frogs Family: is this page being shown inside the installed phone app? (Council app stores review, 31 Dec 2026)

   THE SWITCH. Payments inside the apps have their own setting, separate from the website's. Turning payments
   on for the website never turns them on here: this line is changed on purpose, through QA and the founder's card. */
(function () {
  var PAYMENTS_IN_APPS = false;

  /* Inside the app: the Android app reports itself as installed (display mode standalone) and arrives from
     android-app://family.fourfrogs.app; the iPhone app carries Capacitor and "FourFrogsApp" in its browser name.
     Both start at /app/?source=…, remembered for this window only (sessionStorage), never on the phone for later.
     A website added to a phone's Home Screen also counts: it looks like the app, so it gets the app's rule.
     When the signals disagree, the answer is "in the app": the apps hide payments rather than show them. */
  function inApp() {
    var yes = false;
    try { if (sessionStorage.getItem('ff-in-app') === '1') yes = true; } catch (e) {}
    try { if (/[?&]source=(app|ios|android)\b/.test(location.search)) yes = true; } catch (e) {}
    try { if (/^android-app:\/\/family\.fourfrogs\.app/.test(document.referrer || '')) yes = true; } catch (e) {}
    try { if (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches)) yes = true; } catch (e) {}
    try { if (window.Capacitor || /FourFrogsApp/.test(navigator.userAgent) || navigator.standalone === true) yes = true; } catch (e) {}
    if (yes) { try { sessionStorage.setItem('ff-in-app', '1'); } catch (e) {} }
    return yes;
  }
  var app = inApp(), hide = app && !PAYMENTS_IN_APPS;
  window.FFApp = { inApp: app, paymentsInApps: PAYMENTS_IN_APPS, hideMoney: hide };
  if (!app) return;                       // a browser: nothing below runs, the website is unchanged

  var root = document.documentElement;
  root.classList.add('ff-in-app');
  if (!hide) return;
  root.classList.add('ff-app-no-money');

  /* Pages about prices, paying, gifts or the waitlist are not shown in the app. Opening one, by any route,
     shows the free preview note instead. The public homepage leads with the waitlist, so it opens the app's start. */
  var p = location.pathname.replace(/index\.html$/, '');
  var MONEY = /^\/(pricing|gift|family-and-friends|your-family)(\/|$)/;
  if (p === '/') { location.replace('/app/?choose'); return; }
  if (MONEY.test(p)) { location.replace('/app/free-preview/'); return; }

  /* Anything marked ff-money is not shown, and anything marked ff-app-only is shown only here: the rule is in
     ff-app-mode.css, a file and not a style written from here, because some pages only allow style files. */
})();
