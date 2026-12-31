/* Four Frogs Family service worker (app, 21 Dec 2026).
   One job: when a page can't load because the phone is offline, show /offline.html.
   It caches only that page and the icon. It never caches family pages, pictures, records or sign-in data. */
var CACHE = 'ff-offline-v1';
var KEEP = ['/offline.html', '/favicon.svg'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(KEEP); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    // only our own older offline caches: other pages on fourfrogs.family may keep caches of their own
    return Promise.all(ks.filter(function (k) { return k.indexOf('ff-offline-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () {
    // navigation preload: pages load as fast as without a service worker
    return self.registration.navigationPreload ? self.registration.navigationPreload.enable() : null;
  }).then(function () { return self.clients.claim(); }));
});
/* Share from Photos (31 Dec 2026). When someone shares pictures to the app from their phone, the phone posts them to
   /add/shared. They are held here only until the Add something page picks them up, which deletes them. Anything
   not picked up within a day is deleted. They are never sent anywhere from here. */
var SHARED = 'ff-shared-v1', DAY = 24 * 60 * 60 * 1000;
function sweepShared() {
  return caches.open(SHARED).then(function (c) { return c.keys().then(function (ks) {
    return Promise.all(ks.map(function (k) { var t = +(new URL(k.url).searchParams.get('t') || 0); return Date.now() - t > DAY ? c.delete(k) : null; })); }); });
}
function takeShare(req) {
  return req.formData().then(function (fd) {
    var files = fd.getAll('photos').filter(function (f) { return f && typeof f !== 'string' && f.size; }).slice(0, 50), now = Date.now();
    return sweepShared().then(function () { return caches.open(SHARED); }).then(function (c) {
      return Promise.all(files.map(function (f, i) {
        var h = { 'Content-Type': f.type || 'application/octet-stream', 'X-Name': encodeURIComponent(f.name || 'photo.jpg') };
        return c.put('/add/shared-item/' + now + '-' + i + '?t=' + now, new Response(f, { headers: h }));
      }));
    });
  }).catch(function () {}).then(function () { return Response.redirect('/add/?shared=1', 303); });
}
self.addEventListener('fetch', function (e) {
  if (e.request.method === 'POST' && new URL(e.request.url).pathname === '/add/shared') { e.respondWith(takeShare(e.request)); return; }
  if (e.request.mode !== 'navigate') return;   // everything else goes to the network as usual
  e.respondWith(Promise.resolve(e.preloadResponse).then(function (r) { return r || fetch(e.request); }).catch(function () {
    return caches.match('/offline.html', { cacheName: CACHE });
  }));
});
