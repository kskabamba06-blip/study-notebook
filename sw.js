// Study Notebook offline support: keeps the app's own files so it opens without internet.
// Questions to the AI, fonts and pictures always go straight to the internet.
const CACHE = "sn-fc99d6355a";
const FILES = ["./", "pdf.min.js", "pdf.worker.min.js", "manifest.webmanifest", "privacy.html",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("sn-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    // The page itself: the newest version from the internet, the saved one when offline.
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy))); }
      return res;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true })) || (await caches.match("./")) || Response.error()));
    return;
  }
  // Other files: the saved copy straight away, refreshed in the background.
  e.respondWith(caches.match(req).then(hit => {
    const fresh = fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => hit || Response.error());
    if (hit) { e.waitUntil(fresh.then(() => {}, () => {})); return hit; }
    return fresh;
  }));
});
