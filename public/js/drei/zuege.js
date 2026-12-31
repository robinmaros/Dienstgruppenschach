// Was zwischen zwei Stellungen passiert ist; Stellungen als { e4: 'wp', … }
// null, wenn der Zug die neue Stellung nicht erklärt (etwa beim Zurücknehmen)
export function ableiten(alt, neu, [von, nach]) {
  const f = alt[von]; if (!f || !neu[nach] || alt[nach]?.[0] === f[0]) return null;
  const beute = alt[nach] ? nach : f[1] === 'p' && von[0] !== nach[0] ? nach[0] + von[1] : null, y = von[1], weit = nach.charCodeAt(0) - von.charCodeAt(0);
  const turm = f[1] === 'k' && Math.abs(weit) === 2 ? weit > 0 ? ['h' + y, 'f' + y] : ['a' + y, 'd' + y] : null, wird = neu[nach][1] !== f[1] ? neu[nach][1] : null;
  const m = { ...alt }; delete m[von]; if (beute) delete m[beute]; m[nach] = f[0] + (wird || f[1]); if (turm) { m[turm[1]] = m[turm[0]]; delete m[turm[0]]; }
  const k = Object.keys(m); return k.length === Object.keys(neu).length && k.every(x => m[x] === neu[x]) ? { von, nach, beute, turm, wird } : null;
}
// Geschlagene Figuren, soweit man sie der Stellung ansieht: Umgewandelte zählen als Bauern
export function fehlende(m) {
  const l = [];
  for (const c of 'wb') { let extra = 0; const z = Object.values(m).filter(x => x[0] === c).map(x => x[1]), n = f => z.filter(x => x === f).length;
    for (const [f, soll] of [['q', 1], ['r', 2], ['b', 2], ['n', 2]]) { extra += Math.max(0, n(f) - soll); for (let i = n(f); i < soll; i++) l.push(c + f); }
    for (let i = n('p') + extra; i < 8; i++) l.push(c + 'p'); }
  return l.reverse();
}
