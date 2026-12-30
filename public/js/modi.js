// Spaß-Modi abseits der Rangliste. Eine Partie mit "modus" wird nie gewertet; "fen" ist ihre besondere Grundstellung.
import { Chess } from '../vendor/chess.js';

// Kürzel: [Name, Erklärung, auch gegen den Bot]
export const MODI = {
  chaos: ['Chaos', 'Die Figuren hinter den Bauern stehen zufällig, für beide gleich. Ohne Rochade.', true],
  bauern: ['Bauernschlacht', 'Nur Könige und Bauern. Wer zuerst eine Dame bekommt, gewinnt meistens.', true],
  vorgabe: ['Vorgabe', 'Der Stärkere spielt ohne Dame, Turm oder Springer.', true],
  nebel: ['Nebel', 'Du siehst vom Gegner nur, was deine Figuren gerade erreichen können.', true],
  huegel: ['König des Hügels', 'Wer mit dem König auf eines der vier Felder in der Mitte kommt, gewinnt. Matt gilt auch.', false],
  drei: ['Drei Schachs', 'Wer zum dritten Mal Schach gibt, gewinnt. Matt gilt auch.', false],
  joker: ['Joker', 'Normales Schach, aber jeder darf einmal den Bot fragen. Der Gegner sieht es.', false],
};
export const FIGUREN = { q: 'Dame', r: 'Turm', n: 'Springer' };
export const HUEGEL = ['d4', 'e4', 'd5', 'e5'];

export function chaosReihe(z = Math.random) {
  const f = Array(8).fill(null), nimm = l => l.splice(Math.floor(z() * l.length), 1)[0];
  f[nimm([0, 2, 4, 6])] = 'b'; f[nimm([1, 3, 5, 7])] = 'b'; // Läufer auf verschiedenen Farben
  const frei = f.map((x, i) => x ? -1 : i).filter(i => i >= 0); for (const p of 'kqrrnn') f[nimm(frei)] = p;
  return f.join('');
}
// Zusatzfelder einer neuen Partie aus der Herausforderung; geber spielt bei "vorgabe" mit weniger Figuren ('w' oder 'b')
export function zusatz({ modus, fig }, geber) {
  if (!MODI[modus]) return {};
  if (modus === 'chaos') { const r = chaosReihe(); return { modus, fen: `${r}/pppppppp/8/8/8/8/PPPPPPPP/${r.toUpperCase()} w - - 0 1` }; }
  if (modus === 'bauern') return { modus, fen: '4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1' };
  if (modus === 'vorgabe') {
    const r = { q: 'rnb1kbnr', r: '1nbqkbnr', n: 'r1bqkbnr' }[fig] || 'rnb1kbnr', voll = 'rnbqkbnr', w = geber === 'w' ? r : voll, b = geber === 'b' ? r : voll;
    return { modus, fen: `${b}/pppppppp/8/8/8/8/PPPPPPPP/${w.toUpperCase()} w ${w[0] === 'r' ? 'KQ' : 'K'}${b[0] === 'r' ? 'kq' : 'k'} - 0 1` };
  }
  return { modus };
}
export const schachs = (zuege, f) => zuege.filter(z => z.color === f && /[+#]/.test(z.san)).length;
// Besonderes Ende nach dem letzten Zug: 'huegel', 'drei' oder null
export function sonderende(modus, zuege) {
  const z = zuege.at(-1); if (!z) return null;
  if (modus === 'huegel' && z.piece === 'k' && HUEGEL.includes(z.to)) return 'huegel';
  if (modus === 'drei' && schachs(zuege, z.color) >= 3) return 'drei';
  return null;
}
// Felder, die die Farbe f im Nebel sieht: eigene Figuren, alles Angegriffene und die Felder vor den Bauern
export function sicht(fen, f) {
  const c = new Chess(fen), s = new Set();
  for (const reihe of c.board()) for (const x of reihe) if (x?.color === f) {
    s.add(x.square); if (x.type !== 'p') continue;
    const r = +x.square[1], d = f === 'w' ? 1 : -1, vor = x.square[0] + (r + d); s.add(vor);
    if (r === (f === 'w' ? 2 : 7) && !c.get(vor)) s.add(x.square[0] + (r + 2 * d));
  }
  for (const l of 'abcdefgh') for (let r = 1; r < 9; r++) if (c.isAttacked(l + r, f)) s.add(l + r);
  return s;
}
export function nebelFen(fen, f, seh = sicht(fen, f)) {
  const [brett, ...rest] = fen.split(' ');
  const neu = brett.split('/').map((z, i) => {
    let l = 0, leer = 0, o = '';
    for (const x of z.replace(/\d/g, n => '1'.repeat(+n))) { const weg = x === '1' || ((x < 'a' ? 'w' : 'b') !== f && !seh.has('abcdefgh'[l] + (8 - i))); l++; if (weg) leer++; else { o += (leer || '') + x; leer = 0; } }
    return o + (leer || '');
  }).join('/');
  return [neu, ...rest].join(' ');
}
