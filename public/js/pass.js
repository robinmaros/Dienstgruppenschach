// Dienstpass: jeden Monat eine Saison mit 20 Stufen. Punkte und Stufen werden immer aus den Partien berechnet.
// Gespeichert wird nur, wer die Goldspur gekauft hat: players/<eigene pid>/taler/pass/<JJJJ-MM> = Zeitpunkt.
import { info, monat } from './ehren.js';

export const ERSTE = '2027-01', STUFEN = 20, JE_STUFE = 100, GOLDPREIS = 200;
export const PKT = { partie: 70, sieg: 30, remis: 15, spass: 40, aufgabe: 60 }, AM_TAG = 5, PAAR_AM_TAG = 3, DOPPELT = 5;
const TAG = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }), T = 864e5;

// Themen der Reihe nach, danach von vorn. Belohnung: Zahl = Taler, sonst eine Ware aus dem Laden
export const THEMEN = [
  { k: 'winter', name: 'Winterdienst', frei: ['bild-schneemann', 'titel-streu', 'bild-pinguin', 'design-winter'], gold: ['bild-eisbaer', 'bild-elch', 'titel-kaltstart', 'rahmen-frost'] },
  { k: 'narren', name: 'Narrenwache', frei: ['bild-krapfen', 'titel-konfetti', 'bild-clown'], gold: ['bild-hofnarr', 'bild-maske', 'titel-oberjeck', 'rahmen-konfetti'] },
  { k: 'fruehling', name: 'Frühjahrsputz', frei: ['bild-kueken', 'titel-putz', 'bild-frosch'], gold: ['bild-biene', 'bild-hase', 'titel-bluete', 'rahmen-bluete'] },
];
const FREI = { 1: 10, 2: 10, 4: 10, 5: 'a', 6: 15, 8: 15, 10: 'b', 12: 20, 14: 20, 16: 25, 18: 25, 20: 'c' }, GOLD = { 1: 'a', 3: 15, 5: 15, 7: 20, 9: 20, 11: 'b', 13: 25, 15: 'c', 17: 30, 19: 55, 20: 'd' };
// Hat ein Thema ein eigenes Design, liegt es auf Stufe 20 und das dritte Stück auf Stufe 19
const lohn = (plan, waren) => Object.fromEntries(Object.entries(plan).map(([st, x]) => [st, typeof x === 'number' ? x : waren['abcd'.indexOf(x)]]));
const nr = m => { const [a, b] = m.split('-').map(Number), [c, d] = ERSTE.split('-').map(Number); return (a - c) * 12 + b - d; };
export const thema = m => { const t = THEMEN[Math.max(0, nr(m)) % THEMEN.length]; return { ...t, frei: lohn(t.frei[3] ? { ...FREI, 19: 'c', 20: 'd' } : FREI, t.frei), gold: lohn(GOLD, t.gold) }; };
// Saison-Waren gibt es im Laden erst, wenn ihre erste Saison vorbei ist
const AB = Object.fromEntries(THEMEN.flatMap((t, i) => [...t.frei, ...t.gold].map(w => [w, i])));
export const istSaison = w => w in AB;
export const kaeuflich = (w, jetzt) => !(w in AB) || nr(monat(jetzt)) > AB[w];
export const themaVon = w => THEMEN[AB[w]];
export const laeuft = jetzt => monat(jetzt) >= ERSTE;
// Verbleibende Tage im Monat, heute mitgezählt
export const restTage = jetzt => { const [a, b, c] = TAG.format(jetzt).split('-').map(Number); return new Date(Date.UTC(a, b, 0)).getUTCDate() - c + 1; };

