import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../public/vendor/chess.js';
import { berechne } from '../public/js/elo.js';
import { leiter } from '../public/js/ehren.js';
import { SAETZE } from '../public/js/figuren.js';
import { SAISONBILDER } from '../public/js/saisonbilder.js';
import { auszug } from '../public/js/konto.js';
import { erfolgsstand } from '../public/js/ehren.js';
import { pass } from '../public/js/pass.js';
import { konto, kopfgelder, wetten, quote, wettbar, traegt, geschenke, gaben, heuteFrei, besitzt, NUR_GABE, REGALE, TROST, trost, GOLD, goldFelder, goldZahl, rueckgabe, BILDER, KOPF_FRIST, verliehen } from '../public/js/taler.js';

const T = Date.UTC(2026, 0, 5, 9), H = 36e5, g = (w, b, res, end, x = {}) => ({ kind: 'online', status: 'done', w, b, res, end, n: 30, ...x });
const rechne = (p, players, games, jetzt = T + 2 * H, hat = [], pokale = 0) => { const W = berechne(games); return konto(p, { players, games, W, L: leiter(W, jetzt), hat, pokale, jetzt }); };
const P = (o = {}) => ({ a: { name: 'A' }, b: { name: 'B' }, c: { name: 'C' }, ...o });

test('Verdienst aus Partien, Thron, Erfolgen und Pokalen', () => {
  const k = rechne('a', P(), { x: g('a', 'b', '1-0', T) }, T + 50 * H, ['p1', 'thron', 'gibtsnicht'], 1);
  assert.equal(k.ein.partien, 20); assert.equal(k.ein.thron, 50 + 2 * 5); assert.equal(k.ein.pokale, 100); assert.ok(k.ein.erfolge >= 20); assert.equal(k.partie.x, 70); assert.equal(k.stand, k.summe);
  const b = rechne('b', P(), { x: g('a', 'b', '1-0', T) }); assert.equal(b.ein.partien, 5); assert.ok(b.ein.trost >= 5 && b.ein.trost <= 25); assert.equal(b.stand, 5 + b.ein.trost); assert.equal(b.partie.x, b.stand); assert.equal(k.ein.trost, 0);
});
test('Tagesgrenzen gegen Farmen', () => {
  const G = {}; for (let i = 0; i < 6; i++) G['r' + i] = g('a', 'b', '0-1', T + i); for (let i = 0; i < 5; i++) G['s' + i] = g('a', 'b', '1-0', T + i, { modus: 'nebel' });
  const k = rechne('a', P(), G); assert.equal(k.ein.partien, 25); assert.equal(k.ein.spass, 15); assert.deepEqual(k.ohne.r5, { art: 'paar', max: 5, nr: 6, wer: 'b' }); assert.equal(Object.keys(k.ohne).length, 3); assert.equal(k.ohne.s3.art, 'spass');
  G.morgen = g('a', 'b', '0-1', T + 24 * H); assert.equal(rechne('a', P(), G, T + 30 * H).ein.partien, 30);
});
test('Kopfgeld: Erster kassiert, nicht der Aussetzer, danach Frist und Rückgabe', () => {
  const pl = P({ c: { name: 'C', taler: { kopf: { k: { auf: 'a', n: 50, ts: T } } } } }), G = { vorher: g('b', 'a', '1-0', T - H), eigen: g('c', 'a', '1-0', T + 1), spass: g('b', 'a', '1-0', T + 2, { modus: 'nebel' }), remis: g('b', 'a', '1/2-1/2', T + 3) };
  const l = (j = T + H) => kopfgelder(pl, berechne(G), j)[0];
  assert.equal(l().stand, 'offen'); assert.equal(l(T + KOPF_FRIST + 1).stand, 'verfallen');
  assert.equal(rechne('c', pl, G, T + H).aus, 50); assert.equal(rechne('c', pl, G, T + KOPF_FRIST + 1).aus, 0);
  G.hol = g('a', 'b', '0-1', T + 4); G.spaeter = g('a', 'b', '0-1', T + 5);
  assert.deepEqual([l().wer, l().partie, l(T + 2 * KOPF_FRIST).stand], ['b', 'hol', 'kassiert']); assert.equal(rechne('b', pl, G, T + H).ein.kopf, 50); assert.equal(rechne('a', pl, G, T + H).ein.kopf, 0);
  assert.equal(kopfgelder({ a: { taler: { kopf: { k: { auf: 'a', n: 9, ts: 1 }, m: { auf: 'weg', n: 9, ts: 1 }, z: { auf: 'b', n: -5, ts: 1 } } } }, b: {} }, berechne({}), 2).length, 0);
});
test('Wetten: Gewinn, Verlust, Remis, offen und ungültig', () => {
  const pl = P({ c: { taler: { wette: { x: { auf: 'a', n: 10, q: 1.9, bei: 2, ts: T } } } } }), stand = (gg, w) => wetten(w || pl, { x: gg })[0];
  assert.deepEqual([stand(g('a', 'b', '1-0', T)).aus, stand(g('a', 'b', '0-1', T)).stand, stand(g('a', 'b', '1/2-1/2', T)).aus, stand(undefined).stand, stand({ ...g('a', 'b', null, T), status: 'live' }).stand], [19, 'verloren', 10, 'zurueck', 'offen']);
  assert.equal(rechne('c', pl, { x: g('a', 'b', '1-0', T) }).ein.wetten, 9); assert.equal(rechne('c', pl, { x: g('a', 'b', '0-1', T) }).aus, 10);
  const boese = { c: { taler: { wette: { x: { auf: 'a', n: 9999, q: 100, bei: 2 } } } } }; assert.equal(stand(g('a', 'b', '1-0', T), boese).aus, 200);
  boese.c.taler.wette.x.bei = 40; assert.equal(stand(g('a', 'b', '1-0', T), boese).stand, 'zurueck');
  assert.equal(quote(1200, 1200), 1.9); assert.ok(quote(1000, 1400) > quote(1400, 1000)); assert.equal(quote(2400, 1000), 1.1); assert.equal(quote(1000, 2400), 4);
  assert.ok(wettbar({ status: 'live', kind: 'online', n: 9 })); assert.ok(!wettbar({ status: 'live', kind: 'online', n: 10 })); assert.ok(!wettbar({ status: 'live', kind: 'online', n: 0, modus: 'nebel' }));
});
test('Laden: nur Gekauftes wird getragen, Preise werden abgezogen, jedes Bild gibt es', () => {
  const t = { kauf: { 'bild-hund': 1, 'gold-k': 1 }, an: { bild: 'hund', rahmen: 'gold', gold: { k: true, q: true } } };
  assert.deepEqual(traegt(t), { dia: false, bild: 'hund', rahmen: null, titel: null, extra: null, gold: ['ke'] }); assert.deepEqual(traegt(undefined).gold, []);
  assert.equal(rechne('a', P({ a: { name: 'A', taler: t } }), {}).aus, 400); assert.equal(rechne('a', P({ a: { name: 'A', taler: t } }), {}).stand, 0);
  for (const [k, [n, preis, satz, f]] of Object.entries(BILDER)) assert.ok(n && (preis > 0 || `bild-${k}` in TROST) && (satz === 'saison' ? SAISONBILDER.includes(f) : SAETZE[satz].form[f[1]] && /^[wb]$/.test(f[0])), k);
});
test('Geschenke zählen nur vom Verwalter und höchstens 200', () => {
  const t = (an, n) => ({ taler: { geschenk: { x: { an, n, grund: 'Kuchen', ts: 1 } } } }), pl = { a: { name: 'A', ...t('b', 50) }, b: { name: 'B', ...t('b', 100) } };
  const W = berechne({}), k = (p, admin) => konto(p, { players: pl, games: {}, W, L: leiter(W, 2), hat: [], pokale: 0, jetzt: 2, admin }).stand;
  assert.deepEqual([k('b', 'a'), k('b', undefined), k('a', 'a')], [50, 0, 0]); assert.equal(geschenke({ a: t('a', 9999) }, 'a')[0].n, 200); assert.equal(geschenke({ a: t('weg', 5) }, 'a').length, 0);
});
test('Schenken untereinander: Taler mit Tagesgrenze, Waren nur einmal', () => {
  const x = (an, n, ts, m = {}) => ({ an, n, ts, ...m }), pl = { a: { name: 'A', taler: { gabe: { g1: x('b', 60, T), g2: x('b', 50, T + 1), g3: x('b', 40, T + 2), g4: x('b', 100, T + 24 * H), g5: x('a', 5, T), g6: x('b', -5, T), w1: { an: 'b', ware: 'bild-hund', ts: T + 5 } } } },
    b: { name: 'B', taler: { an: { bild: 'hund' } } }, c: { name: 'C', taler: { gabe: { w2: { an: 'b', ware: 'bild-hund', ts: T + 6 }, w3: { an: 'b', ware: 'bild-quatsch', ts: T }, w4: { an: 'b', ware: 'rahmen-gold', ts: T + 9 } } } } };
  pl.b.taler.kauf = { 'rahmen-gold': T + 8 };
  const l = gaben(pl); assert.deepEqual(l.map(y => y.id).sort(), ['g1', 'g3', 'g4', 'w1']); assert.equal(l.find(y => y.id === 'w1').n, 100);
  const k = p => rechne(p, pl, {}, T + 30 * H); assert.equal(k('a').aus, 300); assert.equal(k('b').ein.geschenke, 200); assert.equal(k('b').aus, 180); assert.equal(k('c').aus, 0);
  assert.equal(heuteFrei(l, 'a', T + H), 0); assert.equal(heuteFrei(l, 'c', T), 100);
  assert.equal(traegt(pl.b.taler).bild, null); assert.equal(traegt(pl.b.taler, new Set(['bild-hund'])).bild, 'hund');
});
test('Reine Geschenke lassen sich nicht selbst kaufen, Orden gibt es mehrmals', () => {
  for (const w of NUR_GABE) { const [r, k] = w.split('-'); assert.ok(REGALE[r][1][k]?.[1] > 0, w); assert.equal(besitzt({ kauf: { [w]: 1 } }, r, k), false); assert.equal(besitzt({}, r, k, new Set([w])), true); }
  const o = ts => ({ an: 'b', ware: 'orden-kaffee', ts }), pl = { a: { name: 'A', taler: { gabe: { x: o(1), y: o(2), z: { an: 'a', ware: 'orden-kaffee', ts: 3 }, r: { an: 'b', ware: 'rahmen-herz', ts: 4 } } } }, b: { name: 'B', taler: { kauf: { 'rahmen-herz': 1 } } } };
  assert.deepEqual(gaben(pl).map(x => x.id), ['r', 'y', 'x']);
});
test('Trostpäckchen: feste Menge, Tagesgrenze, doppelt bei Pechsträhne, nicht für sofortiges Aufgeben', () => {
  const G = { a1: g('a', 'b', '0-1', T), a2: g('b', 'a', '1-0', T + 1), a3: g('a', 'c', '0-1', T + 2), a4: g('a', 'c', '0-1', T + 3) }, l = trost('a', berechne(G));
  assert.deepEqual(l.map(x => x.id), ['a1', 'a2', 'a3']); assert.deepEqual(l, trost('a', berechne(G))); assert.ok(l[0].n >= 5 && l[0].n <= 25 && l[2].n >= 10 && l[2].n % 2 === 0); assert.equal(trost('b', berechne(G)).length, 0);
  assert.equal(trost('a', berechne({ x: g('a', 'b', '0-1', T, { n: 4, why: 'aufgabe' }) })).length, 0); assert.equal(trost('a', berechne({ x: g('a', 'b', '0-1', T, { n: 4, why: 'matt' }) })).length, 1);
  const n = Array.from({ length: 2000 }, (_, i) => trost('a', berechne({ ['id' + i]: g('a', 'b', '0-1', T) }))[0].n), schnitt = n.reduce((a, b) => a + b) / 2000; assert.ok(schnitt > 9 && schnitt < 14, String(schnitt)); assert.equal(Math.min(...n), 5); assert.equal(Math.max(...n), 25);
  for (const w of Object.keys(TROST)) { const [r, k] = w.split('-'); assert.ok(REGALE[r][1][k]); assert.equal(besitzt({ kauf: { [w]: 1 } }, r, k), false); assert.equal(gaben({ a: { taler: { gabe: { x: { an: 'b', ware: w, ts: 1 } } } }, b: {} }).length, 0); }
});
test('Goldene Figuren einzeln: Besitz, alter Satz, Rückgabe zur Hälfte', () => {
  assert.equal(Object.keys(GOLD).length, 16); assert.equal(Object.values(GOLD).reduce((a, x) => a + x[1], 0), 1310); assert.equal(GOLD.pe[0], 'Goldener Bauer e2');
  const alt = { kauf: { 'gold-p': 1, 'gold-ng': 1 }, an: { gold: { p: true, pe: false, ng: true, nb: true } } };
  assert.equal(goldZahl(alt), 9); assert.deepEqual(traegt(alt).gold.sort(), ['ng', 'pa', 'pb', 'pc', 'pd', 'pf', 'pg', 'ph']);
  assert.deepEqual([rueckgabe(alt, 'pe'), rueckgabe(alt, 'ng'), rueckgabe(alt, 'nb')], ['gold-p', 'gold-ng', null]);
  const k = (t, mehr = {}) => rechne('a', { a: { name: 'A', taler: t }, b: { name: 'B', ...mehr } }, {}).aus;
  assert.equal(k({ kauf: { 'gold-pe': 1 } }), 35); assert.equal(k({ zurueck: { x: { w: 'gold-pe', von: 1, ts: 2 } } }), 18); assert.equal(k({ zurueck: { x: { w: 'gold-p', von: 1, ts: 2 } } }), 125); assert.equal(k({ zurueck: { x: { w: 'bild-hund', von: 1, ts: 2 } } }), 0);
  // Ein damals ungültiges Geschenk wird durch die Rückgabe nicht nachträglich gültig
  const pl = { a: { taler: { gabe: { x: { an: 'b', ware: 'gold-pe', ts: 5 } } } }, b: { taler: { zurueck: { z: { w: 'gold-pe', von: 1, ts: 9 } } } } }; assert.equal(gaben(pl).length, 0); pl.a.taler.gabe.x.ts = 10; assert.equal(gaben(pl).length, 1);
});
test('Gold folgt der Figur: Schlagen, Rochade, en passant, Umwandlung, andere Aufstellungen', () => {
  const lauf = (zuege, gold, fen) => { const c = new Chess(fen), f = c.fen(), z = zuege.split(' ').filter(Boolean).map(m => c.move(m)); return [...goldFelder(f, z, gold)].sort(); };
  assert.deepEqual(lauf('', { w: ['pe', 'ke'], b: ['qd'] }), ['d8', 'e1', 'e2']);
  assert.deepEqual(lauf('e4 d5 exd5 Qxd5', { w: ['pe'], b: ['qd', 'pd'] }), ['d5']);
  assert.deepEqual(lauf('e4 e5 Nf3 Nc6 Bc4 Bc5 O-O', { w: ['ke', 'rh', 'ra', 'ng'] }), ['a1', 'f1', 'f3', 'g1']);
  assert.deepEqual(lauf('d4 d5 Nc3 Nc6 Bf4 Bf5 Qd2 Qd7 O-O-O O-O-O', { w: ['ra'], b: ['ra', 'ke'] }), ['c8', 'd1', 'd8']);
  assert.deepEqual(lauf('e4 a6 e5 d5 exd6', { w: ['pe'], b: ['pd'] }), ['d6']);
  assert.deepEqual(lauf('a4 b5 axb5 a6 bxa6 Bb7 axb7 Nc6 bxa8=Q', { w: ['pa'], b: ['ra', 'bc'] }), ['a8']);
  assert.deepEqual(lauf('', { w: ['ke', 'nb', 'ng'] }, 'nrbkqbrn/pppppppp/8/8/8/8/PPPPPPPP/NRBKQBRN w - - 0 1'), ['a1', 'd1', 'h1']);
  assert.deepEqual(lauf('', { w: ['ra', 'rh'] }, 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/1NBQKBNR w Kkq - 0 1'), ['h1']);
});

test('Kontoauszug: Summe ist das Guthaben, Erfolge stehen am Tag, an dem sie kamen', () => {
  const D = 24 * H, T0 = Date.UTC(2027, 0, 4, 9), games = {}; for (let i = 0; i < 24; i++) games['g' + String(i).padStart(2, '0')] = g(i % 2 ? 'a' : 'b', i % 2 ? 'b' : 'a', i % 5 ? (i % 2 ? '1-0' : '0-1') : (i % 2 ? '0-1' : '1-0'), T0 + (i >> 2) * D + i * H / 10, { n: 40, moves: '' });
  for (let i = 0; i < 4; i++) games['s' + i] = g('a', 'c', '1-0', T0 + i, { modus: 'nebel' }); games.w = g('b', 'c', '1-0', T0 + 3 * D); games.w2 = g('b', 'c', '1-0', T0 + 4 * D);
  const players = P({ a: { name: 'A', taler: { kauf: { 'emoji-ufo': T0 + 2 * D, 'rahmen-bronze': T0 + 3 * D }, zurueck: { z: { w: 'gold-pa', von: T0 + D, ts: T0 + 2 * D } }, wette: { w: { auf: 'b', n: 20, q: 1.5, bei: 2, ts: T0 + 2 * D }, w2: { auf: 'c', n: 10, q: 2, bei: 2, ts: T0 + 3 * D } }, kopf: { k: { auf: 'b', n: 15, ts: T0 } }, gabe: { q: { an: 'b', n: 5, ts: T0 + D } }, pass: { '2027-01': T0 + 4 * D }, name: { x: { von: 'X', auf: 'Y', ts: T0 }, y: { von: 'Y', auf: 'A', ts: T0 + 5 * D } } } }, c: { name: 'C', taler: { geschenk: { a: { an: 'a', n: 50, ts: T0 } } } } });
  for (const p of ['a', 'b', 'c']) {
    const jetzt = T0 + 9 * D, W = berechne(games), L = leiter(W, jetzt), hat = erfolgsstand(p, W, {}, L, jetzt).hat, c = { players, games, W, L, hat, pokale: 1, jetzt, admin: 'c', pass: pass(p, { W, t: players[p].taler, jetzt }) }, k = konto(p, c), l = auszug(p, { ...c, titel: [{ art: 'monat', text: 'x', ts: T0 }] });
    assert.equal(l[0].stand, k.summe - k.aus, p); assert.equal(l.reduce((a, x) => a + x.n, 0), k.summe - k.aus); assert.ok(l.every((x, i) => Number.isFinite(x.ts) && (!i || x.ts <= l[i - 1].ts)));
    if (p === 'a') { assert.ok(c.pass.taler > 0); assert.equal(l.find(x => x.was === 'Die erste gewertete Partie gespielt' || x.was === 'Eröffnung').ts, games.g00.end); assert.deepEqual(new Set(l.map(x => x.art)).size >= 13, true); }
  }
});

test('Titel vom Verwalter: nur er kann sie verleihen', () => {
  const t = NUR => ({ kauf: { [NUR]: 5 } }), players = P({ a: { name: 'A', taler: { ...t('titel-beta'), gabe: { x: { an: 'b', ware: 'titel-beta', ts: 5 } }, verleih: { y: { an: 'b', ware: 'titel-beta', ts: 5 } } } }, c: { name: 'C', taler: { verleih: { z: { an: 'b', ware: 'titel-jaeger', grund: 'Danke', ts: 6 }, k: { an: 'b', ware: 'titel-endgegner', ts: 6 } } } } });
  assert.equal(besitzt(players.a.taler, 'titel', 'beta', new Set()), false); assert.equal(gaben(players).length, 0);
  assert.deepEqual(verliehen(players, 'c').map(x => [x.an, x.ware, x.grund]), [['b', 'titel-jaeger', 'Danke']]); assert.equal(besitzt({}, 'titel', 'jaeger', new Set(['titel-jaeger'])), true); assert.deepEqual(verliehen({}, null), []);
});

test('Diamant gibt es nur mit allen 16 goldenen Figuren', () => {
  const alle = Object.fromEntries(Object.keys(GOLD).map(k => ['gold-' + k, 5])), t = { kauf: alle, an: { diamant: true } }; assert.equal(traegt(t).dia, true); assert.equal(traegt(t).gold.length, 16);
  assert.equal(traegt({ kauf: alle }).dia, false); const { 'gold-pa': _, ...ohne } = alle; assert.equal(traegt({ kauf: ohne, an: { diamant: true } }).dia, false); assert.equal(traegt({ kauf: ohne, an: { diamant: true } }).gold.length, 0);
});

test('Tägliche Belohnung steigt, Pausen schaden nicht, falsche Einträge zählen nicht', async () => {
  const { loginTage, tagVon, LOHN } = await import('../public/js/taler.js'), T0 = Date.UTC(2027, 1, 1, 9), D = 864e5, am = (...l) => Object.fromEntries(l.map(i => [tagVon(T0 + i * D), T0 + i * D]));
  assert.deepEqual(loginTage({ login: am(0, 1, 2, 5, 9, 10, 20, 21) }).map(x => x.n), [...LOHN.login, LOHN.login[0]]); assert.ok(LOHN.login.every((n, i, l) => !i || n > l[i - 1]));
  assert.equal(loginTage({ login: { '2027-02-01': T0 + D, quatsch: T0, '2027-02-03': 'x' } }).length, 0); assert.equal(loginTage(undefined).length, 0);
  const players = { a: { name: 'A', taler: { login: am(0, 1, 2) } } }, c = { players, games: {}, W: { liste: [], spass: [], stats: {} }, L: { thron: [] }, hat: new Set(), pokale: 0, jetzt: T0 + 9 * D, admin: 'a' }; assert.equal(konto('a', c).stand, 9); assert.equal(auszug('a', c)[0].stand, 9);
});
