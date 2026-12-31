import test from 'node:test';
import assert from 'node:assert/strict';
import { berechne } from '../public/js/elo.js';
import { leiter, erfolgsstand } from '../public/js/ehren.js';
import { konto } from '../public/js/taler.js';
import { auszug } from '../public/js/konto.js';
import { AB, PREIS, gruppe, herausforderung, noetig, stand, tagesaufgabe } from '../public/js/aufgaben.js';
const H = 36e5, D = 24 * H, MO = Date.UTC(2027, 0, 4, 11), WO = Math.floor((Date.parse('2027-01-04') / D + 3) / 7); // Montag, 4. Januar
const KURZ = 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8c5 b1c3 d7d6', MATT = 'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5f7';
const g = (w, b, res, end, o = {}) => ({ kind: 'online', status: 'done', w, b, res, end, moves: KURZ, n: 10, why: 'aufgabe', ...o });
const lauf = (p, l, { t = {}, jetzt = MO + 6 * D } = {}) => { const W = berechne(Object.fromEntries(l.map((x, i) => ['g' + String(i).padStart(3, '0'), x]))), L = leiter(W, jetzt); return { ...stand(p, { W, L, t, jetzt }), W, L }; };
const hat = (r, k) => r.posten.filter(x => x.k[0] === k);
test('Tagesaufgabe: vier Tage allein machbar, im Wechsel, für alle gleich', () => {
  const l = Array.from({ length: 56 }, (_, i) => tagesaufgabe(new Date(Date.parse('2027-01-04') + i * D).toISOString().slice(0, 10)));
  for (let w = 0; w < 8; w++) assert.equal(l.slice(w * 7, w * 7 + 7).filter(x => !x[3]).length, 4);
  assert.equal(new Set(l.filter(x => x[3]).map(x => x[0])).size, 8); assert.equal(l[0][0], 'raetsel'); assert.equal(l[2][0], 'bot');
});
test('Rätsel, Bot und Wochenbonus nach fünf Tagen; vor dem Start zählt nichts', () => {
  const tag = i => new Date(MO + i * D).toISOString().slice(0, 10), t = { raetsel: { [tag(0)]: MO, [tag(1)]: MO + D, [tag(4)]: MO + 4 * D, '2026-12-28': Date.UTC(2026, 11, 28, 9) }, bot: { [tag(2)]: { s: 1, ts: MO + 2 * D }, [tag(6)]: { s: 4, ts: MO + 6 * D } } };
  let r = lauf('a', [], { t }); assert.equal(hat(r, 't').length, 4); assert.equal(hat(r, 'b').length, 0); assert.equal(r.woche.tage, 4); // Dienstag wäre eine Partie nötig gewesen
  const di = tagesaufgabe(tag(1)), viel = Array.from({ length: 4 }, (_, i) => g('a', 'b', '1-0', MO + D + i, { moves: 'e2e4 d7d5 e4d5 d8d5 b1c3 d5e5 g1e2 b8c6 d2d4 e5a5 d4d5 c6e5 c1d2 e5f3 g2f3', n: 15, ...(di[0] === 'spass' ? { modus: 'chaos' } : {}) }));
  r = lauf('a', viel, { t }); assert.equal(hat(r, 'b').length, r.woche.tage >= 5 ? 1 : 0); assert.equal(noetig(WO), 5); assert.equal(noetig(WO - 1), 3);
  assert.equal(lauf('a', [g('a', 'b', '1-0', Date.UTC(2026, 11, 30, 9))], { jetzt: Date.UTC(2026, 11, 31, 9) }).posten.length, 0); assert.equal(lauf('a', [], { jetzt: Date.UTC(2026, 11, 31, 9) }).laeuft, false);
});
test('Gruppen: nach Elo am Montag, unter der Woche fest', () => {
  const vor = []; ['a', 'b', 'c', 'd', 'e', 'f'].forEach((p, i, l) => l.slice(i + 1).forEach((q, j) => vor.push(g(p, q, '1-0', MO - 5 * D + vor.length * 6e4))));
  const W = berechne(Object.fromEntries(vor.map((x, i) => ['v' + String(i).padStart(2, '0'), x])));
  assert.deepEqual(['a', 'b', 'c', 'd', 'e', 'f', 'neu'].map(p => gruppe(p, W, WO)), [2, 2, 1, 1, 0, 0, 0]);
  const spaeter = [...vor, ...Array.from({ length: 9 }, (_, i) => g('f', 'a', '1-0', MO + i * H / 9))], W2 = berechne(Object.fromEntries(spaeter.map((x, i) => ['v' + String(i).padStart(2, '0'), x])));
  assert.equal(gruppe('f', W2, WO), 0); assert.equal(gruppe('f', W2, WO + 1), 2);
  for (const s of [0, 1, 2]) assert.equal(new Set([0, 1, 2, 3].map(i => herausforderung(s, WO + i)[0])).size, 4);
  assert.ok(PREIS.herausforderung[0] < PREIS.herausforderung[1] && PREIS.herausforderung[2] === 2 * PREIS.herausforderung[0]);
});
test('Schwere Aufgaben erkennen, was wirklich passiert ist', async () => {
  const { info } = await import('../public/js/ehren.js'), alle = [0, 1, 2, 3].map(w => herausforderung(2, w)), a = k => alle.find(x => x[0] === k)[3], x = (id, moves, o = {}) => { const q = g('a', 'b', '1-0', 1, { moves, n: moves.split(' ').length, why: 'matt', ...o }); return { g: q, f: 'w', i: info(id, q), sieg: true, nieder: false }; };
  const oper = 'e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8';
  assert.equal(a('ohnedame')(x('o1', oper)), 1); assert.equal(a('ohneroch')(x('o1', oper)), 0); assert.equal(a('schnell')(x('o1', oper)), 1); assert.equal(a('matt3')(x('o1', oper)), 0);
  assert.equal(a('ohnedame')(x('o2', MATT)), 0); assert.equal(a('ohneroch')(x('o2', MATT)), 1); assert.equal(a('ohneroch')({ ...x('o2', MATT), sieg: false }), 0);
});
test('Thron: fordern zählt auch bei Niederlage, verteidigen nur gegen zwei verschiedene', () => {
  const start = g('k', 'z', '1-0', MO - 9 * D), l = [start, g('k', 'a', '1-0', MO), g('k', 'a', '1-0', MO + H), g('b', 'k', '1/2-1/2', MO + 2 * H)];
  assert.equal(hat(lauf('a', l), 'f').length, 1); assert.equal(hat(lauf('k', l.slice(0, 3)), 'v').length, 0); assert.equal(hat(lauf('k', l), 'v').length, 1); assert.equal(hat(lauf('k', l), 'f').length, 0);
  const sturz = [start, g('k', 'a', '0-1', MO)]; assert.equal(hat(lauf('a', sturz), 'f').length, 1); assert.equal(lauf('k', sturz).woche.wehr.size, 0);
  assert.equal(lauf('a', [start, g('k', 'a', '1-0', MO, { n: 4, moves: 'e2e4 e7e5 g1f3 b8c6' })]).posten.length, 0); // abgesprochenes Aufgeben
  assert.equal(hat(lauf('a', [start, g('k', 'a', '1-0', MO, { modus: 'chaos' })]), 'f').length, 0);
});
test('Aufgaben stehen im Kontoauszug und die Summe stimmt', () => {
  const l = [g('k', 'z', '1-0', MO - 9 * D), g('k', 'a', '1-0', MO), g('a', 'b', '1-0', MO + D, { moves: MATT, n: 7, why: 'matt' }), g('k', 'b', '1-0', MO + D)], games = Object.fromEntries(l.map((x, i) => ['g' + i, x])), W = berechne(games), jetzt = MO + 3 * D, L = leiter(W, jetzt), players = Object.fromEntries('kabz'.split('').map(p => [p, { name: p }]));
  for (const p of 'kab') { const c = { players, games, W, L, hat: erfolgsstand(p, W, {}, L, jetzt).hat, pokale: 0, jetzt, admin: 'z' }, k = konto(p, c), z = auszug(p, c); assert.equal(z[0].stand, k.stand); assert.ok(k.ein.aufgaben > 0, p); assert.equal(z.filter(x => x.art === 'aufgabe').reduce((a, x) => a + x.n, 0), k.ein.aufgaben); }
  assert.equal(AB, '2027-01-01');
});
