/* Sijna Web service worker: every file is cached at install, the app then works fully offline. Nothing is sent anywhere. */
'use strict';
var CACHE = 'sijna-web-1.2.0';
var ASSETS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/lockcore.js', 'js/lock.js', 'js/core.js', 'js/core2.js', 'js/print.js', 'js/ui.js', 'js/app.js',
  'lib/fflate.min.js', 'lib/sql-wasm.js', 'lib/sql-wasm-binary.js', 'lib/sql-asm.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/logo.jpg'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('sijna-web-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      // 1.2.0: a page that is not part of the app (not cached) is asked from the server first; only when the device is
      // offline (or the server cannot be reached) the app itself is shown instead
      if (req.mode === 'navigate') return fetch(req).catch(function () { return c.match('index.html').then(function (idx) { if (idx) return idx; throw new Error('offline'); }); });
      return fetch(req).then(function (res) { if (res && res.ok && res.type === 'basic') c.put(req, res.clone()); return res; });
    });
  }).catch(function () { return fetch(req); }));
});
