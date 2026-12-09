/* Service worker del Diario v5 (DECISIONS D8). Generato in fase di build da vite.config.ts. */
const VERSION = '__VERSION__';
const CACHE = 'diario5-' + VERSION;
const ASSETS = __ASSETS__;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  );
});

// Elimina solo le cache del service worker (anche quella della v4). I dati del diario non stanno qui.
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE && (k.startsWith('diario5-') || k.startsWith('diario-v')))
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Prima la cache (funziona offline), poi la rete per ciò che non è in elenco.
// Le richieste verso altri domini (tile della mappa) non vengono toccate né salvate.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('./', { cacheName: CACHE }).then((r) => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { cacheName: CACHE, ignoreSearch: true }).then((r) => r || fetch(req)));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const data = e.notification.data || null;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list)
        if ('focus' in c) {
          if (data && data.date)
            c.postMessage({ type: 'notification-tap', date: data.date, kind: data.kind });
          return c.focus();
        }
      return self.clients.openWindow('./');
    }),
  );
});
