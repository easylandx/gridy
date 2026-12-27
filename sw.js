/* Gridy service worker: network first, cache as offline fallback */
const CACHE = 'aigrid-v34';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'favicon.ico', 'icon-maskable-192.png', 'favicon.png', 'icon-maskable-512.png', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Only remove old Gridy caches: other apps share this origin
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('aigrid-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const own = url.href.startsWith(self.registration.scope);
  const asset = /(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|gstatic\.com)$/.test(url.hostname) || url.pathname === '/s2/favicons';
  if (!own && !asset) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') {
        const copy = res.clone();
        e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}));
      }
      return res;
    }).catch(() => caches.match(req).then(hit =>
      hit || (req.mode === 'navigate' ? caches.match('./') : Response.error())))
  );
});
