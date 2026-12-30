import test from 'node:test';
import assert from 'node:assert/strict';
import { berechne } from '../public/js/elo.js';
import { monat, leiter, thronzeit, meister, turnierStand, erfolge, erfolgsstand, ERFOLGE, beute } from '../public/js/ehren.js';
import { auswerten, inWorten } from '../public/js/analyse.js';
import { analysiere } from '../public/js/engine.js';
const T = s => Date.parse(s), g = (w, b, res, end, mehr = {}) => ({ kind: 'real', status: 'done', w, b, res, end: typeof end === 'string' ? T(end) : end, ...mehr });

test('Monat richtet sich nach deutscher Zeit', () => {
  assert.equal(monat(T('2026-10-31T22:59:00Z')), '2026-10'); assert.equal(monat(T('2026-10-31T23:01:00Z')), '2026-11');
});
const TAG = 864e5;
test('Thron: Sieg gegen Höhere nimmt deren Platz, der Rest rutscht nach', () => {
  const games = { a: g('a', 'b', '1-0', 1), b: g('b', 'c', '1-0', 2), c: g('c', 'd', '1-0', 3) }, L = () => leiter(berechne(games), 100);
  assert.deepEqual(L().liste, ['a', 'b', 'c', 'd']);
  games.d = g('b', 'd', '0-1', 4); assert.deepEqual(L().liste, ['a', 'd', 'b', 'c']); assert.deepEqual(L().wechsel.d, { p: 'd', opfer: 'b', von: 4, auf: 2 });
  games.e = g('a', 'c', '1/2-1/2', 5); games.f = g('a', 'c', '1-0', 6); assert.deepEqual(L().liste, ['a', 'd', 'b', 'c']);
  games.g = g('neu', 'a', '1-0', 7); assert.deepEqual(L().liste, ['neu', 'a', 'd', 'b', 'c']); assert.deepEqual(L().thron.map(x => [x.p, x.von, x.bis, x.vorher]), [['a', 1, 7, null], ['neu', 7, null, 'a']]);
  assert.equal(L().wechsel.g.von, null);
});
test('Thron: 14 Tage Pause kosten ihn, aber nur wenn der Zweite gespielt hat', () => {
  const games = { a: g('a', 'b', '1-0', TAG) };
  assert.equal(leiter(berechne(games), 90 * TAG).liste[0], 'a'); // beide pausieren
  games.b = g('b', 'c', '1-0', 5 * TAG);
  assert.equal(leiter(berechne(games), 14.9 * TAG).liste[0], 'a'); assert.equal(leiter(berechne(games), 14.9 * TAG).faellig, 15 * TAG);
  const L = leiter(berechne(games), 200 * TAG); assert.deepEqual(L.liste, ['b', 'a', 'c']); assert.equal(L.thron.length, 2); assert.equal(L.thron[1].von, 15 * TAG); assert.equal(L.thron[1].id, null);
});
test('Monatspokal bekommt, wer am längsten auf dem Thron saß', () => {
  const games = { a: g('x', 'y', '1-0', '2026-10-05T12:00:00Z'), b: g('y', 'x', '1-0', '2026-10-30T12:00:00Z'), c: g('z', 'y', '1-0', '2026-11-29T12:00:00Z'), d: g('y', 'x', '1-0', '2026-11-10T12:00:00Z') };
  const jetzt = T('2026-12-02T12:00:00Z'), L = leiter(berechne(games), jetzt);
  assert.deepEqual(meister(L, jetzt).map(m => [m.monat, m.p]), [['2026-11', 'y'], ['2026-10', 'x']]);
  assert.deepEqual(thronzeit(L, '2026-12', jetzt), [{ p: 'z', ms: jetzt - T('2026-11-30T23:00:00Z') }]);
  assert.ok(erfolge('z', berechne(games), {}, L, jetzt).includes('thron')); assert.ok(!erfolge('x', berechne(games), {}, L, jetzt).includes('thron'));
});
test('Turnier: erste Partie nach dem Start zählt, Sieger erst wenn alle gespielt haben', () => {
  const t = { start: 100, dabei: { a: true, b: true, c: true } };
  const games = { alt: g('a', 'b', '0-1', 50), lief: g('a', 'b', '0-1', 120, { start: 90 }), eins: g('a', 'b', '1-0', 130), zwei: g('b', 'a', '1-0', 140), drei: g('a', 'c', '1/2-1/2', 150) };
  let s = turnierStand(t, berechne(games));
  assert.equal(s.paare.find(p => p.a === 'a' && p.b === 'b').id, 'eins'); assert.equal(s.offen, 1); assert.deepEqual(s.sieger, []);
  games.vier = g('b', 'c', '1-0', 160); s = turnierStand(t, berechne(games));
  assert.ok(s.fertig); assert.deepEqual(s.sieger, ['a']); assert.equal(s.tabelle[0].pkt, 1.5);
  assert.deepEqual(turnierStand({ ...t, ende: 155 }, berechne(games)).sieger, ['a']);
});
test('Erfolge: Narrenmatt, Serie, Comeback, Riesentöter', () => {
  const games = { m: g('x', 'y', '0-1', 1, { kind: 'online', why: 'matt', moves: 'f2f3 e7e5 g2g4 d8h4', n: 4 }) };
  let e = erfolge('y', berechne(games)); assert.ok(e.includes('schnell') && e.includes('sieg1')); assert.deepEqual(erfolge('x', berechne(games)), ['p1', 'narr']);
  const v = {}; for (let i = 0; i < 6; i++) v['v' + i] = g('x', 'y', '1-0', i); v.z = g('y', 'x', '1-0', 9);
  assert.ok(erfolge('x', berechne(v)).includes('serie')); e = erfolge('y', berechne(v)); assert.ok(e.includes('comeback') && e.includes('riese'));
});
test('Analyse findet den entscheidenden Fehler', () => {
  const z = 'e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7'.split(' '), a = [...analysiere(z, 150)]; // Schäfermatt: 3… Sf6 ist der Patzer
  assert.equal(a.length, 8); assert.equal(a[7].wert, 30000);
  const r = auswerten(a.map(x => x.wert), a.map(x => x.best), z, '1-0');
  assert.equal(r.entscheidend.zug, 5); assert.equal(r.entscheidend.art, 'Patzer'); assert.equal(a[6].best, 'h5f7'); assert.notEqual(r.entscheidend.besser, 'g8f6');
  assert.equal(inWorten(r.entscheidend.nachher), 'es droht Matt');
});
test('Weitere Erfolge: Zähler, Revanche, Thronwache, besondere Matts', () => {
  const o = (w, b, res, end, moves, why = 'matt') => g(w, b, res, end, { kind: 'online', why, moves, n: moves.split(' ').length }), jetzt = 100 * TAG;
  const G = { a: g('x', 'y', '1-0', TAG), b: g('y', 'x', '1-0', 2 * TAG), c: o('x', 'y', '1-0', 3 * TAG, 'e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7'), d: g('x', 'z', '1-0', 4 * TAG) };
  let W = berechne(G), x = erfolgsstand('x', W, {}, leiter(W, jetzt), jetzt, ['turnier']);
  for (const k of ['p1', 'sieg1', 'revanche', 'blitz', 'schnell', 'thron', 'wache', 'turnier']) assert.ok(x.hat.has(k), k);
  assert.deepEqual(x.stand.p10, [4, 10]); assert.deepEqual(x.stand.thron3, [1, 3]); assert.ok(!x.hat.has('angst') && !x.hat.has('meister') && !x.hat.has('serie3'));
  assert.ok(erfolge('y', W).includes('narr'));
  // En passant, dann Aufgabe; Legals Matt: Springer setzt matt bei weniger Material
  W = berechne({ e: o('x', 'y', '1-0', TAG, 'e2e4 a7a6 e4e5 d7d5 e5d6', 'aufgabe'), l: o('x', 'y', '1-0', TAG * 2, 'e2e4 e7e5 g1f3 d7d6 f1c4 c8g4 b1c3 g7g6 f3e5 g4d1 c4f7 e8e7 c3d5') });
  const l = erfolge('x', W); for (const k of ['ep', 'springer', 'opfer', 'blitz']) assert.ok(l.includes(k), k);
  for (const [k, e] of Object.entries(ERFOLGE)) assert.ok(e[0] && e[1] && [1, 2, 3].includes(e[2]) && 'kqrbnp'.includes(e[3]), k);
});
test('Beute: zählt Geschlagenes aus Online-Partien, auch en passant und Spaßpartien', () => {
  const g = (w, b, moves, x = {}) => ({ kind: 'online', status: 'done', w, b, res: '1-0', why: 'aufgabe', moves, n: moves.split(' ').length, end: 1e12, ...x });
  const W = berechne({ a: g('x', 'y', 'e2e4 d7d5 e4d5 d8d5 b1c3 a7a6 c3d5'), b: g('z', 'x', 'e2e4 a7a6 e4e5 d7d5 e5d6 c7d6', { end: 1e12 + 1 }), c: { kind: 'real', status: 'done', w: 'x', b: 'y', res: '1-0', end: 1e12 + 2 },
    d: g('x', 'y', 'f2f3 e7e5 g2g4 d8h4', { res: '0-1', why: 'matt', end: 1e12 + 3 }), s: g('x', 'z', 'e2e4 d7d5 e4d5', { modus: 'bauern', fen: '4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1', end: 1e12 + 4 }) });
  const x = beute('x', W); assert.deepEqual(x.n, { p: 3, n: 0, b: 0, r: 0, q: 1 }); assert.deepEqual([x.summe, x.punkte, x.partien, x.matt], [4, 12, 4, 0]); assert.deepEqual(x.mit, { p: 3, n: 1 }); assert.deepEqual(x.gegen, { y: 2, z: 2 }); assert.deepEqual(x.beste, { id: 'a', n: 2 });
  assert.equal(beute('y', W).matt, 1); assert.equal(beute('z', W).n.p, 1); assert.equal(beute('niemand', W).summe, 0);
});
