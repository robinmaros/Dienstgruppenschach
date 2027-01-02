// Service Worker: Jede Version lädt ihre Dateien einmal vollständig herunter und kommt danach sofort vom Gerät.
// Gibt es eine neue Version, wird sie im Hintergrund geholt; app.js lädt dann neu oder bietet es an (neueVersion).
const CACHE = 'schach-v66';
const SHELL = ['./', 'index.html', 'style.css', 'config.js', 'manifest.webmanifest', 'icon-192.png',
  ...['abstimmung', 'analyse', 'app', 'aufgaben', 'bot', 'brett', 'chat', 'demo', 'design', 'effekte', 'ehren', 'elo', 'emoji', 'engine', 'feste', 'figuren', 'frist', 'klar', 'konto', 'lernen', 'lernpartien', 'meldung', 'modi', 'namen', 'nebel', 'neues', 'partieinfo', 'pass', 'push', 'raetsel', 'saisonbilder', 'start', 'store', 'szenen', 'taler', 'tour', 'warum', 'zeit'].map(x => `js/${x}.js`), ...['chess', 'figuren', 'firebase'].map(x => `vendor/${x}.js`),
  ...['barlow-400', 'barlow-600', 'barlow-condensed-600', 'barlow-condensed-700'].map(x => `vendor/fonts/${x}.woff2`)];
// Kommt beim Ausliefern noch ein alter Stand vom Server, passt neues.js nicht zu CACHE: dann abbrechen, der nächste Start versucht es erneut
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE); await c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));
  const v = (await (await c.match('js/neues.js')).text()).match(/NEUES = \[\s*\[(\d+)/)?.[1];
  if ('schach-v' + v !== CACHE) { await caches.delete(CACHE); throw new Error('Version noch nicht vollständig ausgeliefert'); }
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('schach-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/sw.js')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), da = await c.match(e.request, { ignoreSearch: true }); if (da) return da;
    try { const r = await fetch(e.request, { cache: 'no-cache' }); if (r.ok && r.status === 200) c.put(e.request, r.clone()).catch(() => {}); return r; }
    catch (x) { const alt = await caches.match(e.request, { ignoreSearch: true }); if (alt) return alt; throw x; }
  })());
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
