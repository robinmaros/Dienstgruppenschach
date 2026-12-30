import test from 'node:test';
import assert from 'node:assert/strict';
import { lade, perft, denke } from '../public/js/engine.js';
const P = [[undefined, 4, 197281], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238], ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467], ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379]];
for (const [f, t, n] of P) test(`Zuggenerator ${n}`, () => { lade(f); assert.equal(perft(t), n); });
test('Findet Matt in 1 auf Mittel und Stark', () => { for (const s of [3, 4]) assert.equal(denke([], s, { fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1' }), 'a1a8'); });
test('Findet Matt in 2', () => assert.equal(denke([], 4, { fen: 'kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1' }), 'a1a6'));
test('Nimmt die hängende Dame', () => assert.equal(denke([], 4, { fen: '4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1', zeit: 300 }), 'e4d5'));
