const CACHE = "revise-aps-release-20261223-v36";
const FILES = [
  "./",
  "./index.html",
  "./classe.html",
  "./plateforme.html",
  "./ecoles.html",
  "./tarifs.html",
  "./faq.html",
  "./mentions-legales.html",
  "./confidentialite.html",
  "./conditions.html",
  "./cookies.html",
  "./assistance.html",
  "./donnees-personnelles.html",
  "./404.html",
  "./assets/public.css",
  "./assets/app.css",
  "./assets/app.js",
  "./assets/public.js",
  "./assets/home-refresh.css",
  "./assets/workspace-refresh.css",
  "./assets/clarity-refresh.css",
  "./assets/design-refresh.css",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./assets/brand-mark.webp",
  "./assets/theme-cadre-juridique.jpg",
  "./assets/theme-incendie-technique.jpg",
  "./assets/theme-communication.jpg",
  "./assets/theme-risques-secours.jpg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      }).catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: true });
        return cached || caches.match("./index.html");
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      const network = fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
        }
        return response;
      });
      return cached || network;
    }).catch(() => caches.match(request))
  );
});
