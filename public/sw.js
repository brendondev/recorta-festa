const BASE = new URL("./", self.location.href);
const PRECACHE = self.__PRECACHE_ASSETS__ || ["./"];
const VERSION = self.__BUILD_VERSION__ || "development";
const CACHE_PREFIX = "recorta-festa-" + BASE.pathname + "-";
const CACHE = CACHE_PREFIX + VERSION;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(
        PRECACHE.map(
          (file) => new Request(new URL(file, BASE).href, { cache: "reload" }),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("message", (event) => {
  if (event.data?.type === "OFFLINE_STATUS")
    event.ports[0]?.postMessage({ ready: true, version: VERSION });
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== BASE.origin ||
    !url.pathname.startsWith(BASE.pathname)
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (event.request.mode === "navigate") {
        try {
          const response = await fetch(event.request);
          if (response.ok) return response;
        } catch {
          /* Fall back to the installed app. */
        }
        return (
          (await cache.match(BASE.href)) ||
          new Response(
            "Abra o aplicativo com internet uma vez para usar sem conexão.",
            {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            },
          )
        );
      }
      const cached = await cache.match(event.request);
      if (cached) return cached;
      try {
        const response = await fetch(event.request);
        if (response.ok) await cache.put(event.request, response.clone());
        return response;
      } catch {
        return new Response("Arquivo indisponível sem internet.", {
          status: 503,
        });
      }
    })(),
  );
});
