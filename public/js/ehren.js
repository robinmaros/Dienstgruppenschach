// Thron, Turniere und Erfolge. Alles wird aus den gewerteten Partien berechnet, gespeichert wird nur, wer an einem Turnier teilnimmt.
import { Chess } from '../vendor/chess.js';
import { START } from './elo.js';
import { MODI } from './modi.js';

const DATUM = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit' });
const STUNDE = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', hourCycle: 'h23' });
export const monat = t => { const p = DATUM.formatToParts(t), x = k => p.find(y => y.type === k).value; return x('year') + '-' + x('month'); };
export const monatsname = m => new Date(m + '-15T12:00:00Z').toLocaleDateString('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const TAG = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' });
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
  for (let m = monat(L.thron[0].von), nun = monat(jetzt); m < nun; m = danach(m)) { const [o] = thronzeit(L, m, jetzt); if (o) r.unshift({ monat: m, ende: anfang(danach(m)), ...o }); }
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

// ---------- Erfolge und Beute ----------
const MAT = { p: 1, n: 3, b: 3, r: 5, q: 9 }, partieInfo = new Map();
export function info(id, g) {
  const da = partieInfo.get(id); if (da && da.moves === g.moves) return da;
  const r = { moves: g.moves, matt: null, klein: {}, ep: {}, zweiD: {}, mat: 0, schlag: [], schach: { w: 0, b: 0 }, roch: {}, um: {} }; // mat: Material Weiß minus Schwarz am Ende
  try {
    const c = new Chess(g.fen || undefined); let z;
    for (const u of (g.moves || '').split(' ').filter(Boolean)) {
      z = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      if (/[+#]$/.test(z.san)) r.schach[z.color]++; if (/[kq]/.test(z.flags)) r.roch[z.color] = true; if (z.promotion) r.um[z.color] = true;
      if (z.captured) r.schlag.push([z.color, z.captured, z.piece]);
      if (z.promotion && z.promotion !== 'q') r.klein[z.color] = true; if (z.flags.includes('e')) r.ep[z.color] = true;
      if (z.promotion === 'q' && c.fen().split(' ')[0].split(z.color === 'w' ? 'Q' : 'q').length > 2) r.zweiD[z.color] = true;
    }
    for (const x of c.fen().split(' ')[0]) if (MAT[x.toLowerCase()]) r.mat += MAT[x.toLowerCase()] * (x < 'a' ? 1 : -1);
    if (g.why === 'matt') r.matt = z.promotion || z.piece;
  } catch {}
  partieInfo.set(id, r); return r;
}
// Kürzel: [Name, wofür, Stufe (1 Bronze, 2 Silber, 3 Gold), Figur, geheim]
export const ERFOLGE = {
  p1: ['Eröffnung', 'Die erste gewertete Partie gespielt', 1, 'p'],
  sieg1: ['Erster Sieg', 'Eine gewertete Partie gewonnen', 1, 'p'],
  p10: ['Stammspieler', '10 gewertete Partien gespielt', 1, 'r'],
  p50: ['Urgestein', '50 gewertete Partien gespielt', 2, 'r'],
  p100: ['Inventar', '100 gewertete Partien gespielt', 3, 'r'],
  s10: ['Zweistellig', '10 Partien gewonnen', 1, 'n'],
  s25: ['Abräumer', '25 Partien gewonnen', 2, 'n'],
  s50: ['Großmeister der Wache', '50 Partien gewonnen', 3, 'k'],
  serie3: ['Warmgelaufen', '3 Siege hintereinander', 1, 'b'],
  serie: ['Lauf', '5 Siege hintereinander', 2, 'b'],
  serie10: ['Unaufhaltsam', '10 Siege hintereinander', 3, 'q'],
  tag3: ['Großeinsatz', '3 Siege an einem Tag', 2, 'n'],
  thron: ['Thronräuber', 'Jemanden vom Thron gestoßen', 2, 'k'],
  thron3: ['Königsschreck', '3-mal jemanden vom Thron gestoßen', 3, 'k'],
  wache: ['Thronwache', 'Den Thron mit einem Sieg verteidigt', 2, 'r'],
  fest: ['Fest im Sattel', '30 Tage am Stück auf dem Thron', 3, 'k'],
  meister: ['Meister der Dienstgruppe', 'Einen Monatspokal geholt', 3, 'q'],
  turnier: ['Turniersieger', 'Ein Turnier gewonnen', 3, 'q'],
  e1300: ['Aufsteiger', '1300 Elo erreicht', 1, 'b'],
  e1400: ['Taktiker', '1400 Elo erreicht', 2, 'b'],
  e1500: ['Stratege', '1500 Elo erreicht', 3, 'b'],
  riese: ['Riesentöter', 'Gegen jemanden mit 150 Elo mehr gewonnen', 2, 'p'],
  revanche: ['Revanche geglückt', 'Jemanden geschlagen, gegen den du zuletzt verloren hast', 1, 'n'],
  angst: ['Angstgegner besiegt', 'Gewonnen, nachdem du 3-mal in Folge gegen dieselbe Person verloren hast', 2, 'n'],
  comeback: ['Aufgestanden', 'Nach 3 Niederlagen in Folge gewonnen', 1, 'p'],
  runde: ['Rundlauf', 'Gegen 5 verschiedene Leute gespielt', 1, 'r'],
  runde10: ['Kennt jeden', 'Gegen 10 verschiedene Leute gespielt', 2, 'r'],
  hand: ['Handarbeit', '5 Partien am echten Brett gespielt', 1, 'p'],
  schwarz: ['Dunkle Seite', '5-mal mit Schwarz gewonnen', 1, 'q'],
  schnell: ['Blitzmatt', 'Matt in unter 20 Zügen', 1, 'q'],
  blitz: ['Überfall', 'Matt in unter 8 Zügen', 2, 'q'],
  lang: ['Ausdauer', 'Eine Partie mit mindestens 60 Zügen gewonnen', 2, 'r'],
  zeit: ['Nerven behalten', 'Eine Partie auf Zeit gewonnen', 1, 'n'],
  springer: ['Gabelstapler', 'Mit dem Springer mattgesetzt', 2, 'n'],
  laeufer: ['Aus dem Hinterhalt', 'Mit dem Läufer mattgesetzt', 2, 'b'],
  turm: ['Turmwächter', 'Mit dem Turm mattgesetzt', 1, 'r'],
  bauer: ['Kleiner Mann, großer Auftritt', 'Mit einem Bauern mattgesetzt', 3, 'p'],
  klein: ['Eigenwillig', 'Gewonnen und einen Bauern in Turm, Läufer oder Springer umgewandelt', 3, 'p'],
  zweiD: ['Doppelte Majestät', 'Zwei eigene Damen gleichzeitig auf dem Brett', 2, 'q'],
  opfer: ['Weniger ist mehr', 'Mattgesetzt, obwohl du weniger Material hattest', 3, 'b'],
  ep: ['Kennt die Regeln', 'En passant geschlagen', 1, 'p'],
  nacht: ['Nachtschicht', 'Zwischen 0 und 5 Uhr online gewonnen', 1, 'k'],
  frueh: ['Frühschicht', 'Zwischen 5 und 7 Uhr online gewonnen', 1, 'k'],
  bot: ['Maschinenstürmer', 'Den starken Bot ohne Zurücknehmen besiegt und das Ergebnis geteilt', 3, 'n'],
  mut: ['Mutprobe', 'Gegen jemanden mit 150 Elo mehr angetreten und verloren', 1, 'n'],
  zaeh: ['Bis zum Schluss', 'Erst nach mindestens 50 Zügen verloren', 1, 'r'],
  knapp: ['So knapp', 'Verloren, obwohl du mehr Material hattest', 2, 'b'],
  kampf: ['Kampfgeist', '10-mal verloren und weitergemacht', 1, 'p'],
  kampf25: ['Unverwüstlich', '25-mal verloren und immer noch dabei', 2, 'r'],
  armee: ['Goldene Armee', 'Alle 16 Figuren in Gold gesammelt', 3, 'k'],
  spass: ['Spielkind', 'Eine Spaßpartie gegen jemanden gewonnen', 1, 'n'],
  alles: ['Alles probiert', 'Jeden Spaß-Modus gegen jemanden gespielt', 2, 'q'],
  koenig: ['Chef macht’s selbst', 'Mit einem Königszug mattgesetzt', 3, 'k', true],
  patt: ['Ups, patt!', 'Eine Partie endete patt', 1, 'k', true],
  narr: ['Kalt erwischt', 'In unter 8 Zügen mattgesetzt worden', 1, 'p', true],
  frieden: ['Friedensvertrag', 'Ein Remis vereinbart', 1, 'b', true],
};
// Was jemand in beendeten Online-Partien geschlagen hat, Spaßpartien zählen mit, Partien gegen den Bot nicht
export function beute(p, W) {
  const r = { n: { p: 0, n: 0, b: 0, r: 0, q: 0 }, mit: {}, gegen: {}, summe: 0, punkte: 0, matt: 0, partien: 0, beste: null };
  for (const [id, g] of [...W.liste, ...W.spass || []]) if (g.kind === 'online' && (g.w === p || g.b === p)) {
    const f = g.w === p ? 'w' : 'b', gegner = f === 'w' ? g.b : g.w, l = info(id, g).schlag.filter(x => x[0] === f); r.partien++;
    if (g.why === 'matt' && !g.art && g.res === (f === 'w' ? '1-0' : '0-1')) r.matt++;
    for (const [, was, womit] of l) { r.n[was]++; r.summe++; r.punkte += MAT[was]; r.mit[womit] = (r.mit[womit] || 0) + 1; r.gegen[gegner] = (r.gegen[gegner] || 0) + 1; }
    if (l.length && l.length > (r.beste?.n || 0)) r.beste = { id, n: l.length };
  }
  return r;
}
// Zauberschach freispielen: Jede Statue erwacht, wenn man mit ihrer Figur oft genug geschlagen hat, der König durch Mattsiege
export const PRUEFUNGEN = { p: 50, n: 30, b: 30, r: 25, q: 30, k: 10 };
export function pruefungen(p, W) { const x = beute(p, W); return Object.entries(PRUEFUNGEN).map(([f, soll]) => { const n = Math.min(soll, (f === 'k' ? x.matt : x.mit[f]) || 0); return { f, n, soll, wach: n >= soll }; }); }
// { hat: Set, stand: { Kürzel: [erreicht, nötig] } }; titelArten: 'monat' und 'turnier', falls gewonnen
export function erfolgsstand(p, W, botpartien = {}, L = null, jetzt = 0, titelArten = [], gold = 0) {
  const hat = new Set(), gegen = {}, tage = {}; let n = 0, siege = 0, folge = 0, bestF = 0, pech = 0, hand = 0, schwarz = 0, bestTag = 0, verloren = 0;
  for (const [id, g] of W.liste) {
    if (g.w !== p && g.b !== p) continue;
    const f = g.w === p ? 'w' : 'b', a = f === 'w' ? 'b' : 'w', e = punkte(g, p), x = gegen[g[a]] ??= { pech: 0 }, i = g.kind === 'online' ? info(id, g) : null, zug = Math.ceil(g.n / 2);
    n++; if (g.kind === 'real') hand++;
    if (i?.ep[f]) hat.add('ep'); if (i?.zweiD[f]) hat.add('zweiD'); if (g.why === 'patt') hat.add('patt'); if (g.why === 'einigung') hat.add('frieden');
    if (e === 1) {
      siege++; folge++; bestF = Math.max(bestF, folge); if (f === 'b') schwarz++;
      if (pech >= 3) hat.add('comeback'); if (x.pech) hat.add('revanche'); if (x.pech >= 3) hat.add('angst'); pech = x.pech = 0;
      const t = TAG.format(g.end); bestTag = Math.max(bestTag, tage[t] = (tage[t] || 0) + 1);
      if (W.vor[id][a] - W.vor[id][f] >= 150) hat.add('riese');
      if (L?.thron.some(y => y.p === p && y.von < g.end && (y.bis ?? Infinity) > g.end)) hat.add('wache');
      if (i) {
        const h = +STUNDE.format(g.end); if (h < 5) hat.add('nacht'); else if (h < 7) hat.add('frueh');
        if (zug >= 60) hat.add('lang'); if (i.klein[f]) hat.add('klein'); if (g.why === 'zeit') hat.add('zeit');
        if (g.why === 'matt') {
          if (zug < 20) hat.add('schnell'); if (zug < 8) hat.add('blitz'); if ((f === 'w' ? i.mat : -i.mat) < 0) hat.add('opfer');
          const m = { n: 'springer', b: 'laeufer', r: 'turm', p: 'bauer', k: 'koenig' }[i.matt]; if (m) hat.add(m);
        }
      }
    } else { folge = 0; if (e) x.pech = 0; else { x.pech++; verloren++; if (W.vor[id][a] - W.vor[id][f] >= 150) hat.add('mut'); if (i && zug >= 50) hat.add('zaeh'); if (i && (f === 'w' ? i.mat : -i.mat) > 0) hat.add('knapp'); if (g.why === 'matt' && zug < 8) hat.add('narr'); } pech = e ? 0 : pech + 1; }
  }
  let gestuerzt = 0, sitz = 0;
  for (const x of L?.thron || []) if (x.p === p) { if (x.vorher && x.id) gestuerzt++; sitz = Math.max(sitz, (x.bis ?? jetzt) - x.von); }
  if (titelArten.includes('monat')) hat.add('meister'); if (titelArten.includes('turnier')) hat.add('turnier');
  if (Object.values(botpartien).some(g => [g.w, g.b].includes('~4') && !g.hilfe && punkte(g, p) === 1)) hat.add('bot');
  const modi = new Set(); for (const [, g] of W.spass || []) if (g.w === p || g.b === p) { modi.add(g.modus); if (punkte(g, p) === 1) hat.add('spass'); }
  const hoch = Math.max(START, ...W.stats[p]?.verlauf || []), leute = Object.keys(gegen).length;
  const zaehler = { p1: [n, 1], p10: [n, 10], p50: [n, 50], p100: [n, 100], sieg1: [siege, 1], s10: [siege, 10], s25: [siege, 25], s50: [siege, 50], serie3: [bestF, 3], serie: [bestF, 5], serie10: [bestF, 10], tag3: [bestTag, 3],
    thron: [gestuerzt, 1], thron3: [gestuerzt, 3], fest: [Math.floor(sitz / 864e5), 30], alles: [modi.size, Object.keys(MODI).length], runde: [leute, 5], runde10: [leute, 10], kampf: [verloren, 10], kampf25: [verloren, 25], armee: [gold, 16], hand: [hand, 5], schwarz: [schwarz, 5], e1300: [hoch - START, 100], e1400: [hoch - START, 200], e1500: [hoch - START, 300] };
  const stand = {}; for (const [k, [ist, soll]] of Object.entries(zaehler)) if (ist >= soll) hat.add(k); else if (soll > 1) stand[k] = [Math.max(0, ist), soll];
  return { hat, stand };
}
export const erfolge = (...a) => { const { hat } = erfolgsstand(...a); return Object.keys(ERFOLGE).filter(k => hat.has(k)); };
