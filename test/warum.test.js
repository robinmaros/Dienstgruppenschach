import test from 'node:test';
import assert from 'node:assert/strict';
import { erklaere, lohnt, inWort, MERKE } from '../public/js/warum.js';
import { analysiere } from '../public/js/engine.js';
const f = (gespielt, besser, vorher, nachher) => ({ gespielt, besser, vorher, nachher });
test('Schlagfolgen: ungedeckt, gedeckt, Tausch', () => {
  assert.equal(lohnt('4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1', 'd5'), 9); assert.equal(lohnt('4k3/8/4p3/3p4/8/8/8/3QK3 w - - 0 1', 'd5'), 0); assert.equal(lohnt('4k3/8/8/8/8/8/8/4K3 w - - 0 1', 'd5'), 0);
});
test('Schäfermatt: droht Matt, besserer Zug verhindert es', () => {
  const e = erklaere('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', f('g8f6', 'g7g6', 0, -29999), ['h5f7'], ['g7g6', 'h5f3']);
  assert.match(e.schlecht, /sofort vorbei: Dame schlägt auf f7 und setzt matt/); assert.match(e.gut, /verhindert das Matt/); assert.equal(e.merke, MERKE.matt);
});
test('Hängende Figur und Gabel werden erkannt', () => {
  let e = erklaere('4k3/8/2p5/8/8/8/3Q4/4K3 w - - 0 1', f('d2d5', 'd2d4', 800, -100), ['c6d5'], ['d2d4']);
  assert.match(e.schlecht, /Die Dame steht auf d5 im Angriff: Der Bauer auf c6 kann sie schlagen, und niemand deckt sie\. Das kostet 9 Punkte/);
  e = erklaere('r3k3/7p/8/3N4/8/8/8/4K3 b - - 0 1', f('h7h6', 'e8d7', 500, 0), ['d5c7', 'e8e7', 'c7a8'], ['e8d7']); assert.match(e.schlecht, /Gabel: Springer nach c7 greift gleichzeitig den König auf e8 und den Turm auf a8 an/);
});
test('Patt wird erklärt', () => {
  const e = erklaere('7k/8/6K1/8/8/8/8/5Q2 w - - 0 1', f('f1f7', 'f1f8', 29999, 0), [], ['f1f8']); assert.match(e.schlecht, /Patt, also Remis/); assert.match(e.gut, /setzt sofort matt/);
});
test('Engine liefert zu jedem Fehler beide Zugfolgen', () => {
  const l = [...analysiere('e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7'.split(' '), 60)].at(-1).linien; assert.deepEqual(l[5].schlecht, ['h5f7']); assert.equal(l[5].gut.length, 5);
});
