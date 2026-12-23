// Bump VERSION whenever any app file changes so phones pick up the update.
var VERSION='v107';
var CACHE = 'stats-tracker-' + VERSION;
var FILES = ['./', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest', 'privacy.html',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, {cache: 'reload'}); })); })
    // v19 had a broken app.js (blank screen), so phones stuck on it take this version straight away.
    .then(function () { return caches.has('stats-tracker-v19'); }).then(function (bad) { if (bad) self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('stats-tracker-') === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// The page asks for this when the user taps "Update now".
self.addEventListener('message', function (e) {
  if (e.data === 'skip') self.skipWaiting();
});

// Cache first: the app opens instantly and works with no signal.
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== self.location.origin) return; // sync traffic goes straight to the network
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(function (hit) {
    return hit || fetch(e.request);
  }));
});
