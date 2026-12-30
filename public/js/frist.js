// Partien ohne Zug enden nach 24 Stunden. Das rechnet jedes Gerät selbst aus, in der Datenbank bleibt die Partie unverändert.
// So klappt es auch, wenn keiner der beiden Spieler die App öffnet, und Wetten werden immer abgerechnet.
import { Chess } from '../vendor/chess.js';

export const FRIST = 24 * 36e5;
// Partien von vor der Umstellung enden frühestens zum genannten Zeitpunkt, damit niemand überrascht wird
export const AB = Date.parse('2026-12-30T21:05Z'), SCHONZEIT = Date.parse('2027-01-01T19:00Z');

export const laeuftAb = g => Math.max(g.last + FRIST, g.start >= AB ? 0 : SCHONZEIT);
export const faellig = (g, jetzt) => g?.kind === 'online' && g.status === 'live' && jetzt >= laeuftAb(g);

// Wer nicht zieht, verliert; hat der andere nur noch den König, ist es Remis
export function zeitErgebnis(g) {
  const sieger = g.turn === g.w ? 'b' : 'w', c = new Chess(g.fen || undefined);
  try { for (const z of (g.moves || '').split(' ').filter(Boolean)) c.move({ from: z.slice(0, 2), to: z.slice(2, 4), promotion: z[4] }); } catch { /* bis zum letzten gültigen Zug */ }
  const seine = c.fen().split(' ')[0].replace(/[^a-z]/gi, '').replace(sieger === 'w' ? /[a-z]/g : /[A-Z]/g, '');
  return seine.length === 1 ? '1/2-1/2' : sieger === 'w' ? '1-0' : '0-1';
}

const merk = new Map();
// Partien, wie sie jetzt gelten: ohne Zug von beiden Seiten verschwinden sie, sonst sind sie entschieden
export function stand(games, jetzt) {
  const r = {};
  for (const [id, g] of Object.entries(games || {})) {
    if (!faellig(g, jetzt)) { r[id] = g; continue; }
    if (g.n < 2) continue;
    const k = id + g.turn + g.moves; if (!merk.has(k)) merk.set(k, zeitErgebnis(g));
    const uhr = g.tc ? g.last + Math.max(0, g.turn === g.w ? g.wt : g.bt) : laeuftAb(g);
    r[id] = { ...g, status: 'done', why: 'zeit', still: !g.tc, res: merk.get(k), end: uhr };
  }
  return r;
}
export const abgelaufene = (games, jetzt) => Object.entries(games || {}).filter(([, g]) => faellig(g, jetzt)).map(([id]) => id).join();
