/* Service worker — Komposter Pintar KKN
 * Strategi:
 *  - Cangkang aplikasi (/ -> index.html) : network-first, cadangan cache (SPA bisa dibuka offline)
 *  - /assets/* (nama berhash)             : cache-first (tidak pernah berubah)
 *  - /data/*, /images/*, /icons/*, font   : stale-while-revalidate
 *  - /api/* dan metode non-GET            : langsung ke jaringan (data sensor selalu segar)
 * Naikkan VERSION bila ingin memaksa pembersihan cache lama.
 */
const VERSION = 'v1';
const SHELL = `kp-shell-${VERSION}`;
const ASSETS = `kp-assets-${VERSION}`;
const RUNTIME = `kp-runtime-${VERSION}`;
const KEEP = [SHELL, ASSETS, RUNTIME];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL).then((c) =>
      c.addAll(['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon.svg'])
    )
  );
  // Tidak memanggil skipWaiting otomatis: versi baru menunggu sampai pengguna menekan "Muat ulang".
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith('kp-') && !KEEP.includes(n)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

async function networkFirst(request, cacheName, fallbackKey) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res && res.ok) cache.put(fallbackKey || request, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(fallbackKey || request);
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res && res.ok) cache.put(request, res.clone());
  return res;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  const refresh = fetch(request)
    .then((res) => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone());
      return res;
    })
    .catch(() => undefined);
  return hit || (await refresh) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Navigasi halaman (semua rute SPA) -> index.html
  if (request.mode === 'navigate') {
    if (url.origin !== self.location.origin) return;
    event.respondWith(
      networkFirst(request, SHELL, '/').catch(async () => {
        const cache = await caches.open(SHELL);
        return (await cache.match('/')) || Response.error();
      })
    );
    return;
  }

  const sameOrigin = url.origin === self.location.origin;

  if (sameOrigin && url.pathname.startsWith('/api/')) return; // jaringan saja
  if (sameOrigin && url.pathname === '/sw.js') return;

  if (sameOrigin && url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request, ASSETS));
    return;
  }

  if (
    sameOrigin &&
    (url.pathname.startsWith('/data/') ||
      url.pathname.startsWith('/images/') ||
      url.pathname.startsWith('/icons/') ||
      url.pathname === '/manifest.webmanifest')
  ) {
    event.respondWith(staleWhileRevalidate(request, RUNTIME));
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(request, RUNTIME));
  }
});
