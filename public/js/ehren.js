// Thron, Turniere und Erfolge. Alles wird aus den gewerteten Partien berechnet, gespeichert wird nur, wer an einem Turnier teilnimmt.
import { Chess } from '../vendor/chess.js';

const DATUM = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit' });
const STUNDE = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', hourCycle: 'h23' });
export const monat = t => { const p = DATUM.formatToParts(t), x = k => p.find(y => y.type === k).value; return x('year') + '-' + x('month'); };
export const monatsname = m => new Date(m + '-15T12:00:00Z').toLocaleDateString('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const punkte = (g, p) => g.res === '1/2-1/2' ? .5 : (g.res === '1-0') === (g.w === p) ? 1 : 0;
const plaetze = (l, gleich) => { l.forEach((x, i) => x.platz = i && gleich(x, l[i - 1]) ? l[i - 1].platz : i + 1); return l; };

// ---------- Thron (Rangleiter) ----------
// Wer jemanden schlägt, der weiter oben steht, nimmt dessen Platz ein; alle dazwischen rutschen einen Platz nach unten.
// Neue steigen unten ein. Wer auf dem Thron FRIST lang nicht spielt, verliert ihn an den Zweiten, sofern der seitdem gespielt hat.
export const FRIST = 14 * 864e5;
export function leiter(W, jetzt) {
  const l = [], zuletzt = {}, wechsel = {}, thron = []; // thron: [{ p, von, bis, vorher, id }], bis = null beim aktuellen
  const setze = (t, id) => { const k = thron.at(-1); if (k?.p === l[0]) return; if (k) k.bis = t; thron.push({ p: l[0], von: t, bis: null, vorher: k?.p ?? null, id }); };
  const faellig = () => l.length > 1 && zuletzt[l[1]] > zuletzt[l[0]] ? Math.max(thron.at(-1).von + FRIST, zuletzt[l[0]] + FRIST, zuletzt[l[1]]) : null;
  const pause = t => { const f = faellig(); if (f != null && f < t) { l.unshift(l.splice(1, 1)[0]); setze(f, null); } };
  for (const [id, g] of W.liste) {
    pause(g.end);
    const e = punkte(g, g.w), [s, v] = e ? [g.w, g.b] : [g.b, g.w];
    const neu = !l.includes(s); for (const p of [v, s]) if (!l.includes(p)) l.push(p);
    const a = l.indexOf(s), b = l.indexOf(v);
    if (e !== .5 && a > b) { l.splice(b, 0, l.splice(a, 1)[0]); wechsel[id] = { p: s, opfer: v, von: neu ? null : a + 1, auf: b + 1 }; }
    zuletzt[g.w] = zuletzt[g.b] = g.end; setze(g.end, id);
  }
  pause(jetzt);
  return { liste: l, wechsel, thron, faellig: faellig(), zuletzt };
}
const anfang = m => { const t = Date.parse(m + '-01T00:00:00Z'); return [t - 2 * 36e5, t - 36e5, t].find(x => monat(x) === m); };
const danach = m => { const [j, n] = m.split('-').map(Number); return n === 12 ? `${j + 1}-01` : `${j}-${String(n + 1).padStart(2, '0')}`; };
// Wie lange saß wer in diesem Monat auf dem Thron? Längste Zeit zuerst
export function thronzeit(L, m, jetzt) {
  const a = anfang(m), z = Math.min(anfang(danach(m)), jetzt), t = {};
  for (const x of L.thron) { const d = Math.min(x.bis ?? jetzt, z) - Math.max(x.von, a); if (d > 0) t[x.p] = (t[x.p] || 0) + d; }
  return Object.entries(t).map(([p, ms]) => ({ p, ms })).sort((x, y) => y.ms - x.ms);
}
// Abgeschlossene Monate mit ihrem Meister, neueste zuerst
export function meister(L, jetzt) {
  const r = []; if (!L.thron.length) return r;
  for (let m = monat(L.thron[0].von), nun = monat(jetzt); m < nun; m = danach(m)) { const [o] = thronzeit(L, m, jetzt); if (o) r.unshift({ monat: m, ...o }); }
  return r;
}

// ---------- Turnier, jeder gegen jeden ----------
// Je Paar zählt die erste gewertete Partie, die nach dem Start begonnen (oder eingetragen) wurde
export function turnierStand(t, W) {
  const leute = Object.keys(t.dabei || {}), paare = [], x = Object.fromEntries(leute.map(p => [p, { p, pkt: 0, s: 0, u: 0, n: 0, spiele: 0, fein: 0 }]));
  const gilt = W.liste.filter(([, g]) => (g.start ?? g.end) >= t.start && (!t.ende || g.end <= t.ende));
  for (let i = 0; i < leute.length; i++) for (let j = i + 1; j < leute.length; j++) {
    const a = leute[i], b = leute[j], f = gilt.find(([, g]) => (g.w === a && g.b === b) || (g.w === b && g.b === a));
    paare.push({ a, b, id: f?.[0] ?? null, g: f?.[1] ?? null });
    if (f) for (const p of [a, b]) { const e = punkte(f[1], p); x[p].pkt += e; x[p].spiele++; x[p][e === 1 ? 's' : e ? 'u' : 'n']++; }
  }
  // Feinwertung: Siege gegen Starke zählen mehr (Sonneborn-Berger)
  for (const { a, b, g } of paare) if (g) { x[a].fein += punkte(g, a) * x[b].pkt; x[b].fein += punkte(g, b) * x[a].pkt; }
  const tabelle = plaetze(Object.values(x).sort((p, q) => q.pkt - p.pkt || q.fein - p.fein || q.s - p.s || (p.p < q.p ? -1 : 1)), (p, q) => p.pkt === q.pkt && p.fein === q.fein && p.s === q.s);
  const offen = paare.filter(p => !p.g).length, fertig = !!t.ende || (paare.length > 0 && !offen);
  return { tabelle, paare, offen, fertig, sieger: fertig && tabelle[0]?.spiele ? tabelle.filter(q => q.platz === 1).map(q => q.p) : [] };
}

// ---------- Erfolge ----------
const partieInfo = new Map();
function info(id, g) {
  if (partieInfo.get(id)?.moves === g.moves) return partieInfo.get(id);
  const r = { moves: g.moves, matt: null, klein: {} };
  try {
    const c = new Chess(); let z;
    for (const u of (g.moves || '').split(' ').filter(Boolean)) { z = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); if (z.promotion && z.promotion !== 'q') r.klein[z.color] = true; }
    if (g.why === 'matt') r.matt = z.promotion || z.piece;
  } catch {}
  partieInfo.set(id, r); return r;
}
export const ERFOLGE = {
  thron: ['Thronräuber', 'Jemanden vom Thron gestoßen'],
  fest: ['Fest im Sattel', '30 Tage am Stück auf dem Thron'],
  sieg1: ['Erster Sieg', 'Eine gewertete Partie gewonnen'],
  p10: ['Stammspieler', '10 gewertete Partien gespielt'],
  p50: ['Urgestein', '50 gewertete Partien gespielt'],
  serie: ['Lauf', '5 Siege hintereinander'],
  riese: ['Riesentöter', 'Gegen jemanden mit 150 Elo mehr gewonnen'],
  schnell: ['Blitzmatt', 'Matt in unter 20 Zügen'],
  lang: ['Ausdauer', 'Eine Partie mit mindestens 60 Zügen gewonnen'],
  springer: ['Gabelstapler', 'Mit dem Springer mattgesetzt'],
  bauer: ['Kleiner Mann, großer Auftritt', 'Mit einem Bauern mattgesetzt'],
  klein: ['Eigenwillig', 'Gewonnen und einen Bauern in Turm, Läufer oder Springer umgewandelt'],
  nacht: ['Nachtschicht', 'Zwischen 0 und 5 Uhr online gewonnen'],
  runde: ['Rundlauf', 'Gegen 5 verschiedene Leute gespielt'],
  comeback: ['Aufgestanden', 'Nach 3 Niederlagen in Folge gewonnen'],
  bot: ['Maschinenstürmer', 'Den starken Bot ohne Zurücknehmen besiegt und das Ergebnis geteilt'],
};
export function erfolge(p, W, botpartien = {}, L = null, jetzt = 0) {
  const hat = new Set(), gegner = new Set(); let n = 0, folge = 0, pech = 0;
  for (const [id, g] of W.liste) {
    if (g.w !== p && g.b !== p) continue;
    const f = g.w === p ? 'w' : 'b', a = f === 'w' ? 'b' : 'w', e = punkte(g, p);
    n++; gegner.add(g[a]);
    if (e === 1) {
      hat.add('sieg1'); if (pech >= 3) hat.add('comeback'); folge++; pech = 0;
      if (folge >= 5) hat.add('serie'); if (W.vor[id][a] - W.vor[id][f] >= 150) hat.add('riese');
      if (g.kind === 'online') {
        const zug = Math.ceil(g.n / 2), i = info(id, g);
        if (g.why === 'matt' && zug < 20) hat.add('schnell'); if (zug >= 60) hat.add('lang');
        if (i.matt === 'n') hat.add('springer'); if (i.matt === 'p') hat.add('bauer'); if (i.klein[f]) hat.add('klein');
        if (+STUNDE.format(g.end) < 5) hat.add('nacht');
      }
    } else { folge = 0; pech = e ? 0 : pech + 1; }
  }
  for (const x of L?.thron || []) if (x.p === p) { if (x.vorher && x.id) hat.add('thron'); if ((x.bis ?? jetzt) - x.von >= 30 * 864e5) hat.add('fest'); }
  if (n >= 10) hat.add('p10'); if (n >= 50) hat.add('p50'); if (gegner.size >= 5) hat.add('runde');
  if (Object.values(botpartien).some(g => [g.w, g.b].includes('~4') && !g.hilfe && punkte(g, p) === 1)) hat.add('bot');
  return Object.keys(ERFOLGE).filter(k => hat.has(k));
}
