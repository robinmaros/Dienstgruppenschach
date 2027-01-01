import test from 'node:test';
import assert from 'node:assert/strict';
import { FESTE, fest, imLaden, kekse, keksTaler, keksSpruch, SPRUECHE } from '../public/js/feste.js';
import { REGALE, konto } from '../public/js/taler.js';

const um = s => Date.parse(s);
test('Feste beginnen und enden um Mitternacht deutscher Zeit, jedes Jahr wieder', () => {
  assert.equal(fest(um('2026-12-31T22:59Z')), null); assert.equal(fest(um('2026-12-31T23:00Z')).k, 'neujahr');
  assert.equal(fest(um('2027-01-08T22:59Z')).rest, 0); assert.equal(fest(um('2027-01-08T23:00Z')), null); assert.equal(fest(um('2028-01-02T12:00Z')).rest, 6);
});
test('Waren der Feste gibt es wirklich und nur in ihrer Zeit', () => {
  for (const f of Object.values(FESTE)) for (const w of f.waren) { const [r, k] = w.split('-'); assert.ok(REGALE[r][1][k][1] > 0, w); assert.ok(imLaden(w, um(`2027-${f.von}T12:00Z`)) && !imLaden(w, um('2027-02-20T12:00Z')), w); }
  assert.ok(imLaden('bild-hund', um('2027-06-01T12:00Z')));
});
test('Glückskeks: einer pro Tag, nur in der Neujahrswoche, Schummeln zählt nicht', () => {
  const a = um('2027-01-02T10:00Z'), t = { keks: { '2027-01-02': a, '2027-01-03': a, '2027-01-04': 'x', '2027-01-09': um('2027-01-09T10:00Z'), quatsch: a } };
  assert.deepEqual(kekse(t, 'p').map(x => x.tag), ['2027-01-02']); assert.deepEqual(kekse(undefined, 'p'), []);
  const c = konto('p', { players: { p: { taler: t } }, games: {}, W: { liste: [], spass: [], stats: {} }, L: { thron: [] }, hat: new Set(), pokale: 0, jetzt: a }); assert.equal(c.stand, keksTaler('p', '2027-01-02')); assert.equal(c.posten.length, 1);
  const tage = [1, 2, 3, 4, 5, 6, 7, 8].map(d => `2027-01-0${d}`), n = []; for (let i = 0; i < 300; i++) { const p = 'p' + i; assert.equal(new Set(tage.map(x => keksSpruch(p, x))).size, 8); n.push(...tage.map(x => keksTaler(p, x))); }
  assert.ok(n.every(x => (x >= 4 && x <= 12) || x === 30)); const o = n.filter(x => x === 30).length / n.length; assert.ok(o > .04 && o < .13, String(o)); assert.ok(SPRUECHE.every(s => s.length < 90));
});
