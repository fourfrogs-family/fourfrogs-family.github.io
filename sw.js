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
self.addEventListener('fetch', function (e) {
  if (e.request.mode !== 'navigate') return;   // everything else goes to the network as usual
  e.respondWith(Promise.resolve(e.preloadResponse).then(function (r) { return r || fetch(e.request); }).catch(function () {
    return caches.match('/offline.html', { cacheName: CACHE });
  }));
});
