// الخطة 11: يعمل بدون إنترنت. الصفحة والبيانات والكود من الشبكة أولاً، وصور الصفحات من الذاكرة أولاً.
const VERSION = "p11-20261130b";
const SHELL = ["./", "index.html", "css/app.css", "js/app.js", "data/plan.json", "data/alignment.json", "fonts/fonts.css", "manifest.webmanifest", "icons/icon-192.png", "icons/plan11-logo.svg",
  "fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2", "fonts/ibm-plex-sans-arabic-arabic-500-normal.woff2", "fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2",
  "fonts/ibm-plex-sans-arabic-latin-400-normal.woff2", "fonts/alexandria-arabic-600-normal.woff2", "fonts/alexandria-arabic-700-normal.woff2", "fonts/alexandria-arabic-800-normal.woff2"];
self.addEventListener("install", e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  if (/\/pages\/\d+\.webp$/.test(url.pathname) || /\/fonts\//.test(url.pathname) || /\/icons\//.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) { const c = res.clone(); caches.open(VERSION).then(x => x.put(req, c)); } return res; })));
    return;
  }
  const key = req.mode === "navigate" ? new URL("index.html", self.registration.scope).href : req.url;
  e.respondWith(fetch(new Request(key, { cache: "no-store", credentials: "same-origin" })).then(res => {
    if (res.ok) { const c = res.clone(); caches.open(VERSION).then(x => x.put(req.mode === "navigate" ? "index.html" : req, c)); }
    return res;
  }).catch(() => caches.match(req.mode === "navigate" ? "index.html" : req)));
});
