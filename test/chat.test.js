import test from 'node:test';
import assert from 'node:assert/strict';
import { nachrichten, sauber, zuViel, nurEmoji, BEHALTEN, MAX_ZEICHEN } from '../public/js/chat.js';
import { EMOJI, emojiArt, besitzt, konto, gaben, preisVon } from '../public/js/taler.js';
import { FREI } from '../public/js/emoji.js';
import { readFileSync } from 'node:fs';
const P = { a: { chat: { x: { t: 'Hallo', ts: 5 }, y: { t: 'privat', ts: 6, g: 'g1' } } }, b: { chat: { z: { t: ' Moin  zusammen ', ts: 3 }, w: { t: 'zurück', ts: 7, g: 'g1' } } }, c: { chat: { q: { t: 'reingerufen', ts: 8, g: 'g1' }, o: { t: 'offen', ts: 9, g: 'g1', o: true }, leer: { t: '  ', ts: 9 }, kaputt: { ts: 9 } } }, d: {} };
test('Gruppe und Partie sind getrennt, alte Partienachrichten bleiben bei den Spielern', () => {
  const l = ich => nachrichten(P, 'g1', ['a', 'b'], ich).map(x => x.t); assert.deepEqual(nachrichten(P).map(x => x.t), ['Moin zusammen', 'Hallo']); assert.deepEqual(nachrichten(null), []);
  assert.deepEqual(l('a'), ['privat', 'zurück', 'offen']); assert.deepEqual(l('c'), ['offen']);
});
test('Text wird gesäubert und gekürzt', () => { assert.equal(sauber('a\n\n b\u202e c'), 'a b c'); assert.equal(sauber('x'.repeat(999)).length, MAX_ZEICHEN); assert.equal(sauber(null), ''); });
test('Alte eigene Nachrichten fallen weg', () => {
  const c = Object.fromEntries(Array.from({ length: BEHALTEN + 2 }, (_, i) => ['m' + i, { t: 'x', ts: i }])); assert.deepEqual(zuViel(c).sort(), ['m0', 'm1', 'm2']); assert.deepEqual(zuViel(undefined), []);
});
test('Nur Emojis werden groß', () => { for (const e of ['😂', '❤️', '👍🏽', '🔥🔥🔥']) assert.ok(nurEmoji(e), e); for (const e of ['Hi 😂', '1', 'ok', '😂😂😂😂']) assert.ok(!nurEmoji(e), e); });
test('Emojis im Laden: einmalig, mit Auftritt, kaufbar und verschenkbar', () => {
  const quelle = readFileSync(new URL('../public/js/emoji.js', import.meta.url), 'utf8'), z = Object.values(EMOJI).map(x => x[2]); assert.equal(new Set([...z, ...FREI]).size, z.length + FREI.length);
  for (const [k, x] of Object.entries(EMOJI)) { assert.ok(x[1] > 0 && quelle.includes(`    ${x[3]}: () =>`), k); assert.equal(emojiArt(x[2]), k); assert.ok(!k.includes('-') && preisVon('emoji-' + k) === x[1]); }
  assert.equal(emojiArt('😂'), null); assert.ok(besitzt({ kauf: { 'emoji-ufo': 1 } }, 'emoji', 'ufo')); assert.ok(!besitzt({}, 'emoji', 'ufo'));
  assert.equal(gaben({ a: { taler: { gabe: { x: { an: 'b', ware: 'emoji-ufo', ts: 1 } } } }, b: {} })[0].n, 150);
});
