// Service Worker: Netz zuerst, Cache als Rückfall.
const CACHE = 'schach-v3';
const SHELL = ['./', 'index.html', 'style.css', 'config.js', 'manifest.webmanifest', 'icon-192.png',
  ...['app', 'bot', 'brett', 'demo', 'design', 'effekte', 'elo', 'engine', 'figuren', 'store'].map(x => `js/${x}.js`), ...['chess', 'figuren', 'firebase'].map(x => `vendor/${x}.js`),
  ...['barlow-400', 'barlow-600', 'barlow-condensed-600', 'barlow-condensed-700'].map(x => `vendor/fonts/${x}.woff2`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('schach-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
