const CACHE_NAME = 'daleelak-cart-offline-v4';

const STATIC_ASSETS = [
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/assets/aistudio/Gemini_Generated_Image_aff638e27d33ebcb_8de2cb83.jpeg',
  '/assets/aistudio/Gemini_Generated_Image_6a6f158e7467b0b5_b468a080.jpeg',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => undefined),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim())
      .then(() =>
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
          for (const client of clients) {
            client.postMessage({ type: 'SW_UPDATED' });
          }
        }),
      ),
  );
});

function isStaticMediaRequest(req, url) {
  if (req.destination === 'image' || req.destination === 'font') return true;
  return /\.(png|jpe?g|webp|svg|ico|woff2?|ttf|json)$/i.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Skip API requests so live Gemini/barcode calls are never served stale
  if (url.pathname.startsWith('/api/')) return;
  if (url.origin !== self.location.origin) return;
  // Let browser handle audio streaming, range requests (206), and looping directly
  if (
    req.headers.has('range') ||
    req.destination === 'audio' ||
    /\.(mp3|wav|ogg|m4a)$/i.test(url.pathname)
  ) {
    return;
  }

  // Network-first for HTML, JS/TS/TSX, and CSS so code updates always appear immediately
  if (req.mode === 'navigate' || !isStaticMediaRequest(req, url)) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res.ok && req.mode === 'navigate') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((cached) => {
            if (cached) return cached;
            if (req.mode === 'navigate') return caches.match('/');
            return Response.error();
          }),
        ),
    );
    return;
  }

  // Cache-first only for static images, icons, fonts, and manifest
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => cached || Response.error());
    }),
  );
});
