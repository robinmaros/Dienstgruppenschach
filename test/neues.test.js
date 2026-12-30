import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NEUES, VERSION, neuSeit } from '../public/js/neues.js';
test('Jede Version hat ihre Neuigkeiten', () => {
  assert.equal(VERSION, +readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8').match(/schach-v(\d+)/)[1]);
  NEUES.forEach(([v, t, titel, p], i) => { assert.ok(titel && p.length && Date.parse(t) > 0, titel); if (i) { assert.ok(v < NEUES[i - 1][0]); assert.ok(Date.parse(t) < Date.parse(NEUES[i - 1][1])); } });
});
test('Jeder sieht genau, was ihm fehlt', () => {
  assert.deepEqual(neuSeit(13).map(x => x.v), NEUES.map(x => x[0]).filter(v => v > 13));
  assert.equal(neuSeit(VERSION).length, 0); assert.equal(neuSeit(0).length, NEUES.length);
  assert.ok(neuSeit(0, Date.parse('2026-12-30T15:30Z')).every(x => x.v >= 15)); assert.equal(neuSeit(0, Date.parse(NEUES[0][1])).length, 0);
  const p = a => neuSeit(14, 0, a).find(x => x.v === 15).punkte; assert.equal(p(false).length, 1); assert.equal(p(true).length, 2); assert.ok(p(true).every(x => x[0] !== '!'));
});
