// Prüft die Datenbank-Regeln gegen den Firebase-Emulator (npm run test:rules)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, signInAnonymously, connectAuthEmulator } from 'firebase/auth';
import { getDatabase, ref, get, update, serverTimestamp as TS, connectDatabaseEmulator } from 'firebase/database';

const C = 'c'.repeat(64), P = x => x.repeat(64), apps = [];
const url = 'http://127.0.0.1:9000/?ns=regeltest-default-rtdb';
async function geraet() {
  const app = initializeApp({ apiKey: 'x', projectId: 'demo-schach', databaseURL: 'https://regeltest-default-rtdb.europe-west1.firebasedatabase.app' }, 'a' + apps.length); apps.push(app);
  const a = getAuth(app); connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = getDatabase(app); connectDatabaseEmulator(db, '127.0.0.1', 9000);
  const uid = (await signInAnonymously(a)).user.uid;
  return { uid, up: m => update(ref(db), m), get: async p => (await get(ref(db, p))).val() };
}
after(() => Promise.all(apps.map(deleteApp)));
const nein = (p, m) => assert.rejects(p, /permission/i, m);
async function spieler(pid, pin) {
  const g = await geraet();
  await g.up({ ['members/' + g.uid]: C }); await g.up({ ['pins/' + pid]: pin });
  await g.up({ ['sessions/' + g.uid]: { pid, pin } }); await g.up({ ['players/' + pid]: { name: pid, seit: TS() } });
  return g;
}

