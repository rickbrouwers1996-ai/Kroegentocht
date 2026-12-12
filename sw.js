// Offline-ondersteuning: app-bestanden uit de cache, op de achtergrond verversen.
const CACHE = "kroegentocht-v10";
const SHELL = ["./", "index.html", "style.css", "app.js", "data.js", "manifest.json", "icon.svg",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css", "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(e.request, { ignoreSearch: url.origin === location.origin });
      const network = fetch(e.request).then((res) => {
        if (res.ok || res.type === "opaque") cache.put(e.request, res.clone());
        return res;
      }).catch(() => cached);
      // Eigen app-bestanden: netwerk eerst (altijd de nieuwste versie), cache als er geen bereik is.
      if (url.origin === location.origin) return network.then((res) => res || cached);
      // Kaarttegels en Leaflet: cache eerst (snel + offline), anders netwerk.
      return cached || network;
    })
  );
});
