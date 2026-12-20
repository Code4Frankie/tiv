// Tiv People service worker: lets the app open fast and still show its screens when the signal is weak.
// It never stores answers from the API (chat, accounts, posts), so nothing private or out of date is kept.
// Change VERSION when you want every phone to drop its old stored files.
const VERSION = 'v10';
const SHELL = `tiv-shell-${VERSION}`;
const RUNTIME = `tiv-runtime-${VERSION}`;
const PRECACHE = ['/', '/offline.html', '/manifest.webmanifest', '/logo-icon.png', '/icon-192.png', '/fonts/dejavu-sans-400.woff', '/fonts/dejavu-sans-700.woff'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== RUNTIME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          // the API and the map are on other addresses: leave them alone
  if (url.pathname.startsWith('/api/')) return;

  // Pages: always try the network first so people get the newest version. Offline, show the stored app.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(SHELL).then((c) => c.put('/', copy)); }
          return res;
        })
        .catch(() => caches.match('/').then((r) => r || caches.match('/offline.html')))
    );
    return;
  }

  // Build files, pictures and fonts: use the stored copy, fetch once if missing.
  if (/\/assets\/|\/img\/|\/fonts\/|\.(png|jpe?g|webp|svg|woff2?|ico|css|js)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(RUNTIME).then((c) => c.put(req, copy)); }
        return res;
      }))
    );
  }
});
