// VERSION and FILES are prepended at build time by pwa-plugin.ts.
const PREFIX = `auralis:${self.registration.scope}:`;
const CACHE = PREFIX + VERSION;
const urlFor = (file) => new URL(file, self.registration.scope).href;
const PRECACHED = new Set(FILES.map(urlFor));

self.addEventListener("install", (event) => {
  // "reload" bypasses the HTTP cache so a new version never stores stale files.
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(FILES.map((file) => new Request(urlFor(file), { cache: "reload" }))),
      ),
  );
});

// No skipWaiting(): an update takes over after the app is closed,
// so a practice session is never switched to new files halfway through.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(PREFIX) && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  url.hash = "";
  if (url.pathname.endsWith("/")) url.pathname += "index.html";
  // Everything else (OCR downloads, the staff OMR server) goes to the network untouched.
  if (!PRECACHED.has(url.href)) return;
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(url.href, { ignoreVary: true }))
      .then((cached) => cached ?? fetch(event.request)),
  );
});
