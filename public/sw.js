// Service Worker: Netz zuerst, Cache als Rückfall.
const CACHE = 'schach-v57';
const SHELL = ['./', 'index.html', 'style.css', 'config.js', 'manifest.webmanifest', 'icon-192.png',
  ...['abstimmung', 'analyse', 'app', 'aufgaben', 'bot', 'brett', 'chat', 'demo', 'design', 'effekte', 'ehren', 'elo', 'emoji', 'engine', 'figuren', 'frist', 'klar', 'konto', 'meldung', 'modi', 'namen', 'nebel', 'neues', 'pass', 'push', 'raetsel', 'saisonbilder', 'start', 'store', 'szenen', 'taler', 'tour', 'warum'].map(x => `js/${x}.js`), ...['chess', 'figuren', 'firebase'].map(x => `vendor/${x}.js`),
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

// Benachrichtigung zeigen. Ist die App gerade offen, meldet sie sich selbst; Safari verlangt trotzdem immer eine Anzeige.
self.addEventListener('push', e => e.waitUntil((async () => {
  let d = {}; try { d = e.data.json(); } catch {}
  const offen = await clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (/Chrome|Firefox/.test(navigator.userAgent) && offen.some(c => c.visibilityState === 'visible')) return;
  await self.registration.showNotification(d.titel || 'Dienstgruppenschach', { body: d.text || '', tag: d.marke, renotify: !!d.marke, icon: 'icon-192.png', data: { hash: d.hash || 'spielen' } });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => {
  const hash = e.notification.data.hash, [c] = await clients.matchAll({ type: 'window' });
  if (c) { c.postMessage({ hash }); return c.focus(); }
  return clients.openWindow('./#' + hash);
})()); });
