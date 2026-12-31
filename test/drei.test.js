import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess } from '../public/vendor/chess.js';
import { ableiten, fehlende } from '../public/js/drei/zuege.js';
import { berechne } from '../public/js/elo.js';
import { PRUEFUNGEN, pruefungen } from '../public/js/ehren.js';
import { REGALE, SPEZIAL, besitzt, konto } from '../public/js/taler.js';
const feld = fen => { const m = {}; for (const f of new Chess(fen, { skipValidation: true }).board().flat()) if (f) m[f.square] = f.color + f.type; return m; };
const zug = (fen, z) => { const c = new Chess(fen), vor = feld(fen), x = c.move(z); return ableiten(vor, feld(c.fen()), [x.from, x.to]); };
test('Zauberschach: jeder Zug wird aus den Stellungen erkannt', () => {
  assert.deepEqual(zug('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'O-O').turm, ['h1', 'f1']); assert.deepEqual(zug('r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1', 'O-O-O').turm, ['a8', 'd8']);
  assert.equal(zug('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'exd6').beute, 'd5');
  const u = zug('1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'axb8=N'); assert.equal(u.wird, 'n'); assert.equal(u.beute, 'b8');
  // Ganze Partien durchspielen: immer ein Zug, rückwärts nie
  let s = 5; const z = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 12; i++) { const c = new Chess(); while (!c.isGameOver() && c.history().length < 160) { const vor = feld(c.fen()), l = c.moves({ verbose: true }), x = l[z() * l.length | 0]; c.move(x); const nach = feld(c.fen()), e = ableiten(vor, nach, [x.from, x.to]); assert.ok(e, x.san); assert.equal(!!e.beute, !!x.captured); assert.equal(ableiten(nach, vor, [x.from, x.to]), null); } }
});
test('Zauberschach: Ruinen am Rand passen zur Stellung', () => {
  assert.deepEqual(fehlende(feld(new Chess().fen())), []);
  assert.deepEqual(fehlende(feld('rnb1kbnr/pppppppp/8/8/8/8/1PPPPPPP/RNBQKBNR w KQkq - 0 1')).sort(), ['bq', 'wp']);
  assert.equal(fehlende(feld('4k3/8/8/8/8/8/8/QQ2K3 w - - 0 1')).filter(x => x[0] === 'w').length, 13); // eine Dame war mal ein Bauer
});
test('Zauberschach: Statuen erwachen durch Partien, nicht durch Taler', () => {
  const g = (o = {}) => ({ kind: 'online', status: 'done', w: 'a', b: 'b', moves: 'e2e4 d7d5 e4d5 d8d5 b1c3 d5e5', n: 6, res: '1-0', why: 'aufgabe', end: 5, ...o }), stand = l => Object.fromEntries(pruefungen('a', berechne(Object.fromEntries(l.map((x, i) => ['g' + i, x])))).map(x => [x.f, x.n]));
  assert.deepEqual(stand([]), { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 }); assert.equal(stand([g()]).p, 1); assert.equal(stand([g({ kind: 'bot', b: '~4' })]).p, 0);
  assert.equal(stand([g({ moves: 'f2f3 e7e5 g2g4 d8h4', n: 4, w: 'b', b: 'a', res: '0-1', why: 'matt' })]).k, 1);
  const viele = pruefungen('a', berechne(Object.fromEntries(Array.from({ length: 40 }, (_, i) => ['g' + i, g({ end: i + 1 })])))).find(x => x.f === 'p'); assert.ok(viele.wach); assert.equal(viele.n, PRUEFUNGEN.p);
});
test('Zauberschach: kostet Taler, gehört einem danach, steht im Kontoauszug', () => {
  const W = berechne({}), t = { kauf: { 'spezial-steinschach': 5 } }, k = konto('a', { players: { a: { name: 'A', taler: t } }, games: {}, W, L: { thron: [], tage: {} }, hat: new Set(), pokale: 0, jetzt: 10 });
  assert.ok(besitzt(t, 'spezial', 'steinschach')); assert.ok(!besitzt({}, 'spezial', 'steinschach')); assert.equal(k.aus, SPEZIAL.steinschach[1]); assert.ok(REGALE.spezial);
});
test('Zauberschach wird erst bei Bedarf geladen', () => {
  const lies = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
  assert.ok(!lies('sw.js').match(/SHELL = [^;]*/)[0].includes('three')); assert.ok(!/^import .*drei\//m.test(lies('js/app.js')));
  assert.ok(lies('vendor/three.js').includes('SPDX-License-Identifier: MIT'));
});
