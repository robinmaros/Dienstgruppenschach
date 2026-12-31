// Aufgaben: täglich für alle gleich, wöchentlich nach Stärke, dazu Thron-Aufgaben. Nichts davon wird gespeichert, alles folgt aus Partien, Rätseln und Botsiegen.
import { info } from './ehren.js';
import { raetselTage, botTage } from './taler.js';

export const AB = '2027-01-01'; // vorher Gespieltes zählt nicht
export const PREIS = { allein: 5, partie: 10, bonus: 25, herausforderung: [30, 40, 60], fordern: 20, verteidigen: 50 };
export const GRUPPE = ['Einsteiger', 'Mittelfeld', 'Spitze'];
const TAG = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }), nr = tag => Date.parse(tag) / 864e5, mod = (a, b) => (a % b + b) % b;
const wocheVon = tag => Math.floor((nr(tag) + 3) / 7), wochentag = tag => mod(nr(tag) + 3, 7); // Montag = 0; 1.1.1970 war ein Donnerstag
const weg = (x, ...f) => x.i.schlag.filter(s => s[0] === x.f && f.includes(s[1])).length;

// ---------- Tagesaufgabe ----------
// [Kürzel, Text, Ziel, Zuwachs je Partie]. An vier Tagen der Woche geht es auch ohne Gegner
const ALLEIN = { raetsel: ['raetsel', 'Löse das Rätsel des Tages', 1], bot: ['bot', 'Besiege heute den Bot, egal welche Stufe', 1] }, PLAN = ['raetsel', null, 'bot', null, 'raetsel', null, 'bot'];
const PARTIE = [
  ['schach', 'Gib 3-mal Schach', 3, x => x.i.schach[x.f]], ['bauern', 'Schlage 5 Bauern', 5, x => weg(x, 'p')], ['spielen', 'Spiele eine Partie zu Ende', 1, () => 1],
  ['leicht', 'Schlage 2 Springer oder Läufer', 2, x => weg(x, 'n', 'b')], ['roch', 'Rochiere in einer Partie', 1, x => +!!x.i.roch[x.f]], ['turm', 'Schlage einen Turm', 1, x => weg(x, 'r')],
  ['spass', 'Spiele eine Spaßpartie', 1, x => +!!x.g.modus], ['zehn', 'Schlage 8 Figuren', 8, x => weg(x, ...'pnbrq')],
];
export function tagesaufgabe(tag) {
  const a = PLAN[wochentag(tag)]; if (a) return ALLEIN[a];
  const i = wocheVon(tag) * 3 + (wochentag(tag) - 1) / 2; return PARTIE[mod(i, PARTIE.length)];
}
const tage = w => Array.from({ length: 7 }, (_, i) => new Date((w * 7 - 3 + i) * 864e5).toISOString().slice(0, 10)).filter(t => t >= AB);
export const noetig = w => Math.min(5, tage(w).length); // so viele Tage bringen den Wochenbonus

// ---------- Herausforderung der Woche ----------
// Nur gewertete Online-Partien. x.sieg, x.mehr: der Gegner hatte vor der Partie mehr Elo
const HERAUS = [
  [['sieg', 'Gewinne eine Partie', 1, x => +x.sieg], ['dame', 'Schlage eine Dame', 1, x => weg(x, 'q')], ['mutig', 'Hol gegen jemanden mit mehr Elo mindestens ein Remis', 1, x => +(x.mehr && !x.nieder)], ['acht', 'Schlage 8 Figuren in einer einzigen Partie', 1, x => +(weg(x, ...'pnbrq') >= 8)]],
  [['oben', 'Besiege jemanden mit mehr Elo', 1, x => +(x.sieg && x.mehr)], ['matt', 'Setze jemanden matt', 1, x => +(x.sieg && x.g.why === 'matt')], ['schwarz', 'Gewinne mit Schwarz', 1, x => +(x.sieg && x.f === 'b')], ['zwei', 'Gewinne 2 Partien gegen verschiedene Leute', 2, x => +(x.sieg && x.neu)]],
  [['ohneroch', 'Gewinne, ohne zu rochieren', 1, x => +(x.sieg && !x.i.roch[x.f])], ['matt3', 'Setze mit Springer, Läufer oder Bauer matt', 1, x => +(x.sieg && 'nbp'.includes(x.i.matt || '-'))], ['ohnedame', 'Gewinne, obwohl du deine Dame verlierst und der Gegner seine behält', 1, x => +(x.sieg && x.i.schlag.some(s => s[0] !== x.f && s[1] === 'q') && !weg(x, 'q'))], ['schnell', 'Setze in höchstens 25 Zügen matt', 1, x => +(x.sieg && x.g.why === 'matt' && x.g.n <= 50)]],
];
// Gruppe nach Elo-Platz zu Wochenbeginn, damit sie sich unter der Woche nicht ändert. Wer noch keine Partie hat, startet bei den Einsteigern
export function gruppe(p, W, w) {
  const elo = {}; for (const [id, g] of W.liste) if (wocheVon(TAG.format(g.end)) < w) for (const f of 'wb') elo[g[f]] = W.vor[id][f] + W.delta[id][f];
  if (!(p in elo)) return 0; const n = Object.keys(elo).length, platz = Object.values(elo).filter(e => e > elo[p]).length;
  return n < 3 ? 1 : 2 - Math.min(2, Math.floor(platz * 3 / n));
}
export const herausforderung = (stufe, w) => HERAUS[stufe][mod(w, HERAUS[stufe].length)];

