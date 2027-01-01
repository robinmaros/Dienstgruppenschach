import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../public/vendor/chess.js';
import { partieInfo } from '../public/js/partieinfo.js';
import { tagVon, monat, monatsname } from '../public/js/zeit.js';
import { zusatz } from '../public/js/modi.js';
// Die frühere, langsame Fassung mit chess.js als Vergleich
function genau(g) {
  const MAT = { p: 1, n: 3, b: 3, r: 5, q: 9 }, r = { moves: g.moves, matt: null, klein: {}, ep: {}, zweiD: {}, mat: 0, schlag: [], schach: { w: 0, b: 0 }, roch: {}, um: {} }, c = new Chess(g.fen || undefined); let z;
  for (const u of g.moves.split(' ').filter(Boolean)) {
    z = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    if (/[+#]$/.test(z.san)) r.schach[z.color]++; if (/[kq]/.test(z.flags)) r.roch[z.color] = true; if (z.promotion) r.um[z.color] = true;
    if (z.captured) r.schlag.push([z.color, z.captured, z.piece]);
    if (z.promotion && z.promotion !== 'q') r.klein[z.color] = true; if (z.flags.includes('e')) r.ep[z.color] = true;
    if (z.promotion === 'q' && c.fen().split(' ')[0].split(z.color === 'w' ? 'Q' : 'q').length > 2) r.zweiD[z.color] = true;
  }
  for (const x of c.fen().split(' ')[0]) if (MAT[x.toLowerCase()]) r.mat += MAT[x.toLowerCase()] * (x < 'a' ? 1 : -1);
  if (g.why === 'matt') r.matt = z ? z.promotion || z.piece : null;
  return r;
}
test('Schnelles Nachspielen liefert genau dasselbe wie chess.js, auch in den Spaßmodi', () => {
  let s = 11; const z = () => (s = (s * 16807) % 2147483647) / 2147483647, kam = { roch: 0, ep: 0, klein: 0, zweiD: 0, um: 0, matt: 0 };
  const arten = [{}, {}, {}, { modus: 'chaos' }, { modus: 'bauern' }, { modus: 'vorgabe', fig: 'r' }, { modus: 'vorgabe', fig: 'q' }];
  for (let i = 0; i < 140; i++) {
    const a = arten[i % arten.length], fen = a.modus ? zusatz(a, i % 2 ? 'w' : 'b').fen : undefined, c = new Chess(fen), m = [];
    while (m.length < 160 && !c.isGameOver()) { const l = c.moves({ verbose: true }), gut = l.filter(x => /[kqep]/.test(x.flags)), x = gut.length && z() < .5 ? gut[z() * gut.length | 0] : l[z() * l.length | 0]; c.move(x); m.push(x.from + x.to + (x.promotion || '')); }
    const g = { fen, moves: m.join(' '), why: c.isCheckmate() ? 'matt' : 'remis' }, r = partieInfo(g); assert.deepEqual(r, genau(g), `Partie ${i}`);
    for (const k of ['roch', 'ep', 'klein', 'zweiD', 'um']) kam[k] += Object.keys(r[k]).length; if (r.matt) kam.matt++;
  }
  for (const [k, n] of Object.entries(kam)) assert.ok(n > 0, k + ' kam nie vor');
  assert.equal(partieInfo({}).mat, 0); assert.deepEqual(partieInfo({ moves: 'e2e4 quatsch' }).schlag, []);
});
test('Tag und Monat stimmen auch um Mitternacht und bei der Zeitumstellung', () => {
  const F = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' });
  for (const t of ['2026-12-31T22:59:59Z', '2026-12-31T23:00:00Z', '2027-03-28T00:59Z', '2027-03-28T01:01Z', '2027-10-31T00:30Z', '2027-10-31T01:30Z', '2027-10-31T22:59Z', '2027-10-31T23:01Z']) { const x = Date.parse(t); assert.equal(tagVon(x), F.format(x)); assert.equal(tagVon(x + 1), F.format(x + 1)); assert.equal(monat(x), F.format(x).slice(0, 7)); }
  assert.equal(monat(Date.parse('2026-12-31T23:30Z')), '2027-01'); assert.equal(monatsname('2027-01'), 'Januar 2027');
});
