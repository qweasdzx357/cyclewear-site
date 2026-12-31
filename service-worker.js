const CACHE_NAME = "ema-shell-v20261342";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/images/ema/ema-icon-192.png",
  "./assets/images/ema/ema-icon-512.png",
  "./assets/css/styles.css",
  "./assets/css/prestige.css",
  "./assets/css/collection-2027.css",
  "./assets/css/collection-2028.css",
  "./assets/css/benchmark-maap.css",
  "./assets/css/final-polish.css",
  "./assets/css/atelier-editorial.css",
  "./assets/css/ema-studio-v2.css",
  "./assets/css/ema-refinement.css",
  "./assets/js/data.js",
  "./assets/js/i18n.js",
  "./assets/js/legal.js",
  "./assets/js/store.js",
  "./assets/js/commercial-config.js",
  "./assets/js/team-quote.js",
  "./assets/js/ai-client.js",
  "./assets/js/admin.js",
  "./assets/js/app.js",
  "./assets/js/studio-3d.js",
  "./assets/js/studio-3d-pro.js",
  "./assets/js/studio.js",
  "./assets/images/ema/ema-logo.webp",
  "./assets/images/ema/m26005-front.webp",
  "./assets/images/ema/m26007-front.webp",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isNavigation = request.mode === "navigate";
  const isVersionedAsset = url.searchParams.has("v");

  if (isNavigation || isVersionedAsset) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          if (isNavigation) {
            return (await caches.match("./index.html")) || Response.error();
          }
          return (await caches.match(request, { ignoreSearch: true })) || Response.error();
        }),
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (!response || response.status !== 200 || response.type !== "basic") return response;
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => Response.error());
    }),
  );
});
