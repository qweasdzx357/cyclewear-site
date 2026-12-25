const CACHE_NAME = "veloce-shell-v20261273";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/images/icon.svg",
  "./assets/images/icon-192.png",
  "./assets/images/icon-512.png",
  "./assets/images/client/amber-angle.png",
  "./assets/images/client/amber-front.png",
  "./assets/images/client/amber-back.png",
  "./assets/images/client/dune-front.png",
  "./assets/images/client/ivory-front.png",
  "./assets/images/client/sage-front.png",
  "./assets/images/client/colorway-pattern-board.jpg",
  "./assets/images/client/artwork-allez-kom.png",
  "./assets/images/products/apex-studio.png",
  "./assets/images/products/ridge-studio.png",
  "./assets/images/products/tempo-studio.png",
  "./assets/images/products/atelier-studio.png",
  "./assets/images/products/about-studio.png",
  "./assets/images/details/collar-zip.jpg",
  "./assets/images/details/raglan-mesh.jpg",
  "./assets/images/details/pocket-system.jpg",
  "./assets/images/details/hem-gripper.jpg",
  "./assets/css/styles.css",
  "./assets/css/prestige.css",
  "./assets/css/collection-2027.css",
  "./assets/css/collection-2028.css",
  "./assets/css/benchmark-maap.css",
  "./assets/js/data.js",
  "./assets/js/i18n.js",
  "./assets/js/legal.js",
  "./assets/js/store.js",
  "./assets/js/commercial-config.js",
  "./assets/js/team-quote.js",
  "./assets/js/ai-client.js",
  "./assets/js/vendor/three.min.js",
  "./assets/js/studio-3d.js",
  "./assets/js/studio-3d-pro.js",
  "./assets/js/studio.js",
  "./assets/js/admin.js",
  "./assets/js/app.js",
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
