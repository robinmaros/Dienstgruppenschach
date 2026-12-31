// Benachrichtigungen bei geschlossener App (Web Push). Verschlüsselt und signiert wird hier im Browser (RFC 8291, RFC 8292);
// der kleine Weiterleiter (push-dienst/) reicht nur durch, weil Browser die Push-Server nicht direkt ansprechen dürfen.
const te = new TextEncoder(), ec = { name: 'ECDSA', namedCurve: 'P-256' }, dh = { name: 'ECDH', namedCurve: 'P-256' };
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const vonB64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const plus = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length; } return r; };

export async function neueSchluessel() {
  const k = await crypto.subtle.generateKey(ec, true, ['sign', 'verify']);
  return { pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)), priv: (await crypto.subtle.exportKey('jwk', k.privateKey)).d };
}
const jwk = (pub, d) => { const p = vonB64(pub); return { kty: 'EC', crv: 'P-256', x: b64(p.slice(1, 33)), y: b64(p.slice(33)), ...(d ? { d } : {}) }; };

async function ausweis(endpoint, { pub, priv }, absender) {
  const teil = o => b64(te.encode(JSON.stringify(o)));
  const text = teil({ typ: 'JWT', alg: 'ES256' }) + '.' + teil({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: absender });
  const k = await crypto.subtle.importKey('jwk', jwk(pub, priv), ec, false, ['sign']);
  return `vapid t=${text}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(text)))}, k=${pub}`;
}
const hkdf = async (salt, ikm, info, len) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), len * 8));

// fest: Salz und Schlüsselpaar, nur für den Test mit dem Beispiel aus RFC 8291
export async function verschluessle(text, { p, a }, fest) {
  const ua = vonB64(p), salt = fest?.salt ?? crypto.getRandomValues(new Uint8Array(16)), paar = fest?.paar ?? await crypto.subtle.generateKey(dh, true, ['deriveBits']);
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', paar.publicKey));
  const geheim = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, dh, false, []) }, paar.privateKey, 256));
  const ikm = await hkdf(vonB64(a), geheim, plus(te.encode('WebPush: info\0'), ua, as), 32);
  const key = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const iv = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const zu = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plus(te.encode(text), new Uint8Array([2]))));
  return plus(salt, new Uint8Array([0, 0, 16, 0, as.length]), as, zu);
}

// geraete: [{ e: Adresse, p: Schlüssel, a: Geheimnis }]
export async function sende(dienst, geraete, nachricht, absender = location.origin) {
  const text = JSON.stringify(nachricht);
  const fertig = await Promise.allSettled(geraete.map(async g => ({ endpoint: g.e, authorization: await ausweis(g.e, dienst, absender), body: b64(await verschluessle(text, g)) })));
  const liste = fertig.filter(x => x.status === 'fulfilled').map(x => x.value), erg = [];
  for (let i = 0; i < liste.length; i += 40) {
    const r = await fetch(dienst.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(liste.slice(i, i + 40)), keepalive: i === 0 && liste.length < 40 });
    if (!r.ok) throw new Error('Weiterleiter antwortet mit ' + r.status);
    erg.push(...await r.json());
  }
  return erg;
}
// Ergebnis: 'ok', 'anders' (dort antwortet etwas, aber nicht der Weiterleiter) oder 'nichts'
export async function pruefeDienst(url) {
  try { if ((await (await fetch(url, { cache: 'no-store' })).json())?.dienst === 'schach-push') return 'ok'; return 'anders'; } catch { /* der Beispielcode von Cloudflare erlaubt kein Mitlesen, dann nur schauen, ob überhaupt etwas da ist */ }
  try { await fetch(url, { mode: 'no-cors', cache: 'no-store' }); return 'anders'; } catch { return 'nichts'; }
}

// ---------- Dieses Gerät ----------
export const kann = () => 'serviceWorker' in navigator && 'PushManager' in globalThis && 'Notification' in globalThis;
export const apfel = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);
const reg = () => navigator.serviceWorker.getRegistration();
export async function anmelden(pub) {
  const r = await reg(); if (!r) throw new Error('Kein Service Worker');
  let s = await r.pushManager.getSubscription();
  if (s && b64(s.options.applicationServerKey || []) !== pub) { await s.unsubscribe(); s = null; }
  s ??= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vonB64(pub) });
  const { endpoint, keys } = s.toJSON();
  return { e: endpoint, p: keys.p256dh, a: keys.auth };
}
export const abmelden = async () => (await (await reg())?.pushManager.getSubscription())?.unsubscribe();

// ---------- Worüber? Jeder stellt es bei sich ein (players/<pid>/pushwahl), wer sendet, richtet sich danach ----------
export const ARTEN = {
  ruf: ['Herausforderungen', 'Jemand fordert dich heraus oder trägt ein Ergebnis ein', true],
  zug: ['Deine Partien', 'Du bist dran, Remisangebote und das Ende der Partie', true],
  pchat: ['Nachrichten in deinen Partien', 'Jemand schreibt im Chat zu deiner Partie'],
  wette: ['Wetten auf deine Partien', 'Jemand setzt auf dich oder gegen dich'],
  gruppe: ['Gruppenchat', 'Jede neue Nachricht an alle'],
  thron: ['Thronwechsel', 'Jemand wird vom Thron gestoßen'],
  spiel: ['Neue Partien', 'Andere fangen an zu spielen und du kannst zuschauen'],
  turnier: ['Turniere', 'Anmeldung und Start'],
  gabe: ['Geschenke und Kopfgeld', 'Du bekommst etwas oder wirst gesucht'],
  idee: ['Ideen und Fehler', 'Neues zu Meldungen'],
};
export const will = (spieler, art) => { const w = spieler?.pushwahl?.[art]; return typeof w === 'boolean' ? w : !!ARTEN[art]?.[2]; };
export const geraetArt = () => apfel() ? 'iphone' : /Android/.test(navigator.userAgent) ? 'android' : 'pc';
