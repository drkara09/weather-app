const CACHE_NAME = "aras-currency-pwa-v4";
const CORE_ASSETS = ["./", "./index.html", "./manifest.json"];

const ALLOWED_API_HOSTS = new Set([
  "api.frankfurter.app",
  "open.er-api.com"
]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(CORE_ASSETS);
      // aram.jpg තිබුණොත් විතරක් cache කරනවා (404 වුණත් install එක break වෙන්නේ නෑ)
      try {
        const res = await fetch("./aram.jpg", { cache: "no-store" });
        if (res.ok) await cache.put("./aram.jpg", res);
      } catch {}
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.protocol !== "https:" && url.hostname !== "localhost") return;

  if (ALLOWED_API_HOSTS.has(url.hostname)) {
    event.respondWith(fetch(req).catch(() => caches.match(req)));
    return;
  }

  if (url.origin !== self.location.origin) return;

  // HTML වලට network-first (offline නම් cache)
  if (req.mode === "navigate" || url.pathname.endsWith(".html")) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});
