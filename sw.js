/* Always the latest pages. GitHub Pages lets a browser keep a page for
   up to 10 minutes; a returning visitor then saw the old version first,
   and the version check in the page's head swapped it for the new one
   (a jump). This worker fetches every page (and version.json) afresh
   from the site each time — asking the browser's cache to check with
   the server first, which is quick when nothing changed — and falls back
   to whatever the browser has when offline. Everything else (stamped
   with ?v=, so a new version is a new address) loads as usual. */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  if (r.mode === "navigate" || /\/version\.json$/.test(u.pathname)) {
    e.respondWith(fetch(new Request(r, { cache: "no-cache" })).catch(function () { return fetch(r); }));
  }
});
