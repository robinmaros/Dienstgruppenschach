// Tag und Monat in deutscher Zeit. Innerhalb einer Stunde ist beides immer gleich, darum wird je Stunde nur einmal gerechnet: Intl ist auf dem Handy langsam.
const F = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }), da = new Map();
export const tagVon = ts => {
  const k = Math.floor(+ts / 36e5); let t = da.get(k);
  if (t === undefined) { t = F.format(ts); if (da.size > 2e4) da.clear(); da.set(k, t); }
  return t;
};
export const monat = ts => tagVon(ts).slice(0, 7);
const NAME = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' }), namen = new Map();
export const monatsname = m => { let n = namen.get(m); if (!n) namen.set(m, n = NAME.format(new Date(m + '-15T12:00:00Z'))); return n; };
