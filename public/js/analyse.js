// Macht aus den Bewertungen der Engine verständliche Aussagen: Wo ist die Partie gekippt?
export const chance = w => 1 / (1 + 10 ** (-w / 400)); // Gewinnaussicht von Weiß, 0 bis 1
export const ARTEN = [[.3, 'Patzer', '??'], [.18, 'Fehler', '?'], [.1, 'Ungenau', '?!']];

// werte[i] und beste[i] gehören zur Stellung vor dem Zug i (0 = Grundstellung), zuege ist die Liste der gespielten Züge (von-nach)
export function auswerten(werte, beste, zuege, res) {
  const fehler = [];
  zuege.forEach((z, i) => {
    const weiss = i % 2 === 0, vz = weiss ? 1 : -1;
    const verlust = (chance(werte[i]) - chance(werte[i + 1])) * vz, art = ARTEN.find(a => verlust >= a[0]);
    if (art && beste[i] && beste[i] !== z) fehler.push({ zug: i, f: weiss ? 'w' : 'b', verlust, art: art[1], zeichen: art[2], gespielt: z, besser: beste[i], vorher: werte[i] * vz, nachher: werte[i + 1] * vz });
  });
  const verlierer = res === '1-0' ? 'b' : res === '0-1' ? 'w' : null;
  const kandidaten = fehler.filter(x => verlierer ? x.f === verlierer : x.verlust >= .18);
  const entscheidend = kandidaten.reduce((a, x) => !a || x.verlust > a.verlust ? x : a, null);
  return { fehler, entscheidend, kurve: werte.map(chance) };
}

// Bewertung in Worten, aus Sicht dessen, der gezogen hat
export function inWorten(w) {
  if (w > 29000) return 'Matt in Sicht'; if (w < -29000) return 'es droht Matt';
  const a = Math.abs(w); if (a < 70) return 'ausgeglichen';
  return (a < 200 ? 'etwas ' : a < 500 ? 'deutlich ' : 'klar ') + (a < 500 ? w > 0 ? 'besser' : 'schlechter' : w > 0 ? 'gewonnen' : 'verloren');
}
