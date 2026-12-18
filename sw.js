1/* Oneway service worker — app shell + product photos, all paths relative to the site root */
var CACHE = "oneway-v55";

var SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "assets/css/style.css?v=57",
  "assets/js/app.js?v=100",
  "assets/fonts/fonts.css",
  "assets/img/favicon.svg",
  "assets/img/icon-192.png",
  "assets/img/icon-512.png",
  "assets/img/apple-touch-icon.png",
  "assets/img/black-hoodie.webp",
  "assets/img/white-hoodie.webp",
  "assets/img/burgundy-hoodie.webp",
  "assets/img/navy-hoodie.webp",
  "assets/img/purple-hoodie.webp",
  "assets/img/round-black.webp",
  "assets/img/round-navy.webp",
  "assets/img/round-burgundy.webp",
  "assets/img/blue-polo.webp",
  "assets/prints/thumbs/print-01.webp",
  "assets/prints/thumbs/print-02.webp",
  "assets/prints/thumbs/print-03.webp",
  "assets/prints/thumbs/print-04.webp",
  "assets/prints/thumbs/print-05.webp",
  "assets/prints/thumbs/print-06.webp"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      /* one missing file must not break the whole install */
      return Promise.all(SHELL.map(function (url) {
        return cache.add(new Request(url, { cache: "no-cache" })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  /* never touch the admin app: it has its own service worker and its own cache */
  try { if (new URL(event.request.url).pathname.indexOf("/oneway-stats/") === 0) return; } catch (e) {}

  var req = event.request;
  if (req.method !== "GET") return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }

  /* the product sheet and anything else off-origin: always the network */
  if (url.origin !== self.location.origin) return;

  /* pages: network first, cache as the offline fallback */
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(new Request(req.url, { cache: "no-cache", credentials: "same-origin" })).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put("index.html", copy); });
        return res;
      }).catch(function () {
        return caches.match("index.html").then(function (hit) {
          return hit || caches.match("./");
        });
      })
    );
    return;
  }

  /* the page and the bundle must never come from cache while the network is up */
  var isCode = req.destination === "document" || req.destination === "script" ||
               /\.html$/.test(url.pathname) || /\/app\.js$/.test(url.pathname);
  if (isCode) {
    event.respondWith(
      fetch(new Request(req.url, { cache: "no-cache", credentials: "same-origin" })).then(function (res) {
        if (res && res.status === 200 && res.type === "basic") {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) { return hit || caches.match("index.html"); });
      })
    );
    return;
  }

  /* other static assets: serve from cache at once, refresh in the background */
  event.respondWith(
    caches.match(req).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === "basic") {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });

      return hit || network;
    })
  );
});

self.addEventListener("message", function (e) {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
