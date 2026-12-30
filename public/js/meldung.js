// Ideen und Fehler: Jede Meldung steht beim Absender unter players/<pid>/meldung/<id> als
// { art: 'idee' | 'fehler', t: Text, ts, v: Version, g?: Gerät, p?: zuletzt geöffnete Partie, st?: Stand, a?: Antwort, ats?: Zeit der Antwort }.
// Die App zeigt sie nur dem Absender und dem Verwalter. Stand und Antwort trägt der Verwalter ein.
export const MAX = 600, HOECHSTENS = 20;
export const ART = { idee: 'Idee', fehler: 'Fehler' };
export const STAND = { geplant: 'Wird gemacht', fertig: 'Erledigt', nein: 'Passt nicht' };

export const text = t => String(t ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/ +/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX);

// von: nur Meldungen dieser Person. Ohne Antwort zuerst, dann neueste zuerst
export function meldungen(players, von = null) {
  const r = [];
  for (const [p, s] of Object.entries(players || {})) if (!von || p === von) for (const [id, x] of Object.entries(s?.meldung || {})) {
    const t = typeof x?.t === 'string' ? text(x.t) : ''; if (!t || !(x.ts > 0) || !Object.hasOwn(ART, x.art)) continue;
    r.push({ id, von: p, art: x.art, t, ts: x.ts, v: +x.v || 0, g: typeof x.g === 'string' ? x.g.slice(0, 60) : '', p: typeof x.p === 'string' ? x.p : '', st: Object.hasOwn(STAND, x.st || '') ? x.st : '', a: typeof x.a === 'string' ? text(x.a) : '', ats: +x.ats || 0 });
  }
  return r.sort((a, b) => !!a.st - !!b.st || b.ts - a.ts);
}
export const offen = l => l.filter(x => !x.st || x.st === 'geplant');
// Grobe Angabe zum Gerät, damit Fehler nachvollziehbar sind
export const geraet = (ua, b, h) => `${/iPhone|iPad/.test(ua) ? 'iPhone oder iPad' : /Android/.test(ua) ? 'Android' : 'Computer'}, ${b} × ${h}`;
// Alles Offene als Text zum Weitergeben, ohne Namen
export const alsText = l => offen(l).map(x => `${ART[x.art]}${x.st ? ` (${STAND[x.st]})` : ''}: ${x.t}\n(Version ${x.v}${x.g ? `, ${x.g}` : ''})`).join('\n\n');
