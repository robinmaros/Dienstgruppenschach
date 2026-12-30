import test from 'node:test';
import assert from 'node:assert/strict';
import { meldungen, offen, text, geraet, alsText, MAX } from '../public/js/meldung.js';
const P = { a: { meldung: { x: { art: 'idee', t: 'Rätsel', ts: 5, v: 35, st: 'fertig', a: 'Ist drin', ats: 9 }, y: { art: 'fehler', t: 'Brett\n\n\n\nhängt', ts: 3, v: 35, g: 'Android, 390 × 844' } } }, b: { meldung: { z: { art: 'idee', t: 'Mehr Hüte', ts: 4, st: 'geplant' }, k1: { art: 'quatsch', t: 'x', ts: 1 }, k2: { art: 'idee', t: '  ', ts: 1 }, k3: { art: 'constructor', t: 'x', ts: 1 }, k4: null } }, c: {} };
test('Meldungen: unbeantwortete zuerst, Kaputtes fällt weg, jeder nur seine', () => {
  assert.deepEqual(meldungen(P).map(x => x.id), ['y', 'x', 'z']); assert.deepEqual(meldungen(P, 'b').map(x => x.id), ['z']); assert.deepEqual(meldungen(null), []);
  assert.deepEqual(offen(meldungen(P)).map(x => x.id), ['y', 'z']); assert.equal(meldungen({ a: { meldung: { q: { art: 'idee', t: 'x', ts: 1, st: 'toString' } } } })[0].st, '');
});
test('Text behält Absätze, Gerät ist nur grob, Weitergabe ohne Namen', () => {
  assert.equal(text(' a\u202e  b \r\n\n\n\n c '), 'a b\n\nc'); assert.equal(text('x'.repeat(9999)).length, MAX);
  assert.equal(geraet('Mozilla/5.0 (Linux; Android 14; SM-S911B)', 390, 844), 'Android, 390 × 844');
  assert.equal(alsText(meldungen(P)), 'Fehler: Brett\n\nhängt\n(Version 35, Android, 390 × 844)\n\nIdee (Wird gemacht): Mehr Hüte\n(Version 0)');
});
