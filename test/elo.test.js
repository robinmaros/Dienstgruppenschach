import test from 'node:test';
import assert from 'node:assert/strict';
import { berechne, START } from '../public/js/elo.js';
const g = (w, b, res, end, status = 'done') => ({ w, b, res, end, status });

test('Gleich starke Neulinge: Sieger +20, Verlierer -20', () => {
  const { stats, delta } = berechne({ a: g('x', 'y', '1-0', 1) });
  assert.equal(stats.x.elo, START + 20); assert.equal(stats.y.elo, START - 20);
  assert.deepEqual(delta.a, { w: 20, b: -20 });
});
test('Remis unter Gleichen ändert nichts, Unbestätigtes zählt nicht', () => {
  const { stats } = berechne({ a: g('x', 'y', '1/2-1/2', 1), b: g('x', 'y', '1-0', 2, 'pending') });
  assert.equal(stats.x.elo, START); assert.equal(stats.x.spiele, 1); assert.equal(stats.x.u, 1);
});
test('Reihenfolge folgt der Zeit, nicht der ID', () => {
  const a = berechne({ a: g('x', 'y', '1-0', 2), b: g('y', 'z', '1-0', 1) });
  assert.deepEqual(a.liste.map(([i]) => i), ['b', 'a']);
});
test('Überraschungssieg bringt mehr als Pflichtsieg', () => {
  const games = {}; for (let i = 0; i < 8; i++) games['g' + i] = g('x', 'y', '1-0', i);
  const stark = berechne({ ...games, z: g('x', 'y', '1-0', 99) }).delta.z.w;
  const schwach = berechne({ ...games, z: g('x', 'y', '0-1', 99) }).delta.z.b;
  assert.ok(schwach > stark && stark > 0);
});
