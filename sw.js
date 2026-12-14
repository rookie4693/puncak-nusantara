/* Puncak Nusantara offline cache. The game is one HTML file plus 15 city photos; caching them is enough to play without signal.
   Stale-while-revalidate: open instantly from cache, fetch the newer copy in the background for next time.
   rookie4693.github.io also hosts the Gelombang radio, so only caches named puncak-* are ever touched here. */
const CACHE = "puncak-4c6df6cf6c";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icons/icon.svg", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "img/c01.webp", "img/c02.webp", "img/c03.webp", "img/c04.webp", "img/c05.webp", "img/c06.webp", "img/c07.webp", "img/c08.webp", "img/c09.webp", "img/c10.webp", "img/c11.webp", "img/c12.webp", "img/c13.webp", "img/c14.webp", "img/c15.webp", "img/q-anoa.webp", "img/q-babirusa.webp", "img/q-bekantan.webp", "img/q-borobudur.webp", "img/q-bromo.webp", "img/q-cendrawasih.webp", "img/q-honai.webp", "img/q-jalakbali.webp", "img/q-karapan.webp", "img/q-kecak.webp", "img/q-kelimutu.webp", "img/q-komodo.webp", "img/q-maleo.webp", "img/q-noken.webp", "img/q-ondel.webp", "img/q-orangutan.webp", "img/q-pinisi.webp", "img/q-rafflesia.webp", "img/q-reog.webp", "img/q-rumahgadang.webp", "img/q-sasando.webp", "img/q-tarsius.webp", "img/q-toba.webp", "img/q-tongkonan.webp"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("puncak-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) =>
    c.match(req, { ignoreSearch: true }).then((hit) => {
      const net = fetch(req).then((r) => {
        if (r.ok && r.type === "basic") c.put(req, r.clone());
        return r;
      }).catch(() => hit || c.match("index.html"));
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net;
    })));
});
