// Die Wertung wird nie gespeichert, sondern immer aus allen gewerteten Partien neu berechnet.
// So stimmt sie auch dann, wenn ein Ergebnis nachträglich gelöscht wird.
export const START = 1200;
const K_NEU = 40, K = 20, NEU = 10;

export const erwartung = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));

export function berechne(games) {
  const stats = {}, delta = {}, vor = {}; // vor: Wertung beider vor der Partie
  const st = id => stats[id] ??= { elo: START, s: 0, u: 0, n: 0, spiele: 0, verlauf: [START], letzte: [] };
  const fertig = Object.entries(games || {}).filter(([, g]) => g.status === 'done' && g.res)
    .sort(([ia, a], [ib, b]) => a.end - b.end || (ia < ib ? -1 : 1));
  // Spaßpartien (mit modus) zählen nirgends mit
  const liste = fertig.filter(([, g]) => !g.modus), spass = fertig.filter(([, g]) => g.modus);
  for (const [id, g] of liste) {
    const w = st(g.w), b = st(g.b);
    const p = g.res === '1-0' ? 1 : g.res === '0-1' ? 0 : .5;
    vor[id] = { w: w.elo, b: b.elo };
    const e = erwartung(w.elo, b.elo);
    const dw = Math.round((w.spiele < NEU ? K_NEU : K) * (p - e));
    const db = Math.round((b.spiele < NEU ? K_NEU : K) * (e - p));
    delta[id] = { w: dw, b: db };
    for (const [x, d, punkt] of [[w, dw, p], [b, db, 1 - p]]) {
      x.elo += d; x.spiele++; x.verlauf.push(x.elo);
      x[punkt === 1 ? 's' : punkt ? 'u' : 'n']++;
      x.letzte = [...x.letzte, punkt === 1 ? 'S' : punkt ? 'U' : 'N'].slice(-5);
    }
  }
  return { stats, delta, vor, liste, spass };
}
