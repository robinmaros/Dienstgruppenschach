import test from 'node:test';
import assert from 'node:assert/strict';
import { pidZu, namenFehler, namenKosten, naechsterPreis, hiess, ersterName, vomVerwalter } from '../public/js/namen.js';

const P = { ben: { name: 'Benny der Große' }, anna: { name: 'Anna' }, juergen: { name: 'Jürgen', off: true } };
test('Namen: Anmeldung mit neuem und erstem Namen', () => {
  assert.equal(pidZu(P, 'benny der grosse '), 'ben'); assert.equal(pidZu(P, 'Ben'), 'ben'); assert.equal(pidZu(P, 'ANNA'), 'anna'); assert.equal(pidZu(P, 'Neuer Kollege'), 'neuer-kollege'); assert.equal(pidZu(P, ' !! '), ''); assert.equal(pidZu(null, 'Ben'), 'ben');
});
test('Namen: nichts doppelt, auch keine ersten Namen anderer', () => {
  for (const n of ['Ben', 'benny  der große', 'Jürgen', 'Juergen']) assert.match(namenFehler(P, 'anna', n), /vergeben/, n);
  assert.match(namenFehler(P, 'anna', 'Anna'), /schon der/); assert.match(namenFehler(P, 'anna', '😀'), /Zeichen/); assert.match(namenFehler(P, 'anna', 'x'.repeat(25)), /Zeichen/);
  assert.equal(namenFehler(P, 'anna', 'ANNA'), null); assert.equal(namenFehler(P, 'ben', 'Ben'), null); assert.equal(namenFehler(P, 'anna', 'Änne'), null);
});
test('Namen: erste Änderung frei, danach 100 Taler, alter Name 30 Tage sichtbar', () => {
  const t = { name: { b: { von: 'B', auf: 'C', ts: 2e9 }, a: { von: 'A', auf: 'B', ts: 1e9 } } };
  assert.deepEqual([naechsterPreis(null), namenKosten(null), naechsterPreis({ name: { a: t.name.a } }), namenKosten({ name: { a: t.name.a } }), namenKosten(t)], [0, 0, 100, 0, 100]);
  assert.equal(hiess(t, 2e9 + 1), 'B'); assert.equal(hiess(t, 2e9 + 31 * 864e5), null); assert.equal(hiess(null, 1), null);
});
test('Namen: Verwalter setzt zurück, ohne Kosten und ohne den alten Namen zu zeigen', () => {
  const a = { von: 'Ben', auf: 'Mist', ts: 1e9 }, v = { von: 'Mist', auf: 'Ben', ts: 2e9, admin: true }, t = { name: { a, v } };
  assert.equal(ersterName(t), 'Ben'); assert.equal(ersterName(null), null); assert.equal(hiess(t, 2e9 + 1), null); assert.equal(vomVerwalter(t), v); assert.equal(vomVerwalter({ name: { a } }), null);
  assert.equal(namenKosten(t), 0); assert.equal(naechsterPreis(t), 100); assert.equal(naechsterPreis({ name: { v } }), 0);
});
