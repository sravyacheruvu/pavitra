/* Pavitra service worker — bump CACHE on each release to invalidate. */
const CACHE = 'pavitra-shell-v3';
const SHELL = ['./', './index.html', './manifest.webmanifest'];
const STATIC_DOC_RE = /^\/(privacy|support|delete-account)(\.html)?\/?$/;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (STATIC_DOC_RE.test(url.pathname)) return;

  // Navigations: network-first, fall back to cached app shell (offline).
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((res) => {
        if (url.pathname === '/' || url.pathname === '/index.html') {
          caches.open(CACHE).then((c) => c.put('./index.html', res.clone())).catch(() => {});
        }
        return res;
      }).catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // Static assets (hashed JS/CSS/fonts/images): stale-while-revalidate.
  e.respondWith(
    caches.match(req).then((cached) => {
      const net = fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
      return cached || net;
    })
  );
});
