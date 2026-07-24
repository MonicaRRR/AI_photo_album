/* Service worker — versioned cache-first for same-origin assets */
const CACHE_NAME = "ai-moments-v23";
const RUNTIME_CACHE = "ai-moments-runtime-v1";
const RUNTIME_LIMIT = 60;
const PRECACHE = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./js/01-utils.js",
  "./js/02-data.js",
  "./js/03-state.js",
  "./js/04-router.js",
  "./js/05-ui.js",
  "./js/06-pages.js",
  "./js/07-features.js",
  "./js/08-app.js"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => ![CACHE_NAME, RUNTIME_CACHE].includes(key)).map(key => caches.delete(key))
    ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const cacheResponse = async (response, cacheName = CACHE_NAME) => {
    if (response.ok || response.type === "opaque") {
      const cache = await caches.open(cacheName);
      await cache.put(request, response.clone());
      if (cacheName === RUNTIME_CACHE) {
        const keys = await cache.keys();
        await Promise.all(keys.slice(0, Math.max(0, keys.length - RUNTIME_LIMIT)).map(key => cache.delete(key)));
      }
    }
    return response;
  };

  if (sameOrigin) {
    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;
        return fetch(request)
          .then(cacheResponse)
          .catch(() => request.mode === "navigate" ? caches.match("./index.html") : Response.error());
      })
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then(response => cacheResponse(response, RUNTIME_CACHE))
      .catch(() => caches.match(request).then(cached => cached || Response.error()))
  );
});
