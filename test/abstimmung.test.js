import test from 'node:test';
import assert from 'node:assert/strict';
import { umfragen, meine, ergebnis, antworten, THRON, FRAGE, TITEL, TEXT } from '../public/js/abstimmung.js';
const P = {
  chef: { umfrage: { u: { t: 'Thron?', o: { a1: { t: 'Eins', d: 'x' }, a0: { t: 'Null' }, a2: { t: ' ' } }, eigene: true, ts: 5 }, alt: { t: 'Alt', o: {}, ts: 9, ende: 10 }, kaputt: { o: {} } }, stimme: { u: { a0: true, v1: true } } },
  ben: { vorschlag: { u: { v1: { t: 'Mein\u202e Weg', ts: 7 } } }, stimme: { u: { a0: true, weg: true } } },
  cem: { stimme: { u: { weg: true } } }, dan: { off: 'bann', vorschlag: { u: { v2: { t: 'Weg', ts: 6 } } }, stimme: { u: { a0: true } } },
};
test('Umfragen: laufende zuerst, Antworten in Reihenfolge, Vorschläge dahinter, Kaputtes und Gebannte fallen weg', () => {
  const l = umfragen(P, 'chef'); assert.deepEqual(l.map(x => x.id), ['u', 'alt']); assert.deepEqual(l[0].o.map(x => [x.k, x.t, x.von]), [['a0', 'Null', null], ['a1', 'Eins', null], ['v1', 'Mein Weg', 'ben']]);
  assert.deepEqual(umfragen({}, null), []); assert.deepEqual(umfragen(null, 'x'), []);
});
test('Ergebnis zählt mehrere Stimmen pro Person, gelöschte Antworten und Gebannte nicht', () => {
  const u = umfragen(P, 'chef')[0], e = ergebnis(P, u); assert.deepEqual(e.leute, ['chef', 'ben']); assert.deepEqual(e.je, { a0: ['chef', 'ben'], a1: [], v1: ['chef'] });
  assert.deepEqual(meine(P, 'ben', u), ['a0']); assert.deepEqual(meine(P, 'cem', u), []);
});
test('Antworten aus Text, Vorlage passt in die Grenzen', () => {
  assert.deepEqual(antworten('A: b: c\n\n Nur Titel \n:x'), [{ t: 'A', d: 'b: c' }, { t: 'Nur Titel' }, { t: ':x' }]);
  const z = THRON[1].split('\n'); assert.equal(antworten(THRON[1]).length, z.length); assert.ok(THRON[0].length <= FRAGE);
  for (const x of z) { const i = x.indexOf(':'); assert.ok(i <= TITEL && x.length - i - 2 <= TEXT, x); }
});
