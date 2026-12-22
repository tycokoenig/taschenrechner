// Offline-Speicher: alle Dateien der App liegen danach auf dem iPhone
const VERSION = 'rechner-v10';
const FILES = ['./', 'index.html', 'style.css?v=10', 'desk.css?v=10', 'desk.js?v=10', 'app.js?v=10', 'casino.js?v=10', 'skins.js?v=10', 'sound.js?v=10', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Erst beim Server nachfragen (immer frisch, auch wenn der Browser eine Kopie hat), ohne Netz aus dem Speicher
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; })
    .catch(() => caches.match(req).then(r => r || caches.match(req, { ignoreSearch: true })).then(r => r || caches.match('index.html'))));
});