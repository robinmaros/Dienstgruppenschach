import test from 'node:test';
import assert from 'node:assert/strict';
import { berechne } from '../public/js/elo.js';
import { monat, saison, meister, turnierStand, erfolge } from '../public/js/ehren.js';
import { auswerten, inWorten } from '../public/js/analyse.js';
import { analysiere } from '../public/js/engine.js';
const T = s => Date.parse(s), g = (w, b, res, end, mehr = {}) => ({ kind: 'real', status: 'done', w, b, res, end: typeof end === 'string' ? T(end) : end, ...mehr });

test('Monat richtet sich nach deutscher Zeit', () => {
  assert.equal(monat(T('2026-10-31T22:59:00Z')), '2026-10'); assert.equal(monat(T('2026-10-31T23:01:00Z')), '2026-11');
});
test('Monatswertung: 3/2/1 Punkte, höchstens 3 Partien je Gegner', () => {
  const games = {}; for (let i = 0; i < 9; i++) games['a' + i] = g('x', 'y', '1-0', `2026-10-0${i + 1}T12:00:00Z`);
  games.r = g('y', 'z', '1/2-1/2', '2026-10-10T12:00:00Z');
  assert.ok(berechne(games).vor.r.b - berechne(games).vor.r.w >= 100);
  const s = saison(berechne(games), '2026-10'), von = p => s.find(x => x.p === p);
  assert.equal(von('x').pkt, 9); assert.equal(von('x').spiele, 3);
  assert.equal(von('y').pkt, 3 + 2 + 1); // Remis gegen das inzwischen 100+ stärkere z
  assert.equal(von('z').pkt, 2); assert.equal(s[0].platz, 1);
});
test('Meister nur für abgeschlossene Monate und ab 3 Partien', () => {
  const games = { a: g('x', 'y', '1-0', '2026-10-01T12:00:00Z'), b: g('x', 'y', '1-0', '2026-10-02T12:00:00Z'), c: g('x', 'z', '1-0', '2026-10-03T12:00:00Z'), d: g('z', 'y', '1-0', '2026-11-03T12:00:00Z') };
  assert.deepEqual(meister(berechne(games), T('2026-11-20T12:00:00Z')).map(m => [m.monat, m.sieger]), [['2026-10', ['x']]]);
  assert.deepEqual(meister(berechne(games), T('2026-12-20T12:00:00Z')).map(m => m.monat), ['2026-10']);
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
  let e = erfolge('y', berechne(games)); assert.ok(e.includes('schnell') && e.includes('sieg1')); assert.ok(!erfolge('x', berechne(games)).length);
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
