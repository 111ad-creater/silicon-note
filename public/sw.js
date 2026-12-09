const CACHE_NAME = 'silicon-note-pwa-v4';
const CORE_ASSETS = ['/', '/index.html', '/manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Network-Only for all dynamic JSON & upstream data sources (never read or write SW cache)
  const isDynamicDataRequest =
    url.pathname.startsWith('/api/') ||
    url.hostname.endsWith('.workers.dev') ||
    request.url.includes('.json') ||
    url.pathname.includes('/data/') ||
    url.hostname.includes('cdn.jsdelivr.net') ||
    url.hostname.includes('fastly.jsdelivr.net') ||
    url.hostname.includes('gcore.jsdelivr.net') ||
    url.hostname.includes('api.github.com') ||
    url.hostname.includes('raw.githubusercontent.com');

  if (isDynamicDataRequest) {
    event.respondWith(fetch(request));
    return;
  }

  // Static app shell & bundles: network-first with offline cache fallback
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res && res.status === 200 && url.origin === self.location.origin) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return res;
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match('/index.html')))
  );
});
