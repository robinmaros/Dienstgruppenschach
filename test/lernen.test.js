import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../public/vendor/chess.js';
import { KAPITEL, ALLE, ABSTAND, TAG, danach, faellig, faelligAb, naechste, stand, uebung, ausgang } from '../public/js/lernen.js';

const zug = z => ({ from: z.slice(0, 2), to: z.slice(2, 4), promotion: z[4] }), T = Date.UTC(2027, 0, 2, 12);
test('Jede Übung ist spielbar und erklärt', () => {
  assert.equal(new Set(ALLE.map(x => x.id)).size, ALLE.length); assert.ok(!ALLE.some(x => KAPITEL.some(k => k.k === x.id)));
  for (const x of ALLE) {
    const c = new Chess(x.fen); assert.ok(x.t && x.f && x.tipp, x.id); assert.ok(c.moves().length > 0, x.id);
    if (x.ziel) { assert.ok(x.max > 3 && x.w.length === 1 && !x.z.length, x.id); continue; }
    assert.equal(x.z.length % 2, 1, x.id); assert.equal(x.w.length, (x.z.length + 1) / 2, x.id); assert.ok(x.w.every(w => w.length > 15), x.id);
    for (const a of x.auch || []) new Chess(x.fen).move(zug(a));
    for (const z of x.z) c.move(zug(z));
    if (x.k === 'matt' || /^Matt|setzt sofort matt/.test(x.w.at(-1))) assert.ok(c.isCheckmate(), x.id);
  }
});
test('Wiederholung: Abstände wachsen, Fehler fangen von vorn an', () => {
  let s = danach(undefined, true, T); assert.deepEqual(s, { s: 1, ts: T }); assert.equal(danach(s, true, T + TAG), null); // noch nicht wieder dran
  for (let i = 2; i < ABSTAND.length + 2; i++) { const t = s.ts + ABSTAND[s.s] * TAG; s = danach(s, true, t); assert.equal(s.s, Math.min(i, ABSTAND.length - 1)); }
  assert.equal(danach(s, false, T).s, 0); assert.equal(danach({ s: 'x' }, false, T).s, 0);
  const l = { m1: { s: 0, ts: T }, m2: { s: 1, ts: T }, quatsch: { s: 0, ts: T }, m3: 'x' };
  assert.deepEqual(faellig(l, T + TAG).map(x => x.id), ['m1']); assert.deepEqual(faellig(l, T + 9 * TAG).map(x => x.id), ['m1', 'm2']); assert.ok(faelligAb(l.m1) > T); assert.deepEqual(faellig(undefined, T), []);
  assert.deepEqual(stand(l), { alle: ALLE.length, da: 2, sicher: 1 }); assert.equal(naechste(l, 'm1').id, 'm3'); assert.equal(naechste(Object.fromEntries(ALLE.map(x => [x.id, { s: 1, ts: T }])), 'm1'), null);
});
test('Ausspielen: Matt, Patt, Gewinn, Remis und Zuggrenze', () => {
  const a = (id, fen, n = 1, ich = 'w') => ausgang(uebung(id), new Chess(fen), ich, n);
  assert.equal(a('s2', '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1')[0], true); assert.match(a('s2', '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')[1], /^Patt/); assert.equal(a('s2', '8/8/8/4k3/8/8/8/Q3K3 w - - 0 1'), null); assert.equal(a('s2', '8/8/8/4k3/8/8/8/Q3K3 w - - 0 1', 20)[0], false);
  assert.equal(a('s4', '4Q3/8/4K1k1/8/8/8/8/8 w - - 0 1')[0], true); assert.equal(a('s4', '8/8/4K1k1/8/8/8/8/8 w - - 0 1')[0], false);
  assert.equal(a('s5', '8/8/8/8/4k3/8/8/4K3 b - - 0 1', 3, 'b')[0], true); assert.equal(a('s5', '4Q3/8/8/8/4k3/8/8/4K3 b - - 0 1', 3, 'b')[0], false); assert.equal(a('s8', '4k3/8/1r6/3K4/4P3/8/8/R7 b - - 0 1', 20, 'b')[0], true);
});
