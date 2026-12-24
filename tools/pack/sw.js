// Serves the saved copy of the game page, so it opens with no connection. The page itself decides what is saved and which
// copy is current (src/client/core/install-shell.ts). This file never downloads anything on its own.
const META = 'kom-meta', PREFIX = 'kom-shell-';
/** A saved page with this mark looks for a newer version itself. Without it (all releases before 24 December 2026) it would be played for ever. */
const MARK = '/opens-newer', PATIENCE = 4000;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || request.headers.has('range')) return;
  // Packs have their own storage. The two list files must always be fresh.
  if (url.pathname.startsWith('/packs/') || url.pathname === '/sw.js' || url.pathname === '/healthz' || request.cache === 'no-store') return;
  event.respondWith(answer(request, url));
});

async function answer(request, url) {
  const saved = await caches.open(META).then((c) => c.match('/current')), build = saved && await saved.text();
  if (build) {
    const path = request.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html') ? '/index.html' : url.pathname;
    // Names contain content hashes, so an older tab can still find its own files in the previous copy.
    const shell = await caches.open(PREFIX + build), hit = await shell.match(path) ?? (path.startsWith('/assets/') ? await caches.match(path) : undefined);
    if (hit && request.mode === 'navigate' && !await shell.match(MARK)) {
      const now = await fetch(path, { cache: 'no-store', signal: AbortSignal.timeout(PATIENCE) }).catch(() => null);
      if (now?.ok && now.headers.get('content-type')?.includes('html')) return now;
    }
    if (hit) return hit;
  }
  return fetch(request);
}
