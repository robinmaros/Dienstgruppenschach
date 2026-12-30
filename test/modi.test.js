import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../public/vendor/chess.js';
import { MODI, chaosReihe, zusatz, sonderende, sicht, nebelFen } from '../public/js/modi.js';
import { berechne } from '../public/js/elo.js';
import { denke, pruefe } from '../public/js/engine.js';
const spiel = (fen, z) => { const c = new Chess(fen); return z.split(' ').map(x => c.move(x)); };

test('Chaos: alle Figuren da, Läufer auf beiden Farben, Bot kann spielen', () => {
  for (let i = 0; i < 50; i++) { const r = chaosReihe(); assert.equal([...r].sort().join(''), 'bbknnqrr'); assert.notEqual(r.indexOf('b') % 2, r.lastIndexOf('b') % 2); }
  const { fen } = zusatz({ modus: 'chaos' }); assert.equal(new Chess(fen).fen(), fen); assert.ok(denke([], 2, { fen }));
});
test('Vorgabe und Bauernschlacht ergeben gültige Stellungen, Rochade nur wo Turm steht', () => {
  for (const fig of 'qrn') for (const g of 'wb') { const { fen } = zusatz({ modus: 'vorgabe', fig }, g); assert.equal(new Chess(fen).fen(), fen); assert.ok(denke([], 1, { fen })); }
  assert.equal(zusatz({ modus: 'vorgabe', fig: 'r' }, 'b').fen, '1nbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQk - 0 1');
  assert.ok(denke([], 2, { fen: zusatz({ modus: 'bauern' }).fen })); assert.deepEqual(zusatz({}), {}); assert.deepEqual(zusatz({ modus: 'quatsch' }), {});
});
test('Hügel und Drei Schachs enden richtig', () => {
  const z = spiel(undefined, 'e4 e5 Ke2 Ke7 Kd3 Kd6 Kc4 Kc6 Kd3 a6 Ke3 a5 Kf3 a4 Kg4 a3 Kf3 axb2 Ke3 h6 Kd3 h5 Kc4 h4');
  assert.equal(sonderende('huegel', z), null); assert.equal(sonderende('huegel', spiel('4k3/8/8/8/8/3K4/8/8 w - - 0 1', 'Kd4')), 'huegel'); assert.equal(sonderende('nebel', spiel('4k3/8/8/8/8/3K4/8/8 w - - 0 1', 'Kd4')), null);
  const s = 'Ra8+ Ke7 Ra7+ Ke8 Ra8+', f = '4k3/8/8/8/8/8/8/R3K3 w - - 0 1'; assert.equal(sonderende('drei', spiel(f, 'Ra8+ Ke7 Ra7+')), null); assert.equal(sonderende('drei', spiel(f, s)), 'drei');
});
test('Nebel zeigt nur Erreichbares', () => {
  const start = new Chess().fen(), s = sicht(start, 'w'); assert.ok(s.has('e4') && s.has('c3') && !s.has('e5') && !s.has('e7'));
  assert.equal(nebelFen(start, 'w').split(' ')[0], '8/8/8/8/8/8/PPPPPPPP/RNBQKBNR'); assert.equal(nebelFen(start, 'b').split(' ')[0], 'rnbqkbnr/pppppppp/8/8/8/8/8/8');
  const c = new Chess(); for (const z of ['e4', 'e5', 'Qh5', 'Nc6']) c.move(z); const n = nebelFen(c.fen(), 'w').split(' ')[0]; assert.equal(n, '8/5p1p/8/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR');
});
test('Spaßpartien zählen nicht', () => {
  const g = { w: 'a', b: 'b', res: '1-0', status: 'done', end: 1 }; const W = berechne({ x: { ...g, modus: 'nebel' }, y: g });
  assert.equal(W.stats.a.spiele, 1); assert.equal(W.liste.length, 1); assert.equal(W.spass.length, 1); assert.equal(Object.keys(MODI).length, 7);
});
test('Trainer erkennt, dass die Dame hängt', () => {
  const x = pruefe('e2e4 e7e5 d1h5 b8c6'.split(' '), 'h5h7', undefined, 150); assert.ok(x.vorher.wert - x.nachher.wert > 500); assert.equal(x.nachher.best, 'h8h7');
});
