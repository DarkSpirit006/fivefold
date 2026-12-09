/* Fivefold service worker. Change this when the app files change. */
const CACHE_VERSION = 'fivefold-v1.1.4';
const BASE = new URL('./', self.location.href);
const BASE_PATH = BASE.pathname;
const SHELL_URL = BASE.href;
const INDEX_URL = new URL('index.html', BASE).href;
const PRECACHE = [
  SHELL_URL,
  INDEX_URL,
  new URL('manifest.webmanifest', BASE).href,
  new URL('credits.txt', BASE).href,
  new URL('favicon.svg', BASE).href,
  new URL('icons/icon-192.png', BASE).href,
  new URL('icons/icon-512.png', BASE).href,
  new URL('icons/maskable-512.png', BASE).href,
  new URL('words/accepted.txt', BASE).href,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => {
        // First installation can activate immediately. Updates wait for the
        // player's explicit action so an unfinished game is never interrupted.
        if (!self.registration.active) return self.skipWaiting();
      }),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key.startsWith('fivefold-') && key !== CACHE_VERSION).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE_PATH)) return;
  if (url.pathname.endsWith('/sw.js')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_VERSION);
        try {
          const response = await fetch(request);
          if (response.ok) {
            await cache.put(SHELL_URL, response.clone());
            await cache.put(INDEX_URL, response.clone());
          }
          return response;
        } catch {
          return (await cache.match(SHELL_URL)) || (await cache.match(INDEX_URL)) || Response.error();
        }
      })(),
    );
    return;
  }

  if (url.pathname.startsWith(`${BASE_PATH}words/`)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_VERSION);
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })(),
  );
});
