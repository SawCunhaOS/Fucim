// Fucim service worker: works offline after the first visit.
// Pages: network first (a new deploy shows up at once). Hashed assets: cache first.
const CACHE = 'fucim-v1'; // bump when a public/ file keeps its name but changes (icons)

// the first visit already leaves everything ready: the page, its scripts and styles, and the fonts named in them
const found = (text, base, re) => [...text.matchAll(re)].map((m) => new URL(m[1], base).href);
async function prepare() {
  const cache = await caches.open(CACHE), home = new URL('./', self.location).href, page = await fetch(home, { cache: 'no-cache' });
  if (!page.ok) return;
  await cache.put(home, page.clone());
  const files = found(await page.text(), home, /(?:src|href)="(\.\/[^"]+)"/g);
  await cache.addAll(files);
  for (const css of files.filter((f) => f.endsWith('.css'))) await cache.addAll(found(await (await cache.match(css)).text(), css, /url\(["']?(?!data:)([^"')]+)/g));
}
// a failure here only means the files are saved as they are used
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(prepare().catch(() => undefined)); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== 'fucim-agenda').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // the reminders file is made on the device and left in a cache of its own
  if (new URL(req.url).pathname.endsWith('/fucim-lembretes.ics')) { e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || Response.error())); return; }
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
      .catch(() => caches.match(req).then((r) => r || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});
