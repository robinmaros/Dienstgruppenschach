import test from 'node:test';
import assert from 'node:assert/strict';
import { FRIST, AB, SCHONZEIT, laeuftAb, faellig, stand } from '../public/js/frist.js';
import { wetten } from '../public/js/taler.js';
import { berechne } from '../public/js/elo.js';
const T = SCHONZEIT + 9e8, H = 36e5;
const g = (o = {}) => ({ kind: 'online', status: 'live', w: 'a', b: 'b', turn: 'a', moves: 'e2e4 e7e5', n: 2, tc: 0, inc: 0, wt: 0, bt: 0, start: T, last: T, ...o });
test('24 Stunden ohne Zug: wer dran ist, verliert', () => {
  assert.equal(stand({ x: g() }, T + 24 * H - 1).x.status, 'live');
  const x = stand({ x: g() }, T + 24 * H).x; assert.deepEqual([x.status, x.why, x.still, x.res, x.end], ['done', 'zeit', true, '0-1', T + FRIST]);
  assert.equal(stand({ x: g({ turn: 'b', n: 3, moves: 'e2e4 e7e5 g1f3' }) }, T + 25 * H).x.res, '1-0');
  assert.equal(stand({ x: g({ last: T + 5 * H }) }, T + 25 * H).x.status, 'live'); // jeder Zug gibt wieder 24 Stunden
});
test('Nur noch der König: Remis', () => {
  assert.equal(stand({ x: g({ fen: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', moves: 'e2e4 e8d8', n: 2 }) }, T + 25 * H).x.res, '1/2-1/2');
  assert.equal(stand({ x: g({ turn: 'b', fen: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', moves: 'e2e4', n: 3 }) }, T + 25 * H).x.res, '1-0');
});
test('Kaum begonnen: Partie verschwindet, andere bleiben unberührt', () => {
  const fertig = { ...g(), status: 'done', res: '1-0' }, brett = { kind: 'real', status: 'pending', w: 'a', b: 'b', end: 1 }, r = stand({ x: g({ n: 1 }), fertig, brett }, T + 99 * H);
  assert.deepEqual(r, { fertig, brett }); assert.deepEqual(stand(null, T), {});
});
test('Mit Uhr zählt das Ende der Bedenkzeit', () => { const x = stand({ x: g({ tc: 3e5, wt: 2e5, bt: 3e5 }) }, T + 25 * H).x; assert.deepEqual([x.res, x.end, x.still], ['0-1', T + 2e5, false]); });
test('Laufende Partien von vor der Umstellung bekommen eine Schonzeit', () => {
  const alt = g({ start: AB - 1, last: AB - 90 * 24 * H }); assert.equal(laeuftAb(alt), SCHONZEIT); assert.ok(!faellig(alt, SCHONZEIT - 1)); assert.ok(faellig(alt, SCHONZEIT));
  assert.equal(laeuftAb(g({ start: AB, last: AB })), AB + FRIST);
  const spaet = g({ start: AB - 1, last: SCHONZEIT - H }); assert.equal(laeuftAb(spaet), SCHONZEIT + 23 * H);
});
test('Wetten werden abgerechnet, die Partie zählt für die Rangliste', () => {
  const pl = { c: { taler: { wette: { x: { auf: 'b', n: 10, q: 1.9, bei: 2, ts: T } } } } }, w = (o, t) => wetten(pl, stand({ x: g(o) }, t))[0];
  assert.deepEqual([w({}, T + H).stand, w({}, T + 25 * H).stand, w({}, T + 25 * H).aus, w({ turn: 'b', n: 3 }, T + 25 * H).stand, w({ n: 1 }, T + 25 * H).stand, w({ n: 1 }, T + 25 * H).aus], ['offen', 'gewonnen', 19, 'verloren', 'zurueck', 10]);
  const W = berechne(stand({ x: g() }, T + 25 * H)); assert.ok(W.stats.b.elo > W.stats.a.elo); assert.equal(W.liste.length, 1);
});
