// Namen und Konten. Das Kürzel (pid) entsteht aus dem ersten Namen und bleibt für immer, ändern lässt sich nur der angezeigte Name.
export const NAME_PREIS = 100;
export const pidAus = n => n.trim().toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const sauber = n => String(n || '').trim().replace(/\s+/g, ' ');
// Zu welchem Konto gehört ein eingetippter Name? Der aktuelle Name gilt zuerst, der allererste geht weiterhin
export function pidZu(players, eingabe) {
  const k = pidAus(eingabe); if (!k) return '';
  return Object.keys(players || {}).find(p => pidAus(players[p].name || '') === k) ?? k;
}
// Warum ein neuer Name nicht geht, sonst null. Auch der erste Name anderer bleibt vergeben, er ist ihr Zugang.
export function namenFehler(players, ich, neu) {
  const n = sauber(neu), k = pidAus(n);
  if (!k || n.length > 24) return 'Der Name braucht 1 bis 24 Zeichen, darunter Buchstaben oder Zahlen.';
  if (n === players[ich]?.name) return 'Das ist schon der aktuelle Name.';
  if (Object.entries(players).some(([p, x]) => p !== ich && (p === k || pidAus(x.name || '') === k))) return 'Der Name ist schon vergeben.';
  return null;
}
// Jede Änderung steht unter taler/name als { von, auf, ts }. Die erste ist frei. Mit admin: true war es der Verwalter, das kostet nichts.
const liste = t => Object.values(t?.name || {}).filter(x => x?.auf).sort((a, b) => a.ts - b.ts);
const eigene = t => liste(t).filter(x => !x.admin);
export const namenKosten = t => Math.max(0, eigene(t).length - 1) * NAME_PREIS;
export const namenZahlungen = t => eigene(t).slice(1).map(x => x.ts);
export const naechsterPreis = t => eigene(t).length ? NAME_PREIS : 0;
export const ersterName = t => liste(t)[0]?.von ?? null;
// Letzte Änderung durch den Verwalter, sofern danach keine eigene kam: { von, auf, ts }
export const vomVerwalter = t => { const x = liste(t).at(-1); return x?.admin ? x : null; };
// Für 30 Tage steht im Profil, wie jemand vorher hieß, außer der Verwalter hat den Namen entfernt
export const hiess = (t, jetzt) => { const x = liste(t).at(-1); return x && !x.admin && x.von !== x.auf && jetzt - x.ts < 30 * 864e5 ? x.von : null; };
