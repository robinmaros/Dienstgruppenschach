// Chat: Jede Nachricht steht beim Absender unter players/<eigene pid>/chat/<id> als { t: Text, ts, g?: Partie, o?: offen }.
// Ohne g gehört sie in den Gruppenchat, mit g zur Partie. Dort schreiben und lesen alle mit.
// Partienachrichten ohne o stammen aus der ersten Fassung, als nur die beiden Spieler sie sehen sollten. Das bleibt so.
export const MAX_ZEICHEN = 300, BEHALTEN = 50, ZEIGEN = 120;

export const sauber = t => String(t ?? '').replace(/[\u0000-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_ZEICHEN);

export const sichtbar = (x, von, spieler, ich) => !x.g || x.o === true || (!!spieler?.includes(von) && spieler.includes(ich));
// Alle Nachrichten eines Raums, älteste zuerst. raum: '' für die Gruppe, sonst die Partie mit ihren beiden Spielern
export function nachrichten(players, raum = '', spieler = null, ich = null) {
  const r = [];
  for (const [von, s] of Object.entries(players || {})) {
    for (const [id, x] of Object.entries(s?.chat || {})) { const t = typeof x?.t === 'string' ? sauber(x.t) : ''; if (t && (x.g || '') === raum && x.ts > 0 && sichtbar(x, von, spieler, ich)) r.push({ id, von, t, ts: x.ts }); }
  }
  return r.sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1)).slice(-ZEIGEN);
}
// Eigene Nachrichten, die beim Schreiben einer neuen wegfallen, damit die Datenbank klein bleibt
export const zuViel = chat => Object.entries(chat || {}).sort(([, a], [, b]) => (b?.ts || 0) - (a?.ts || 0)).slice(BEHALTEN - 1).map(([id]) => id);

// Nur ein bis drei Emojis und sonst nichts: wird groß gezeigt
export const nurEmoji = t => /^(?:\p{Extended_Pictographic}[\ufe0f\u200d\p{Emoji_Modifier}]*\s?){1,3}$/u.test(t);
