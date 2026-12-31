// Abstimmungen: liegen beim Verwalter unter players/<admin>/umfrage/<id> als { t: Frage, o: { <key>: { t, d? } }, eigene?: true, ts, ende? }.
// Jeder speichert bei sich selbst: stimme/<id>/<key> = true (mehrere möglich) und vorschlag/<id>/<key> = { t, ts }.
// Die App zeigt Stimmen nur dem Verwalter. Vorschläge sehen alle, den Namen dazu nur der Verwalter.
export const FRAGE = 120, TITEL = 60, TEXT = 200, VORSCHLAEGE = 3, HOECHSTENS = 10;
export const kurz = (t, n) => (typeof t === 'string' ? t : '').replace(/[\u0000-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/ +/g, ' ').trim().slice(0, n);

export const THRON = ['Wie soll der Thron in Zukunft funktionieren?', `So lassen: Alles bleibt, wie es jetzt ist.
Leiter mit Grenzen: Pro Sieg höchstens 3 Plätze nach oben. Den Thron angreifen dürfen nur die Plätze 2 bis 4.
Titelkampf: Einmal pro Woche spielt der König gegen den, der in der Woche am meisten gewonnen hat.
Jeder gegen den König: Wer den König schlägt, sitzt sofort auf dem Thron, egal von welchem Platz.
Monatssaison: Jeden Monat beginnt der Thron neu. Der letzte König behält einen Titel. Geht auch zusammen mit den anderen.`];

// Eine Antwort pro Zeile, nach dem ersten Doppelpunkt die Erklärung
export function antworten(text) {
  return String(text ?? '').split('\n').map(z => { const i = z.indexOf(':'); return i > 0 ? { t: kurz(z.slice(0, i), TITEL), d: kurz(z.slice(i + 1), TEXT) } : { t: kurz(z, TITEL), d: '' }; })
    .filter(x => x.t).slice(0, HOECHSTENS).map(({ t, d }) => d ? { t, d } : { t });
}

const da = s => s && !s.off;
export function umfragen(players, admin) {
  return Object.entries(players?.[admin]?.umfrage || {}).filter(([, u]) => u && kurz(u.t, FRAGE) && u.ts > 0).map(([id, u]) => {
    const o = Object.entries(u.o || {}).filter(([, x]) => kurz(x?.t, TITEL)).sort(([a], [b]) => a < b ? -1 : 1).map(([k, x]) => ({ k, t: kurz(x.t, TITEL), d: kurz(x.d, TEXT), von: null }));
    const v = Object.entries(players).filter(([, s]) => da(s)).flatMap(([p, s]) => Object.entries(s.vorschlag?.[id] || {}).filter(([, x]) => kurz(x?.t, TEXT) && x.ts > 0).map(([k, x]) => ({ k, t: kurz(x.t, TEXT), d: '', von: p, ts: x.ts }))).sort((a, b) => a.ts - b.ts);
    return { id, t: kurz(u.t, FRAGE), ts: u.ts, ende: u.ende || 0, eigene: u.eigene === true, o: [...o, ...v] };
  }).sort((a, b) => !!a.ende - !!b.ende || b.ts - a.ts);
}
// Nur Stimmen für Antworten, die es noch gibt
export const meine = (players, p, u) => u.o.filter(x => players?.[p]?.stimme?.[u.id]?.[x.k] === true).map(x => x.k);
export function ergebnis(players, u) {
  const leute = Object.keys(players || {}).filter(p => da(players[p]) && meine(players, p, u).length);
  return { leute, je: Object.fromEntries(u.o.map(x => [x.k, leute.filter(p => players[p].stimme[u.id][x.k] === true)])) };
}
