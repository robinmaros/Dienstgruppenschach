import test from 'node:test';
import assert from 'node:assert/strict';
import { berechne } from '../public/js/elo.js';
import { leiter } from '../public/js/ehren.js';
import { MODI } from '../public/js/modi.js';
import { konto, preisVon, besitzt } from '../public/js/taler.js';
import { pass, thema, aufgaben, kaeuflich, laeuft, restTage, wocheRest, THEMEN, STUFEN, GOLDPREIS, PKT } from '../public/js/pass.js';

const D = 864e5, T = Date.UTC(2027, 0, 4, 11), real = (w, b, res, end, x = {}) => ({ kind: 'real', status: 'done', w, b, res, end, ...x }); // T: Montag
const p = (wer, games, t, jetzt = T + 40 * D) => pass(wer, { W: berechne(games), t, jetzt });
const viele = (n, ab = T) => Object.fromEntries(Array.from({ length: n }, (_, i) => ['v' + ab + i, real(i % 2 ? 'a' : 'b', i % 2 ? 'b' : 'a', '1-0', ab + Math.floor(i / 2) * D + i)]));

test('Dienstpass: Punkte für Sieg, Niederlage, Remis und Spaßpartie, nichts vor dem Start', () => {
  const G = { alt: real('a', 'b', '1-0', Date.UTC(2026, 11, 31, 22, 59)), s: real('a', 'b', '1-0', Date.UTC(2026, 11, 31, 23, 1)) }, s = p('a', G).saisons;
  assert.deepEqual(Object.keys(s), ['2027-01']); assert.equal(s['2027-01'].punkte, 100); assert.equal(p('b', G).saisons['2027-01'].punkte, 70);
  assert.equal(p('a', { r: real('a', 'b', '1/2-1/2', T) }).partie.r, 85); assert.equal(p('a', { m: real('a', 'b', '0-1', T, { modus: 'drei' }) }).partie.m, 40);
  assert.ok(!laeuft(Date.UTC(2026, 11, 31, 22, 59)) && laeuft(Date.UTC(2026, 11, 31, 23)));
});
test('Dienstpass: Tagesgrenzen und schnell aufgegebene Partien', () => {
  const G = {}; for (let i = 0; i < 4; i++) G['b' + i] = real('a', 'b', '0-1', T + i); for (let i = 0; i < 4; i++) G['c' + i] = real('a', 'c', '0-1', T + 9 + i);
  const r = p('a', G), ohne = Object.values(r.partie).reduce((x, y) => x + y, 0) - r.saisons['2027-01'].punkte; assert.equal(ohne, 0);
  const auf = aufgaben(Math.floor((T / D + 3) / 7)); assert.ok(r.saisons['2027-01'].punkte <= 5 * 70 + auf.length * PKT.aufgabe);
  const kurz = { k: { kind: 'online', status: 'done', w: 'a', b: 'b', res: '1-0', why: 'aufgabe', n: 4, moves: 'e2e4 e7e5 d2d4 d7d5', end: T } }; assert.deepEqual(p('a', kurz).saisons, {});
});
test('Dienstpass: Belohnungen, Goldspur rückwirkend, Preis nie voll übertroffen', () => {
  for (let i = 0; i < 6; i++) { const m = `2027-0${i + 1}`, t = thema(m), summe = x => Object.values(x).filter(y => typeof y === 'number').reduce((a, b) => a + b, 0); assert.ok(summe(t.gold) <= GOLDPREIS); for (let s = 1; s <= STUFEN; s++) assert.ok(t.frei[s] || t.gold[s], `Stufe ${s}`); }
  for (const t of THEMEN) for (const w of [...t.frei, ...t.gold]) { assert.ok(preisVon(w) > 0, w); assert.ok(besitzt(null, ...w.split('-'), new Set([w]))); }
  const G = viele(40), frei = p('a', G), jan = frei.saisons['2027-01']; assert.equal(jan.stufe, 20); assert.equal(frei.taler, 150); assert.deepEqual([...frei.waren].sort(), [...THEMEN[0].frei].sort());
  const gold = p('a', G, { pass: { '2027-01': T + 20 * D } }); assert.equal(jan.stufe, 20); assert.equal(thema('2027-01').frei[20], 'design-winter'); assert.equal(thema('2027-02').frei[20], 'bild-clown'); assert.equal(gold.waren.size, 8); assert.equal(gold.aus, 200); assert.equal(gold.taler, 330);
  const zuSpaet = p('a', G, { pass: { '2027-01': T + 35 * D } }); assert.equal(zuSpaet.aus, 0); assert.equal(zuSpaet.waren.size, 4); // nach Saisonende geht nichts mehr
  const nichts = p('a', {}, { pass: { '2027-01': T } }); assert.equal(nichts.aus, 200); assert.equal(nichts.waren.size, 0);
  const W = berechne({}), k = konto('a', { players: { a: { name: 'A' } }, games: {}, W, L: leiter(W, T), hat: [], pokale: 0, jetzt: T, pass: { taler: 330, aus: 200 } }); assert.equal(k.stand, 130); assert.equal(k.ein.pass, 330);
});
test('Dienstpass: Themen wiederholen sich, Doppeltes gibt Taler', () => {
  const april = Date.UTC(2027, 3, 1, 11), r = p('a', { ...viele(40), ...viele(40, april) }, undefined, april + 40 * D);
  assert.equal(thema('2027-04').k, 'winter'); assert.equal(r.waren.size, 4); assert.equal(r.taler, 2 * 150 + 4 * 5);
});
test('Dienstpass: Wochenaufgaben aus den Zügen, gleiche für alle, alle Arten gibt es', () => {
  const alle = new Map(); for (let w = 0; w < 300; w++) { const l = aufgaben(w); assert.equal(l.length, 3); for (const a of l) alle.set(a[0], a); }
  assert.equal(alle.size, 20); for (const [k] of alle) if (k.startsWith('m-')) assert.ok(MODI[k.slice(2)], k);
  const zuege = 'e2e4 d7d5 e4d5 d8d5 b1c3 d5e5 f1e2 c8g4 g1f3 e5a5 e1g1 b8c6', g = (id, w, b, end, x = {}) => [id, { kind: 'online', status: 'done', w, b, res: '1-0', why: 'aufgabe', n: 12, moves: zuege, end, ...x }];
  const stand = (k, G, ab) => { for (let w = 2975; w < 3100; w++) if (aufgaben(w).some(a => a[0] === k)) { const mo = (w * 7 - 3) * D + 11 * 36e5, l = p('a', Object.fromEntries(G(mo)), undefined, mo + D).woche; return l.find(a => a.k === k); } };
  assert.equal(stand('schach', mo => [g('q1', 'b', 'a', mo)]).n, 1); assert.equal(stand('roch', mo => [g('q2', 'a', 'b', mo), g('q3', 'a', 'b', mo + 1)]).fertig, true); assert.equal(stand('bauern', mo => [g('q4', 'a', 'b', mo)]).n, 1);
  assert.equal(stand('leute', mo => [g('q5', 'a', 'b', mo), g('q6', 'a', 'b', mo + 1)]).n, 1); assert.equal(stand('tage', mo => [g('q7', 'a', 'b', mo), g('q8', 'a', 'b', mo + D)]).fertig, true);
  assert.equal(stand('neu', mo => [g('q9', 'a', 'b', mo - 5 * D), g('q10', 'a', 'b', mo)]).fertig, false); assert.equal(stand('neu', mo => [g('q9', 'a', 'b', mo - 15 * D), g('q10', 'a', 'b', mo)]).fertig, true);
  assert.equal(stand('m-nebel', mo => [g('q11', 'a', 'b', mo, { modus: 'nebel' })]).fertig, true);
});
test('Dienstpass: Fristen und Laden nach deutscher Zeit', () => {
  assert.equal(restTage(Date.UTC(2027, 0, 31, 12)), 1); assert.equal(restTage(Date.UTC(2027, 1, 1, 12)), 28); assert.equal(restTage(Date.UTC(2026, 11, 31, 23, 30)), 31);
  assert.equal(wocheRest(T), 7); assert.equal(wocheRest(T + 6 * D), 1); assert.equal(wocheRest(T + 7 * D), 7);
  assert.ok(!kaeuflich('bild-elch', T) && kaeuflich('bild-elch', Date.UTC(2027, 1, 2)) && !kaeuflich('bild-clown', Date.UTC(2027, 1, 2)) && kaeuflich('bild-hund', T));
});