test('Regeln', async t => {
  await fetch('http://127.0.0.1:9000/.settings/rules.json?ns=regeltest-default-rtdb', { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: (await import('node:fs')).readFileSync('database.rules.json') });
  await fetch(url.replace('/?', '/.json?'), { method: 'DELETE', headers: { Authorization: 'Bearer owner' } });
  const x = await geraet(); await x.up({ code: C, founded: true });
  const a = await spieler('anna', P('1')), b = await spieler('ben', P('2')), c = await spieler('cem', P('3'));
  await a.up({ admin: 'anna' });

  await t.test('Zugang', async () => {
    await nein(x.get('players')); await nein(x.up({ ['members/' + x.uid]: P('9') })); await nein(x.up({ code: P('9') }));
    await nein(a.get('pins/ben')); await nein(a.get('code'));
    await x.up({ ['members/' + x.uid]: C }); assert.ok((await x.get('players')).anna);
    await nein(x.up({ ['sessions/' + x.uid]: { pid: 'ben', pin: P('9') } }), 'falsche PIN');
    await nein(x.up({ 'pins/ben': P('9') }), 'fremde PIN überschreiben');
    await nein(b.up({ admin: 'ben' })); await nein(b.up({ 'players/anna/name': 'Doof' })); await a.up({ 'players/ben/name': 'ben2', 'players/ben/taler/name/x': { von: 'ben', auf: 'ben2', ts: TS(), admin: true } }); await a.up({ 'players/ben/name': 'ben', 'players/ben/taler': null }); await nein(b.up({ 'pins/anna': null }));
  });
  const offer = (from, to, col = 'w', tc = 0) => ({ from, to, col, tc, inc: 0, ts: TS() });
  const spiel = (w, bl, tc = 0) => ({ kind: 'online', status: 'live', w, b: bl, turn: w, moves: '', n: 0, tc, inc: 0, wt: tc, bt: tc, start: TS(), last: TS() });
  await t.test('Herausfordern und annehmen', async () => {
    await nein(b.up({ 'offers/o1': offer('anna', 'ben') }), 'im fremden Namen');
    await a.up({ 'offers/o1': offer('anna', 'ben') });
    await nein(c.up({ 'offers/o1': null, 'games/o1': spiel('anna', 'cem') }), 'nicht gemeint');
    await nein(b.up({ 'offers/o1': null, 'games/o1': spiel('ben', 'anna') }), 'falsche Farbe');
    await nein(b.up({ 'games/frei': spiel('ben', 'anna') }), 'ohne Herausforderung');
    await b.up({ 'offers/o1': null, 'games/o1': spiel('anna', 'ben') });
    await a.up({ 'offers/o2': offer('anna', '*') });
    await nein(c.up({ 'offers/o2': null }), 'Rundruf anderer löschen');
    await c.up({ 'offers/o2': null, 'games/o2': spiel('anna', 'cem') });
    await c.up({ 'games/o2': null });
  });
  const zug = async (g, z, mehr = {}) => { const s = await a.get('games/o1'); return g.up({ 'games/o1': { ...s, moves: (s.moves + ' ' + z).trim(), n: s.n + 1, turn: s.turn === 'anna' ? 'ben' : 'anna', last: TS(), ...mehr } }); };
  const stand = async (g, m) => g.up({ 'games/o1': { ...await a.get('games/o1'), ...m } });
  await t.test('Ziehen', async () => {
    await nein(zug(b, 'e7e5'), 'nicht am Zug'); await nein(zug(c, 'e2e4'), 'Zuschauer');
    await zug(a, 'e2e4'); await zug(b, 'e7e5');
    await nein(zug(a, 'd2d4', { moves: 'd2d4 e7e5 a2a3' }), 'Verlauf umschreiben');
    await nein(stand(a, { status: 'done', why: 'aufgabe', res: '1-0', end: TS() }), 'Aufgabe als Sieg');
    await nein(stand(a, { status: 'done', why: 'matt', res: '1-0', end: TS() }), 'Matt ohne Zug');
    await nein(stand(a, { status: 'done', why: 'zeit', res: '0-1', end: TS() }), 'Zeit ohne Ablauf');
  });
  await t.test('Remis und Aufgabe', async () => {
    await nein(b.up({ 'games/o1': null }), 'laufende Partie löschen');
    await nein(stand(b, { status: 'done', why: 'einigung', res: '1/2-1/2', end: TS() }), 'Remis ohne Angebot');
    await nein(stand(b, { draw: 'anna' }), 'Angebot fälschen');
    await stand(b, { draw: 'ben' });
    await nein(stand(b, { status: 'done', why: 'einigung', res: '1/2-1/2', end: TS() }), 'eigenes Angebot annehmen');
    await stand(b, { status: 'done', why: 'aufgabe', res: '1-0', end: TS() });
    await nein(stand(b, { res: '0-1' }), 'Ergebnis nachträglich ändern');
  });
  await t.test('Zeit', async () => {
    await b.up({ 'offers/t': offer('ben', 'cem', 'w', 1000) }); await c.up({ 'offers/t': null, 'games/t': spiel('ben', 'cem', 1000) });
    const z = async (g, m, w) => { const s = await a.get('games/t'); return g.up({ 'games/t': { ...s, moves: (s.moves + ' ' + m).trim(), n: s.n + 1, turn: w, last: TS() } }); };
    await z(b, 'e2e4', 'cem'); await z(c, 'e7e5', 'ben');
    const ende = async () => c.up({ 'games/t': { ...await a.get('games/t'), status: 'done', why: 'zeit', res: '0-1', end: TS() } });
    await nein(ende(), 'zu früh'); await new Promise(r => setTimeout(r, 1200)); await ende();
  });
  await t.test('Ergebnis am Brett', async () => {
    const r = { kind: 'real', status: 'pending', w: 'ben', b: 'cem', by: 'ben', res: '1-0', end: TS() };
    await nein(b.up({ 'games/r': { ...r, status: 'done' } }), 'ohne Bestätigung');
    await nein(b.up({ 'games/r': { ...r, w: 'anna' } }), 'für andere');
    await b.up({ 'games/r': r }); const g = await a.get('games/r');
    await nein(b.up({ 'games/r': { ...g, status: 'done' } }), 'selbst bestätigen');
    await nein(c.up({ 'games/r': { ...g, status: 'done', res: '0-1' } }), 'beim Bestätigen drehen');
    await c.up({ 'games/r': { ...g, status: 'done' } });
    await nein(b.up({ 'games/r': null })); await a.up({ 'games/r': null });
  });
  await t.test('Turnier, Push und Reaktionen liegen geschützt beim jeweiligen Spieler', async () => {
    await a.up({ 'players/anna/turnier/t1': { name: 'T', status: 'offen', neu: TS() }, 'players/anna/push': { url: 'https://x.workers.dev/', pub: 'p', priv: 'q' } });
    await b.up({ 'players/ben/dabei/t1': true, 'players/ben/geraete/g1': { e: 'https://fcm.googleapis.com/x', p: 'p', a: 'a' }, 'players/ben/reakt': { g: 'o1', e: '👏', t: TS() } });
    await b.up({ 'players/ben/schaut': { g: 'o1', t: TS() }, 'players/ben/ruhe': 'zu' }); await b.up({ 'players/ben/schaut': null }); await nein(c.up({ 'players/ben/ruhe': null }), 'fremde Einstellung ändern');
    await nein(b.up({ 'players/anna/turnier/t1/status': 'laeuft' }), 'fremdes Turnier starten'); await nein(b.up({ 'players/cem/dabei/t1': true }), 'andere anmelden');
    await nein(b.up({ 'players/anna/push/url': 'https://boese.example/' }), 'Weiterleiter umbiegen'); await nein(c.up({ 'players/ben/geraete/g1': null }), 'fremdes Gerät löschen');
    const fremd = await geraet(); await nein(fremd.get('players/anna/push'), 'Schlüssel ohne Gruppencode lesen');
  });
  await t.test('Spaßpartie mit Zusatzfeldern, Joker und Sonderende', async () => {
    await b.up({ 'offers/m': { ...offer('ben', 'cem'), col: 'w', modus: 'huegel' } });
    await c.up({ 'offers/m': null, 'games/m': { ...spiel('ben', 'cem'), modus: 'huegel', fen: '4k3/8/8/8/8/3K4/8/7R w - - 0 1' } });
    let s = await a.get('games/m'); await b.up({ 'games/m': { ...s, joker: { w: true } } }); s = await a.get('games/m');
    await b.up({ 'games/m': { ...s, moves: 'd3d4', n: 1, turn: 'cem', last: TS(), status: 'done', why: 'matt', art: 'huegel', res: '1-0', end: TS() } });
    assert.equal((await a.get('games/m')).art, 'huegel');
  });
  await t.test('Taler: nur jeder für sich selbst', async () => {
    await b.up({ 'players/ben/taler/kauf/bild-hund': TS(), 'players/ben/taler/an/bild': 'hund', 'players/ben/taler/kopf/k': { auf: 'anna', n: 50, ts: TS() }, 'players/ben/taler/wette/m': { auf: 'cem', n: 5, q: 1.9, bei: 1, ts: TS() } });
    assert.equal((await a.get('players/ben/taler')).an.bild, 'hund'); await nein(c.up({ 'players/ben/taler/kopf/k': null }), 'fremdes Kopfgeld löschen'); await nein(c.up({ 'players/ben/taler/an/bild': null }), 'fremdes Bild ändern');
  });
  await t.test('PIN zurücksetzen', async () => {
    await a.up({ 'pins/ben': null }); await nein(b.up({ 'players/ben/name': 'Ben' }), 'alte Sitzung gilt weiter');
    await b.up({ 'pins/ben': P('7') }); await b.up({ ['sessions/' + b.uid]: { pid: 'ben', pin: P('7') } });
  });
  await t.test('Stellvertreter', async () => {
    const gabe = (von, an) => ({ an, n: 50, grund: 'Danke', ts: TS(), von });
    await nein(b.up({ 'vertreter/ben': true }), 'sich selbst ernennen'); await nein(b.up({ 'pins/cem': null }), 'noch ohne Rechte');
    await nein(b.up({ 'players/anna/taler/geschenk/g1': gabe('ben', 'cem') }), 'noch ohne Rechte');
    await nein(a.up({ 'vertreter/gibtsnicht': true })); await a.up({ 'vertreter/ben': true }); assert.equal(await c.get('vertreter/ben'), true);
    // was geht
    await b.up({ 'players/anna/taler/geschenk/g1': gabe('ben', 'cem'), 'players/anna/taler/verleih/v1': { an: 'cem', ware: 'titel-beta', grund: 'Danke', ts: TS(), von: 'ben' } });
    await b.up({ 'players/anna/turnier/t1': { name: 'T', status: 'offen', neu: TS() }, 'players/ben/dabei/t1': true }); await b.up({ 'players/anna/turnier/t1': null });
    await b.up({ 'players/cem/name': 'cem2' }); await b.up({ 'players/cem/name': 'cem' });
    await c.up({ 'games/sv': { kind: 'real', status: 'pending', w: 'cem', b: 'anna', by: 'cem', res: '1-0', end: TS() } });
    const g = await b.get('games/sv'); await nein(b.up({ 'games/sv': { ...g, status: 'done', res: '0-1' } }), 'Ergebnis umdrehen'); await b.up({ 'games/sv': { ...g, status: 'done' } }); await b.up({ 'games/sv': null });
    // was nicht geht
    await nein(b.up({ 'players/anna/taler/geschenk/g2': gabe('ben', 'ben') }), 'sich selbst beschenken'); await nein(b.up({ 'players/anna/taler/geschenk/g2': gabe('anna', 'cem') }), 'im Namen des Verwalters');
    await a.up({ 'players/anna/taler/geschenk/g3': gabe('anna', 'cem') }); await nein(b.up({ 'players/anna/taler/geschenk/g3': null }), 'fremdes Geschenk löschen'); await b.up({ 'players/anna/taler/geschenk/g1': null });
    await nein(b.up({ 'pins/anna': null }), 'PIN des Verwalters'); await nein(b.up({ 'players/anna/name': 'Doof' })); await nein(b.up({ 'players/anna/push': { url: 'x' } })); await nein(b.up({ 'players/anna/taler/kauf/x': 1 }));
    await nein(b.up({ 'vertreter/cem': true }), 'weitere ernennen'); await nein(b.up({ admin: 'ben' })); await nein(c.up({ 'pins/ben': null }));
    // PIN zurücksetzen und wieder entlassen
    await b.up({ 'pins/cem': null }); await c.up({ 'pins/cem': P('3') });
    await a.up({ 'vertreter/ben': null }); await nein(b.up({ 'players/cem/name': 'x' })); await nein(b.up({ 'pins/cem': null })); await nein(b.up({ 'players/anna/turnier/t1': { name: 'T' } }));
  });
  await t.test('Bann', async () => {
    await nein(b.up({ 'players/cem/off': 'bann' }), 'ohne Rechte'); await a.up({ 'offers/ob': { from: 'anna', to: 'cem', col: 'w', tc: 0, inc: 0, ts: TS() } });
    await a.up({ 'players/cem/off': 'bann' });
    await nein(c.up({ 'players/cem/off': null }), 'selbst aufheben'); await nein(c.up({ 'players/cem/chat/x': { t: 'Hallo', ts: TS() } }), 'schreiben'); await nein(c.up({ 'offers/oc': { from: 'cem', to: 'anna', col: 'w', tc: 0, inc: 0, ts: TS() } }), 'herausfordern');
    await a.up({ 'offers/ob': null, 'players/cem/off': null }); await c.up({ 'players/cem/name': 'cem' });
  });
});
