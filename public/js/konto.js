// Kontoauszug: jede Einnahme und Ausgabe mit Zeitpunkt. Die Summe ist immer genau das Guthaben aus taler.js.
import { konto, preisVon, LOHN, GOLD } from './taler.js';
import { erfolgsstand, ERFOLGE, monat } from './ehren.js';
import { pass, ERSTE, GOLDPREIS } from './pass.js';

const letzter = l => l.length ? Math.max(...l) : null;
// c: wie bei konto(), dazu bot (geteilte Botpartien) und titel [{ art, text, ts }]. Ergebnis: neueste zuerst, jeweils mit Stand danach
export function auszug(p, c) {
  const { W, L, jetzt, players, hat, titel = [], bot = {} } = c, t = players[p]?.taler, k = konto(p, c), l = [...k.posten];
  const mit = ([, g]) => g.w === p || g.b === p, zeiten = [...new Set([...W.liste, ...W.spass || []].filter(mit).map(([, g]) => g.end))].sort((a, b) => a - b);
  // Partien, Thron und Wertung, wie sie zum Zeitpunkt z waren
  const damals = z => { const liste = W.liste.filter(([, g]) => g.end <= z); return { liste, spass: (W.spass || []).filter(([, g]) => g.end <= z), vor: W.vor, stats: { [p]: { verlauf: (W.stats[p]?.verlauf || []).slice(0, liste.filter(mit).length + 1) } } }; };
  // Sucht durch Halbieren die Zeitpunkte, an denen etwas dazukam
  const suche = (zz, wert, gleich, neu) => { const m = new Map(), w = i => { if (i < 0) return wert(-Infinity); if (!m.has(i)) m.set(i, wert(zz[i])); return m.get(i); }, geh = (a, b) => { if (a >= b || gleich(w(a), w(b))) return; if (b - a === 1) return neu(zz[b], w(a), w(b)); const h = a + b >> 1; geh(a, h); geh(h, b); }; geh(-1, zz.length - 1); };

  const wann = {}; suche(zeiten, z => z < 0 ? new Set() : erfolgsstand(p, damals(z), {}, { thron: L.thron.filter(x => x.von <= z).map(x => ({ ...x, bis: x.bis > z ? null : x.bis })) }, z).hat, (a, b) => a.size === b.size, (z, a, b) => { for (const x of b) if (!a.has(x)) wann[x] = z; });
  const erster = art => { const q = titel.filter(x => x.art === art).map(x => x.ts); return q.length ? Math.min(...q) : null; }, sitz = L.thron.find(x => x.p === p && (x.bis ?? jetzt) - x.von >= 30 * 864e5);
  const sonst = { meister: erster('monat'), turnier: erster('turnier'), fest: sitz ? sitz.von + 30 * 864e5 : null, bot: Object.values(bot).filter(g => [g.w, g.b].includes('~4')).map(g => g.end).sort((a, b) => a - b)[0], armee: letzter(Object.entries(t?.kauf || {}).filter(([w]) => w.startsWith('gold-')).map(([, z]) => z)) };
  for (const x of hat) if (ERFOLGE[x]) l.push({ art: 'erfolg', ts: wann[x] ?? sonst[x] ?? zeiten.at(-1) ?? jetzt, n: LOHN.erfolg[ERFOLGE[x][2]], was: ERFOLGE[x][0] });
  for (const x of titel) l.push({ art: 'pokal', ts: x.ts, n: LOHN.pokal, was: x.text });

  const gold = Object.entries(t?.pass || {}).filter(([m, z]) => m >= ERSTE && monat(z) === m);
  if (c.pass && (gold.length || c.pass.taler)) {
    for (const [, z] of gold) l.push({ art: 'goldspur', ts: z, n: -GOLDPREIS });
    const zz = [...new Set([...zeiten, ...gold.map(([, z]) => z)])].sort((a, b) => a - b), stand = z => z < 0 ? 0 : pass(p, { W: damals(z), t: { ...t, pass: Object.fromEntries(Object.entries(t?.pass || {}).filter(([, x]) => x <= z)) }, jetzt: z }).taler;
    suche(zz, stand, (a, b) => a === b, (z, a, b) => l.push({ art: 'pass', ts: z, n: b - a }));
  }
  let s = 0; const r = l.map((x, i) => [x, i]).sort(([a, i], [b, j]) => a.ts - b.ts || i - j).map(([x]) => ({ ...x, stand: s += x.n }));
  return r.reverse();
}
