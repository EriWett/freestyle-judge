const CACHE_PREFIX = "freestyle-judge-";
const CACHE = CACHE_PREFIX + "v2";

async function cacheApp(cache, response) {
  const html = await response.clone().text();
  const assets = new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]));
  const required = ["/manifest.webmanifest", ...assets];
  const missing = (await Promise.all(required.map(async (url) => await cache.match(url) ? null : url))).filter(Boolean);
  await cache.addAll(missing);
  await cache.put("/", response);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const response = await fetch("/", { cache: "reload" });
    if (!response.ok) throw new Error("Could not cache the app");
    await cacheApp(await caches.open(CACHE), response);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const navigation = request.mode === "navigate";
    const key = navigation ? "/" : request;
    if (!navigation) {
      const cached = await cache.match(key);
      if (cached) return cached;
    }
    try {
      const response = await fetch(request);
      if (navigation && response.ok) {
        event.waitUntil(cacheApp(cache, response.clone()).catch(() => {
          // Keep the previous offline shell if the new assets are unavailable.
        }));
      }
      return response;
    } catch (error) {
      const fallback = await cache.match(key);
      if (fallback) return fallback;
      throw error;
    }
  })());
});