// ---------- Auswertung ----------
const zaehlt = g => g.kind === 'online' && (g.why === 'matt' || g.n >= 10); // ganz kurze Partien nicht, sonst könnte man absprechen und aufgeben
export function stand(p, { W, L, t, jetzt }) {
  const posten = [], T_ = {}, W_ = {};
  const derTag = tag => T_[tag] ??= { a: tagesaufgabe(tag), n: 0, fertig: false };
  const dieWoche = w => W_[w] ??= (s => ({ stufe: s, a: herausforderung(s, w), n: 0, fertig: false, tage: 0, bonus: false, gegner: new Set(), wehr: new Set(), gefordert: false, verteidigt: false }))(gruppe(p, W, w));
  const l = [...[...W.liste, ...W.spass || []].filter(([, g]) => (g.w === p || g.b === p) && zaehlt(g)).map(([id, g]) => ({ ts: g.end, id, g })), ...raetselTage(t).map(x => ({ ts: x.ts, allein: 'raetsel' })), ...botTage(t).map(x => ({ ts: x.ts, allein: 'bot' }))].filter(x => x.ts <= jetzt && TAG.format(x.ts) >= AB).sort((a, b) => a.ts - b.ts);
  for (const { ts, id, g, allein } of l) {
    const tag = TAG.format(ts), w = wocheVon(tag), d = derTag(tag), v = dieWoche(w), lohn = (k, n, was) => posten.push({ ts, n, was, k, ...(id ? { id } : {}) });
    let x = null; if (g) { const f = g.w === p ? 'w' : 'b', a = f === 'w' ? 'b' : 'w', e = W.vor[id]; x = { g, f, i: info(id, g), geg: g[a], sieg: g.res === (f === 'w' ? '1-0' : '0-1'), nieder: g.res === (f === 'w' ? '0-1' : '1-0'), mehr: !!e && e[a] > e[f], neu: false }; x.neu = !v.gegner.has(x.geg); }
    if (!d.fertig) {
      d.n = Math.min(d.a[2], d.n + (d.a[3] ? x ? d.a[3](x) : 0 : +(allein === d.a[0])));
      if (d.n >= d.a[2]) { d.fertig = true; lohn('t' + tag, d.a[3] ? PREIS.partie : PREIS.allein, d.a[1]); if (++v.tage >= noetig(w) && !v.bonus) { v.bonus = true; lohn('b' + w, PREIS.bonus, `${noetig(w)} Tagesaufgaben in einer Woche`); } }
    }
    if (!x || g.modus) continue;
    if (!v.fertig && (v.n = Math.min(v.a[2], v.n + v.a[3](x))) >= v.a[2]) { v.fertig = true; lohn('h' + w, PREIS.herausforderung[v.stufe], v.a[1]); }
    if (x.sieg) v.gegner.add(x.geg);
    const sitz = L.thron.find(y => y.von < ts && (y.bis ?? Infinity) >= ts);
    if (sitz?.p === x.geg && !v.gefordert) { v.gefordert = true; lohn('f' + w, PREIS.fordern, 'Gegen den Thronbesitzer gespielt'); }
    if (sitz?.p === p && (sitz.bis ?? Infinity) > ts && !x.nieder) { v.wehr.add(x.geg); if (v.wehr.size >= 2 && !v.verteidigt) { v.verteidigt = true; lohn('v' + w, PREIS.verteidigen, 'Thron gegen 2 Leute verteidigt'); } }
  }
  const echt = TAG.format(jetzt), heute = echt < AB ? AB : echt, w = wocheVon(heute); // vor dem Start schon den ersten Tag zeigen
  return { posten, laeuft: echt >= AB, tag: derTag(heute), woche: dieWoche(w), wochentage: tage(w).map(x => ({ tag: x, fertig: !!T_[x]?.fertig, heute: x === heute })), noetig: noetig(w), rest: 7 - wochentag(heute) };
}
