// Offline support. The app shell is fetched fresh when online (so updates
// arrive on the next launch) and served from cache when offline. Requests to
// other sites (the Claude API, YouTube) are never touched.
const CACHE = 'apex-os-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest', './icons/apple-touch-icon.png'])));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('.shortcut')) return; // iPhone shortcut downloads: always fresh, never kept as the app page

  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cached = await caches.match('./');
        const fresh = fetch(req).then(async (res) => {
          // Only a good page may replace the saved app; an error page never does.
          if (res.ok) {
            const copy = res.clone();
            await caches.open(CACHE).then((c) => c.put('./', copy));
          }
          return res;
        });
        event.waitUntil(fresh.catch(() => {}));
        if (!cached) return fresh;
        // Weak signal: open the saved app after 4 seconds instead of waiting.
        const slow = new Promise((r) => setTimeout(() => r(null), 4000));
        const res = await Promise.race([fresh.catch(() => null), slow]);
        return res && res.ok ? res : cached;
      })(),
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
