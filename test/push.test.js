import test from 'node:test';
import assert from 'node:assert/strict';
import { verschluessle, vonB64, b64, neueSchluessel, sende, will, ARTEN } from '../public/js/push.js';
import { readFileSync } from 'node:fs';
import dienst from '../push-dienst/src/index.js';

test('Verschlüsselung entspricht dem Beispiel aus RFC 8291', async () => {
  const pub = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', p = vonB64(pub), dh = { name: 'ECDH', namedCurve: 'P-256' };
  const jwk = { kty: 'EC', crv: 'P-256', x: b64(p.slice(1, 33)), y: b64(p.slice(33)) };
  const paar = { publicKey: await crypto.subtle.importKey('raw', p, dh, true, []), privateKey: await crypto.subtle.importKey('jwk', { ...jwk, d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, dh, false, ['deriveBits']) };
  const r = await verschluessle('When I grow up, I want to be a watermelon', { p: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', a: 'BTBZMqHH6r4Tts7J_aSIgg' }, { salt: vonB64('DGv6ra1nlYgDCS1FRnbzlw'), paar });
  assert.equal(b64(r), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('App und Weiterleiter zusammen, fremde Ziele und fremde Seiten werden abgewiesen', async t => {
  const env = { APP: 'https://app.example' }, raus = [], echt = globalThis.fetch;
  t.after(() => { globalThis.fetch = echt; });
  globalThis.fetch = async (u, o) => {
    if (String(u) === 'https://dienst.example/') return dienst.fetch(new Request(u, { ...o, headers: { ...o.headers, Origin: env.APP } }), env);
    raus.push([String(u), o]); return new Response(null, { status: 201 });
  };
  const k = await neueSchluessel(), geraet = { p: (await neueSchluessel()).pub, a: b64(crypto.getRandomValues(new Uint8Array(16))) };
  const erg = await sende({ url: 'https://dienst.example/', ...k }, [{ ...geraet, e: 'https://fcm.googleapis.com/fcm/send/x' }, { ...geraet, e: 'https://boese.example/x' }], { titel: 'Hallo' }, env.APP);
  assert.deepEqual(erg, [201, 400]); assert.equal(raus.length, 1);
  const [, o] = raus[0], [, kopf, rest, sig] = o.headers.Authorization.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=/);
  assert.equal(JSON.parse(Buffer.from(rest, 'base64url')).aud, 'https://fcm.googleapis.com');
  const pub = await crypto.subtle.importKey('raw', vonB64(k.pub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, vonB64(sig), new TextEncoder().encode(kopf + '.' + rest)));
  assert.equal((await dienst.fetch(new Request('https://dienst.example/', { method: 'POST', headers: { Origin: 'https://fremd.example' }, body: '[]' }), env)).status, 403);
});
test('Der Code zum Kopieren ist der Weiterleiter und läuft ohne eingestellte Variable', async () => {
  const lies = f => readFileSync(new URL(f, import.meta.url), 'utf8'); assert.equal(lies('../public/weiterleiter.txt'), lies('../push-dienst/src/index.js')); assert.equal(lies('../public/regeln.txt'), lies('../database.rules.json'));
  const r = await dienst.fetch(new Request('https://dienst.example/')); assert.equal((await r.json()).dienst, 'schach-push'); assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://robinmaros.github.io');
  const von = Origin => dienst.fetch(new Request('https://dienst.example/', { method: 'POST', headers: { Origin }, body: '[]' }), {}); assert.equal((await von('https://robinmaros.github.io')).status, 200); assert.equal((await von('https://fremd.example')).status, 403);
});
test('Ohne Auswahl kommen nur Herausforderungen und eigene Partien', () => {
  assert.deepEqual(Object.keys(ARTEN).filter(a => will({}, a)), ['ruf', 'zug']); assert.equal(will(undefined, 'zug'), true); assert.equal(will({ pushwahl: { zug: false, thron: true } }, 'zug'), false);
  assert.equal(will({ pushwahl: { zug: false, thron: true } }, 'thron'), true); assert.equal(will({ pushwahl: { thron: true } }, 'ruf'), true); assert.equal(will({}, 'gibtsnicht'), false);
  const app = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8'), genutzt = [...app.matchAll(/(?<!function )\bsag\(([^,]*),/g)].map(x => x[1]); assert.ok(genutzt.length > 15); for (const a of genutzt) assert.ok(ARTEN[a.replace(/'/g, '')], a);
});
