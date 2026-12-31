// Weiterleiter für Push-Nachrichten. Er kennt keine Geheimnisse und kann die Nachrichten nicht lesen: Verschlüsselung und
// Signatur kommen fertig aus der App. Er schickt nur an die Push-Server der Browser-Hersteller.
const SEITE = 'https://robinmaros.github.io'; // nur von hier werden Nachrichten angenommen, die Variable APP geht vor
const ERLAUBT = /^(fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/;

export default {
  async fetch(req, env) {
    const app = env?.APP || SEITE;
    const cors = { 'Access-Control-Allow-Origin': app, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    const json = (x, status = 200) => Response.json(x, { status, headers: cors });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method === 'GET') return json({ dienst: 'schach-push' });
    if (req.method !== 'POST' || req.headers.get('Origin') !== app) return json({ fehler: 'nicht erlaubt' }, 403);
    let liste;
    try { liste = await req.json(); } catch { return json({ fehler: 'kein JSON' }, 400); }
    if (!Array.isArray(liste) || liste.length > 40) return json({ fehler: 'ungültige Liste' }, 400);
    return json(await Promise.all(liste.map(async x => {
      try {
        const u = new URL(x.endpoint);
        if (u.protocol !== 'https:' || u.port || !ERLAUBT.test(u.hostname) || x.body.length > 5500) return 400;
        const body = Uint8Array.from(atob(x.body.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
        const r = await fetch(u, { method: 'POST', redirect: 'manual', body, headers: { Authorization: x.authorization, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high' } });
        return r.status;
      } catch { return 502; }
    })));
  },
};
