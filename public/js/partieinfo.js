// Spielt eine Partie schnell nach und sammelt, was für Erfolge, Beute und Aufgaben zählt. Die Züge wurden beim Ziehen schon geprüft,
// darum reicht ein einfaches Brett ohne Regelprüfung. test/partieinfo.test.js vergleicht das Ergebnis mit chess.js.
export const WERT = { p: 1, n: 3, b: 3, r: 5, q: 9 }, START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w';
const SPRUNG = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], RUND = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const weiss = x => x < 'a', feld = s => s.charCodeAt(0) - 97 + (s.charCodeAt(1) - 49) * 8;
// Greift die Farbe w (true: Weiß) das Feld k an?
function bedroht(B, k, w) {
  const x = k & 7, y = k >> 3, am = (a, b) => a < 0 || a > 7 || b < 0 || b > 7 ? undefined : B[a + b * 8], ist = (p, ...a) => p && weiss(p) === w && a.includes(p.toLowerCase());
  for (const d of [-1, 1]) if (ist(am(x + d, y + (w ? -1 : 1)), 'p')) return true;
  for (const [a, b] of SPRUNG) if (ist(am(x + a, y + b), 'n')) return true;
  for (let i = 0; i < 8; i++) { const [a, b] = RUND[i]; for (let n = 1, p; (p = am(x + a * n, y + b * n)) !== undefined; n++) if (p) { if (ist(p, 'q', i < 4 ? 'r' : 'b') || (n === 1 && ist(p, 'k'))) return true; break; } }
  return false;
}
export function partieInfo({ moves, fen, why }) {
  const r = { moves, matt: null, klein: {}, ep: {}, zweiD: {}, mat: 0, schlag: [], schach: { w: 0, b: 0 }, roch: {}, um: {} }, B = Array(64).fill(null); // mat: Material Weiß minus Schwarz am Ende
  const [brett, zug] = (fen || START).split(' '); brett.split('/').forEach((z, i) => { let x = 0; for (const c of z) if (c > '0' && c < '9') x += +c; else B[x++ + (7 - i) * 8] = c; });
  let w = zug !== 'b', letzt = null;
  for (const u of (moves || '').split(' ').filter(Boolean)) {
    const a = feld(u), z = feld(u.slice(2)), f = B[a], c = w ? 'w' : 'b'; if (!f || weiss(f) !== w) break;
    const p = f.toLowerCase(), da = B[z], um = u[4], ep = p === 'p' && !da && (a & 7) !== (z & 7);
    if (ep) { B[z + (w ? -8 : 8)] = null; r.ep[c] = true; }
    if (da || ep) r.schlag.push([c, da ? da.toLowerCase() : 'p', p]);
    B[a] = null; B[z] = um ? w ? um.toUpperCase() : um : f;
    if (p === 'k' && Math.abs(z - a) === 2) { r.roch[c] = true; const [v, n] = z > a ? [a + 3, a + 1] : [a - 4, a - 1]; B[n] = B[v]; B[v] = null; }
    if (um) { r.um[c] = true; if (um !== 'q') r.klein[c] = true; else if (B.filter(x => x === (w ? 'Q' : 'q')).length > 1) r.zweiD[c] = true; }
    const k = B.indexOf(w ? 'k' : 'K'); if (k >= 0 && bedroht(B, k, w)) r.schach[c]++;
    letzt = um || p; w = !w;
  }
  for (const x of B) if (x && WERT[x.toLowerCase()]) r.mat += WERT[x.toLowerCase()] * (weiss(x) ? 1 : -1);
  if (why === 'matt') r.matt = letzt;
  return r;
}
