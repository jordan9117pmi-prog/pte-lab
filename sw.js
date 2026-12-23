// Works offline. Raise the number when files in js/ or css/ change.
const V = "ptelab-v3", MINE = ["ptelab-audio", "ptelab-tts", V];
const SHELL = ["./", "index.html", "css/app.css", "manifest.webmanifest", "icons/icon.svg", "audio/manifest.json", ...["app", "chart", "coach", "en", "i18n", "score", "speech", "store", "sync", "tasks", "util"].map(f => "js/" + f + ".js"), ...["tasks", "cards", "drills", "lessons", "en"].map(f => "content/" + f + ".json")];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
// English Lab shares this web origin, so only caches that start with "ptelab-" may be removed.
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("ptelab-") && !MINE.includes(x)).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.endsWith(".mp3")) {
    // iPhone asks for audio in ranges, and a ranged answer cannot be cached: fetch the whole file once.
    e.respondWith((async () => { const c = await caches.open("ptelab-audio"), hit = await c.match(u.href); let r = hit; if (!r) { r = await fetch(u.href); if (!r.ok) return r; await c.put(u.href, r.clone()); } return ranged(e.request, r); })()); return;
  }
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(V).then(c => c.put(e.request, k)); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === "navigate" ? caches.match("index.html") : Response.error())));
});
async function ranged(req, res) {
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") || ""); if (!m) return res;
  const b = await res.arrayBuffer(), n = b.byteLength, a = m[1] ? +m[1] : Math.max(0, n - +m[2]), z = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  return new Response(b.slice(a, z + 1), { status: 206, headers: { "Content-Type": "audio/mpeg", "Content-Range": `bytes ${a}-${z}/${n}`, "Content-Length": String(z - a + 1), "Accept-Ranges": "bytes" } });
}
