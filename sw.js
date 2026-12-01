/* Sijna Web service worker: every file is cached at install, the app then works fully offline. Nothing is sent anywhere. */
'use strict';
var CACHE = 'sijna-web-1.1.0';
var ASSETS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'keygen.html', 'js/keygen.js', 'js/lockcore.js', 'js/lock.js', 'js/core.js', 'js/core2.js', 'js/print.js', 'js/ui.js', 'js/app.js',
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
      if (req.mode === 'navigate') return c.match('index.html').then(function (idx) { return idx || fetch(req); });
      return fetch(req).then(function (res) { if (res && res.ok && res.type === 'basic') c.put(req, res.clone()); return res; });
    });
  }).catch(function () { return fetch(req); }));
});
