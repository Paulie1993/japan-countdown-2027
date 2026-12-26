// Japan Countdown 2027 – PWA 3.0
const PREFIX = 'japan-countdown-2027-pwa-';
const CACHE = PREFIX + 'v3.0.0';
const root = new URL(self.registration.scope);
const local = file => new URL(file, root).href;
const offline = local('offline.html');
const assets = [
  offline,
  local('manifest.json'),
  local('icon-192.png'),
  local('icon-512.png')
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(assets.map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(PREFIX) && name !== CACHE)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Never intercept or store Supabase requests or other third-party requests.
  if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;

  if (request.mode === 'navigate') {
    // Always use the current online application; no private data is cached.
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch {
        const cache = await caches.open(CACHE);
        return (await cache.match(offline)) ||
          new Response('Ni internetne povezave.', {
            status: 503,
            headers: {'Content-Type': 'text/plain; charset=utf-8'}
          });
      }
    })());
    return;
  }

  if (assets.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(request)) || fetch(request);
    })());
  }
});
