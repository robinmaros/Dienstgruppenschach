import test from 'node:test';
import assert from 'node:assert/strict';
import { gruss, begruessung, schluss, schritte } from '../public/js/tour.js';
const x = { name: 'Kim', stunde: 9, platz: 0, siege: 0, leute: 4, koenig: 'Alex' };
test('Begrüßung passt zu Uhrzeit und Stand', () => {
  assert.equal(gruss('Kim', 9), 'Guten Morgen, Kim!'); assert.equal(gruss('Kim', 20), 'Guten Abend, Kim!'); assert.equal(gruss('Kim', 2), 'Na Kim, Nachtschicht?');
  assert.match(begruessung(x), /4 Leute sind schon da, und auf dem Thron sitzt gerade Alex/); assert.match(begruessung({ ...x, koenig: null }), /Thron ist noch frei/);
  assert.match(begruessung({ ...x, platz: 3, siege: 1 }), /Platz 3 und hast schon 1 Sieg /); assert.match(begruessung({ ...x, platz: 1, siege: 2, leute: 1 }), /mit 2 Siegen. Eine Person will/);
});
test('Letzter Schritt nennt das Nächstliegende', () => {
  assert.equal(schluss({ ...x, ruf: 'Alex', dran: 1 }).a, 'spielen'); assert.equal(schluss({ ...x, leute: 0 }).a, 'einladen'); assert.equal(schluss({ ...x, platz: 3, vor: 'Jule' }).v, 'vor');
  assert.equal(schluss({ ...x, platz: 1 }).v, '*'); assert.equal(schritte(x).length, 6); assert.equal(schritte({ ...x, admin: true })[4].liste.length, 7);
});