// ---------- Wochenaufgaben ----------
// Für alle gleich, Montag bis Sonntag. Aus jeder Reihe eine: [Kürzel, Text, Ziel, Zuwachs je Partie]
const woche = t => { const d = Date.parse(TAG.format(t)) / T; return Math.floor((d + 3) / 7); }; // 1.1.1970 war ein Donnerstag
export const wocheRest = jetzt => 7 - (Date.parse(TAG.format(jetzt)) / T + 3) % 7;
const weg = (x, ...f) => x.i().schlag.filter(s => s[0] === x.f && f.includes(s[1])).length;
const spiel = (k, text) => [`m-${k}`, text, 1, x => +(x.g.modus === k)];
const AUFGABEN = [
  [['drei', 'Spiele 3 Partien', 3, () => 1], ['leute', 'Spiele gegen 2 verschiedene Leute', 2, x => +x.neuP], ['tage', 'Spiele an 2 verschiedenen Tagen', 2, x => +x.neuT], ['fuenf', 'Spiele 5 Partien', 5, () => 1]],
  [['bauern', 'Schlage 10 Bauern', 10, x => weg(x, 'p')], ['schach', 'Gib 5-mal Schach', 5, x => x.i().schach[x.f]], ['leicht', 'Schlage 5 Springer oder Läufer', 5, x => weg(x, 'n', 'b')], ['roch', 'Rochiere in 2 Partien', 2, x => +!!x.i().roch[x.f]], ['turm', 'Schlage 3 Türme', 3, x => weg(x, 'r')], ['viele', 'Schlage 20 Figuren', 20, x => weg(x, ...'pnbrq')], ['dame', 'Schlage 2 Damen', 2, x => weg(x, 'q')]],
  [['neu', 'Spiele gegen jemanden, gegen den du 2 Wochen nicht gespielt hast', 1, x => +x.frisch], spiel('nebel', 'Spiele eine Nebel-Partie'), ['lang', 'Spiele eine Partie mit mindestens 30 Zügen', 1, x => +(x.g.n >= 60)], ['schwarz', 'Spiele 2 Partien mit Schwarz', 2, x => +(x.f === 'b')], spiel('chaos', 'Spiele eine Chaos-Partie'), ['um', 'Bring einen Bauern bis zur letzten Reihe', 1, x => +!!x.i().um[x.f]], spiel('joker', 'Spiele eine Joker-Partie'), spiel('huegel', 'Spiele König des Hügels'), spiel('bauern', 'Spiele eine Bauernschlacht')],
];
const mod = (a, b) => (a % b + b) % b;
export const aufgaben = w => AUFGABEN.map(r => r[mod(w, r.length)]);

// Ganz kurze Partien ohne Matt zählen nicht, sonst könnte man Punkte durch Aufgeben sammeln
const zaehlt = g => g.kind !== 'online' || g.why === 'matt' || g.n >= 10;
// t: das eigene players/<pid>/taler. Ergebnis: Stand je Saison, alle Taler und Waren daraus, Punkte je Partie, Aufgaben der Woche
export function pass(p, { W, t, jetzt }) {
  const saisons = {}, partie = {}, tage = {}, paare = {}, letzt = {}, wochen = {};
  const saison = m => saisons[m] ??= { punkte: 0, partien: 0, gold: !!t?.pass?.[m] && monat(t.pass[m]) === m };
  const der = w => wochen[w] ??= { p: new Set(), t: new Set(), l: aufgaben(w).map(([k, text, ziel, f]) => ({ k, text, ziel, f, n: 0, fertig: false })) };
  const dazu = (m, id, n) => { saison(m).punkte += n; partie[id] = (partie[id] || 0) + n; };
  for (const [id, g] of [...W.liste, ...W.spass || []].filter(([, g]) => g.w === p || g.b === p).sort(([a, x], [b, y]) => x.end - y.end || (a < b ? -1 : 1))) {
    const f = g.w === p ? 'w' : 'b', geg = f === 'w' ? g.b : g.w, m = monat(g.end), tag = TAG.format(g.end), frisch = !(letzt[geg] > g.end - 14 * T);
    letzt[geg] = g.end; if (m < ERSTE || !zaehlt(g)) continue;
    const s = saison(m), paar = tag + geg; s.partien++;
    if ((tage[tag] = (tage[tag] || 0) + 1) <= AM_TAG && (paare[paar] = (paare[paar] || 0) + 1) <= PAAR_AM_TAG) dazu(m, id, g.modus ? PKT.spass : PKT.partie + (g.res === '1/2-1/2' ? PKT.remis : g.res === (f === 'w' ? '1-0' : '0-1') ? PKT.sieg : 0));
    const w = der(woche(g.end)), x = { g, f, frisch, neuP: !w.p.has(geg), neuT: !w.t.has(tag), i: () => info(id, g) }; w.p.add(geg); w.t.add(tag);
    for (const a of w.l) if (!a.fertig && (a.n = Math.min(a.ziel, a.n + a.f(x))) >= a.ziel) { a.fertig = true; dazu(m, id, PKT.aufgabe); }
  }
  for (const m of Object.keys(t?.pass || {})) if (m >= ERSTE && monat(t.pass[m]) === m) saison(m);
  let taler = 0, aus = 0; const waren = new Set();
  for (const m of Object.keys(saisons).sort()) {
    const s = saisons[m], th = thema(m); s.stufe = Math.min(STUFEN, Math.floor(s.punkte / JE_STUFE)); if (s.gold) aus += GOLDPREIS;
    for (const spur of s.gold ? ['frei', 'gold'] : ['frei']) for (const [st, x] of Object.entries(th[spur])) if (+st <= s.stufe) {
      if (typeof x === 'number') taler += x; else if (waren.has(x) || (t?.kauf?.[x] && monat(t.kauf[x]) < m)) taler += DOPPELT; else waren.add(x);
    }
  }
  const m = monat(jetzt), jetzt_ = saisons[m] || { punkte: 0, partien: 0, stufe: 0, gold: false };
  return { saisons, taler, aus, waren, partie, monat: m, jetzt: jetzt_, woche: der(woche(jetzt)).l };
}
