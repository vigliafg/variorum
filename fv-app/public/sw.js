// Service worker: keeps the JSON pack on the device so the app works offline.
// Network first, cache as fallback: a rebuilt data pack must never be
// hidden by an old copy on the device.
const CACHE = 'fv-data-v3';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  ),
);

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (res.ok) await cache.put(request, res.clone());
    return res;
  } catch (error) {
    const hit = await cache.match(request);
    if (hit) return hit;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const shell =
    event.request.mode === 'navigate' || /\.(m?js|tsx?|jsx|css|svg|webmanifest)$/.test(url.pathname);
  if (!shell && !url.pathname.includes('/data/')) return;
  event.respondWith(networkFirst(event.request));
});

async function post(message) {
  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  for (const client of clients) client.postMessage(message);
}

async function download(urls) {
  const cache = await caches.open(CACHE);
  let done = 0;
  let failed = 0;
  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (res.ok) await cache.put(url, res.clone());
      else failed++;
    } catch {
      failed++;
    }
    done++;
    await post({ type: 'fv-pack-progress', done, total: urls.length });
  }
  await post({ type: 'fv-pack-done', failed, total: urls.length });
}

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'fv-pack') event.waitUntil(download(data.urls || []));
});
