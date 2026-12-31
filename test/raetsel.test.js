import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../public/vendor/chess.js';
import { raetselAm, pruefeZug, lies, EINS, ZWEI } from '../public/js/raetsel.js';
import { konto, raetselTage, serie, botTage, botRest, tagVon, LOHN } from '../public/js/taler.js';
import { auszug } from '../public/js/konto.js';

// Erste Züge, nach denen es gegen jede Antwort ein Matt in 1 gibt; bricht bei der ersten Rettung ab
const erzwingt = fen => { const c = new Chess(fen); return c.moves({ verbose: true }).filter(m => { c.move(m); const ok = !c.isGameOver() && c.moves().every(a => { c.move(a); const j = c.moves().some(z => z.endsWith('#')); c.undo(); return j; }); c.undo(); return ok; }).map(m => m.lan); };
const matt = fen => new Chess(fen).moves({ verbose: true }).filter(m => m.san.endsWith('#')).map(m => m.lan);
test('jede Stellung hat genau eine Lösung', () => {
  assert.equal(new Set([...EINS, ...ZWEI]).size, EINS.length + ZWEI.length);
  for (const z of EINS) { const r = lies(z); assert.deepEqual(matt(r.fen), [r.loesung], z); }
  for (const z of ZWEI) { const r = lies(z); assert.deepEqual(matt(r.fen), [], z); assert.deepEqual(erzwingt(r.fen), [r.loesung], z); }
});
test('jeden Tag ein anderes Rätsel, auch über Silvester und Zeitumstellung', () => {
  const tage = Array.from({ length: 364 }, (_, i) => new Date(Date.parse('2026-12-28') + i * 864e5).toISOString().slice(0, 10));
  assert.equal(new Set(tage.map(t => raetselAm(t).fen)).size, 364);
  assert.deepEqual(tage.slice(0, 7).map(t => raetselAm(t).art), [1, 2, 1, 2, 1, 2, 2]);
  assert.ok(raetselAm('2040-03-01').fen);
});
test('falscher Zug: die Antwort verhindert das Matt', () => {
  const { fen, loesung: gut } = lies(ZWEI[0]); assert.ok(pruefeZug(new Chess(fen), gut, 2).richtig); let n = 0;
  for (const m of new Chess(fen).moves({ verbose: true })) if (m.lan !== gut) { const c = new Chess(fen), x = pruefeZug(c, m.lan, 2); if (!x.antwort) continue; c.move(x.antwort.lan); assert.ok(!c.moves().some(z => z.endsWith('#'))); n++; }
  assert.ok(n > 3);
});

// Zeitraum vor dem Start der Aufgaben, sonst kämen deren Taler dazu
const T = Date.parse('2026-11-29T12:00Z'), D = 864e5, tage = (von, n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [tagVon(T + (von + i) * D), T + (von + i) * D]));
const rechne = taler => { const c = { players: { a: { name: 'A', taler } }, games: {}, W: { liste: [], spass: [], stats: {} }, L: { thron: [] }, hat: new Set(), pokale: 0, jetzt: T + 40 * D, admin: 'a' }; return [konto('a', c), auszug('a', c)]; };
test('Rätsel: 5 Taler, jeder siebte Tag in Folge 15 extra', () => {
  assert.equal(rechne({ raetsel: tage(0, 6) })[0].stand, 30); assert.equal(rechne({ raetsel: tage(0, 14) })[0].stand, 14 * 5 + 30);
  assert.equal(rechne({ raetsel: { ...tage(0, 6), ...tage(7, 6) } })[0].stand, 60);
  assert.equal(rechne({ raetsel: { '2026-11-30': T, quatsch: T, '2026-11-29': 'x' } })[0].stand, 0);
  const t = { raetsel: tage(0, 3) }; assert.equal(serie(t, T + 2 * D), 3); assert.equal(serie(t, T + 3 * D), 3); assert.equal(serie(t, T + 4 * D), 0); assert.equal(serie(undefined, T), 0);
  assert.equal(raetselTage(t).length, 3);
});
test('Bot des Tages: je nach Stärke, einmal am Tag, der Auszug stimmt', () => {
  const t = { bot: { '2026-11-29': { s: 3, ts: T }, '2026-11-30': { s: 9, ts: T + D }, '2026-12-01': { s: 4, ts: T } }, raetsel: tage(0, 7) };
  assert.deepEqual(botTage(t).map(x => x.n), [LOHN.bot[3]]); assert.equal(botRest(t, 4, T), 4); assert.equal(botRest(t, 1, T), 0); assert.equal(botRest(t, 1, T + D), 3); assert.equal(botRest(undefined, 4, T), 10);
  const [k, a] = rechne(t); assert.equal(k.stand, 6 + 35 + 15); assert.equal(a[0].stand, k.stand); assert.equal(a.reduce((s, x) => s + x.n, 0), k.stand);
});
