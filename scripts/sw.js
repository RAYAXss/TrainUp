// Service worker : le site s'ouvre et fonctionne hors connexion.
// __VERSION__ et __FILES__ sont remplacés à la construction (vite.config.ts).
const CACHE = "trainup-__VERSION__";
const FILES = __FILES__;

self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))));

self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Pages : le réseau d'abord pour avoir la dernière version, la copie locale sinon
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).catch(() => caches.match("/index.html")));
    return;
  }
  e.respondWith(caches.match(url.pathname).then((hit) => hit ?? fetch(e.request)));
});
