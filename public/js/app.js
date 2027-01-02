import CONFIG from '../config.js';
import { Chess } from '../vendor/chess.js';
import { berechne, START } from './elo.js';
import { brett, miniBrett, figur } from './brett.js';
import * as De from './design.js';
import * as Fx from './effekte.js';
import * as Eh from './ehren.js';
import * as Pu from './push.js';
import { schritte } from './tour.js';
import * as Mo from './modi.js';
import * as Au from './aufgaben.js';
import { tagVon } from './zeit.js';
import * as Ta from './taler.js';
import * as Ps from './pass.js';
import * as Fe from './feste.js';
import { saisonBild } from './saisonbilder.js';
import { pidZu, sauber, namenFehler, naechsterPreis, hiess, ersterName, vomVerwalter } from './namen.js';
import * as Ne from './neues.js';
import * as Me from './meldung.js';
import * as Ab from './abstimmung.js';
import { raetselAm, pruefeZug, richtigerZug } from './raetsel.js';
import * as Fr from './frist.js';
import { schnitt } from './start.js';
import * as Em from './emoji.js';
import * as Ch from './chat.js';
import { auszug } from './konto.js';
import { figurBild } from './figuren.js';
import { auswerten, inWorten, chance } from './analyse.js';
import { erklaere, inWort } from './warum.js';

const $ = s => document.querySelector(s), app = $('#app'), dlg = $('#dlg');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ZEITEN = [[0, 0, 'Ohne Uhr'], [5, 0, '5 min'], [10, 0, '10 min'], [15, 10, '15 min + 10 s']];
const ART = { huegel: 'Der König steht auf dem Hügel', drei: 'Drittes Schach' }, grund = g => g.still ? '24 Stunden kein Zug' : ART[g.art] || WARUM[g.why] || '';
const WARUM = { matt: 'Schachmatt', patt: 'Patt', remis: 'Remis', aufgabe: 'Aufgabe', einigung: 'Remis vereinbart', zeit: 'Zeit abgelaufen' };
const merke = { get: k => { try { return localStorage.getItem('dgs-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('dgs-' + k, v); } catch {} } };

let store, ich = null, S = { players: {}, games: {}, offers: {}, presence: {}, admin: null }, W = berechne({}), L = Eh.leiter(W, 0), abos = [], verbunden = true;
let roh = {}, rohAus = ''; // Partien aus der Datenbank; S.games enthält sie, wie sie nach der 24-Stunden-Frist gelten
function spieleNeu() { const t = store.now(); rohAus = Fr.abgelaufene(roh, t); S.games = Fr.stand(roh, t); W = berechne(S.games); L = Eh.leiter(W, t); vergiss(); }
let offen = null, ply = null, setBrett = null, gemeldet = null, ansicht = '';
Fx.stelle(merke.get('leben') || ''); De.setze(merke.get('stil') || '');

// ---------- Helfer ----------
const STUFEN = { '~1': 'Neuling', '~2': 'Leicht', '~3': 'Mittel', '~4': 'Stark' };
const istBot = p => p in STUFEN;
const name = p => istBot(p) ? `Bot (${STUFEN[p]})` : S.players[p]?.name || 'Unbekannt';
// Verweis aufs Profil; Bots haben keins
const wer = (p, innen) => istBot(p) ? `<span>${innen}</span>` : `<a href="#spieler-${esc(p)}">${innen}</a>`;
const nm = p => esc(name(p));
const elo = p => W.stats[p]?.elo ?? START;
const online = p => p === ich || istBot(p) || !!S.presence[p];
// Beim Öffnen und beim Verlassen der App merkt sich die Datenbank den Zeitpunkt. Andere sehen ihn nur, wenn man es eingeschaltet hat
const zuletzt = p => { const t = S.players[p]?.gesehen; if (online(p) || !t || S.players[p].zuletzt !== 'an') return ''; const w = wann(t); return `zuletzt online ${/^\d/.test(w) ? 'am ' : ''}${w}`; };
const punkt = p => `<span class="on${online(p) ? ' ja' : ''}" title="${online(p) ? 'online' : 'offline'}"></span>`;
// Profilbild mit Rahmen und Online-Punkt; ohne gekauftes Bild der Anfangsbuchstabe
let gabenC = null; // wie kontoC: bei jeder Änderung der Daten neu
const gaben = () => gabenC ??= (l => {
  const waren = {}, dazu = (p, w) => (waren[p] ??= new Set()).add(w); for (const x of l) if (x.ware && !x.ware.startsWith('orden-')) dazu(x.an, x.ware);
  for (const [p, s] of Object.entries(W.stats)) for (const [w, n] of Object.entries(Ta.TROST)) if (s.n >= n) dazu(p, w); // Trostpreise
  return { l, waren };
})(Ta.gaben(S.players));
// Der Dienstpass wird für andere nur berechnet, wenn sie etwas daraus tragen oder beschenkt werden sollen
let passC = {}, titelC = null, standC = {};
// Alles Berechnete verwerfen, wenn sich Partien oder Spieler geändert haben
function vergiss() { kontoC = gabenC = titelC = null; passC = {}; standC = {}; }
const passVon = p => passC[p] ??= Ps.pass(p, { W, t: S.players[p]?.taler, jetzt: store.now() });
// Stellvertreter ernennt der Verwalter. Die Datenbank-Regeln setzen dieselben Grenzen: Sein Konto bleibt für sie tabu
let vertreterGeht = null; // null: noch nicht geladen, false: die neuen Regeln fehlen noch
const vertritt = p => p !== S.admin && S.vertreter?.[p] === true && !!S.players[p];
const leitung = () => !!ich && (S.admin === ich || vertritt(ich));
const darfBei = p => S.admin === ich || (vertritt(ich) && p !== S.admin); // Verwaltung dieser Person
const verliehen = p => Ta.verliehen(S.players, S.admin).filter(x => x.an === p).map(x => x.ware);
const warenVon = (p, mitPass) => mitPass ? new Set([...gaben().waren[p] || [], ...verliehen(p), ...passVon(p).waren]) : new Set([...gaben().waren[p] || [], ...verliehen(p)]);
const an = p => { const t = S.players[p]?.taler; return Ta.traegt(t, warenVon(p, ['bild', 'rahmen', 'titel'].some(r => Ps.istSaison(`${r}-${t?.an?.[r]}`)))); };
const hatWare = (p, r, k) => Ta.besitzt(S.players[p]?.taler, r, k, warenVon(p, Ps.istSaison(`${r}-${k}`)));
function bildVon(t, p, klasse = '', punkt_ = false) {
  const b = Ta.BILDER[t.bild]; return `<span class="pb ${klasse}${t.rahmen ? ` ra-${t.rahmen}` : ''}"><span class="pbi"${b ? ` style="background:${b[4]}"` : ''}>${b ? `<img src="${b[2] === 'saison' ? saisonBild(b[3]) : figurBild(b[2], b[3])}" alt="">` : `<b>${esc([...name(p)][0] || '?').toUpperCase()}</b>`}</span>${punkt_ ? punkt(p) : ''}</span>`;
}
const zuKaufen = w => Ps.kaeuflich(w, store.now()) && Fe.imLaden(w, store.now());
const pbild = (p, klasse, punkt_) => bildVon(an(p), p, klasse, punkt_);
const beiname = p => { const t = an(p).titel; return t ? `<em class="beiname">${Ta.TITEL[t][0]}</em>` : ''; };
const muenze = '<svg class="muenze" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#b87812"/><circle cx="12" cy="11.4" r="10.4" fill="#f5c542"/><circle cx="12" cy="11.4" r="7.9" fill="none" stroke="#c98a18" stroke-width="1.3"/><path d="M7.4 14.6h9.2l.9-6-3 2L12 6.8 9.500 10.600l-3-2z" fill="#a86a0c"/></svg>';
const taler = n => `<span class="taler">${muenze}${n}</span>`;
let kontoC = null; // wird bei jeder Änderung der Daten neu berechnet
const kontoDaten = (p = ich) => ({ players: S.players, games: S.games, W, L, hat: meinStand(p).hat, pokale: (titel()[p] || []).length, jetzt: store.now(), admin: S.admin, pass: passVon(p) });
const konto = () => kontoC ??= Ta.konto(ich, kontoDaten());
const guthaben = p => p === ich ? konto().stand : Ta.konto(p, kontoDaten(p)).stand; // von anderen zeigt die App es nur dem Verwalter
// Warum eine Partie keine Taler gebracht hat, sonst ''
const ohneText = id => { const x = konto().ohne[id]; return !x ? '' : `${konto().partie[id] ? '' : 'Keine Taler: '}Pro Tag zählen ${x.max} ${x.art === 'spass' ? 'Spaßpartien' : x.art === 'paar' ? `Partien gegen ${nm(x.wer)}` : 'Partien'}, das war die ${x.nr}.`; };
const gesucht = () => { const m = {}; for (const k of Ta.kopfgelder(S.players, W, store.now())) if (k.stand === 'offen' && !S.players[k.auf].off) (m[k.auf] ??= { p: k.auf, n: 0, von: [] }, m[k.auf].n += k.n, m[k.auf].von.push(k.von)); return Object.values(m).sort((a, b) => b.n - a.n); };
const kopfAuf = p => gesucht().find(x => x.p === p)?.n || 0;
const steckbrief = x => `<a class="steckbrief" href="#spieler-${esc(x.p)}"><span>Gesucht</span>${pbild(x.p, 'gr')}<b>${nm(x.p)}</b>${taler(x.n)}</a>`;
const gegner = g => g.w === ich ? g.b : g.w;
const dabei = g => g.w === ich || g.b === ich;
const aktive = () => Object.keys(S.players).filter(p => !S.players[p].off).sort((a, b) => name(a).localeCompare(name(b), 'de'));
const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const zeitText = (tc, inc) => tc ? `${tc / 6e4} min${inc ? ` + ${inc / 1e3} s` : ''}` : 'ohne Uhr';
const vorz = d => d > 0 ? '+' + d : d < 0 ? '−' + -d : '±0';
function wann(t) {
  const d = (store.now() - t) / 6e4;
  if (d < 1) return 'gerade eben';
  if (d < 60) return `vor ${Math.floor(d)} min`;
  if (d < 1440) return `vor ${Math.floor(d / 60)} Std.`;
  if (d < 10080) { const n = Math.floor(d / 1440); return n === 1 ? 'vor 1 Tag' : `vor ${n} Tagen`; }
  return new Date(t).toLocaleDateString('de-DE');
}
const cache = new Map();
function partie({ moves, fen }) {
  const k = (fen || '') + '|' + (moves || ''); if (cache.has(k)) return cache.get(k);
  const c = new Chess(fen || undefined), fens = [c.fen()], zuege = [];
  let ok = true;
  try { for (const z of (moves || '').split(' ').filter(Boolean)) { const m = c.move({ from: z.slice(0, 2), to: z.slice(2, 4), promotion: z[4] }); zuege.push(m); fens.push(c.fen()); } } catch { ok = false; }
  const r = { c, fens, zuege, ok }; cache.set(k, r);
  if (cache.size > 80) cache.delete(cache.keys().next().value);
  return r;
}
// Thronfolge ohne ausgeblendete Spieler; Platz 1 sitzt auf dem Thron
const folge = () => L.liste.filter(p => S.players[p] && !S.players[p].off);
const platz = p => folge().indexOf(p) + 1;
const krone = '<svg class="krone" viewBox="0 0 24 24" role="img" aria-label="auf dem Thron"><path d="M2.5 7.5 7.5 11 12 4l4.5 7 5-3.5-2 11h-15z"/></svg>';
const tage = ms => { const t = Math.floor(ms / 864e5); return t < 1 ? 'unter 1 Tag' : t === 1 ? '1 Tag' : `${t} Tage`; };
// Was die Partie an der Thronfolge geändert hat
function aufstieg(id) {
  const w = L.wechsel[id]; if (!w) return '';
  return w.auf === 1 ? `${nm(w.p)} stößt ${nm(w.opfer)} vom Thron!` : `${nm(w.p)} nimmt ${nm(w.opfer)} Platz ${w.auf} ab.`;
}
function rang() {
  const ids = aktive(), g = ids.filter(p => W.stats[p]?.spiele).sort((a, b) => elo(b) - elo(a) || W.stats[b].spiele - W.stats[a].spiele);
  let platz = 0, letzte = null; const plaetze = {};
  g.forEach((p, i) => { if (elo(p) !== letzte) { platz = i + 1; letzte = elo(p); } plaetze[p] = platz; });
  return { gewertet: g, ohne: ids.filter(p => !W.stats[p]?.spiele), plaetze };
}
let tId;
function toast(text, knopf, fn) {
  const t = $('#toast'); clearTimeout(tId);
  t.innerHTML = `<span>${esc(text)}</span>${knopf ? `<button type="button">${esc(knopf)}</button>` : ''}`;
  if (knopf) t.querySelector('button').onclick = () => { t.className = ''; fn(); };
  t.className = 'da'; tId = setTimeout(() => t.className = '', knopf ? 9000 : 3500);
}
let ac;
addEventListener('pointerdown', () => { try { ac ??= new AudioContext(); ac.resume(); } catch {} });
function ton(...f) {
  if (!ac || merke.get('ton') === 'aus') return;
  f.forEach((h, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .11; o.type = 'triangle'; o.frequency.value = h; g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .13); });
}
async function tu(m, ok) {
  try { await store.update(m); if (ok) toast(ok); return true; }
  catch (e) { console.warn(e); toast(/permission/i.test(e.message) ? 'Das ging nicht mehr. Der Stand hat sich inzwischen geändert.' : 'Keine Verbindung. Bitte noch einmal versuchen.'); render(); return false; }
}
async function teile(text, hash = '') {
  const url = location.href.split('#')[0] + hash;
  try { if (navigator.share) return await navigator.share({ text, url }); await navigator.clipboard.writeText(`${text} ${url}`); toast('Text mit Link kopiert.'); }
  catch (e) { if (e.name !== 'AbortError') toast('Teilen ist hier nicht möglich.'); }
}

// ---------- Benachrichtigungen ----------
const PUSH_EINRICHTEN = true; // zeigt dem Verwalter den Knopf zum Einrichten
// Zugangsdaten zum Weiterleiter liegen beim Verwalter, jedes Gerät meldet sich beim eigenen Spieler an
const dienst = () => S.players[S.admin]?.push;
const geraetId = () => { let g = merke.get('geraet'); if (!g) merke.set('geraet', g = neueId()); return g; };
const meinGeraet = () => S.players[ich]?.geraete?.[geraetId()];
const geraeteVon = p => Object.values(S.players[p]?.geraete || {}).filter(g => g?.e);
// Bei Zügen bleibt still, wer die Partie gerade offen vor sich hat; immer: trotzdem senden
async function sag(art, leute, titel, text, hash = 'spielen', marke = hash, immer = false) {
  const d = dienst(), an = [].concat(leute).filter(p => p !== ich && !S.players[p]?.off && Pu.will(S.players[p], art) && (immer || art !== 'zug' || !(online(p) && 'spiel-' + S.players[p]?.schaut?.g === hash))).flatMap(geraeteVon);
  if (!d || !an.length) return false;
  try { return (await Pu.sende(d, an, { titel, text, hash, marke })).some(x => x >= 200 && x < 300); } catch (e) { console.warn('Benachrichtigung', e); return false; }
}
const pushAn = () => !!meinGeraet() && Pu.kann() && Notification.permission === 'granted';
async function pushEin() { // 'an', 'zu' (nicht erlaubt) oder 'fehler'
  const d = dienst(); if (!d || !Pu.kann()) return 'fehler';
  try { if (await Notification.requestPermission() !== 'granted') return 'zu'; return await tu({ [`players/${ich}/geraete/${geraetId()}`]: await Pu.anmelden(d.pub) }) ? 'an' : 'fehler'; } catch (e) { console.warn(e); return 'fehler'; }
}
// Der Weg ist auf jedem Gerät ein anderer, deshalb wählt man es zuerst aus
const PUSHWEG = {
  android: { name: 'Android', schritte: ['Tippe unten auf <b>Einschalten</b>.', 'Dein Handy fragt nach. Tippe auf <b>Zulassen</b>.'], hilfe: 'Dann sind sie blockiert. In Chrome: Tippe links neben der Adresse auf das Symbol, dann auf <b>Berechtigungen</b>, und schalte <b>Benachrichtigungen</b> ein. Liegt die App auf dem Startbildschirm: Halte ihr Symbol gedrückt, tippe auf <b>App-Info</b>, dann auf <b>Benachrichtigungen</b>.' },
  iphone: { name: 'iPhone', schritte: ['Tippe unten auf <b>Einschalten</b>.', 'Dein iPhone fragt nach. Tippe auf <b>Erlauben</b>.'],
    vorher: ['Auf dem iPhone geht das nur, wenn die App auf dem Home-Bildschirm liegt. Öffne diese Seite in <b>Safari</b>.', 'Tippe auf das Teilen-Symbol (Quadrat mit Pfeil nach oben). Siehst du es nicht, tippe zuerst auf <b>•••</b>.', 'Wähle <b>Zum Home-Bildschirm</b> und dann <b>Hinzufügen</b>.', 'Öffne die App über das neue Symbol und melde dich dort noch einmal an. Dieses Fenster kommt dann wieder, und du kannst sie einschalten.'],
    hilfe: 'Schau in den <b>Einstellungen</b> unter <b>Mitteilungen</b> nach der App <b>Schach</b> und erlaube sie dort. Dein iPhone braucht mindestens iOS 16.4.' },
  pc: { name: 'Computer', schritte: ['Klick unten auf <b>Einschalten</b>.', 'Der Browser fragt nach. Klick auf <b>Zulassen</b>.', 'Der Browser muss laufen, damit etwas ankommt. Die Seite selbst darf zu sein.'], hilfe: 'Klick links neben der Adresse auf das Symbol und erlaube dort die <b>Benachrichtigungen</b>. Kommt trotzdem nichts, schau in den Einstellungen deines Computers nach, ob der Browser Benachrichtigungen zeigen darf.' },
};
// Einmal auf jedem Gerät von selbst zeigen; wer sie schon an hat, bekommt gleich die Auswahl
// Jeden einmal fragen; bis dahin bleibt die Zeit ausgeblendet
function zuletztFrage() {
  if (S.players[ich]?.zuletzt || merke.get('zuletztfrage-' + ich)) return;
  feiere(() => { merke.set('zuletztfrage-' + ich, '1'); if (!S.players[ich]?.zuletzt) akt.zuletzt(); }, 1100);
}
function pushHinweis() {
  if (!dienst() || merke.get('pushinfo-' + ich)) return;
  feiere(() => { merke.set('pushinfo-' + ich, '1'); pushAn() ? akt.pushwahl() : akt.pushhilfe(); }, 1000);
}
// Beim Start: Anmeldung auffrischen, falls der Browser die Adresse gewechselt hat
async function pushPflege() {
  const d = dienst(), g = meinGeraet();
  if (!d || !g || !Pu.kann() || Notification.permission !== 'granted') return;
  try { const n = await Pu.anmelden(d.pub); if (n.e !== g.e || n.p !== g.p || n.a !== g.a) await store.update({ [`players/${ich}/geraete/${geraetId()}`]: n }); } catch (e) { console.warn(e); }
}

// ---------- Uhr ----------
const farbe = (g, p) => g.w === p ? 'w' : 'b';
function rest(g, f) {
  const t = f === 'w' ? g.wt : g.bt;
  return g.status === 'live' && g.n >= 2 && farbe(g, g.turn) === f ? t - Math.max(0, store.now() - g.last) : t;
}
const uhr = ms => { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const abgelaufen = g => g.status === 'live' && g.kind === 'online' && g.n >= 2 && g.tc && rest(g, farbe(g, g.turn)) < -400;
// Wie lange noch gezogen werden kann, bevor die Partie von selbst endet
const frist = g => { const m = Math.max(1, Math.ceil((Fr.laeuftAb(g) - store.now()) / 6e4)); return m < 60 ? `noch ${m} min` : `noch ${Math.floor(m / 60)} Std.`; };
function zeitEnde(id, g) {
  const verl = farbe(g, g.turn), sieger = verl === 'w' ? 'b' : 'w';
  const feld = partie(g).c.fen().split(' ')[0].replace(/[^a-z]/gi, '');
  const nurKoenig = [...feld].filter(x => sieger === 'w' ? x < 'a' : x > 'Z').length === 1;
  return tu({ ['games/' + id]: { ...g, status: 'done', why: 'zeit', res: nurKoenig ? '1/2-1/2' : verl === 'w' ? '0-1' : '1-0', end: store.TS } });
}
const laufend = new Set();
let tagDa = '', gerechnet = Date.now(); // neuer Tag: neue Aufgabe, neuer Stempel, am Ersten neuer Monat
setInterval(() => {
  if (!ich) return;
  startSchnitt();
  const heute = tagVon(store.now());
  if (Fr.abgelaufene(roh, store.now()) !== rohAus || (tagDa && tagDa !== heute)) { const neuerTag = tagDa && tagDa !== heute; spieleNeu(); melde(); render(); gerechnet = Date.now(); if (neuerTag && !document.hidden) tagesLohn(); }
  else if (Date.now() - gerechnet > 3e5) { vergiss(); gerechnet = Date.now(); } // Kopfgelder und Geschenke laufen auch ab, wenn niemand etwas tut
  tagDa = heute;
  for (const el of document.querySelectorAll('[data-uhr]')) {
    const g = S.games[offen]; if (!g) break;
    const r = rest(g, el.dataset.uhr); el.textContent = uhr(r); el.classList.toggle('knapp', r < 3e4 && g.status === 'live');
  }
  for (const [id, g] of Object.entries(S.games)) if (g.tc && dabei(g) && abgelaufen(g) && !laufend.has(id)) { laufend.add(id); zeitEnde(id, g).then(ok => { if (!ok) setTimeout(() => laufend.delete(id), 3000); }); }
}, 250);

// ---------- Aktionen ----------
function nachZug(g, uci) {
  const f = farbe(g, g.turn), moves = (g.moves + ' ' + uci).trim(), P = partie({ moves, fen: g.fen }), c = P.c, art = Mo.sonderende(g.modus, P.zuege);
  const neu = { ...g, moves, n: g.n + 1, turn: g.turn === g.w ? g.b : g.w, last: store.TS };
  if (art || c.isCheckmate()) Object.assign(neu, { status: 'done', why: 'matt', ...(art ? { art } : {}), res: f === 'w' ? '1-0' : '0-1', end: store.TS });
  else if (c.isStalemate()) Object.assign(neu, { status: 'done', why: 'patt', res: '1/2-1/2', end: store.TS });
  else if (c.isDraw() || c.isThreefoldRepetition()) Object.assign(neu, { status: 'done', why: 'remis', res: '1/2-1/2', end: store.TS });
  return neu;
}
// ---------- Schutz vor ungewollten Zügen ----------
// Beim Wecken des Bildschirms landet die Berührung oft auf dem Brett. Darum bleibt er während der eigenen Partie an,
// und wer nach langer Pause oder direkt nach dem Entsperren zieht, wird vorher gefragt.
let wach = null, wachLaeuft = false, beruehrt = Date.now(), sichtbarSeit = 0, verdacht = false, vorschlag = null;
async function wachHalten() {
  const g = offen && $('#spiel') && S.games[offen], soll = !document.hidden && g?.status === 'live' && dabei(g) && (g.tc || Date.now() - beruehrt < 6e5); // ohne Uhr nach 10 Minuten wieder freigeben
  if (!soll) { const w = wach; wach = null; return void w?.release().catch(() => {}); }
  if (wach || wachLaeuft || !navigator.wakeLock) return; wachLaeuft = true;
  try { const w = await navigator.wakeLock.request('screen'); wach = w; w.addEventListener('release', () => { if (wach === w) wach = null; }); } catch {} // etwa im Energiesparmodus
  wachLaeuft = false;
}
document.addEventListener('pointerdown', () => { const t = Date.now(); verdacht = t - sichtbarSeit < 1500 || (!wach && t - beruehrt > 3e4); beruehrt = t; wachHalten(); }, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden) sichtbarSeit = Date.now(); wachHalten(); });
setInterval(wachHalten, 2e4);
const fragt = g => { const f = S.players[ich]?.fragen; return verdacht || f === 'immer' || (f === 'ohne' && !g.tc); };
const vorschlagJetzt = (id, g) => vorschlag?.id === id && vorschlag.n === g.n && g.status === 'live' && ply == null ? vorschlag : null;
const FIGNAME = { k: 'König', q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer', p: 'Bauer' };
const zugText = z => z.flags.includes('k') ? 'Kurze Rochade' : z.flags.includes('q') ? 'Lange Rochade' : `${FIGNAME[z.piece]} von ${z.from} nach ${z.to}${z.promotion ? `, wird ${FIGNAME[z.promotion]}` : ''}`;
// Ein Zug aus dem Funkloch geht nicht verloren: Er liegt auf dem Gerät, bis er angekommen ist, auch wenn die App zwischendurch zu war
let unterwegs = null;
function zugNachreichen() {
  let u; try { u = JSON.parse(merke.get('unterwegs') || 'null'); } catch {} if (!u) return;
  const g = S.games[u.id]; if (u.p !== ich || !g || g.status !== 'live' || g.turn !== ich || g.n !== u.n || !u.moves.startsWith(g.moves)) return merke.set('unterwegs', '');
  const uci = u.moves.slice(g.moves.length).trim(), c = new Chess(partie(g).c.fen()); let z; try { z = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch {} if (!z) return merke.set('unterwegs', '');
  const neu = nachZug(g, uci); if (g.draw && g.draw !== ich) delete neu.draw;
  toast(`Dein Zug gegen ${name(gegner(g))} war noch nicht angekommen und wird jetzt gesendet.`); sende(u.id, g, neu, z);
}
async function ziehe(z, sicher) {
  const id = offen, g = hole(id); if (!g || g.turn !== ich || g.status !== 'live') return;
  if (z.length > 1) { z = await umwandlung(z); if (!z) return render(); } else z = z[0];
  if (id === 'bot' && g.trainer && !await trainerSagtJa(g, z)) return render();
  if (hole(id)?.moves !== g.moves || hole(id).status !== 'live') return render();
  if (!sicher && id !== 'bot' && fragt(g)) { vorschlag = { id, n: g.n, z, verdacht }; ply = null; return spielBild(); }
  vorschlag = null;
  startEnde?.(); const neu = nachZug(g, z.from + z.to + (z.promotion || ''));
  ply = null; ton(330);
  if (id === 'bot') { botSetze(neu); return botDran(); }
  if (g.tc && g.n >= 2) { const f = farbe(g, ich), t = rest(g, f); if (t <= 0) return; neu[f + 't'] = Math.round(t) + g.inc; }
  if (g.draw && g.draw !== ich) delete neu.draw;
  if (!g.tc) merke.set('unterwegs', JSON.stringify({ p: ich, id, n: g.n, moves: neu.moves }));
  sende(id, g, neu, z);
}
function sende(id, g, neu, z) {
  tu({ ['games/' + id]: neu }).then(ok => { merke.set('unterwegs', ''); if (unterwegs === id) { unterwegs = null; spielBild(); } return ok; }).then(ok => ok && sag('zug', gegner(g), ...neu.status === 'done'
    ? [neu.why === 'matt' ? neu.art ? 'Partie verloren' : 'Schachmatt' : 'Partie beendet', neu.why === 'matt' ? `${name(ich)} hat gewonnen: ${deutsch(z.san)}.` : `Remis gegen ${name(ich)}.`]
    : ['Du bist dran', `${name(ich)} hat gezogen${g.modus === 'nebel' ? '' : `: ${deutsch(z.san)}`}${neu.draw === ich ? ' und bietet Remis an' : ''}.`], 'spiel-' + id));
}
const DE = { K: 'K', Q: 'D', R: 'T', B: 'L', N: 'S' }, deutsch = san => san.replace(/[KQRBN]/g, x => DE[x]);

// Einmalige Frage an die Engine, unabhängig vom laufenden Bot
async function frageEngine(m) {
  const selbst = async () => { const E = await import('./engine.js'); return m.zug ? E.pruefe(m.moves, m.zug, m.fen) : { zug: E.denke(m.moves, m.stufe, { fen: m.fen }) }; };
  try { return await new Promise((ja, nein) => { const w = new Worker(new URL('bot.js', import.meta.url), { type: 'module' }); w.onmessage = e => { w.terminate(); ja(e.data); }; w.onerror = e => { w.terminate(); nein(e); }; w.postMessage(m); }); } catch { return selbst(); }
}
const zugListe = g => g.moves.split(' ').filter(Boolean);
const sanVon = (fen, u) => deutsch(new Chess(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
// Trainer: warnt vor groben Fehlern, bevor der Zug gespielt wird
let tipp = null, prueft = false;
async function trainerSagtJa(g, z) {
  if (prueft) return false; prueft = true;
  try {
    const st = $('#status'); if (st) st.innerHTML = '<b>Der Trainer schaut kurz …</b>';
    const u = z.from + z.to + (z.promotion || ''), vz = z.color === 'w' ? 1 : -1, x = await frageEngine({ moves: zugListe(g), zug: u, fen: g.fen || undefined });
    if (offen !== 'bot' || bot !== g) return false;
    const vor = x.vorher.wert * vz, nach = x.nachher.wert * vz; if (x.vorher.best === u || chance(vor) - chance(nach) < .13) return true;
    const c = partie(g).c, danach = new Chess(c.fen()); danach.move(z); const antwort = x.nachher.best && sanVon(danach.fen(), x.nachher.best);
    zeigeDlg(`<h2>Moment mal!</h2><p>${antwort ? `Nach <b>${esc(deutsch(z.san))}</b> kann der Bot <b>${esc(antwort)}</b> spielen.` : `<b>${esc(deutsch(z.san))}</b> ist keine gute Idee.`} ${nach < -29000 ? 'Dann wirst du bald matt.' : `Jetzt stehst du ${inWorten(vor)}, danach ${inWorten(nach)}.`}</p><button type="button" class="b voll breit" data-a="zu">Anderen Zug suchen</button><button type="button" class="b breit" id="tbesser">Guten Zug zeigen</button><button type="button" class="b breit" id="ttrotz">Trotzdem ziehen</button>`);
    return await new Promise(r => { let ja = false; $('#ttrotz').onclick = () => { ja = true; dlg.close(); }; $('#tbesser').onclick = () => { tipp = { id: 'bot', n: g.n, zug: x.vorher.best }; dlg.close(); }; dlg.addEventListener('close', () => r(ja), { once: true }); });
  } catch (e) { console.warn(e); return true; } finally { prueft = false; }
}
// ---------- Spaß-Modi ----------
const modusWahl = (bot_, wert = '') => `<label class="feld">Spielart<select name="m" id="f-modus"><option value="">${bot_ ? 'Normal' : 'Normal, zählt für Thron und Elo'}</option>${Object.entries(Mo.MODI).filter(([, m]) => !bot_ || m[2]).map(([k, m]) => `<option value="${k}"${k === wert ? ' selected' : ''}>${m[0]}</option>`).join('')}</select></label><p class="klein" id="mwas"></p>
  <div id="mvor" hidden><fieldset><legend>Wer spielt mit weniger?</legend>${wahl('vg', [['ich', 'Ich'], ['er', bot_ ? 'Der Bot' : 'Gegner']], bot_ ? 'er' : 'ich')}</fieldset><fieldset><legend>Ohne welche Figur?</legend>${wahl('vf', Object.entries(Mo.FIGUREN), 'q')}</fieldset></div>`;
function modusBinde(normal) { const m = $('#f-modus'), f = () => { $('#mwas').textContent = m.value ? Mo.MODI[m.value][1] + (normal ? ' Zählt nicht für Thron und Elo.' : '') : normal; $('#mvor').hidden = m.value !== 'vorgabe'; }; m.onchange = f; f(); }
const modusLies = d => !Mo.MODI[d.get('m')] ? {} : { modus: d.get('m'), ...(d.get('m') === 'vorgabe' ? { fig: d.get('vf'), geber: d.get('vg') } : {}) };
const modusName = g => Mo.MODI[g?.modus]?.[0] || '';
// Beschreibung einer Herausforderung aus Sicht dessen, der sie liest
const rufModus = o => !modusName(o) ? '' : `<p><span class="mchip">${modusName(o)}</span> ${o.modus === 'vorgabe' ? `${(o.geber === 'ich') === (o.from === ich) ? 'Du spielst' : `${o.from === ich ? 'Gegner' : nm(o.from)} spielt`} ohne ${Mo.FIGUREN[o.fig] || 'Dame'}.` : Mo.MODI[o.modus][1]} Zählt nicht.</p>`;

// ---------- Bot: läuft nur auf diesem Gerät und kommt nie in die Datenbank, außer man teilt das Ergebnis ----------
let bot = null, arbeiter, botAuftrag = 0;
const botLade = () => { try { bot = JSON.parse(merke.get('bot-' + ich)); } catch { bot = null; } };
function botSetze(g) {
  if (g) for (const k of ['last', 'end']) if (typeof g[k] === 'object') g[k] = Date.now();
  bot = g; merke.set('bot-' + ich, JSON.stringify(g)); if (g?.status === 'done') botLohn(g); if (offen === 'bot') render();
}
// Bot des Tages: der erste Sieg am Tag zählt, ein stärkerer Bot am selben Tag bringt noch die Differenz
const ausgabe = g => !g.modus && !g.fen && !g.trainer && !g.hilfe;
async function botLohn(g) {
  const jetzt = store.now(), stufe = +gegner(g)[1], t = S.players[ich]?.taler, n = Ta.botRest(t, stufe, jetzt);
  if (!n || !ausgabe(g) || g.res !== (g.w === ich ? '1-0' : '0-1') || Ta.tagVon(g.end) !== Ta.tagVon(jetzt)) return;
  if (await tu({ [`players/${ich}/taler/bot/${Ta.tagVon(jetzt)}`]: { s: stufe, ts: jetzt } })) feiere(() => geldFenster(`<h2>Bot des Tages besiegt!</h2><p>Dafür bekommst du ${taler(n)}</p>${stufe < 4 ? '<p class="klein">Schlägst du heute noch einen stärkeren Bot, gibt es mehr.</p>' : ''}`, 'Danke!'), 1500);
}
// Geteilte Botpartien liegen beim Spieler, nicht bei den gewerteten Partien
const geteilt = () => Object.fromEntries(Object.entries(S.players).flatMap(([p, x]) => Object.entries(x.bot || {}).map(([id, g]) => [id, { ...g, kind: 'bot', status: 'done', tc: 0, von: p }])));
const hole = id => id === 'bot' ? bot : S.games[id] || geteilt()[id];
function botDran() {
  const g = bot; if (g?.status !== 'live' || !istBot(g.turn)) return;
  const id = ++botAuftrag, t0 = Date.now(), moves = g.moves.split(' ').filter(Boolean), stufe = +g.turn[1];
  const fertig = zug => setTimeout(() => { if (id !== botAuftrag || bot?.moves !== g.moves || bot.status !== 'live' || !zug) return; ton(440); botSetze(nachZug(bot, zug)); }, Math.max(0, 600 - (Date.now() - t0)));
  const selbst = async () => fertig((await import('./engine.js')).denke(moves, stufe, { fen: g.fen || undefined }));
  try {
    arbeiter ??= new Worker(new URL('bot.js', import.meta.url), { type: 'module' });
    arbeiter.onmessage = e => { if (e.data.id === botAuftrag) fertig(e.data.zug); };
    arbeiter.onerror = () => { arbeiter = { postMessage: selbst }; selbst(); };
    arbeiter.postMessage({ id, moves, stufe, fen: g.fen || undefined });
  } catch { selbst(); }
}
const umwandlung = zs => new Promise(r => {
  const f = zs[0].color;
  zeigeDlg(`<h2>Umwandeln in</h2><div class="umw">${['q', 'r', 'b', 'n'].map(p => `<button type="button" value="${p}" aria-label="${{ q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer' }[p]}">${figur(f, p)}</button>`).join('')}</div>`);
  let w = null;
  dlg.querySelectorAll('.umw button').forEach(b => b.onclick = () => { w = zs.find(z => z.promotion === b.value); dlg.close(); });
  dlg.addEventListener('close', () => r(w), { once: true });
});
function zeigeDlg(html) { dlg.innerHTML = html + '<button type="button" class="zu" data-a="zu" aria-label="Schließen">×</button>'; if (!dlg.open) dlg.showModal(); }
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
const frage = (text, ja, gefahr, dazu = '') => new Promise(r => {
  zeigeDlg(`<h2>${esc(text)}</h2>${dazu ? `<p>${esc(dazu)}</p>` : ''}<div class="reihe"><button type="button" class="b" data-a="zu">Abbrechen</button><button type="button" class="b ${gefahr ? 'rot' : 'voll'}" id="ja">${esc(ja)}</button></div>`);
  let ok = false; $('#ja').onclick = () => { ok = true; dlg.close(); };
  dlg.addEventListener('close', () => r(ok), { once: true });
});
// Betrag auf den Taler genau: Schnellwahl und Feld mit Minus und Plus
const betrag = (max, vor) => `<div class="betragf"><button type="button" class="b" data-d="-1" aria-label="Einen weniger">−</button><input name="n" type="number" inputmode="numeric" min="1" max="${max}" step="1" required value="${Math.min(max, vor)}" aria-label="Taler"><button type="button" class="b" data-d="1" aria-label="Einen mehr">+</button></div><div class="chips schnell">${[1, 5, 10, 25, 50, 100, 200].filter(n => n < max).slice(-5).concat(max).map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}</div>`;
dlg.addEventListener('click', e => {
  const b = e.target.closest('.betragf [data-d], .schnell [data-n]'); if (!b) return; const f = dlg.querySelector('[name=n]');
  f.value = Math.max(+f.min, Math.min(+f.max, b.dataset.n ? +b.dataset.n : (Math.floor(+f.value) || 0) + +b.dataset.d)); f.dispatchEvent(new Event('change', { bubbles: true }));
});
const wahl = (n, liste, wert) => `<div class="seg">${liste.map(([v, t]) => `<label><input type="radio" name="${n}" value="${v}"${String(v) === String(wert) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
const gegnerWahl = (p, alle) => `<label class="feld">Gegner<select name="p" id="f-gegner" required>${alle ? '<option value="*">Alle – wer zuerst annimmt</option>' : p ? '' : '<option value="">Bitte wählen</option>'}${aktive().filter(x => x !== ich).map(x => `<option value="${esc(x)}"${x === p ? ' selected' : ''}>${nm(x)} (${platz(x) ? `Platz ${platz(x)}, ` : ''}${elo(x)})${online(x) ? ' · online' : ''}</option>`).join('')}</select></label>`;

const akt = {
  zu: () => dlg.close(),
  bot() { if (bot?.status === 'live') location.hash = 'spiel-bot'; else akt.botneu(); },
  botneu() {
    zeigeDlg(`<form><h2>Gegen den Bot</h2><fieldset><legend>Wie stark?</legend>${wahl('s', [[1, 'Neuling'], [2, 'Leicht'], [3, 'Mittel'], [4, 'Stark']], merke.get('stufe') || 2)}</fieldset><fieldset><legend>Deine Farbe</legend>${wahl('c', [['r', 'Zufall'], ['w', 'Weiß'], ['b', 'Schwarz']], 'r')}</fieldset>${modusWahl(true, '')}<label class="haken"><input type="checkbox" name="tr"${merke.get('trainer') ? ' checked' : ''}><span><b>Trainer</b><small>Warnt dich, bevor du einen groben Fehler machst</small></span></label><p class="klein">Botpartien zählen nicht für die Rangliste. Niemand sieht sie, außer du teilst das Ergebnis.</p><p class="klein">Dein erster Sieg am Tag bringt Taler: Neuling und Leicht ${Ta.LOHN.bot[1]}, Mittel ${Ta.LOHN.bot[3]}, Stark ${Ta.LOHN.bot[4]}. Nur ohne Spielart, ohne Trainer und ohne zurückgenommene Züge.</p><button class="b voll breit">Los geht’s</button></form>`);
    modusBinde('');
    dlg.querySelector('form').onsubmit = e => {
      e.preventDefault(); const d = new FormData(e.target), b = '~' + d.get('s'), c = d.get('c'), weiss = c === 'w' || (c === 'r' && Math.random() < .5); merke.set('stufe', d.get('s')); merke.set('trainer', d.get('tr') ? '1' : ''); const mo = modusLies(d); dlg.close(); tipp = null;
      ply = null; botAuftrag++; botSetze({ kind: 'bot', status: 'live', w: weiss ? ich : b, b: weiss ? b : ich, turn: weiss ? ich : b, moves: '', n: 0, tc: 0, start: Date.now(), last: Date.now(), ...Mo.zusatz(mo, (mo.geber === 'ich') === weiss ? 'w' : 'b'), ...(d.get('tr') ? { trainer: true, hilfe: true } : {}) });
      location.hash = 'spiel-bot'; botDran();
    };
  },
  rzneu() { rzNeu(rz.tag); rzBild(); },
  rztipp() { const z = richtigerZug(partie(rz).c, rz, !rz.moves); rz.text = `Tipp: Zieh ${{ p: 'einen Bauern', k: 'den König', q: 'die Dame', r: 'einen Turm', b: 'einen Läufer', n: 'einen Springer' }[z.piece]}${rz.tipp ? ` von ${z.from}` : ''}.`; rz.tipp = true; rzBild(); },
  async rzloesung() {
    const R = rz; if (!rzGeloest() && !R.gezeigt && !await frage('Lösung zeigen? Dann gibt es für heute keine Taler mehr.', 'Lösung zeigen')) return;
    if (rz !== R || !$('#raetsel')) return; if (!rzGeloest()) merke.set('rzweg-' + ich, R.tag);
    rzNeu(R.tag); const N = rz; N.warte = true; const zeig = () => {
      if (rz !== N || !$('#raetsel')) return; const c = new Chess(partie(N).c.fen()), zwei = N.art === 2 && !N.moves, z = richtigerZug(c, N, !N.moves), x = pruefeZug(c, z.lan, zwei ? 2 : 1);
      N.moves = `${N.moves} ${z.lan}`.trim(); N.text = `${N.text ? N.text + ' ' : ''}<b>${esc(gross(inWort(z)))}</b>${zwei ? '.' : ' ist matt.'}`; if (!zwei) N.fertig = true; rzBild();
      if (zwei) rzUhr = setTimeout(() => { if (rz !== N) return; N.moves += ' ' + x.antwort.lan; N.text += ` Der Gegner antwortet: ${esc(inWort(x.antwort))}.`; rzBild(); rzUhr = setTimeout(zeig, 1300); }, 1300);
    }; rzBild(); rzUhr = setTimeout(zeig, 500);
  },
  zurueck() {
    const z = bot.moves.split(' ').filter(Boolean); if (!z.length) return;
    if (!bot.hilfe && ausgabe(bot) && Ta.botRest(S.players[ich]?.taler, +gegner(bot)[1], store.now())) toast('Mit zurückgenommenen Zügen bringt diese Partie keine Taler.');
    botAuftrag++; z.pop(); if (bot.turn === ich && z.length) z.pop();
    ply = null; botSetze({ ...bot, moves: z.join(' '), n: z.length, turn: z.length % 2 ? bot.b : bot.w, hilfe: true }); botDran();
  },
  botteilen() {
    const g = bot, wie = { Sieg: 'gewonnen', Niederlage: 'verloren', Remis: 'remis gespielt' }[ausgang(g, ich)], zug = Math.ceil(g.n / 2);
    zeigeDlg(`<h2>Ergebnis teilen</h2><p>Du hast gegen den ${esc(name(gegner(g)))} in ${zug} Zügen ${wie}.</p><button type="button" class="b voll breit" id="inapp"${g.geteilt ? ' disabled' : ''}>${g.geteilt ? 'Ist in der App geteilt' : 'In der App bei „Partien“ zeigen'}</button><button type="button" class="b breit" id="extern">Als Nachricht senden</button><p class="klein" style="margin-top:12px">In der App können es alle sehen und die Partie nachspielen. Gewertet wird sie nicht.</p>`);
    $('#inapp').onclick = async () => { const id = 'b' + neueId(), { w, b, moves, n, res, why, end, modus, fen, trainer } = g; dlg.close(); if (await tu({ [`players/${ich}/bot/${id}`]: { w, b, moves, n, res, why, end, ...(g.hilfe ? { hilfe: true } : {}), ...(trainer ? { trainer } : {}), ...(modus ? { modus } : {}), ...(fen ? { fen } : {}) } }, 'Unter „Partien“ geteilt.')) botSetze({ ...g, geteilt: id }); };
    $('#extern').onclick = () => { dlg.close(); teile(`Ich habe im Dienstgruppenschach gegen den ${name(gegner(g))} in ${zug} Zügen ${wie}!`); };
  },
  async botweg(id) { if (await frage('Geteilte Botpartie wieder entfernen?', 'Entfernen', true) && await tu({ [`players/${ich}/bot/${id}`]: null }, 'Entfernt.')) { if (bot?.geteilt === id) botSetze({ ...bot, geteilt: null }); location.hash = 'partien'; } },
  design: d => stilSetze({ d, b: '', f: '', h: '', a: '' }),
  zugart: a => { stilSetze({ a }); akt.vorspielen(); }, zeichen: z => stilSetze({ z }),
  brett: b => stilSetze({ b }), satz: f => stilSetze({ f }), grund: h => stilSetze({ h }), modus: m => stilSetze({ m }),
  spass() { akt.fordern('', 'chaos'); },
  fordern(p, modus) {
    const auf = p && schonOffen(p); if (auf) return toast(...auf);
    zeigeDlg(`<form><h2>${modus ? 'Spaßpartie' : 'Herausfordern'}</h2>${gegnerWahl(p, true)}${modusWahl(false, modus)}<fieldset><legend>Bedenkzeit</legend>${wahl('t', ZEITEN.map((z, i) => [i, z[2]]), merke.get('zeit') || 0)}</fieldset><fieldset><legend>Deine Farbe</legend>${wahl('c', [['r', 'Zufall'], ['w', 'Weiß'], ['b', 'Schwarz']], 'r')}</fieldset><p class="klein">Ohne Uhr habt ihr 24 Stunden pro Zug. Wer länger nicht zieht, verliert.</p><p class="fehler" role="alert"></p><button class="b voll breit">Herausforderung senden</button></form>`);
    modusBinde('Gewinnst du gegen jemanden über dir, nimmst du dessen Platz ein.');
    dlg.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const d = new FormData(e.target), mo = modusLies(d), z = ZEITEN[d.get('t')], to = d.get('p'), zu = schonOffen(to); if (zu) return void (dlg.querySelector('.fehler').textContent = zu[0]); merke.set('zeit', d.get('t')); dlg.close();
      if (await tu({ ['offers/' + neueId()]: { from: ich, to, col: d.get('c'), tc: z[0] * 6e4, inc: z[1] * 1e3, ts: store.TS, ...mo } }))
{
        sag('ruf', to === '*' ? aktive() : to, 'Herausforderung', `${name(ich)} fordert ${to === '*' ? 'alle' : 'dich'} heraus${mo.modus ? `: Spaßpartie ${modusName(mo)}` : ' zum Schach'}.`, 'spielen', 'ruf');
        toast(to === '*' ? 'Herausforderung an alle gesendet.' : `${name(to)} ist herausgefordert.`, 'Bescheid geben', () => teile(`${name(ich)} fordert ${to === '*' ? 'euch' : 'dich'} zum Schach heraus!`));
      }
    };
  },
  annehmen(id) {
    const o = S.offers[id]; if (!o) return;
    const w = o.col === 'w' || (o.col === 'r' && Math.random() < .5) ? o.from : ich;
    return tu({ ...offerWeg(id, true), ['games/' + id]: { kind: 'online', status: 'live', w, b: w === ich ? o.from : ich, turn: w, moves: '', n: 0, tc: o.tc, inc: o.inc, wt: o.tc, bt: o.tc, start: store.TS, last: store.TS, ...Mo.zusatz(o, (o.geber === 'ich') === (w === o.from) ? 'w' : 'b') } })
      .then(ok => { if (!ok) return; sag('zug', o.from, 'Herausforderung angenommen', w === ich ? `${name(ich)} hat Weiß und beginnt.` : 'Du hast Weiß und beginnst.', 'spiel-' + id); sag('spiel', aktive().filter(p => p !== o.from), 'Neue Partie', `${name(w)} gegen ${name(w === ich ? o.from : ich)}${o.modus ? `, ${modusName(o)}` : ''}. Schau zu!`, 'spiel-' + id, 'neuepartie'); location.hash = 'spiel-' + id; });
  },
  weg: id => tu(offerWeg(id), S.offers[id]?.from === ich ? 'Zurückgezogen.' : 'Abgelehnt.'),
  eintragen(p) {
    zeigeDlg(`<form><h2>Ergebnis eintragen</h2>${gegnerWahl(p)}<fieldset><legend>Wie ging es aus?</legend>${wahl('e', [['s', 'Gewonnen'], ['u', 'Remis'], ['n', 'Verloren']], 's')}</fieldset><fieldset><legend>Du hattest</legend>${wahl('c', [['w', 'Weiß'], ['b', 'Schwarz']], 'w')}</fieldset><p class="klein">Das Ergebnis zählt, sobald dein Gegner es in der App bestätigt.</p><button class="b voll breit">Eintragen</button></form>`);
    dlg.querySelector('form').onsubmit = e => {
      e.preventDefault(); const d = new FormData(e.target), g = d.get('p'), c = d.get('c'), r = d.get('e'); dlg.close();
      tu({ ['games/' + neueId()]: { kind: 'real', status: 'pending', w: c === 'w' ? ich : g, b: c === 'w' ? g : ich, by: ich, res: r === 'u' ? '1/2-1/2' : (r === 's') === (c === 'w') ? '1-0' : '0-1', end: store.TS } }, `Eingetragen. ${name(g)} muss noch bestätigen.`).then(ok => ok && sag('ruf', g, 'Ergebnis bestätigen', `${name(ich)} hat eine Partie gegen dich eingetragen.`));
    };
  },
  bestaetigen: id => tu({ ['games/' + id]: { ...S.games[id], status: 'done' } }, 'Bestätigt, die Rangliste ist aktualisiert.'),
  async verwerfen(id) { if (await frage(S.games[id].by === ich ? 'Eintrag zurückziehen?' : 'Dieses Ergebnis ablehnen?', S.games[id].by === ich ? 'Zurückziehen' : 'Ablehnen', true)) tu({ ['games/' + id]: null }, 'Entfernt.'); },
  async aufgeben() { const id = offen; if (await frage('Partie aufgeben?', 'Aufgeben', true)) { if (id === 'bot') { if (bot.status === 'live') { botAuftrag++; botSetze({ ...bot, status: 'done', why: 'aufgabe', res: bot.w === ich ? '0-1' : '1-0', end: Date.now() }); } return; } const g = S.games[id]; if (g?.status === 'live') tu({ ['games/' + id]: { ...g, status: 'done', why: 'aufgabe', res: g.w === ich ? '0-1' : '1-0', end: store.TS } }).then(ok => ok && sag('zug', gegner(g), 'Du hast gewonnen', `${name(ich)} hat aufgegeben.`, 'spiel-' + id)); } },
  async abbrechen() { const id = offen; if (await frage('Partie ohne Wertung abbrechen?', 'Partie abbrechen', true) && await tu({ ['games/' + id]: null }, 'Abgebrochen.')) location.hash = 'spielen'; },
  remis() {
    const g = S.games[offen], id = offen;
    if (g.draw && g.draw !== ich) return tu({ ['games/' + offen]: { ...g, status: 'done', why: 'einigung', res: '1/2-1/2', end: store.TS } }).then(ok => ok && sag('zug', gegner(g), 'Remis', `${name(ich)} hat dein Angebot angenommen.`, 'spiel-' + id));
    return tu({ ['games/' + offen]: { ...g, draw: ich } }, 'Remis angeboten.').then(ok => ok && sag('zug', gegner(g), 'Remisangebot', `${name(ich)} bietet Remis an.`, 'spiel-' + id));
  },
  async joker() {
    const id = offen, g = S.games[id], f = farbe(g, ich); if (g.modus !== 'joker' || g.turn !== ich || g.joker?.[f]) return;
    if (!await frage('Joker einsetzen? Du bekommst einen Tipp für diesen Zug, dein Gegner sieht das.', 'Einsetzen') || S.games[id]?.moves !== g.moves) return;
    if (!await tu({ ['games/' + id]: { ...S.games[id], joker: { ...g.joker, [f]: true } } })) return;
    toast('Der Bot überlegt …'); const { zug } = await frageEngine({ moves: zugListe(g), stufe: 4, fen: g.fen || undefined });
    tipp = { id, n: g.n, zug }; if (offen === id) { spielBild(); toast(`Tipp vom Bot: ${sanVon(partie(g).c.fen(), zug)}`); }
  },
  sieg: () => zeitEnde(offen, S.games[offen]),
  async erinnern() {
    const id = offen, p = gegner(S.games[id]), da = dienst() && geraeteVon(p).length;
    if (da) { toast('Wird gesendet …'); if (await sag('zug', p, 'Du bist dran', `${name(ich)} wartet auf deinen Zug.`, 'spiel-' + id, 'spiel-' + id, true)) return toast(`${name(p)} wurde erinnert.`); }
    return teile('Du bist am Zug in unserer Schachpartie!', '#spiel-' + id);
  },
  revanche() {
    const g = S.games[offen], p = gegner(g);
    const auf = schonOffen(p); if (auf) return toast(...auf);
    tu({ ['offers/' + neueId()]: { from: ich, to: p, col: g.w === ich ? 'b' : 'w', tc: g.tc, inc: g.inc, ts: store.TS, ...(g.modus ? { modus: g.modus } : {}), ...(g.modus === 'vorgabe' ? vorgabeAus(g) : {}) } }, `Revanche an ${name(p)} gesendet.`).then(ok => ok && sag('ruf', p, 'Revanche', `${name(ich)} fordert dich noch einmal heraus.`, 'spielen', 'ruf'));
  },
  film(a) { filmStart(a); }, filmaus() { filmAus(); spielBild(); },
  ply(n) { filmAus(); const p = partie(hole(offen)).zuege.length; n = Math.max(0, Math.min(p, +n)); ply = n === p ? null : n; spielBild(); },
  drehen() { drehung = !drehung; spielBild(); },
  async pgn() {
    const g = hole(offen), c = new Chess(g.fen || undefined); for (const z of partie(g).zuege) c.move(z.san);
    c.setHeader('White', name(g.w)); c.setHeader('Black', name(g.b)); c.setHeader('Result', g.res || '*'); c.setHeader('Event', 'Dienstgruppenschach');
    try { await navigator.clipboard.writeText(c.pgn()); toast('Züge kopiert. Du kannst sie zum Beispiel bei Lichess einfügen.'); } catch { toast('Kopieren ist hier nicht möglich.'); }
  },
  async loeschen(id) { if (await frage('Partie endgültig löschen? Die Rangliste wird neu berechnet.', 'Löschen', true) && await tu({ ['games/' + id]: null }, 'Gelöscht.')) location.hash = 'partien'; },
  async vertreter(p) { // nur Verwalter
    if (vertritt(p)) { if (await frage(`${name(p)} ist dann nicht mehr Stellvertreter. Schon vergebene Taler und Titel bleiben.`, 'Beenden', true)) tu({ [`vertreter/${p}`]: null }, `${name(p)} ist nicht mehr Stellvertreter.`); return; }
    const id = CONFIG?.projectId, fehlt = vertreterGeht === false;
    zeigeDlg(`<form><h2>${nm(p)} als Stellvertreter?</h2><p><b>Darf:</b> Taler und Titel vergeben, Turniere leiten, Ergebnisse bestätigen, Partien und Chatnachrichten löschen, Meldungen beantworten, Namen ändern, PINs zurücksetzen und Leute bannen.</p><p><b>Darf nicht:</b> dein Konto anfassen, sich selbst beschenken, den Gruppencode oder die Benachrichtigungen ändern und weitere Stellvertreter ernennen.</p><p class="klein">Wer eine PIN zurücksetzt, kann danach selbst eine neue festlegen und sich als diese Person anmelden. Nimm also jemanden, dem alle vertrauen.</p>
      ${fehlt ? `<p>Vorher braucht die Datenbank einmal neue Regeln:</p><ol class="schritte"><li>Kopiere die Regeln.<button type="button" class="b breit" id="rkop">Regeln kopieren</button></li><li>Öffne Firebase und melde dich an. Du landest bei den Regeln.<a class="b breit" target="_blank" rel="noopener" href="https://console.firebase.google.com/project/${esc(id)}/database/${esc(id)}-default-rtdb/rules">Firebase öffnen</a></li><li>Tippe in den Text, wähle <b>alles</b> aus, lösche es und füge die kopierten Regeln ein. Dann auf <b>Veröffentlichen</b> tippen.</li><li>Komm hierher zurück und tippe unten auf den Knopf.</li></ol><p class="klein">Spieler, Partien und Taler bleiben dabei unverändert.</p>` : ''}<p class="fehler" role="alert"></p><button class="b voll breit">Zum Stellvertreter machen</button></form>`);
    if (fehlt) { const text = fetch('regeln.txt').then(x => { if (!x.ok) throw 0; return x.text(); }); text.catch(() => {}); $('#rkop').onclick = async e => { const k = e.target; try { await navigator.clipboard.writeText(await text); k.textContent = 'Kopiert ✓'; } catch { k.textContent = 'Kopieren hat nicht geklappt'; } }; }
    const fo = dlg.querySelector('form'); fo.onsubmit = async e => {
      e.preventDefault(); const f = fo.querySelector('.fehler'); f.textContent = '';
      try { await store.update({ [`vertreter/${p}`]: true }); } catch (x) { f.textContent = /permission/i.test(x.message) ? 'Die neuen Regeln sind noch nicht aktiv. Prüfe, ob du alles ersetzt und auf Veröffentlichen getippt hast.' : 'Das hat nicht geklappt. Prüfe deine Verbindung.'; return; }
      if (vertreterGeht === false) vertreterAbo(); dlg.close(); toast(`${name(p)} ist jetzt Stellvertreter.`);
    };
  },
  async pinweg(p) { if (await frage(`PIN von ${name(p)} zurücksetzen? Danach wird bei der nächsten Anmeldung eine neue festgelegt.`, 'Zurücksetzen', true)) tu({ ['pins/' + p]: null }, 'PIN zurückgesetzt.'); },
  async bann(p) {
    if (S.players[p].off) return tu({ [`players/${p}/off`]: null }, `${name(p)} ist wieder dabei.`);
    if (!await frage(`${name(p)} bannen?`, 'Bannen', true, 'Die Person kann dann nicht mehr spielen oder schreiben und verschwindet aus den Listen. Laufende Partien enden nach 24 Stunden ohne Zug. Du kannst den Bann jederzeit aufheben.')) return;
    tu({ [`players/${p}/off`]: 'bann', ...Object.fromEntries(Object.entries(S.offers).filter(([, o]) => o.from === p || o.to === p).map(([id]) => ['offers/' + id, null])) }, `${name(p)} ist gebannt.`);
  },
  tour,
  mattspielen() { probe({ fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', letzter: null, still: true, zuege: [] }); probe({ fen: 'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4', letzter: ['h5', 'f7'], schach: 'bk', ende: true, matt: 'Weiß gewinnt', zuege: [] }); },
  vorspielen() { probe({ ...PROBE[0], still: true }); probe(PROBE[1]); },
  leben(v) { merke.set('leben', v); Fx.stelle(v); render(); probeZug(); },
  partienwahl(v) { nurMeine = !!v; render(); },
  ton() { merke.set('ton', merke.get('ton') === 'aus' ? 'an' : 'aus'); render(); },
  // Benachrichtigungen
  pushhilfe() {
    const hier = Pu.geraetArt();
    zeigeDlg(`<div class="pushh"><h2>Benachrichtigungen</h2><p>Dein Gerät kann sich melden, wenn dich jemand herausfordert oder du am Zug bist, auch wenn die App zu ist. Das schaltest du einmal pro Gerät ein.</p><h3>Welches Gerät hast du gerade?</h3>${Object.entries(PUSHWEG).map(([k, x]) => `<button type="button" class="b breit${k === hier ? ' voll' : ''}" data-a="pushweg" data-v="${k}">${x.name}</button>`).join('')}<button type="button" class="b breit leise" data-a="zu">Später</button></div>`);
  },
  pushweg(k) {
    const x = PUSHWEG[k], hier = Pu.geraetArt() === k, an = pushAn(), fest = matchMedia('(display-mode: standalone)').matches || navigator.standalone, kann = Pu.kann() && (k !== 'iphone' || fest), zu_ = hier && kann && Notification.permission === 'denied';
    const l = k === 'iphone' && (!fest || !hier) ? x.vorher : x.schritte;
    zeigeDlg(`<div class="pushh"><h2>${x.name}</h2>${hier && an ? '<p>Auf diesem Gerät sind die Benachrichtigungen schon an.</p>' : `${hier ? '' : `<p>Das hier ist ${k === 'pc' ? 'kein Computer' : `kein ${x.name}-Gerät`}. Öffne die App dort und mach es so:</p>`}${hier && !kann && k !== 'iphone' ? `<p><b>Dieser Browser kann das nicht.</b> ${k === 'android' ? 'Öffne die Seite in Chrome. Hast du den Link in WhatsApp angetippt, geh oben auf ⋮ und dann auf „In Chrome öffnen“.' : 'Nimm Chrome, Edge oder Firefox.'}</p>` : ''}<ol class="schritte">${l.map(t => `<li>${t}</li>`).join('')}</ol><details${zu_ ? ' open' : ''}><summary>Es kommt keine Frage?</summary><p>${x.hilfe}</p></details>`}
      <p class="fehler" role="alert"></p>${hier && an ? '<button type="button" class="b voll breit" data-a="pushwahl">Worüber möchtest du etwas hören?</button>' : hier && kann ? '<button type="button" class="b voll breit" id="pein">Einschalten</button>' : '<button type="button" class="b voll breit" data-a="zu">Alles klar</button>'}<button type="button" class="b breit" data-a="pushhilfe">Zurück</button></div>`);
    const kn = $('#pein'); if (kn) kn.onclick = async () => {
      const f = dlg.querySelector('.fehler'); kn.disabled = true; f.textContent = 'Wird eingeschaltet …';
      const wie = await pushEin(); if (!kn.isConnected) return; if (wie === 'an') return akt.pushwahl(true);
      kn.disabled = false; f.textContent = wie === 'zu' ? 'Benachrichtigungen sind noch nicht erlaubt. Oben steht, wo du sie freigibst.' : 'Das hat nicht geklappt. Prüfe die Verbindung und versuch es noch einmal.'; if (wie === 'zu') dlg.querySelector('details').open = true;
    };
  },
  pushwahl(neu) {
    const ich_ = S.players[ich];
    zeigeDlg(`<form class="pushh"><h2>${neu === true ? 'Geschafft! ' : ''}Worüber möchtest du etwas hören?</h2>${Object.entries(Pu.ARTEN).map(([k, [t, u]]) => `<label class="haken"><input type="checkbox" name="${k}"${Pu.will(ich_, k) ? ' checked' : ''}><span><b>${t}</b><small>${u}</small></span></label>`).join('')}<p class="klein">Gilt für alle deine Geräte. Ändern kannst du es jederzeit in den Einstellungen in deinem Profil.</p><button class="b voll breit">Speichern</button></form>`);
    dlg.querySelector('form').onsubmit = async e => { e.preventDefault(); const d = new FormData(e.target); if (await tu({ [`players/${ich}/pushwahl`]: Object.fromEntries(Object.keys(Pu.ARTEN).map(k => [k, d.has(k)])) })) { dlg.close(); pushAn() ? toast('Gespeichert.', 'Test senden', akt.pushtest) : toast('Gespeichert.'); } };
  },
  async pushaus() { await Pu.abmelden().catch(() => {}); merke.set('pushspaeter', '1'); tu({ [`players/${ich}/geraete/${geraetId()}`]: null }, 'Benachrichtigungen sind auf diesem Gerät aus.'); },
  pushspaeter() { merke.set('pushspaeter', '1'); render(); },
  async pushtest() {
    toast('Test kommt in 5 Sekunden. Schließ die App oder sperr das Handy.');
    setTimeout(async () => { try { const [st] = await Pu.sende(dienst(), [meinGeraet()], { titel: 'Test', text: 'Benachrichtigungen funktionieren.', hash: 'spielen', marke: 'test' }); if (st >= 300) toast(`Der Push-Server hat abgelehnt (${st}).`); } catch (e) { console.warn(e); toast('Der Weiterleiter ist nicht erreichbar.'); } }, 5000);
  },
  pushsetup() {
    const da = dienst();
    zeigeDlg(`<form><h2>Benachrichtigungen einrichten</h2><p>Dafür braucht die App einen kleinen Weiterleiter. Er läuft kostenlos in deinem eigenen Cloudflare-Konto und kann die Nachrichten nicht lesen. Das machst du nur einmal.</p>
      <ol class="schritte"><li>Öffne Cloudflare und melde dich an.<a class="b breit" target="_blank" rel="noopener" href="https://dash.cloudflare.com/?to=/:account/workers-and-pages">Cloudflare öffnen</a></li>
      <li>Tippe auf <b>Create application</b>, dann auf <b>Start with Hello World!</b> Trag als Namen <b>schach-push</b> ein und tippe auf <b>Deploy</b>. GitHub brauchst du nicht.</li>
      <li>Kopiere hier den Code.<button type="button" class="b breit" id="pcode">Code kopieren</button></li>
      <li>Tippe bei Cloudflare auf <b>Edit code</b> (<b>&lt;/&gt;</b>). Lösche dort alles, füge den kopierten Code ein und tippe auf <b>Deploy</b>.</li>
      <li>Kopiere die Adresse, die auf <b>workers.dev</b> endet, und füge sie hier ein.</li></ol>
      <label class="feld">Adresse<input id="purl" required autocomplete="off" autocapitalize="off" inputmode="url" placeholder="schach-push.….workers.dev" value="${esc(da?.url || '')}"></label><p class="fehler" role="alert"></p><button class="b voll breit">Prüfen und speichern</button>${da ? '<button type="button" class="b breit" id="pweg">Für alle abschalten</button>' : ''}</form>`);
    const code = fetch('weiterleiter.txt').then(x => { if (!x.ok) throw 0; return x.text(); }); code.catch(() => {});
    $('#pcode').onclick = async e => { const k = e.target; try { await navigator.clipboard.writeText(await code); k.textContent = 'Kopiert ✓'; } catch { k.textContent = 'Kopieren hat nicht geklappt'; } };
    if (da) $('#pweg').onclick = () => { dlg.close(); tu({ [`players/${ich}/push`]: null }, 'Für alle abgeschaltet.'); };
    dlg.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const f = dlg.querySelector('.fehler'); let url;
      f.textContent = 'Prüfe …';
      try { const u = new URL($('#purl').value.trim().replace(/^(?!https?:)/, 'https://')); if (u.protocol !== 'https:') throw 0; url = u.origin + '/'; } catch { f.textContent = 'Das ist keine gültige Adresse.'; return; }
      if (/^dash\.|(^|\.)cloudflare\.com$/.test(new URL(url).hostname)) { f.textContent = 'Das ist die Verwaltungsseite von Cloudflare. Gesucht ist die Adresse, die auf workers.dev endet.'; return; }
      const wie = await Pu.pruefeDienst(url);
      if (wie !== 'ok') { f.textContent = wie === 'anders' ? 'Die Adresse stimmt, aber dort läuft noch nicht der richtige Code. Mach Schritt 3 und 4 noch einmal und tippe am Ende auf Deploy.' : 'Unter dieser Adresse antwortet nichts. Prüfe, ob sie vollständig ist. Direkt nach dem Anlegen dauert es manchmal eine Minute.'; return; }
      // Die Schlüssel bleiben beim Wechsel der Adresse gleich, sonst müssten sich alle neu anmelden
      if (await tu({ [`players/${ich}/push`]: { ...(da ? { pub: da.pub, priv: da.priv } : await Pu.neueSchluessel()), url } })) { dlg.close(); toast('Eingerichtet. Jetzt auch auf diesem Gerät einschalten?', 'Einschalten', akt.pushhilfe); }
    };
  },
  // Verwalter: alles als Datei. PINs und Gruppencode sind für niemanden lesbar, Push-Zugänge gehören nicht in eine Datei
  neues() { zeigNeues(Ne.neuSeit(0, 0, leitung()), 'Was ist neu?'); },
  sicherung() {
    const players = Object.fromEntries(Object.entries(S.players).map(([p, { geraete, push, reakt, schaut, chat, ...x }]) => [p, x]));
    const tag = new Date().toLocaleDateString('sv-SE'), text = JSON.stringify({ app: 'Dienstgruppenschach', erstellt: new Date().toISOString(), admin: S.admin, vertreter: S.vertreter, players, games: S.games }, null, 1);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = `schach-sicherung-${tag}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
    merke.set('sicherung', Date.now()); toast(`Gesichert: ${Object.keys(players).length} Spieler, ${Object.keys(S.games).length} Partien.`); render();
  },
  // Neuer Gruppencode: gespeichert wird nur sein Fingerabdruck, ändern kann ihn allein der Besitzer der Datenbank
  gruppencode() {
    zeigeDlg(`<form><h2>Neuer Gruppencode</h2><p>Der alte Code lässt sich nicht auslesen, aber ersetzen. Danach müssen alle einmal den neuen eingeben. Namen, PINs und Partien bleiben.</p>
      <label class="feld">Neuer Code<input id="gneu" required minlength="4" autocomplete="off" autocapitalize="off"></label><button class="b voll breit">Weiter</button></form>`);
    dlg.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const neu = $('#gneu').value.trim().toLowerCase(); if (neu.length < 4) return;
      const h = await (await import('./store.js')).codeHash(neu), id = CONFIG?.projectId, link = `https://console.firebase.google.com/project/${id}/database/${id}-default-rtdb/data`;
      zeigeDlg(`<h2>Noch zwei Schritte</h2><p>Dein neuer Code: <b>${esc(neu)}</b><br>Schreib ihn dir jetzt auf.</p>
        <ol class="schritte"><li>Fingerabdruck kopieren:<button type="button" class="b breit" id="gkop">Kopieren</button></li>
        <li>Datenbank öffnen, in der Zeile <b>code</b> auf den Wert tippen, alles ersetzen und mit Enter bestätigen.<a class="b voll breit" target="_blank" rel="noopener" href="${esc(link)}">Datenbank öffnen</a></li></ol><p class="klein">Danach fragt die App hier nach dem neuen Code.</p>`);
      $('#gkop').onclick = async () => { try { await navigator.clipboard.writeText(h); $('#gkop').textContent = 'Kopiert ✓'; } catch { $('#gkop').outerHTML = `<input readonly value="${h}">`; } };
    };
  },
  // Zauberschach
  drei() { merke.set(dreiHat() ? 'drei' : 'dreigast', dreiWill() ? 'aus' : 'an'); if ($('#spiel')) spielBild(); else zauberBild(); },
  drei3blick(a) { drei?.setz?.blick(a); for (const b of document.querySelectorAll('.dreileiste [data-v]')) b.setAttribute('aria-pressed', b.dataset.v === a); },
  zauberschau() { zauberSchau(); },
  async zauberkauf() {
    const preis = Ta.SPEZIAL.steinschach[1]; if (dreiHat() || preis > konto().stand || !Eh.pruefungen(ich, W).every(x => x.wach)) return;
    if (!await frage(`Zauberschach für ${preis} Taler kaufen?`, 'Kaufen')) return; if (dreiHat() || preis > konto().stand) return;
    if (await tu({ [`players/${ich}/taler/kauf/spezial-steinschach`]: store.TS })) { merke.set('drei', 'an'); ton(659, 784, 988, 1319); navigator.vibrate?.([60, 40, 120]); geldFenster('<h2>Das Zauberschach gehört dir!</h2><p>Deine nächste Partie spielst du auf dem Steinbrett. Umschalten kannst du in jeder Partie unter dem Brett.</p>', 'Zu den Partien', 'spielen', '<img class="zfenster" src="bilder/zauberschach.webp" alt="">'); }
  },
  // Taler
  regal(k) { regal = k; render(); },
  ware(w) {
    const [r, k] = wareTeil(w), nur = Ta.NUR_GABE.has(w), [n, preis] = Ta.REGALE[r][1][k], da = hatWare(ich, r, k), auf = da && aktiv(r, k), zuFrueh = !zuKaufen(w), fest = Fe.festVon(w), fehlt = zuFrueh ? 1 : preis - konto().stand, titel_ = r === 'titel' ? `Titel „${n}“` : n, ab = Ta.TROST[w], vw = Ta.NUR_ADMIN.has(w);
    if (ab && !da) { const f = ab - (W.stats[ich]?.n || 0); return toast(`Trostpreis: gibt es nach ${ab} Niederlagen. Dir ${f === 1 ? 'fehlt noch 1' : `fehlen noch ${f}`}.`); }
    const anlegen = neu => r === 'design' ? {} : ({ [`players/${ich}/taler/${r === 'gold' ? `an/gold/${k}` : `an/${r}`}`]: r === 'gold' ? neu : neu ? k : null }), sehen = r === 'emoji' ? `<button type="button" class="b breit${da ? ' voll' : ''}" data-a="abspielen" data-v="${Ta.EMOJI[k][2]}">Auftritt ansehen</button>` : '', zur = r === 'gold' && da ? Ta.rueckgabe(S.players[ich]?.taler, k) : null, satz = zur && zur.length === 6;
    zeigeDlg(`<div class="kaufen"><div class="vorschau">${probeBild(r, k)}</div><h2>${titel_}</h2>${r === 'orden' ? `<p>${Ta.ORDEN[k][3]}.</p>` : r === 'emoji' ? '<p>Zum Verschicken in deinen Partien und im Chat. Bei den anderen läuft dann der Auftritt.</p>' : r === 'extra' ? `<p>${Ta.EXTRAS[k][2]}</p>` : ''}<p>${vw ? 'Vom Verwalter verliehen, kaufen kann ihn niemand.' : fest && zuFrueh ? `Aus der Aktion „${fest.name}“.` : zuFrueh ? `Aus dem Dienstpass „${Ps.themaVon(w).name}“.${da ? '' : ' Nach der Saison gibt es das auch im Laden.'}` : ab ? `Dein Trostpreis nach ${ab} Niederlagen.` : `${nur ? 'Das kann man nur verschenken. ' : da ? 'Gehört dir schon. ' : ''}Kostet ${taler(preis)}${fehlt > 0 ? `. ${da || nur ? 'Zum Verschenken fehlen' : 'Dir fehlen'} noch ${taler(fehlt)}.` : `, du hast ${taler(konto().stand)}.`}`}</p>
      ${r === 'design' ? '<p class="klein">Brett, Figuren, Hintergrund und Animationen, auch einzeln kombinierbar.</p>' : ''}${sehen}${da && sehen ? '' : da ? `<button type="button" class="b voll breit" id="anlegen">${auf ? 'Ablegen' : 'Anlegen'}</button>` : fehlt > 0 || nur || vw ? '' : '<button type="button" class="b voll breit" id="kauf">Für mich kaufen</button>'}${fehlt > 0 || ab || vw ? '' : `<button type="button" class="b breit${nur && !da ? ' voll' : ''}" id="gabe">${r === 'orden' ? 'Orden verleihen' : 'Als Geschenk kaufen'}</button>`}${zur ? `<button type="button" class="b breit" id="zurueck">${satz ? 'Ganzen Satz zurückgeben' : 'Zurückgeben'} für ${Ta.zurueckWert(zur)} Taler</button>` : ''}</div>`);
    if (zur) $('#zurueck').onclick = () => rueck(zur);
    if (da && !sehen) $('#anlegen').onclick = () => { dlg.close(); if (r === 'design') return akt.design(auf ? 'gruen' : k); tu(anlegen(!auf)); };
    else if (!da && fehlt <= 0 && !nur && !vw) $('#kauf').onclick = async () => { dlg.close(); if (preis > konto().stand || hatWare(ich, r, k)) return; if (await tu({ [`players/${ich}/taler/kauf/${r}-${k}`]: store.TS, ...(sehen ? {} : anlegen(true)) }, `${r === 'titel' ? `„${n}“` : n} gehört dir.`)) { ton(988, 1319); navigator.vibrate?.(60); if (r === 'design') akt.design(k); } };
    if (fehlt <= 0 && !ab && !vw) $('#gabe').onclick = () => {
      const leute = aktive().filter(p => p !== ich && !hatWare(p, r, k)); if (!leute.length) return toast('Das haben schon alle.');
      zeigeDlg(`<form class="kaufen"><div class="vorschau">${probeBild(r, k)}</div><h2>${titel_} ${r === 'orden' ? 'verleihen' : 'verschenken'}</h2><label class="feld">Für wen?<select name="p" required><option value="">Bitte wählen</option>${leute.map(p => `<option value="${esc(p)}">${nm(p)}</option>`).join('')}</select></label><label class="feld">Nachricht, wenn du magst<input name="g" maxlength="60" autocomplete="off" placeholder="Danke fürs Einspringen"></label><button class="b voll breit">Für ${preis} Taler ${r === 'orden' ? 'verleihen' : 'verschenken'}</button></form>`);
      dlg.querySelector('form').onsubmit = async e => {
        e.preventDefault(); const d = new FormData(e.target), p = d.get('p'), grund = d.get('g').trim(); if (!p) return; dlg.close();
        if (preis > konto().stand) return toast('Dafür reichen deine Taler nicht mehr.'); if (hatWare(p, r, k)) return toast(`${name(p)} hat das inzwischen schon.`);
        if (await tu({ [`players/${ich}/taler/gabe/${neueId()}`]: { an: p, ware: `${r}-${k}`, grund, ts: store.TS } }, `Geschenk ist bei ${name(p)}.`)) { ton(988, 1319); sag('gabe', p, 'Geschenk', `${name(ich)} schenkt dir: ${r === 'titel' ? `Titel „${n}“` : n}${grund ? `. ${grund}` : ''}`, 'laden', 'geschenk'); }
      };
    };
  },
  // Aus eigener Tasche
  gabe(p) {
    const st = konto().stand, frei = Ta.heuteFrei(gaben().l, ich, store.now()), max = Math.min(st, frei);
    if (max < 1) return st < 1 ? toast('Du hast gerade keine Taler.', 'Zum Laden', () => location.hash = 'laden') : toast(`Mehr als ${Ta.GABE_AM_TAG} Taler am Tag kannst du nicht verschenken.`);
    zeigeDlg(`<form><h2>${nm(p)} Taler schenken</h2><fieldset><legend>Wie viel? Du hast ${taler(st)}</legend>${betrag(max, 10)}</fieldset><label class="feld">Nachricht, wenn du magst<input name="g" maxlength="60" autocomplete="off" placeholder="Danke fürs Einspringen"></label><p class="klein">Die Taler kommen von deinem Guthaben. Zurücknehmen geht nicht. Heute kannst du noch ${frei} verschenken.</p><button class="b voll breit">Schenken</button></form>`);
    dlg.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const d = new FormData(e.target), n = Math.floor(+d.get('n')), grund = d.get('g').trim(); dlg.close(); if (!(n > 0) || n > konto().stand || n > Ta.heuteFrei(gaben().l, ich, store.now())) return;
      if (await tu({ [`players/${ich}/taler/gabe/${neueId()}`]: { an: p, n, grund, ts: store.TS } }, `${n} Taler an ${name(p)} verschenkt.`)) sag('gabe', p, 'Geschenk', `${name(ich)} schenkt dir ${n} Taler${grund ? `: ${grund}` : ''}`, 'laden', 'geschenk');
    };
  },
  kopfgeld(p) {
    const st = konto().stand, max = Math.min(st, Ta.KOPF_MAX);
    if (max < Ta.KOPF_MIN) return toast('Du hast gerade keine Taler.', 'Zum Laden', () => location.hash = 'laden');
    zeigeDlg(`<form><h2>Kopfgeld auf ${nm(p)}</h2><p>Wer ${nm(p)} als Nächstes in einer gewerteten Partie schlägt, kassiert. Nur du selbst nicht.</p><fieldset><legend>Wie viel? Du hast ${taler(st)}</legend>${betrag(max, 25)}</fieldset><p class="klein">Höchstens ${Ta.KOPF_MAX} auf einmal. Zurücknehmen geht nicht. Holt es in 30 Tagen niemand, bekommst du die Taler zurück. Alle sehen das Kopfgeld, aber nicht, von wem es ist.</p><button class="b voll breit">Aussetzen</button></form>`);
    dlg.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const n = Math.floor(+new FormData(e.target).get('n')); dlg.close(); if (!(n > 0) || n > Math.min(konto().stand, Ta.KOPF_MAX)) return;
      if (await tu({ [`players/${ich}/taler/kopf/${neueId()}`]: { auf: p, n, ts: store.TS } })) { toast(`${n} Taler auf ${name(p)} ausgesetzt.`); sag('gabe', p, 'Kopfgeld', `Auf dich sind jetzt ${kopfAuf(p)} Taler ausgesetzt.`, 'spieler-' + p, 'kopf'); }
    };
  },
  melden() {
    if (Me.meldungen(S.players, ich).filter(x => !x.st).length >= Me.HOECHSTENS) return toast('Du hast schon sehr viele offene Meldungen. Warte bitte erst auf eine Antwort.');
    const v = Ne.NEUES[0][0], g = Me.geraet(navigator.userAgent, innerWidth, innerHeight), p = letztesSpiel && S.games[letztesSpiel] ? letztesSpiel : '';
    zeigeDlg(`<form class="meldf"><h2>Idee oder Fehler</h2><fieldset><legend>Was möchtest du melden?</legend>${wahl('art', [['idee', 'Idee'], ['fehler', 'Fehler']], 'idee')}</fieldset><label class="feld">Beschreib es kurz<textarea name="t" required rows="5" maxlength="${Me.MAX}" placeholder="Bei einem Fehler: Was hast du gemacht, und was ist dann passiert?"></textarea></label><p class="klein">Das sehen in der App nur du und der Verwalter. Mitgeschickt werden: Version ${v}, ${g}${p ? ' und deine zuletzt geöffnete Partie' : ''}.</p><button class="b voll breit">Abschicken</button></form>`);
    dlg.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const d = new FormData(e.target), t = Me.text(d.get('t')), art = d.get('art'), kn = e.target.querySelector('.voll'); if (!t || kn.disabled) return; kn.disabled = true;
      // Das Fenster bleibt bei einem Fehlschlag offen, damit der Text nicht verloren geht
      if (!await tu({ [`players/${ich}/meldung/${neueId()}`]: { art, t, ts: store.TS, v, g, ...(p ? { p } : {}) } })) { kn.disabled = false; return; }
      dlg.close(); toast('Danke, ist angekommen!', 'Ansehen', () => location.hash = 'ideen'); sag('idee', aktive().filter(p => p !== ich && (p === S.admin || vertritt(p))), art === 'idee' ? 'Neue Idee' : 'Neuer Fehler', `${name(ich)}: ${t.slice(0, 80)}`, 'ideen');
    };
  },
  antworten(v) {
    const x = Me.meldungen(S.players).find(x => `${x.von}/${x.id}` === v); if (!x || !darfBei(x.von)) return;
    const marke = 'meldung-' + x.id, lohn = S.players[S.admin].taler?.geschenk?.[marke], tw = x.art === 'fehler' ? 'titel-jaeger' : 'titel-ideen', hatT = verliehen(x.von).includes(tw);
    zeigeDlg(`<form class="meldf"><h2>${Me.ART[x.art]} von ${nm(x.von)}</h2><p class="mtext">${esc(x.t)}</p><fieldset><legend>Was passiert damit?</legend>${wahl('st', Object.entries(Me.STAND), x.st || 'geplant')}</fieldset><label class="feld">Antwort, wenn du magst<textarea name="a" rows="3" maxlength="${Me.MAX}">${esc(x.a)}</textarea></label>${x.von === ich ? '' : lohn ? `<p class="klein">Schon belohnt mit ${lohn.n} Talern.</p>` : `<fieldset><legend>Belohnung</legend>${wahl('lohn', [[0, 'Keine'], [25, '25'], [50, '50'], [100, '100']], 0)}</fieldset>${hatT ? '' : `<label class="haken"><input type="checkbox" name="titel"><span><b>Titel „${Ta.TITEL[wareTeil(tw)[1]][0]}“ verleihen</b></span></label>`}`}<button class="b voll breit">Speichern</button></form>`);
    dlg.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const d = new FormData(e.target), st = d.get('st'), a = Me.text(d.get('a')), b = `players/${x.von}/meldung/${x.id}/`;
      if (!S.players[x.von]?.meldung?.[x.id]) { dlg.close(); return toast('Die Meldung wurde inzwischen gelöscht.'); }
      if (await tu({ [b + 'st']: st, [b + 'a']: a || null, [b + 'ats']: store.TS, ...vergabe([x.von], lohn ? 0 : +d.get('lohn') || 0, d.get('titel') ? tw : '', x.art === 'fehler' ? 'Fehler gemeldet' : 'Gute Idee', marke) })) { dlg.close(); toast('Gespeichert.'); sag('idee', x.von, 'Antwort auf deine Meldung', a || Me.STAND[st], 'ideen'); }
    };
  },
  async meldweg(v) { const [p, id] = v.split('/'); if (await frage('Meldung löschen?', 'Löschen', true)) tu({ [`players/${p}/meldung/${id}`]: null }, 'Gelöscht.'); },
  // Abstimmungen
  umfrageneu() {
    if (S.admin !== ich) return; const [t, o] = Ab.umfragen(S.players, S.admin).length ? ['', ''] : Ab.THRON;
    zeigeDlg(`<form class="meldf"><h2>Neue Abstimmung</h2><label class="feld">Frage<input name="t" required maxlength="${Ab.FRAGE}" autocomplete="off" value="${esc(t)}"></label><label class="feld">Antworten, eine pro Zeile<textarea name="o" required rows="9">${esc(o)}</textarea></label><p class="klein">Nach einem Doppelpunkt kannst du eine kurze Erklärung schreiben. Höchstens ${Ab.HOECHSTENS} Antworten.</p><label class="haken"><input type="checkbox" name="eigene" checked><span><b>Eigene Vorschläge erlauben</b></span></label><button class="b voll breit">Abstimmung starten</button></form>`);
    dlg.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const d = new FormData(e.target), t = Ab.kurz(d.get('t'), Ab.FRAGE), l = Ab.antworten(d.get('o')), kn = e.target.querySelector('.voll'); if (!t || kn.disabled) return;
      if (!l.length || (l.length < 2 && !d.get('eigene'))) return toast('Gib bitte mindestens zwei Antworten ein.');
      kn.disabled = true;
      if (await tu({ [`players/${ich}/umfrage/${neueId()}`]: { t, o: Object.fromEntries(l.map((x, i) => ['a' + i, x])), ...(d.get('eigene') ? { eigene: true } : {}), ts: store.TS } }, 'Die Abstimmung läuft.')) { dlg.close(); location.hash = 'abstimmung'; } else kn.disabled = false;
    };
  },
  stimme(v) {
    const [id, k] = v.split('/'), u = Ab.umfragen(S.players, S.admin).find(x => x.id === id); if (!u || u.ende || !u.o.some(x => x.k === k)) return toast('Das ging nicht mehr. Der Stand hat sich inzwischen geändert.');
    tu({ [`players/${ich}/stimme/${id}/${k}`]: S.players[ich]?.stimme?.[id]?.[k] ? null : true });
  },
  vorschlag(id) {
    const frei = () => { const u = Ab.umfragen(S.players, S.admin).find(x => x.id === id); return u && !u.ende && u.eigene && u.o.filter(x => x.von === ich).length < Ab.VORSCHLAEGE; };
    if (!frei()) return toast(`Mehr als ${Ab.VORSCHLAEGE} eigene Vorschläge gehen nicht.`);
    zeigeDlg(`<form class="meldf"><h2>Eigener Vorschlag</h2><label class="feld">Was schlägst du vor?<textarea name="t" required rows="4" maxlength="${Ab.TEXT}"></textarea></label><p class="klein">Alle sehen den Vorschlag sofort und können dafür stimmen. Dass er von dir ist, sieht nur der Verwalter.</p><button class="b voll breit">Vorschlagen</button></form>`);
    dlg.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const t = Ab.kurz(new FormData(e.target).get('t'), Ab.TEXT), kn = e.target.querySelector('.voll'); if (!t || kn.disabled) return;
      if (!frei()) { dlg.close(); return toast('Die Abstimmung ist inzwischen beendet.'); }
      kn.disabled = true; const k = 'v' + neueId();
      if (await tu({ [`players/${ich}/vorschlag/${id}/${k}`]: { t, ts: store.TS }, [`players/${ich}/stimme/${id}/${k}`]: true }, 'Dein Vorschlag steht drin, deine Stimme hat er schon.')) dlg.close(); else kn.disabled = false;
    };
  },
  async vorschlagweg(v) { const [p, id, k] = v.split('/'); if ((p === ich || S.admin === ich) && await frage('Vorschlag löschen?', 'Löschen', true, 'Die Stimmen dafür zählen dann nicht mehr.')) tu({ [`players/${p}/vorschlag/${id}/${k}`]: null }, 'Gelöscht.'); },
  async umfrageende(id) { if (await frage('Abstimmung beenden?', 'Beenden', false, 'Danach kann niemand mehr abstimmen. Das Ergebnis siehst weiterhin nur du.')) tu({ [`players/${S.admin}/umfrage/${id}/ende`]: store.TS }, 'Beendet.'); },
  async umfrageweg(id) { if (await frage('Abstimmung löschen?', 'Löschen', true, 'Das Ergebnis ist dann weg.')) tu({ [`players/${S.admin}/umfrage/${id}`]: null }, 'Gelöscht.'); },
  async meldkopie() { try { await navigator.clipboard.writeText(Me.alsText(Me.meldungen(S.players))); toast('Alles Offene ist kopiert, ohne Namen.'); } catch { toast('Kopieren ist hier nicht möglich.'); } },
  schenken(p) {
    const leute = aktive().filter(q => q !== ich || S.admin === ich).sort((a, b) => name(a).localeCompare(name(b), 'de'));
    zeigeDlg(`<form class="verl"><h2>Taler und Titel vergeben</h2><fieldset><legend>An wen?</legend><button type="button" class="b" id="alle">Alle auswählen</button><div class="leutew">${leute.map(q => `<label><input type="checkbox" name="p" value="${esc(q)}"${q === p ? ' checked' : ''}><span>${nm(q)}</span></label>`).join('')}</div></fieldset>
      <label class="feld">Titel<select name="ware"></select></label>
      <label class="feld">Taler für jeden<input name="n" type="number" inputmode="numeric" min="0" max="${Ta.GESCHENK_MAX}" step="1" value="50"></label><label class="feld">Wofür?<input name="g" required maxlength="60" autocomplete="off" placeholder="Danke fürs Testen"></label><p class="klein">Jeder bekommt beim nächsten Öffnen ein Fenster dazu. Die anderen sehen davon nichts, außer jemand trägt den Titel. Taler höchstens ${Ta.GESCHENK_MAX} auf einmal.</p><p class="fehler" role="alert"></p><button class="b voll breit">Vergeben</button></form>`);
    const fo = dlg.querySelector('form'), hk = [...fo.querySelectorAll('[name=p]')]; $('#alle').onclick = e => { const an_ = hk.some(x => !x.checked); hk.forEach(x => { x.checked = an_; }); e.target.textContent = an_ ? 'Keinen auswählen' : 'Alle auswählen'; titelListe(); };
    // Nur Titel, die noch mindestens einer der Ausgewählten nicht hat
    const titelListe = () => { const w = fo.ware.value, wer = hk.filter(x => x.checked).map(x => x.value), l = [...Ta.NUR_ADMIN].filter(t => !wer.length || wer.some(q => !verliehen(q).includes(t))); fo.ware.innerHTML = `<option value="">${l.length ? 'Kein Titel' : 'Hat schon alle Titel'}</option>${l.map(t => `<option value="${t}">${Ta.TITEL[wareTeil(t)[1]][0]}</option>`).join('')}`; fo.ware.value = l.includes(w) ? w : ''; };
    hk.forEach(x => { x.onchange = titelListe; }); titelListe();
    fo.onsubmit = async e => {
      e.preventDefault(); const d = new FormData(fo), an_ = d.getAll('p'), n = Math.floor(+d.get('n')) || 0, w = d.get('ware'), grund = d.get('g').trim(), f = fo.querySelector('.fehler'); if (!grund) return;
      if (!an_.length) return void (f.textContent = 'Wähle mindestens eine Person aus.'); if (!w && !n) return void (f.textContent = 'Wähle einen Titel oder Taler aus.');
      const u = vergabe(an_, n, w, grund), neu = Object.keys(u).length; if (!neu) return void (f.textContent = 'Den Titel haben schon alle.'); dlg.close();
      if (await tu(u, an_.length === 1 ? `An ${name(an_[0])} vergeben.` : `An ${an_.length} Leute vergeben.`)) sag('gabe', an_, 'Vom Verwalter', [w && wareName(w), n && `${n} Taler`].filter(Boolean).join(' und ') + `: ${grund}`, 'laden', 'geschenk');
    };
  },
  async verleihweg(id) { if (await frage('Titel wieder wegnehmen?', 'Wegnehmen', true)) tu({ [`players/${S.admin}/taler/verleih/${id}`]: null }, 'Weggenommen.'); },
  async geschenkweg(id) { if (await frage('Geschenk zurücknehmen?', 'Zurücknehmen', true)) tu({ [`players/${S.admin}/taler/geschenk/${id}`]: null }, 'Zurückgenommen.'); },
  wette(f) {
    const id = offen, g = S.games[id], p = g[f], st = konto().stand, q = Ta.quote(elo(p), elo(g[f === 'w' ? 'b' : 'w'])), max = Math.min(st, Ta.WETT_MAX);
    if (max < 1) return toast('Du hast gerade keine Taler.', 'Zum Laden', () => location.hash = 'laden');
    zeigeDlg(`<form><h2>Wette auf ${nm(p)}</h2><fieldset><legend>Einsatz, du hast ${taler(st)}</legend>${betrag(max, 10)}</fieldset><p id="gewinn"></p><p class="klein">Eine Wette pro Partie, höchstens ${Ta.WETT_MAX} Taler, sie lässt sich nicht ändern. Alle sehen, wer wie viel auf wen setzt, und die beiden Spieler bekommen es groß angezeigt. Bei Remis bekommst du den Einsatz zurück. Zieht jemand 24 Stunden nicht, verliert er und die Wette wird abgerechnet. Kommt die Partie gar nicht erst in Gang, gibt es den Einsatz zurück.</p><button class="b voll breit">Wetten</button></form>`);
    const fo = dlg.querySelector('form'), n = () => Math.floor(+new FormData(fo).get('n')), zeig = () => { $('#gewinn').innerHTML = `Quote ${zahl(q)}: Gewinnt ${nm(p)}, bekommst du ${taler(Math.round(n() * q))} ausgezahlt.`; }; fo.onchange = fo.oninput = zeig; zeig();
    fo.onsubmit = async e => {
      e.preventDefault(); const x = n(); dlg.close(); const j = S.games[id];
      if (!Ta.wettbar(j) || S.players[ich]?.taler?.wette?.[id]) return toast('Zu spät, die Wetten sind geschlossen.');
      if (x > 0 && x <= Math.min(konto().stand, Ta.WETT_MAX) && await tu({ [`players/${ich}/taler/wette/${id}`]: { auf: p, n: x, q, bei: j.n, ts: store.TS } }, 'Deine Wette steht.'))
        for (const s of spielerVon(j)) if (!ruhe(s)) sag('wette', s, `${name(ich)} setzt ${x} Taler ${s === p ? 'auf' : 'gegen'} dich!`, wettSpruch({ id, von: ich, auf: p }, s), 'spiel-' + id, 'wette-' + id);
    };
  },
  // Turnier
  turnierneu() {
    zeigeDlg(`<form><h2>Neues Turnier</h2><label class="feld">Name<input name="n" required maxlength="40" autocomplete="off" value="Turnier ${esc(Eh.monatsname(Eh.monat(store.now())))}"></label><p class="klein">Jeder spielt einmal gegen jeden, online oder am Brett. Erst melden sich alle an, dann startest du.</p><button class="b voll breit">Anmeldung öffnen</button></form>`);
    dlg.querySelector('form').onsubmit = async e => { e.preventDefault(); const n = new FormData(e.target).get('n').trim(), id = neueId(); dlg.close();
      if (n && await tu({ [`players/${S.admin}/turnier/${id}`]: { name: n, status: 'offen', neu: store.TS }, [`players/${ich}/dabei/${id}`]: true }, 'Die Anmeldung ist offen.')) sag('turnier', aktive(), 'Neues Turnier', `${n}: Jetzt anmelden.`, 'turnier'); };
  },
  mitmachen: id => tu({ [`players/${ich}/dabei/${id}`]: true }, 'Du bist dabei.'),
  absagen: id => tu({ [`players/${ich}/dabei/${id}`]: null }, 'Abgemeldet.'),
  async turnierstart(id) {
    const t = turniere()[id], leute = gemeldetFuer(id); if (leute.length < 3) return toast('Es braucht mindestens 3 Teilnehmer.');
    if (await frage(`Turnier mit ${leute.length} Teilnehmern starten? Danach kann niemand mehr dazukommen.`, 'Starten') && await tu({ [`players/${S.admin}/turnier/${id}`]: { ...t, status: 'laeuft', start: store.TS, dabei: Object.fromEntries(leute.map(p => [p, true])) } }, 'Das Turnier läuft.')) sag('turnier', leute, 'Turnier gestartet', `${t.name}: Du hast ${leute.length - 1} Partien vor dir.`, 'turnier');
  },
  async turnierende(id) { if (await frage('Turnier jetzt beenden? Nicht gespielte Partien zählen dann nicht.', 'Beenden')) tu({ [`players/${S.admin}/turnier/${id}`]: { ...turniere()[id], status: 'ende', ende: store.TS } }, 'Beendet.'); },
  async turnierweg(id) { if (await frage('Turnier löschen? Die Partien selbst bleiben in der Rangliste.', 'Löschen', true)) tu({ [`players/${S.admin}/turnier/${id}`]: null }, 'Gelöscht.'); },
  // Reaktionen
  reakt(e) {
    const g = hole(offen); if (!g || !darfEmoji(ich, e) || reaktSperre(g) > 0) return; if (dlg.open) dlg.close(); reaktZeit = Date.now() + (Ta.emojiArt(e) ? 4000 : 0);
    const l = schnell(); if (!l.includes(e)) merke.set('emojis', [e, ...l].slice(0, 5).join(' '));
    tu({ [`players/${ich}/reakt`]: { g: offen, e, t: store.TS } }); dabei(g) ? zeigeReakt(ich, e) : zeigeZuruf(ich, e);
    const id = offen; setTimeout(() => offen === id && $('#spiel') && spielBild(), reaktSperre(g) + 30);
  },
  // Alle Emojis: freie, eigene und was es im Laden gibt. ziel: 'chat' fügt ins offene Schreibfeld ein, sonst wird gesendet
  emojis(ziel) {
    const meins = Object.entries(Ta.EMOJI).filter(([k]) => hatWare(ich, 'emoji', k)), rest = Object.entries(Ta.EMOJI).filter(([k]) => !hatWare(ich, 'emoji', k)).sort(([, a], [, b]) => a[1] - b[1]), a = ziel === 'chat' ? 'emojirein' : 'reakt';
    const knopf = (z, n) => `<button type="button" data-a="${a}" data-v="${z}" aria-label="${n || z}">${z}</button>`;
    zeigeDlg(`<div class="emojis"><h2>Emojis</h2><div class="emog">${Em.FREI.map(z => knopf(z)).join('')}</div>${meins.length ? `<h3>Deine besonderen</h3><div class="emog">${meins.map(([, x]) => knopf(x[2], x[0])).join('')}</div>` : ''}${rest.length ? `<h3>Im Laden</h3><p class="klein">Diese hier machen richtig was her. Antippen und ansehen.</p><div class="emog zu_">${rest.map(([k, x]) => `<button type="button" data-a="ware" data-v="emoji-${k}" aria-label="${x[0]}, ${x[1]} Taler">${x[2]}<small>${x[1]}</small></button>`).join('')}</div>` : ''}</div>`);
  },
  emojirein(z) { dlg.close(); const i = $('.chatf input'); if (!i) return; i.value = (i.value + z).slice(0, Ch.MAX_ZEICHEN); i.focus(); },
  abspielen: z => Em.auftritt(z, Ta.EMOJI[Ta.emojiArt(z)]?.[3], Fx.stufe() === 'aus'),
  // Chat
  chatstumm() { const an_ = merke.get('chatstumm') === 'ja'; merke.set('chatstumm', an_ ? '' : 'ja'); toast(an_ ? 'Du wirst wieder auf neue Nachrichten hingewiesen.' : 'Neue Nachrichten im Gruppenchat werden nur noch gezählt.'); render(); },
  async nachricht(v) {
    const [von, id] = v.split('|'), x = S.players[von]?.chat?.[id]; if (!x) return;
    if (von !== ich && (!darfBei(von) || (x.g && !x.o))) return;
    if (await frage(von === ich ? 'Deine Nachricht löschen?' : `Nachricht von ${name(von)} löschen?`, 'Löschen', true)) tu({ [`players/${von}/chat/${id}`]: null }, 'Gelöscht.');
  },
  werte() {
    zeigeDlg(`<div><h2>Was ist welche Figur wert?</h2><ul class="liste werte">${[...'pnbrq'].map(t => `<li>${figur('w', t)}<div>${FIGNAME[t]}</div><b>${WERT[t]} ${WERT[t] === 1 ? 'Punkt' : 'Punkte'}</b></li>`).join('')}<li>${figur('w', 'k')}<div>König</div><b>unbezahlbar</b></li></ul><p>Unter jedem Namen siehst du, was die Person geschlagen hat. „+3“ heißt: Ihre Figuren auf dem Brett sind zusammen 3 Punkte mehr wert.</p><p class="klein">Die Punkte sind nur eine Orientierung. Gewonnen hat, wer mattsetzt.</p><button type="button" class="b voll breit" data-a="zu">Alles klar</button></div>`);
  },
  diamant(v) { tu({ [`players/${ich}/taler/an/diamant`]: v === 'an' ? true : null }, v === 'an' ? 'Diamant angelegt.' : 'Wieder in Gold.'); },
  zumregal(r) { regal = r; location.hash = 'laden'; },
  goldspur() {
    const x = passVon(ich).jetzt, m = passVon(ich).monat, th = Ps.thema(m), fehlt = Ps.GOLDPREIS - konto().stand, sofort = Object.entries(th.gold).filter(([st]) => +st <= x.stufe).map(([, y]) => y); if (x.gold || !Ps.laeuft(store.now())) return;
    const summe = l => l.filter(y => typeof y === 'number').reduce((a, b) => a + b, 0), rest = Ps.restTage(store.now());
    zeigeDlg(`<div class="kaufen"><div class="vorschau">${probeBild('rahmen', wareTeil(th.gold[20])[1])}</div><h2>Goldspur „${th.name}“</h2><p>Bis Stufe 20 bekommst du 2 Bilder, einen Titel, einen Rahmen und ${summe(Object.values(th.gold))} Taler zurück.</p>
      <p>${sofort.length ? `Sofort dabei: <b>${[...sofort.filter(y => typeof y === 'string').map(wareName), ...summe(sofort) ? [`${summe(sofort)} Taler`] : []].join(', ')}</b>.` : 'Die erste Belohnung gibt es auf Stufe 1.'}</p>${rest <= 7 ? `<p><b>Achtung, die Saison endet ${rest === 1 ? 'heute' : `in ${rest} Tagen`}.</b> Du bist auf Stufe ${x.stufe}.</p>` : ''}
      <p>Kostet ${taler(Ps.GOLDPREIS)}, ${fehlt > 0 ? `dir fehlen noch ${taler(fehlt)}.` : `du hast ${taler(konto().stand)}.`} Gilt nur für diese Saison.</p>${fehlt > 0 ? '<button type="button" class="b voll breit" data-a="zu">Alles klar</button>' : '<button type="button" class="b voll breit" id="gkauf">Goldspur kaufen</button>'}</div>`);
    if (fehlt <= 0) $('#gkauf').onclick = async () => { dlg.close(); if (konto().stand < Ps.GOLDPREIS || passVon(ich).jetzt.gold || Eh.monat(store.now()) !== m) return; if (await tu({ [`players/${ich}/taler/pass/${m}`]: store.TS }, sofort.length ? '' : 'Die Goldspur gehört dir.') && sofort.length) feiere(() => stufenFenster('Goldspur!', sofort), 300); };
  },
  name() {
    const preis = naechsterPreis(S.players[ich]?.taler), fehlt = preis - konto().stand; if (fehlt > 0) return toast(`Noch ein neuer Name kostet ${preis} Taler. Dir fehlen noch ${fehlt}.`);
    zeigeDlg(`<form><h2>Name ändern</h2><p>${preis ? `Kostet ${taler(preis)}, du hast ${taler(konto().stand)}.` : 'Die erste Änderung ist kostenlos, jede weitere kostet 100 Taler.'}</p><label class="feld">Neuer Name<input name="n" required maxlength="24" autocomplete="off" value="${nm(ich)}"></label><p class="fehler" role="alert"></p>
      <p class="klein">Partien, Elo und Taler bleiben. Du meldest dich danach mit dem neuen Namen und deiner alten PIN an. 30 Tage lang steht in deinem Profil, wie du vorher hießt.</p><button class="b voll breit">${preis ? `Für ${preis} Taler ändern` : 'Kostenlos ändern'}</button></form>`);
    dlg.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const n = sauber(new FormData(e.target).get('n')), f = namenFehler(S.players, ich, n); if (f) return void (dlg.querySelector('.fehler').textContent = f);
      dlg.close(); const p = naechsterPreis(S.players[ich]?.taler); if (p !== preis || p > konto().stand) return toast('Dein Stand hat sich geändert. Bitte noch einmal versuchen.');
      if (await tu({ [`players/${ich}/name`]: n, [`players/${ich}/taler/name/${neueId()}`]: { von: name(ich), auf: n, ts: store.TS } }, `Du heißt jetzt ${n}.`)) merke.set('name', n);
    };
  },
  nameweg(p) { // nur Verwalter
    const erst_ = ersterName(S.players[p]?.taler), vor = erst_ && !namenFehler(S.players, p, erst_) ? erst_ : name(p);
    zeigeDlg(`<form><h2>Name von ${nm(p)} ändern</h2><p>Für unpassende Namen oder Tippfehler.${vor !== name(p) ? ' Vorgeschlagen ist der erste Name.' : ''}</p><label class="feld">Neuer Name<input name="n" required maxlength="24" autocomplete="off" value="${esc(vor)}"></label><p class="fehler" role="alert"></p>
      <p class="klein">Kostet niemanden Taler. ${nm(p)} bekommt beim nächsten Öffnen einen Hinweis. Der alte Name wird im Profil nicht mehr angezeigt.</p><button class="b voll breit">Name ändern</button></form>`);
    dlg.querySelector('form').onsubmit = e => {
      e.preventDefault(); const n = sauber(new FormData(e.target).get('n')), f = namenFehler(S.players, p, n); if (f) return void (dlg.querySelector('.fehler').textContent = f);
      const von = name(p); dlg.close(); tu({ [`players/${p}/name`]: n, [`players/${p}/taler/name/${neueId()}`]: { von, auf: n, ts: store.TS, admin: true } }, `${von} heißt jetzt ${n}.`);
    };
  },
  zugja() { const v = vorschlag; vorschlag = null; if (v && v.id === offen && v.n === hole(offen)?.n) ziehe([v.z], true); },
  zugnein() { vorschlag = null; spielBild(); },
  fragen() {
    zeigeDlg(`<form><h2>Züge vor dem Abschicken bestätigen?</h2><fieldset>${wahl('r', [['', 'Aus'], ['ohne', 'Nur ohne Uhr'], ['immer', 'Immer']], S.players[ich]?.fragen || '')}</fieldset><p class="klein">Du siehst deinen Zug erst als Pfeil und tippst dann auf „Ziehen“. Auch bei „Aus“ fragt die App nach, wenn du gerade erst den Bildschirm entsperrt hast.</p><button class="b voll breit">Speichern</button></form>`);
    dlg.querySelector('form').onsubmit = e => { e.preventDefault(); const r = new FormData(e.target).get('r'); dlg.close(); tu({ [`players/${ich}/fragen`]: r || null }, { ohne: 'Partien ohne Uhr: Züge werden bestätigt.', immer: 'Alle Züge werden bestätigt.' }[r] || 'Züge gehen direkt raus.'); };
  },
  zuletzt() {
    zeigeDlg(`<form class="zuletztf"><h2>Zuletzt online anzeigen?</h2><p>Die anderen sehen dann, wann du zuletzt in der App warst, zum Beispiel „vor 3 Std.“.</p><fieldset>${wahl('r', [['an', 'Ja, anzeigen'], ['aus', 'Nein, ausblenden']], S.players[ich]?.zuletzt || 'aus')}</fieldset><p class="klein">Der grüne Punkt, solange du die App offen hast, bleibt in jedem Fall. Ändern kannst du das jederzeit in den Einstellungen in deinem Profil.</p><button class="b voll breit">Speichern</button></form>`);
    dlg.querySelector('form').onsubmit = e => { e.preventDefault(); const r = new FormData(e.target).get('r'); dlg.close(); tu({ [`players/${ich}/zuletzt`]: r }, r === 'an' ? 'Die anderen sehen, wann du zuletzt da warst.' : 'Deine Zeit ist für die anderen ausgeblendet.'); };
  },
  ruhe() {
    zeigeDlg(`<form><h2>Welche Reaktionen willst du sehen?</h2><fieldset>${wahl('r', [['', 'Alle'], ['zu', 'Nur vom Gegner'], ['alle', 'Keine']], ruhe(ich))}</fieldset><p class="klein">Das gilt auch für Hinweise aus dem Chat der Partie. Gilt für alle deine Partien, bis du es wieder änderst.</p><button class="b voll breit">Speichern</button></form>`);
    dlg.querySelector('form').onsubmit = e => { e.preventDefault(); const r = new FormData(e.target).get('r'); dlg.close(); tu({ [`players/${ich}/ruhe`]: r || null }, { zu: 'Reaktionen von Zuschauern sind aus.', alle: 'Alle Reaktionen sind aus.' }[r] || 'Du siehst wieder alle Reaktionen.'); };
  },
  analyse() { analyseStart(offen); const el = $('#spiel'); if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY, behavior: Fx.stufe() === 'aus' ? 'auto' : 'smooth' }); },
  async abmelden() { if (!await frage('Auf diesem Gerät abmelden?', 'Abmelden')) return; if (meinGeraet()) { await Pu.abmelden().catch(() => {}); await store.update({ [`players/${ich}/geraete/${geraetId()}`]: null }).catch(() => {}); } abos.forEach(f => f()); abos = []; const p = ich; if (schautGerade) await store.update({ [`players/${p}/schaut`]: null }).catch(() => {}); schautGerade = null; ich = null; gemeldet = null; reaktDa = null; chatDa = null; await store.abmelden(p).catch(() => {}); merke.set('bild', ''); login(); },
};
function stilSetze(x) {
  De.setze(x); merke.set('stil', De.alsText()); render();
  store.update({ [`players/${ich}/stil`]: De.alsText() }).catch(() => {});
}
// Bei der Revanche behält dieselbe Person die Vorgabe
function vorgabeAus(g) { const [b, , , , , , , w] = g.fen.split(' ')[0].split('/'), voll = x => x.toLowerCase() === 'rnbqkbnr', r = (voll(w) ? b : w).toLowerCase(), geber = voll(w) ? g.b : g.w; return { fig: !/[a-z]*q/.test(r) ? 'q' : r[0] !== 'r' ? 'r' : 'n', geber: geber === ich ? 'ich' : 'er' }; }
// ---------- Reaktionen ----------
// Freie Emojis darf jeder, die besonderen nur, wer sie hat
const darfEmoji = (p, e) => { if (Em.FREI.includes(e)) return true; const k = Ta.emojiArt(e); return !!k && hatWare(p, 'emoji', k); };
// Die fünf in der Leiste: zuletzt aus der Auswahl geholte zuerst
const schnell = () => [...new Set([...(merke.get('emojis') || '').split(' ').filter(e => e && darfEmoji(ich, e)), ...Em.FREI])].slice(0, 5);
let reaktZeit = 0, reaktDa = null;
const darfReagieren = g => g.kind === 'online' && (g.status === 'live' || store.now() - g.end < (dabei(g) ? 36e5 : 3e5));
// Zuschauer dürfen seltener als Spieler
const reaktSperre = g => reaktZeit + (dabei(g) ? 1500 : 4000) - Date.now();
// Was jemand nicht sehen will: '' nichts, 'zu' Reaktionen von Zuschauern, 'alle' sämtliche
const ruhe = p => S.players[p]?.ruhe || '';
function reaktLeiste(g) {
  if (!darfReagieren(g)) return '';
  const mit = dabei(g), knopf = mit ? `<button class="ruhe${ruhe(ich) ? ' an' : ''}" data-a="ruhe" aria-label="Reaktionen einstellen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v4l-2 3.500h16L18 13V9a6 6 0 0 0-6-6zM9.500 18.500a2.500 2.500 0 0 0 5 0z"/>${ruhe(ich) ? '<path d="M4 3l17 18" stroke="currentColor" stroke-width="2.400"/>' : ''}</svg></button>` : '';
  const zu = mit ? ruhe(gegner(g)) === 'alle' && `${nm(gegner(g))} hat Reaktionen ausgeschaltet.` : ruhe(g.w) && ruhe(g.b) && 'Beide Spieler haben Reaktionen von Zuschauern ausgeschaltet.';
  return (zu ? `<p class="klein">${zu}</p>` : schnell().map(e => `<button data-a="reakt" data-v="${e}"${reaktSperre(g) > 0 ? ' disabled' : ''} aria-label="Reaktion ${e} senden">${e}</button>`).join('') + '<button class="mehr" data-a="emojis" aria-label="Mehr Emojis">+</button>') + knopf;
}
// ---------- Zuschauer: jeder trägt bei sich selbst ein, welche laufende Partie er gerade offen hat ----------
let schautGerade = null, schautZeit = 0;
function schau() {
  if (!ich || !store) return;
  const g = offen && S.games[offen], will = g?.status === 'live' && g.kind === 'online' && !document.hidden ? offen : null; // auch bei eigenen Partien, dann kommt keine Benachrichtigung über den Zug
  // Nach einem Verbindungsabbruch hat der Server den Eintrag gelöscht, dann neu setzen
  if (will === schautGerade && !(will && !S.players[ich]?.schaut && Date.now() - schautZeit > 5000)) return;
  schautGerade = will; schautZeit = Date.now(); store.update({ [`players/${ich}/schaut`]: will ? { g: will, t: store.TS } : null }).catch(() => {});
}
document.addEventListener('visibilitychange', schau);
const zuschauer = id => { const g = S.games[id]; return g?.status !== 'live' ? [] : aktive().filter(p => p !== g.w && p !== g.b && (p === ich ? schautGerade === id : S.players[p].schaut?.g === id && online(p))).sort((a, b) => (b === ich) - (a === ich)); };
function zuschauerBild(id) {
  const l = zuschauer(id), n = l.map(p => p === ich ? 'Du' : nm(p)); if (!l.length || (l.length === 1 && l[0] === ich)) return '';
  const wer_ = n.length > 3 ? `${n.slice(0, 2).join(', ')} und ${n.length - 2} weitere` : n.length > 1 ? `${n.slice(0, -1).join(', ')} und ${n.at(-1)}` : n[0];
  return `<span class="stapel">${l.slice(0, 4).map(p => pbild(p, 'kl')).join('')}</span><span>${wer_} ${n.length > 1 ? 'schauen' : 'schaut'} zu</span>`;
}
// Reaktion eines Zuschauers: klein mit Namen über der Kopfzeile, damit Brett und Uhr frei bleiben
function zeigeZuruf(p, e, dauer = 2600) {
  let leiste = $('#zurufe'); if (!leiste) { leiste = document.createElement('div'); leiste.id = 'zurufe'; document.body.append(leiste); }
  const x = document.createElement('div'), ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches; while (leiste.children.length > 2) leiste.firstChild.remove();
  x.className = 'zuruf'; x.setAttribute('role', 'status'); x.innerHTML = `${pbild(p, 'kl')}<b>${p === ich ? 'Du' : nm(p)}</b><span${dauer > 2600 ? ' class="satz"' : ''}>${esc(e)}</span>`; leiste.append(x);
  x.animate([{ opacity: 0, transform: ruhig ? 'none' : 'translateY(-50px)' }, { opacity: 1, transform: 'none', offset: .12 }, { opacity: 1, transform: 'none', offset: .85 }, { opacity: 0, transform: 'none' }], { duration: dauer, easing: 'ease-out' }).finished.finally(() => x.remove());
}
function zeigeReakt(p, e) {
  const art = Ta.emojiArt(e); if (art) { zeigeZuruf(p, e); return akt.abspielen(e); }
  const g = hole(offen), leiste = g && (p === g[(g.b === ich) !== drehung ? 'b' : 'w'] ? $('#unten') : $('#oben')); if (!leiste) return;
  const x = document.createElement('div'), r = leiste.getBoundingClientRect(), b = brettEl().getBoundingClientRect(), hoch = leiste.id === 'unten' ? -1 : 1;
  x.className = 'reaktion'; x.textContent = e; x.setAttribute('role', 'status'); x.setAttribute('aria-label', `${name(p)}: ${e}`);
  x.style.left = `${b.x + b.width / 2}px`; x.style.top = `${r.y + r.height / 2}px`; document.body.append(x);
  const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches, m = 'translate(-50%,-50%) ';
  x.animate([{ transform: m + 'scale(.2)', opacity: 0 }, { transform: `${m}translateY(${ruhig ? 0 : hoch * b.height * .3}px) scale(1.15)`, opacity: 1, offset: .25 }, { transform: `${m}translateY(${ruhig ? 0 : hoch * b.height * .36}px) scale(1)`, opacity: 1, offset: .75 }, { transform: `${m}translateY(${ruhig ? 0 : hoch * b.height * .5}px) scale(.8)`, opacity: 0 }], { duration: 2200, easing: 'ease-out' }).finished.finally(() => x.remove());
}
function reaktMelde() {
  const neu = {}; for (const [p, x] of Object.entries(S.players)) if (x.reakt) neu[p] = x.reakt;
  if (reaktDa) for (const [p, r] of Object.entries(neu)) {
    if (p === ich || reaktDa[p]?.t === r.t || !darfEmoji(p, r.e)) continue;
    const g = S.games[r.g]; if (!g) continue;
    if (g.w !== p && g.b !== p) { if (!ruhe(ich) && offen === r.g) zeigeZuruf(p, r.e); continue; }
    if (ruhe(ich) === 'alle') continue;
    if (offen === r.g) zeigeReakt(p, r.e); else if (dabei(g)) toast(`${name(p)}: ${r.e}`, 'Zur Partie', () => location.hash = 'spiel-' + r.g);
  }
  reaktDa = neu;
}

// ---------- Chat ----------
// Raum '' ist der Gruppenchat, sonst die Partie; dort schreiben und lesen alle mit
const spielerVon = g => [g.w, g.b], raumText = raum => Ch.nachrichten(S.players, raum, raum && S.games[raum] ? spielerVon(S.games[raum]) : null, ich);
const gelesen_ = () => { try { return JSON.parse(merke.get('chat-' + ich)) || {}; } catch { return {}; } };
const ungelesen = raum => { const ab = gelesen_()[raum || 'alle'] || 0; return raumText(raum).filter(x => x.von !== ich && x.ts > ab).length; };
function chatGelesen(raum) {
  if (document.hidden) return; const l = raumText(raum), ts = l.at(-1)?.ts; if (!ts) return;
  const m = gelesen_(), k = raum || 'alle'; if (m[k] >= ts) return; m[k] = ts;
  merke.set('chat-' + ich, JSON.stringify(Object.fromEntries(Object.entries(m).sort(([a, x], [b, y]) => (b === 'alle') - (a === 'alle') || y - x).slice(0, 40))));
}
const uhrzeit = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const tagName = t => { const d = x => new Date(x).toDateString(); return d(t) === d(store.now()) ? 'Heute' : d(t) === d(store.now() - 864e5) ? 'Gestern' : new Date(t).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }); };
function chatListe(raum) {
  let tag = '', wer_ = null;
  return raumText(raum).map(x => {
    const t = tagName(x.ts), neu = t !== tag, kopf_ = neu || wer_ !== x.von, mein = x.von === ich, gross = Ch.nurEmoji(x.t), art = Ta.emojiArt(x.t) && darfEmoji(x.von, x.t), darf = mein || (darfBei(x.von) && (!raum || S.players[x.von].chat[x.id].o)); tag = t; wer_ = x.von;
    return `${neu && !raum ? `<li class="tag">${t}</li>` : ''}<li class="${mein ? 'mein' : ''}${kopf_ ? ' erste' : ''}">${mein ? '' : kopf_ ? `<a href="#spieler-${esc(x.von)}">${pbild(x.von, 'kl')}</a>` : '<i class="platz"></i>'}<div class="blase${gross ? ' gross' : ''}">${kopf_ && !mein ? `<b>${nm(x.von)}${raum && !spielerVon(S.games[raum]).includes(x.von) ? ' <em>schaut zu</em>' : ''}</b>` : ''}${art ? `<button class="spiel_" data-a="abspielen" data-v="${esc(x.t)}" aria-label="${esc(x.t)} abspielen">${esc(x.t)}</button>` : `<span>${esc(x.t)}</span>`}<small>${uhrzeit(x.ts)}${darf ? ` <button data-a="nachricht" data-v="${esc(x.von)}|${esc(x.id)}" aria-label="Nachricht löschen">Löschen</button>` : ''}</small></div></li>`;
  }).join('');
}
const chatFeld = (raum, hinweis) => `<form class="chatf" data-raum="${esc(raum)}"><button type="button" data-a="emojis" data-v="chat" aria-label="Emoji einfügen">😀</button><input name="t" maxlength="${Ch.MAX_ZEICHEN}" autocomplete="off" enterkeyhint="send" placeholder="${hinweis}" aria-label="${hinweis}"><button class="ab" aria-label="Senden"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20.500 21.500 12 3 3.500V10l12 2-12 2z"/></svg></button></form>`;
function vChat() {
  const stumm = merke.get('chatstumm') === 'ja';
  return `<main id="chat" class="chat"><div class="chatkopf"><h1>Chat</h1><button class="b" data-a="chatstumm">${stumm ? 'Hinweise einschalten' : 'Stumm schalten'}</button></div><ul class="verlauf"></ul>${chatFeld('', 'Nachricht an alle')}</main>`;
}
// Liste erneuern, ohne das Schreibfeld anzufassen. Unten bleiben, wenn man schon unten war
let chatStand = '';
function chatBild(raum, gleich) {
  const ul = raum ? $('#pchat .verlauf') : $('#chat .verlauf'); if (!ul) return;
  const roller = raum ? ul : document.scrollingElement, unten = gleich || roller.scrollHeight - roller.scrollTop - roller.clientHeight < 120, h = chatListe(raum) || (raum ? '' : '<li class="leer">Noch keine Nachrichten. Schreib die erste!</li>');
  if (ul._h !== h) { ul._h = h; ul.innerHTML = h; if (unten) roller.scrollTop = roller.scrollHeight; } else if (gleich) roller.scrollTop = roller.scrollHeight;
  chatGelesen(raum);
}
let chatZeit = 0;
// Das Feld behält beim Antippen der Knöpfe den Fokus. Sonst taucht die untere Leiste wieder auf und der Knopf rutscht unter dem Finger weg
document.addEventListener('mousedown', e => { if (e.target.closest?.('.chatf button')) e.preventDefault(); });
document.addEventListener('submit', async e => {
  const f = e.target.closest('.chatf'); if (!f) return; e.preventDefault();
  const t = Ch.sauber(f.t.value), raum = f.dataset.raum; if (!t || !ich) return;
  if (Date.now() - chatZeit < 700) return; chatZeit = Date.now();
  if (raum && !S.games[raum]) return toast('Diese Partie gibt es nicht mehr.');
  f.t.value = ''; f.t.focus(); const id = neueId(), basis = `players/${ich}/chat/`;
  const ok = await tu({ ...Object.fromEntries(Ch.zuViel(S.players[ich]?.chat).map(x => [basis + x, null])), [basis + id]: { t, ts: store.TS, ...(raum ? { g: raum, o: true } : {}) } });
  if (!ok) { if (!f.t.value) f.t.value = t; return; }
  chatBild(raum, true); if (Ta.emojiArt(t) && darfEmoji(ich, t)) akt.abspielen(t);
  if (raum) sag('pchat', spielerVon(S.games[raum]).filter(p => p !== ich), name(ich), t, 'spiel-' + raum); else sag('gruppe', aktive(), `${name(ich)} im Gruppenchat`, t, 'chat');
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && ich && ($('#chat') || $('#pchat'))) { chatGelesen($('#chat') ? '' : offen); kopfNeu(); } });
// Kopf- und Menüleiste bleiben beim Neuzeichnen stehen, nur geänderte Stellen werden angepasst. Safari auf dem iPhone flackert sonst
function angleichen(alt, neu) {
  if (alt.isEqualNode(neu)) return;
  if (alt.nodeType !== 1 || alt.nodeName !== neu.nodeName) return void alt.replaceWith(neu);
  for (const { name } of [...alt.attributes]) if (!neu.hasAttribute(name)) alt.removeAttribute(name);
  for (const { name, value } of neu.attributes) if (alt.getAttribute(name) !== value) alt.setAttribute(name, value);
  kinderAngleichen(alt, neu);
}
function kinderAngleichen(alt, neu) {
  const a = [...alt.childNodes], n = [...neu.childNodes];
  n.forEach((x, i) => a[i] ? angleichen(a[i], x) : alt.append(x)); a.slice(n.length).forEach(x => x.remove());
}
const kopfTab = () => /^spiel(er)?-/.test(ansicht) ? '' : { elo: 'rangliste', turnier: 'rangliste', auszug: 'laden', zauberschach: 'laden', aufgaben: 'spielen' }[ansicht] || (ansicht.startsWith('lernen') ? 'spielen' : ansicht);
const kopfNeu = () => { const k = $('#kopf'), t = document.createElement('template'); if (k) { t.innerHTML = kopf(kopfTab()); kinderAngleichen(k, t.content); } };
function seite(html) {
  if (!$('#kopf')) app.innerHTML = '<div id="kopf"></div>';
  const k = $('#kopf'), t = document.createElement('template'); t.innerHTML = html;
  // Beim Tausch nie kürzer werden: Sonst schiebt das iPhone die Seite und seine Leisten kurz hin und her
  kopfNeu(); app.style.minHeight = app.offsetHeight + 'px'; while (k.nextSibling) k.nextSibling.remove(); k.after(t.content); requestAnimationFrame(() => { app.style.minHeight = ''; });
}
// Neue Nachrichten ansagen: im offenen Raum gar nicht, sonst kurz unten
let chatDa = null;
function chatMelde() {
  const l = Object.entries(S.players).flatMap(([von, s]) => Object.entries(s.chat || {}).map(([id, x]) => ({ id, von, g: x.g || '', o: x.o, ts: x.ts, t: Ch.sauber(x.t) }))), neu = chatDa && l.filter(x => !chatDa.has(x.von + x.id) && x.von !== ich && x.t && (!x.g || (S.games[x.g] && (dabei(S.games[x.g]) || offen === x.g) && Ch.sichtbar(x, x.von, spielerVon(S.games[x.g]), ich)))).sort((a, b) => a.ts - b.ts).at(-1);
  chatDa = new Set(l.map(x => x.von + x.id)); if (!neu) return;
  const kurz = neu.t.length > 60 ? neu.t.slice(0, 58) + ' …' : neu.t, offenDa = neu.g ? offen === neu.g : ansicht === 'chat', art = Ta.emojiArt(neu.t) && darfEmoji(neu.von, neu.t);
  // Wer am Brett Reaktionen abgestellt hat, wird auch vom Chat nicht gestört; lesen kann er ihn trotzdem
  if (neu.g && dabei(S.games[neu.g]) && (ruhe(ich) === 'alle' || (ruhe(ich) && !spielerVon(S.games[neu.g]).includes(neu.von)))) return;
  if (offenDa) { if (art && !document.hidden) akt.abspielen(neu.t); if (neu.g) zeigeZuruf(neu.von, kurz, 4500); return; }
  if (!neu.g && merke.get('chatstumm') === 'ja') return;
  toast(`${name(neu.von)}: ${kurz}`, neu.g ? 'Zur Partie' : 'Zum Chat', () => location.hash = neu.g ? 'spiel-' + neu.g : 'chat');
}

// ---------- Einführung: einmal pro Person, jederzeit wiederholbar ----------
const TOURFEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
function tour() {
  const f = folge(), pl = platz(ich), dran = meine().filter(([, g]) => g.turn === ich).length, ruf = anMich()[0]?.[1].from, vor = pl > 1 ? f[pl - 2] : null;
  const l = schritte({ name: name(ich), stunde: new Date().getHours(), platz: pl, siege: W.stats[ich]?.s || 0, leute: aktive().length - 1, koenig: f[0] && f[0] !== ich ? name(f[0]) : null, vor: vor && name(vor), ruf: ruf && name(ruf), dran, admin: S.admin === ich });
  const oben = p => f[p - 1] ? nm(f[p - 1]) : ['Alex', 'Jule', 'Kim'][p - 1];
  const bild = { gruss: () => `<div class="tbild gross">${figur('w', 'n')}${figur('b', 'n')}</div>`, los: () => `<div class="tbild gross">${figur('w', 'p')}${krone}</div>`,
    zug: () => '<div id="tbrett"></div><p id="terg" role="status"></p>',
    fordern: () => `<div class="tbild">${miniBrett('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3')}<div class="terg"><b>Du</b><strong>1 : 0</strong><b>${esc(name(ruf || f.find(p => p !== ich) || aktive().find(p => p !== ich)).replace('Unbekannt', 'Kim'))}</b></div></div>`,
    thron: () => `<ol class="ttreppe"><li>${krone}<b>${oben(1)}</b></li><li><span>2</span><b>${oben(2)}</b></li><li><span>3</span><b>${oben(3)}</b></li></ol>`, mehr: () => '' };
  const zeige = i => {
    const x = l[i], ende = i === l.length - 1;
    zeigeDlg(`<div class="tour">${bild[x.art]()}<h2>${esc(x.titel)}</h2>${x.text ? `<p>${esc(x.text)}</p>` : ''}${x.zusatz ? `<p>${esc(x.zusatz)}</p>` : ''}${x.liste ? `<ul>${x.liste.map(([fig, t, u]) => `<li>${figur('w', fig)}<div><b>${t}</b><small>${u}</small></div></li>`).join('')}</ul>` : ''}
      ${ende ? `<button type="button" class="b voll breit" id="tlos">${esc(x.knopf)}</button>` : ''}
      <div class="tpunkte" role="img" aria-label="Schritt ${i + 1} von ${l.length}">${l.map((_, k) => `<i${k === i ? ' class="da"' : ''}></i>`).join('')}</div>
      <div class="reihe"><button type="button" class="b" id="tzur">${i ? 'Zurück' : 'Überspringen'}</button><button type="button" class="b${ende ? '' : ' voll'}" id="tvor">${ende ? 'Erst mal umsehen' : 'Weiter'}</button></div></div>`);
    dlg.scrollTop = 0; $('#tvor').focus({ preventScroll: true });
    $('#tzur').onclick = () => i ? zeige(i - 1) : dlg.close(); $('#tvor').onclick = () => ende ? dlg.close() : zeige(i + 1);
    if (ende) $('#tlos').onclick = () => { dlg.close(); if (x.a === 'spielen') location.hash = 'spielen'; else akt[x.a](x.v === 'vor' ? vor : ''); };
    if (x.art === 'zug') tourBrett();
  };
  dlg.addEventListener('close', () => { if (ich && !S.players[ich]?.tour) store.update({ [`players/${ich}/tour`]: 1 }).catch(() => {}); }, { once: true });
  zeige(0);
}
function tourBrett() {
  const erg = $('#terg'), stelle = brett($('#tbrett'), ([z]) => {
    const c = new Chess(TOURFEN); c.move(z); ton(330);
    const matt = c.isCheckmate(); stelle({ fen: c.fen(), letzter: [z.from, z.to], schach: c.isCheck() ? 'bk' : null, matt, zuege: [], still: true });
    if (matt) { ton(523, 659, 784); erg.className = 'gut'; erg.textContent = 'Schachmatt! Genau so geht’s.'; }
    else { erg.className = ''; erg.textContent = 'Der Zug geht, ist aber noch kein Matt. Die Dame kann den Bauern vor dem König schlagen.'; setTimeout(() => { if (erg.isConnected) anfang(); }, 1300); }
  }), anfang = () => stelle({ fen: TOURFEN, letzter: null, still: true, zuege: new Chess(TOURFEN).moves({ verbose: true }) });
  anfang();
}

// ---------- Feiern: ein Fenster nach dem anderen, nie über einem offenen Dialog oder mitten in einer Partie mit Uhr ----------
const feiern = []; let feierUhr = 0;
function feiere(zeig, warte = 0) { feiern.push(zeig); clearTimeout(feierUhr); feierUhr = setTimeout(feierWeiter, warte); }
function feierWeiter() {
  clearTimeout(feierUhr); if (!ich) return void (feiern.length = 0); if (!feiern.length) return;
  const g = offen && hole(offen); if (dlg.open || drei?.setz.laeuft() || $('.tisch .mattband') || $('.chatf input')?.value || (g?.status === 'live' && dabei(g))) return void (feierUhr = setTimeout(feierWeiter, 700));
  feiern.shift()(); dlg.addEventListener('close', () => { feierUhr = setTimeout(feierWeiter, 350); }, { once: true });
}
// ---------- Tägliche Belohnung ----------
const stempelKarte = (nr, frisch) => `<ol class="stempel" aria-label="${nr} von ${Ta.LOHN.login.length} Stempeln">${Ta.LOHN.login.map((n, i) => `<li class="${i < nr ? 'da' : ''}${i === nr - 1 && frisch ? ' frisch' : ''}${i === Ta.LOHN.login.length - 1 ? ' ziel' : ''}"><b>${i < nr ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>' : n}</b><small>${i < nr ? `+${n}` : 'Taler'}</small></li>`).join('')}</ol>`;
let loginLaeuft = false;
async function tagesLohn() {
  const jetzt = store.now(), tag = Ta.tagVon(jetzt), da = () => Ta.loginTage(S.players[ich]?.taler).find(x => x.tag === tag);
  if (!ich || !S.players[ich] || gebannt() || loginLaeuft || da()) return;
  loginLaeuft = true; const ok = await store.update({ [`players/${ich}/taler/login/${tag}`]: jetzt }).then(() => true, () => false); loginLaeuft = false;
  if (!ok || !ich) return;
  feiere(() => {
    const x = da(); if (!x) return; const l = Ta.LOHN.login, d = aufgabenJetzt();
    ton(784, 988, x.nr === l.length ? 1568 : 1175);
    zeigeDlg(`<div class="stempelf"><h2>${x.nr === l.length ? 'Karte voll!' : 'Schön, dass du da bist!'}</h2><p class="plus">${taler(`+${x.n}`)}</p>${stempelKarte(x.nr, true)}<p>${x.nr === l.length ? 'Morgen beginnt eine neue Karte.' : `Beim nächsten Mal gibt es ${l[x.nr]} Taler.`} <span class="klein">Ein Stempel pro Tag. Lässt du einen Tag aus, geht es einfach hier weiter.</span></p><div class="reihe">${d.laeuft && !d.tag.fertig ? '<button type="button" class="b" data-a="zu">Weiter</button><a class="b voll" href="#aufgaben">Aufgabe des Tages</a>' : '<button type="button" class="b voll" data-a="zu">Weiter</button>'}</div></div>`);
  }, 1300);
}
// ---------- Neuigkeiten: zeigt jedem, was seit seinem letzten Besuch dazugekommen ist ----------
// Schreibt Taler und Titel vom Verwalter; wer den Titel schon hat, bekommt ihn nicht doppelt
const vergabe = (an_, n, w, grund, marke = '') => Object.assign({}, ...an_.map(q => { const id = marke || neueId() + Math.random().toString(36).slice(2, 5); return { ...(n > 0 ? { [`players/${S.admin}/taler/geschenk/${id}`]: { an: q, n: Math.min(n, Ta.GESCHENK_MAX), grund, ts: store.TS, von: ich } } : {}), ...(w && !verliehen(q).includes(w) ? { [`players/${S.admin}/taler/verleih/${id}`]: { an: q, ware: w, grund, ts: store.TS, von: ich } } : {}) }; }));
const zeigNeues = (l, titel_) => {
  zeigeDlg(`<div class="neues"><h2>${titel_}</h2>${l.map(x => `<section><h3>${x.titel}</h3><ul>${x.punkte.map(p => `<li>${p}</li>`).join('')}</ul></section>`).join('')}<button type="button" class="b voll breit" data-a="zu">Alles klar</button></div>`);
  dlg.scrollTop = 0; dlg.querySelector('h2').setAttribute('tabindex', '-1'); dlg.querySelector('h2').focus({ preventScroll: true });
};
function neuigkeiten() {
  const s = S.players[ich]; if (!s) return;
  // Wer noch keinen Stand hat: aus dem ableiten, was auf diesem Handy schon gezeigt wurde
  const ab = s.neu ?? (merke.get('taler-' + ich) != null ? 13 : merke.get('erfolge-' + ich) != null ? 11 : s.tour ? 9 : 0), l = Ne.neuSeit(ab, s.seit || 0, leitung());
  const gelesen = () => { if (ich && !((S.players[ich]?.neu ?? 0) >= Ne.VERSION)) store.update({ [`players/${ich}/neu`]: Ne.VERSION }).catch(() => {}); };
  if (!l.length) return gelesen();
  if (s.neu == null) store.update({ [`players/${ich}/neu`]: ab }).catch(() => {}); // Stand festhalten, falls das Fenster ungelesen bleibt
  feiere(() => { zeigNeues(l, l.length === 1 ? 'Neu für dich' : `${l.length} Neuerungen seit deinem letzten Besuch`); dlg.addEventListener('close', gelesen, { once: true }); }, 900); // erst nach dem Schließen gilt es als gelesen
}
// Bleibt die App lange offen, meldet sie sich, sobald es eine neue Version gibt
let neuGeprueft = Date.now(), neuGezeigt = false;
async function neueVersion() {
  if (document.hidden || $('#neuda') || Date.now() - neuGeprueft < 6e4) return; neuGeprueft = Date.now();
  const v = +(await fetch('sw.js?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : '').catch(() => '')).match(/schach-v(\d+)/)?.[1];
  if (!(v > Ne.VERSION) || $('#neuda')) return;
  const b = document.createElement('button'); b.id = 'neuda'; b.type = 'button'; b.textContent = 'Es gibt eine neue Version. Jetzt laden'; b.onclick = () => holeVersion(b); document.body.append(b);
}
// Die neue Version zuerst vollständig aufs Gerät laden, dann neu starten
async function holeVersion(b) {
  b.disabled = true; b.textContent = 'Wird geladen …';
  const sw = navigator.serviceWorker, r = await sw?.getRegistration().catch(() => null), neu = async () => { const k = (await caches.keys()).filter(x => /^schach-v\d+$/.test(x)).map(x => +x.slice(8)); return Math.max(0, ...k) > Ne.VERSION && !r.installing; };
  if (r) { r.update().catch(() => {}); for (let i = 0; i < 60 && !await neu(); i++) await new Promise(f => setTimeout(f, 250)); }
  location.reload();
}
// Wurde beim Öffnen gerade eine neue Version geholt: gleich neu laden, solange noch niemand etwas tut, sonst nur anbieten
const geoeffnet = Date.now(); let angefasst = false; for (const a of ['pointerdown', 'keydown']) addEventListener(a, () => { angefasst = true; }, { once: true, capture: true });
async function versionDa() {
  const v = Math.max(0, ...(await caches.keys()).map(x => +x.match(/^schach-v(\d+)$/)?.[1] || 0)); if (!(v > Ne.VERSION)) return;
  if (!angefasst && Date.now() - geoeffnet < 2e4) return location.reload();
  neuGeprueft = 0; neueVersion();
}
document.addEventListener('visibilitychange', neueVersion); setInterval(neueVersion, 18e5);
const STUFE = { 1: 'Bronze', 2: 'Silber', 3: 'Gold' };
const verdeckt = geheim => geheim && S.admin !== ich; // der Verwalter kennt auch die geheimen Erfolge
const medaille = (k, zu) => { const [, , st, f, geheim] = Eh.ERFOLGE[k]; return `<span class="medaille s${st}${zu ? ' fehlt' : ''}">${zu && verdeckt(geheim) ? '<b>?</b>' : figur('w', f)}</span>`; };
const meinStand = (p = ich) => standC[p] ??= Eh.erfolgsstand(p, W, S.players[p]?.bot, L, store.now(), (titel()[p] || []).map(t => t.art), Ta.goldZahl(S.players[p]?.taler, gaben().waren[p]));
function konfetti(stufe) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const huelle = dlg.querySelector('.konfetti'), farben = [['#c98352', '#f0c9a8', '#fff'], ['#c9d3dc', '#7fa6c9', '#fff'], ['#f2c14e', '#ff7a45', '#fff3c4', '#6fd3a5']][stufe - 1]; if (!huelle) return;
  for (let i = 0; i < 26 + stufe * 18; i++) {
    const x = document.createElement('i'), w = Math.random() * Math.PI * 2, d = 90 + Math.random() * 190, s = 6 + Math.random() * 7; huelle.append(x);
    Object.assign(x.style, { background: farben[i % farben.length], width: `${s}px`, height: `${s * (i % 3 ? .5 : 1)}px`, borderRadius: i % 4 ? '1px' : '50%' });
    x.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(${Math.cos(w) * d}px,${Math.sin(w) * d * .8 - 60}px) rotate(${Math.random() * 500}deg)`, opacity: 1, offset: .45, easing: 'ease-in' }, { transform: `translate(${Math.cos(w) * d * 1.15}px,${Math.sin(w) * d * .8 + 260}px) rotate(${Math.random() * 1100}deg)`, opacity: 0 }], { duration: 1700 + Math.random() * 900, delay: 420, easing: 'cubic-bezier(.1,.7,.4,1)', fill: 'both' });
  }
}
function zeigeErfolge(neu) {
  const max = Math.max(...neu.map(k => Eh.ERFOLGE[k][2])), viele = neu.length > 3, st = meinStand().hat.size, alle = Object.keys(Eh.ERFOLGE).length;
  const eins = (k, rest) => {
    const [n, wie, stufe] = Eh.ERFOLGE[k]; ton(...[[523, 659, 784], [523, 659, 784, 1047], [392, 523, 659, 784, 1047, 1319]][stufe - 1]); navigator.vibrate?.(stufe === 3 ? [60, 50, 60, 50, 180] : [50, 40, 90]);
    zeigeDlg(`<div class="erfolg s${stufe}"><div class="buehne"><div class="strahlen"></div>${medaille(k)}<div class="konfetti"></div></div><p class="stufe">Erfolg in ${STUFE[stufe]}</p><h2>${n}</h2><p>${wie}</p><p class="klein">${st} von ${alle} Erfolgen</p>
      <div class="reihe"><button type="button" class="b" id="eteil">Teilen</button><button type="button" class="b voll" data-a="zu">${rest ? `Weiter (noch ${rest})` : 'Super!'}</button></div></div>`);
    $('#eteil').onclick = () => { teile(`Ich habe im Dienstgruppenschach den Erfolg „${n}“ geholt: ${wie}.`); }; konfetti(stufe);
  };
  if (!viele) return neu.forEach((k, i) => feiere(() => eins(k, neu.length - 1 - i), i ? 0 : 1600));
  feiere(() => {
    ton(392, 523, 659, 784, 1047); navigator.vibrate?.([50, 40, 90]);
    zeigeDlg(`<div class="erfolg s${max}"><div class="buehne klein2"><div class="strahlen"></div>${medaille(neu.find(k => Eh.ERFOLGE[k][2] === max))}<div class="konfetti"></div></div><h2>${neu.length} neue Erfolge!</h2><ul>${neu.map(k => `<li>${medaille(k)}<div><b>${Eh.ERFOLGE[k][0]}</b><small>${Eh.ERFOLGE[k][1]}</small></div></li>`).join('')}</ul><button type="button" class="b voll breit" data-a="zu">Super!</button></div>`);
    konfetti(max); dlg.scrollTop = 0;
  }, 1600);
}

// ---------- Taler: Begrüßung, kassierte Kopfgelder und Wetten ----------
function talerMelde() {
  const c = konto(), fertig = [...Ta.geschenke(S.players, S.admin).filter(x => x.an === ich).map(x => ['g' + x.id, () => beschenkt(x)]), ...Ta.verliehen(S.players, S.admin).filter(x => x.an === ich).map(x => ['v' + x.id, () => beschenkt({ ...x, verl: true })]), ...gaben().l.filter(x => x.an === ich).map(x => ['b' + x.id, () => beschenkt(x)]), ...Ta.kopfgelder(S.players, W, store.now()).filter(k => k.wer === ich).map(k => ['k' + k.id, () => kassiert(k)]), ...Ta.wetten(S.players, S.games).filter(x => x.von === ich && x.stand !== 'offen').map(x => ['w' + x.id, () => toast(x.stand === 'gewonnen' ? `Wette gewonnen: +${x.aus - x.n} Taler!` : x.stand === 'verloren' ? `Wette auf ${name(x.auf)} verloren.` : 'Wette aufgelöst, Einsatz zurück.', 'Ansehen', () => location.hash = 'laden')])];
  const pakete = Ta.trost(ich, W), letztes = pakete.at(-1);
  for (const x of pakete) fertig.push(['t' + x.id, x === letztes && store.now() - x.ts < 1728e5 ? () => paeckchen(x) : null]); // Ältere zählen still mit
  for (const [w, n] of Object.entries(Ta.TROST)) if ((W.stats[ich]?.n || 0) >= n) fertig.push(['u' + w, () => trostpreis(w, n)]);
  if (Ta.goldZahl(S.players[ich]?.taler, gaben().waren[ich]) === 16) fertig.push(['dia', diaFenster]);
  for (const x of c.posten) if (x.art === 'aufgabe') fertig.push(['q' + x.k, x]);
  const kenne = merke.get('taler-' + ich), alt = (kenne || '').split(',');
  if (kenne == null || fertig.some(([k]) => !alt.includes(k))) merke.set('taler-' + ich, ['da', ...fertig.map(([k]) => k)].join());
  // Eine Partie kann mehrere Aufgaben auf einmal schaffen: ein gemeinsamer Hinweis
  const auf = fertig.filter(([k]) => k[0] === 'q' && !alt.includes(k)).map(([, x]) => x);
  if (kenne != null && auf.length) setTimeout(() => ich && toast(`${auf.length > 1 ? `${auf.length} Aufgaben` : 'Aufgabe'} geschafft: ${auf.map(x => x.was).join(', ')}. +${auf.reduce((n, x) => n + x.n, 0)} Taler`, 'Ansehen', () => location.hash = 'aufgaben'), 1800);
  if (kenne != null) return fertig.filter(([k]) => k[0] !== 'q' && !alt.includes(k)).forEach(([k, f]) => !f ? 0 : k[0] !== 'w' ? feiere(f, 1600) : setTimeout(() => ich && f(), 1800));
  if (c.stand >= 20) feiere(() => { ton(784, 988, 1319); geldFenster(`<h2>Du hast ${c.stand} Taler!</h2><p>Neu: Für Partien, Siege, Erfolge und den Thron gibt es Taler. Alles Bisherige zählt schon mit.</p><p>Im Laden warten Profilbilder, Rahmen und goldene Figuren. Und auf jeden kannst du ein Kopfgeld aussetzen.</p>`, 'Zum Laden', 'laden'); }, 1600);
}
dlg.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) dlg.close(); }); // auch wenn man schon auf der Seite ist
const geldFenster = (html, t, hash, bild) => { zeigeDlg(`<div class="erfolg s3 geldf"><div class="buehne"><div class="strahlen"></div>${bild || muenze}<div class="konfetti"></div></div>${html}<div class="reihe">${hash ? `<button type="button" class="b" data-a="zu">Später</button><a class="b voll" href="#${hash}">${t}</a>` : `<button type="button" class="b voll" data-a="zu">${t}</button>`}</div></div>`); konfetti(3); };
const beschenkt = x => {
  ton(784, 988, 1319, 1568); navigator.vibrate?.([60, 50, 180]); const grund = x.grund ? `<p><b>${esc(x.grund)}</b></p>` : '', [r, k] = x.ware ? wareTeil(x.ware) : [];
  if (!x.ware) return geldFenster(`<h2>${x.n} Taler für dich!</h2><p>${x.von === ich ? 'Du beschenkst dich selbst' : `${nm(x.von)} schenkt dir ${taler(x.n)}`}</p>${grund}`, 'Danke!');
  if (r === 'orden') return geldFenster(`<h2>${nm(x.von)} verleiht dir einen Orden!</h2><p>${Ta.ORDEN[k][0]}. Er hängt jetzt an deinem Profil.</p>${grund}`, 'Danke!', '', orden(k));
  geldFenster(x.verl ? `<h2>${wareName(x.ware)}</h2><p>${x.von === ich ? 'Du hast ihn dir verliehen.' : `${nm(x.von)} verleiht dir diesen Titel.`} Kaufen kann ihn niemand.</p>${grund}` : `<h2>Geschenk von ${nm(x.von)}!</h2><p>${wareName(x.ware)} gehört jetzt dir.</p>${grund}`, 'Danke!', '', probeBild(r, k));
  dlg.querySelector('.reihe').insertAdjacentHTML('afterbegin', '<button type="button" class="b" id="gleich">Gleich anlegen</button>');
  $('#gleich').onclick = () => { dlg.close(); if (r === 'design') return akt.design(k); tu({ [`players/${ich}/taler/${r === 'gold' ? `an/gold/${k}` : `an/${r}`}`]: r === 'gold' ? true : k }, 'Angelegt.'); };
};
// Aufmunterung, die zur Partie passt
function zuspruch(x) {
  const g = S.games[x.id], v = W.vor[x.id], f = farbe(g, ich), mehr_ = v ? v[f === 'w' ? 'b' : 'w'] - v[f] : 0, b = bilanz(x.gegen), wer_ = nm(x.gegen);
  if (x.pech >= 3) return `${x.pech} Niederlagen am Stück, das nervt. Deshalb ist dein Päckchen heute doppelt so voll. Mit dem nächsten Sieg gibt es den Erfolg „Aufgestanden“.`;
  if (mehr_ >= 100) return `${wer_} hat ${mehr_} Elo mehr als du. Sich da ranzutrauen, zählt auch.`;
  if (g.kind === 'online' && g.n >= 80) return `${Math.ceil(g.n / 2)} Züge durchgehalten. Leicht hast du es ${wer_} nicht gemacht.`;
  if (b.s) return `Du hast ${wer_} schon ${b.s === 1 ? 'einmal' : `${b.s}-mal`} geschlagen. Das klappt auch wieder.`;
  return ['Kopf hoch. Aus verlorenen Partien lernt man am meisten.', 'Diesmal nicht. Die nächste Partie fängt wieder bei null an.', 'Auch die Besten verlieren. Wichtig ist, dass du wieder antrittst.', `${wer_} rechnet bestimmt nicht mit einer schnellen Revanche.`][W.stats[ich].n % 4];
}
function paeckchen(x) {
  zeigeDlg(`<div class="paket"><h2>Ein Trostpäckchen für dich</h2><p>${zuspruch(x)}</p><button type="button" class="paeckchen" id="auf" aria-label="Päckchen öffnen"><svg viewBox="0 0 120 120" aria-hidden="true"><path d="M18 52h84v54H18z" fill="#2f7ed8"/><path d="M12 36h96v20H12z" fill="#4b97ec"/><path d="M52 36h16v70H52z" fill="#ffd75e"/><path d="M60 36C44 34 30 26 34 17s22 0 26 19c4-19 22-28 26-19s-10 17-26 19z" fill="none" stroke="#ffd75e" stroke-width="7" stroke-linejoin="round"/></svg></button><p class="klein">Antippen zum Auspacken</p></div>`);
  $('#auf').onclick = () => {
    ton(523, 659, 784, 1047); navigator.vibrate?.([40, 40, 90]);
    geldFenster(`<h2>${x.n} Taler zum Trost!</h2><p>Schon auf deinem Konto${x.pech >= 3 ? ', heute doppelt' : ''}.</p>`, 'Danke!');
    dlg.querySelector('.reihe').insertAdjacentHTML('afterbegin', `<button type="button" class="b" data-a="fordern" data-v="${esc(x.gegen)}">Revanche</button>`);
  };
}
const trostpreis = (w, n) => { ton(523, 659, 784, 1047); geldFenster(`<h2>Trostpreis!</h2><p>${n} Niederlagen, und du spielst immer noch mit. Dafür gehört dir jetzt: <b>${wareName(w)}</b>. Kaufen kann das niemand.</p>`, 'Zum Laden', 'laden', probeBild(...wareTeil(w))); };
const kassiert = k => { ton(784, 988, 1319, 1568); navigator.vibrate?.([60, 50, 180]); geldFenster(`<h2>Kopfgeld kassiert!</h2><p>Du hast ${nm(k.auf)} geschlagen und bekommst ${taler(`+${k.n}`)}</p>`, 'Super!'); };

// ---------- Thronwechsel feiern, auch wenn die App dabei geschlossen war ----------
function thronMelde() {
  const t = L.thron.at(-1); if (t && (!S.players[t.p] || S.players[t.p].off)) return;
  const jetzt = t ? t.p + '|' + t.von : 'leer', kenne = merke.get('thron-' + ich); if (kenne === jetzt) return;
  merke.set('thron-' + ich, jetzt); if (kenne == null || !t) return; // beim ersten Mal still merken
  if (kenne.split('|')[0] === t.p) return; // nur der Zeitpunkt hat sich verschoben
  const opfer = t.vorher && S.players[t.vorher] ? name(t.vorher) : '';
  if (t.id && opfer && store.now() - t.von < 6e4 && (t.p === ich || (t.vorher === ich && !online(t.p)))) sag('thron', aktive(), 'Thronwechsel', `${name(t.p)} hat ${opfer} vom Thron gestoßen!`, 'rangliste', 'thron');
  if (t.p === ich) {
    return void feiere(() => {
      ton(392, 523, 659, 784);
      zeigeDlg(`<div class="gekroent"><div>${krone}${figur('w', 'k')}</div><h2>Der Thron gehört dir!</h2><p>${!opfer ? '' : t.id ? `Du hast ${esc(opfer)} gestürzt. ` : `${esc(opfer)} hat zu lange pausiert. `}Jetzt wollen dich alle schlagen.</p><a class="b voll breit" href="#rangliste">Zum Thron</a></div>`);
    }, 2600);
  }
  setTimeout(() => { if (!ich) return; ton(392, 523, 659); toast(t.vorher === ich ? t.id ? `${name(t.p)} hat dich vom Thron gestoßen!` : `Du hast zu lange pausiert. ${name(t.p)} sitzt jetzt auf dem Thron.` : t.id && opfer ? `${name(t.p)} hat ${opfer} vom Thron gestoßen!` : `${name(t.p)} sitzt jetzt auf dem Thron.`, t.vorher === ich ? 'Zurückholen' : 'Ansehen', () => t.vorher === ich ? akt.fordern(t.p) : location.hash = 'rangliste'); }, 2600);
}

// ---------- Analyse: rechnet auf dem eigenen Gerät ----------
const analysen = new Map(), aKey = g => (g.fen || '') + '|' + g.moves; let denker, denkId = 0;
function analyseStart(id) {
  const g = hole(id), P = partie(g), zuege = g.moves.split(' '), n = zuege.length, a = { werte: [], beste: [], n, fertig: null };
  for (const [k, x] of analysen) if (!x.fertig) analysen.delete(k);
  analysen.set(aKey(g), a); const auftrag = ++denkId;
  const nimm = x => {
    if (auftrag !== denkId) return; a.werte[x.i] = x.wert; a.beste[x.i] = x.best;
    if (x.i === n) {
      a.fertig = auswerten(a.werte, a.beste, zuege, g.res); denker?.terminate?.(); denker = null;
      for (const f of a.fertig.fehler) { f.san = deutsch(P.zuege[f.zug].san); const c = new Chess(P.fens[f.zug]); f.sanBesser = deutsch(c.move({ from: f.besser.slice(0, 2), to: f.besser.slice(2, 4), promotion: f.besser[4] }).san); const l = x.linien?.[f.zug]; f.linie = { schlecht: [f.gespielt, ...(l?.schlecht || [])], gut: l?.gut || [f.besser] }; try { f.warum = erklaere(P.fens[f.zug], f, l?.schlecht, l?.gut); } catch (e) { console.warn(e); } }
      if (offen === id && a.fertig.entscheidend) ply = a.fertig.entscheidend.zug;
    }
    if (offen === id) x.i === n ? spielBild() : analyseBild(g);
  };
  const selbst = async () => { const { analysiere } = await import('./engine.js'); for (const x of analysiere(zuege, 120, g.fen || undefined)) { if (auftrag !== denkId) return; nimm(x); await new Promise(r => setTimeout(r)); } };
  denker?.terminate?.();
  try { denker = new Worker(new URL('bot.js', import.meta.url), { type: 'module' }); denker.onmessage = e => nimm(e.data); denker.onerror = () => { denker = null; selbst(); }; denker.postMessage({ id: auftrag, moves: zuege, fen: g.fen || undefined, analyse: true }); } catch { selbst(); }
  spielBild();
}
// Zugfolge zu einem Fehler auf dem Brett vorspielen: film = { id, zug, art, fens, zuege, j }
let film = null, filmUhr = null;
const filmAus = () => { clearTimeout(filmUhr); film = null; };
function filmStart(art) {
  const g = hole(offen), P = partie(g), y = analysen.get(aKey(g))?.fertig?.fehler.find(x => x.zug === ply); if (!y?.linie) return;
  const c = new Chess(P.fens[y.zug]), fens = [c.fen()], zuege = [];
  for (const z of y.linie[art].slice(0, 5)) { try { zuege.push(c.move({ from: z.slice(0, 2), to: z.slice(2, 4), promotion: z[4] })); fens.push(c.fen()); } catch { break; } }
  filmAus(); film = { id: offen, zug: y.zug, art, fens, zuege, j: 0 }; const takt = () => { if (!film || film.id !== offen || !$('#spiel') || film.j >= film.zuege.length) return; film.j++; spielBild(); filmUhr = setTimeout(takt, 1900); };
  spielBild(); filmUhr = setTimeout(takt, 700);
}
const zugNr = i => `${(i >> 1) + 1}${i % 2 ? '…' : '.'}`;
const filmTeil = y => {
  if (!y.linie) return ''; const f = film?.zug === y.zug && film.id === offen ? film : null, m = f?.j ? f.zuege[f.j - 1] : null;
  return `<div class="reihe links">${['schlecht', 'gut'].map(a => `<button class="b" data-a="film" data-v="${a}" aria-pressed="${f?.art === a}">▶&#xFE0E; ${a === 'gut' ? 'Besser' : 'Gespielt'}</button>`).join('')}${f ? '<button class="b" data-a="filmaus">Zurück</button>' : ''}</div>
    ${f ? `<p class="filmtext" aria-live="polite">${f.art === 'gut' ? 'Mit dem besseren Zug' : 'So ging es schief'}: <b>${m ? `${m.color === 'w' ? 'Weiß' : 'Schwarz'}: ${esc(inWort(m))}${m.san.includes('#') ? ', matt' : m.san.includes('+') ? ', Schach' : ''}` : 'Ausgangsstellung'}</b></p>` : '<p class="klein">Tippe auf ▶&#xFE0E;, dann zeigt das Brett, wie es weitergehen kann.</p>'}`;
};
function analyseBild(g) {
  const el = $('#analyse'), a = g.status === 'done' && analysen.get(aKey(g)); if (!el) return; $('#spiel').classList.toggle('pruefen', !!a);
  if (!a) return void (el.innerHTML = '');
  if (!a.fertig) return void (el.innerHTML = `<p>Der Bot prüft jeden Zug …</p><progress max="${a.n + 1}" value="${a.werte.length}"></progress>`);
  const { fehler, entscheidend: x, kurve: k } = a.fertig, i = ply ?? a.n, wer_ = f => nm(g[f]), zahl = (f, art) => fehler.filter(y => y.f === f && y.art === art).length;
  const jetzt = fehler.find(y => y.zug === i), pkt = k.map((v, j) => `${(j / a.n * 300).toFixed(1)},${(60 - v * 60).toFixed(1)}`).join(' ');
  const karte = (y, titel) => `<div class="fehlerkarte"><b>${titel}</b><p>${wer_(y.f)} spielte <span class="schlecht">${zugNr(y.zug)} ${esc(y.san)}</span>. Besser war <span class="gut">${esc(y.sanBesser)}</span>.</p><p class="klein">Vorher: ${inWorten(y.vorher)}. Danach: ${inWorten(y.nachher)}.</p>${filmTeil(y)}${y.warum ? `<h3>Warum war das schlecht?</h3><p>${esc(y.warum.schlecht)}</p><h3>Warum ist ${esc(y.sanBesser)} besser?</h3><p>${esc(y.warum.gut)}</p>${y.warum.merke ? `<p class="merke"><b>Merke:</b> ${esc(y.warum.merke)}</p>` : ''}` : ''}</div>`;
  const war = el.querySelector('.chips')?.scrollLeft || 0;
  el.innerHTML = `${fehler.length ? `<div class="chips">${fehler.map(y => `<button data-a="ply" data-v="${y.zug}" aria-pressed="${y.zug === i}" title="${y.art}">${zugNr(y.zug)} ${esc(y.san)}${y.zeichen}</button>`).join('')}</div>` : ''}
    <div class="hinweis" aria-live="polite">${jetzt ? karte(jetzt, jetzt === x ? 'Der entscheidende Fehler' : jetzt.art === 'Ungenau' ? 'Ungenauer Zug' : jetzt.art) : x ? `<button class="b breit" data-a="ply" data-v="${x.zug}">Entscheidenden Fehler zeigen</button>` : `<p>${g.res === '1/2-1/2' ? 'Ausgeglichene Partie, niemand hat grob gepatzt.' : 'Kein grober Fehler. Die Partie ist langsam gekippt.'}</p>`}</div>
    <svg class="lage" viewBox="0 0 300 60" preserveAspectRatio="none" role="img" aria-label="Verlauf der Gewinnaussichten, oben Weiß im Vorteil"><rect width="300" height="60" class="s"/><polygon class="w" points="0,60 ${pkt} 300,60"/><line x1="0" x2="300" y1="30" y2="30"/><line class="hier" x1="${i / a.n * 300}" x2="${i / a.n * 300}" y1="0" y2="60"/></svg>
    <p class="klein">${['w', 'b'].map(f => `${wer_(f)}: ${zahl(f, 'Patzer')} Patzer, ${zahl(f, 'Fehler')} Fehler, ${zahl(f, 'Ungenau')} ungenau`).join('<br>')}</p>`;
  const cs = el.querySelector('.chips'), ca = cs?.querySelector('[aria-pressed=true]'); if (cs) cs.scrollLeft = ca ? ca.offsetLeft - (cs.clientWidth - ca.offsetWidth) / 2 : war;
  const lage = el.querySelector('.lage'); lage.onclick = e => { const r = lage.getBoundingClientRect(); akt.ply(Math.round((e.clientX - r.x) / r.width * a.n)); };
}

// ---------- Turniere: liegen beim Verwalter, die Anmeldung bei jedem selbst ----------
const turniere = () => S.players[S.admin]?.turnier || {};
const gemeldetFuer = id => aktive().filter(p => S.players[p].dabei?.[id]);
// Alle Titel: { pid: [{ art, text }] }
function titel() {
  if (titelC) return titelC;
  const t = {}, gib = (p, x) => (t[p] ??= []).push(x);
  for (const [id, x] of Object.entries(turniere())) if (x.start) for (const p of Eh.turnierStand(x, W).sieger) gib(p, { art: 'turnier', text: x.name, id, ts: x.ende || Math.max(...Eh.turnierStand(x, W).paare.map(q => q.g?.end || 0)) });
  for (const m of Eh.meister(L, store.now())) gib(m.p, { art: 'monat', text: Eh.monatsname(m.monat), ts: m.ende });
  return titelC = t;
}
const pokal = art => `<svg class="pokal ${art}" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h4v3a5 5 0 0 1-4.6 5A5.6 5.6 0 0 1 13 15.9V18h3v3H8v-3h3v-2.1A5.6 5.6 0 0 1 7.6 13 5 5 0 0 1 3 8V5h4zm0 4H5v1a3 3 0 0 0 2 2.8zm10 0v3.8A3 3 0 0 0 19 8V7z"/></svg>`;
// Bilanz gegen eine Person aus meiner Sicht
function bilanz(p) { const d = { s: 0, u: 0, n: 0 }; for (const [, g] of W.liste) if (dabei(g) && gegner(g) === p) d[{ Sieg: 's', Remis: 'u', Niederlage: 'n' }[ausgang(g, ich)]]++; return d; }
const bilanzText = p => { const b = bilanz(p); return b.s + b.u + b.n ? `${b.s}:${b.n}${b.u ? `, ${b.u} Remis` : ''}` : ''; };

let drehung = false;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  akt[b.dataset.a]?.(b.dataset.v);
});
document.addEventListener('keydown', e => {
  if (!offen || dlg.open || !hole(offen)?.moves) return;
  const n = ply ?? partie(hole(offen)).zuege.length;
  if (e.key === 'ArrowLeft') akt.ply(n - 1); if (e.key === 'ArrowRight') akt.ply(n + 1);
});

// ---------- Ansichten ----------
const kopf = tab => `<header><a class="marke" href="#spielen">${figur('w', 'n')}<b>Dienstgruppenschach</b></a>
  <nav>${[['spielen', 'Spielen', 'p'], ['rangliste', 'Rangliste', 'k'], ['chat', 'Chat', ''], ['partien', 'Partien', 'r'], ['design', 'Design', 'q']].map(([h, t, f]) => { const n = h === 'spielen' ? anzahl() + neueMeldungen() + neueAntworten() : h === 'chat' && tab !== 'chat' ? ungelesen('') : 0; return `<a href="#${h}"${tab === h ? ' aria-current="page"' : ''}>${f ? figur('w', f) : '<svg class="fig sprech" viewBox="0 0 40 40" aria-hidden="true"><path d="M8 6h24a4 4 0 0 1 4 4v15a4 4 0 0 1-4 4H19l-9 7v-7H8a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z"/><path class="p" d="M13 17.500h.1M20 17.500h.1M27 17.500h.1"/></svg>'}<span>${t}</span>${n ? `<em>${n > 9 ? '9+' : n}</em>` : ''}</a>`; }).join('')}</nav>
  <a class="geld" href="#laden" aria-label="${konto().stand} Taler, zum Laden"${tab === 'laden' ? ' aria-current="page"' : ''}>${taler(konto().stand)}<small>Laden</small></a><a class="ich" href="#spieler-${esc(ich)}" aria-label="Dein Profil"><span>${nm(ich)}</span><b>${elo(ich)}</b>${pbild(ich)}</a></header>
  ${store.demo ? '<p class="demo">Demo: Die Mitspieler sind erfunden, nichts wird gespeichert.</p>' : ''}${verbunden ? '' : '<p class="demo rot">Keine Verbindung. Neue Züge kommen gerade nicht an.</p>'}`;
const meine = () => Object.entries(S.games).filter(([, g]) => g.status === 'live' && dabei(g)).sort(([, a], [, b]) => (b.turn === ich) - (a.turn === ich) || b.last - a.last);
// Zwischen zwei Leuten zählt immer nur eine Herausforderung: die direkte vor der an alle, sonst die neueste
const einzeln = (l, wer_) => { const da = new Set(); return l.sort(([, a], [, b]) => (a.to === '*') - (b.to === '*') || b.ts - a.ts).filter(([, o]) => !da.has(o[wer_]) && da.add(o[wer_])).sort(([, a], [, b]) => b.ts - a.ts); };
const anMich = () => einzeln(Object.entries(S.offers).filter(([, o]) => o.from !== ich && (o.to === ich || o.to === '*')), 'from');
const vonMir = () => einzeln(Object.entries(S.offers).filter(([, o]) => o.from === ich), 'to');
const gefordert = p => vonMir().find(([, o]) => o.to === p)?.[0];
// Warum gerade keine neue Herausforderung an p geht: [Text, Knopf, was er tut], sonst null
function schonOffen(p) {
  const id = gefordert(p); if (id) return [p === '*' ? 'Deine Herausforderung an alle ist noch offen.' : `${name(p)} hat deine Herausforderung noch nicht beantwortet.`, 'Zurückziehen', () => akt.weg(id)];
  return p !== '*' && Object.values(S.offers).some(o => o.from === p && o.to === ich) ? [`${name(p)} fordert dich schon heraus. Nimm einfach an.`, 'Ansehen', () => { if (dlg.open) dlg.close(); location.hash = 'spielen'; }] : null;
}
// Beim Annehmen, Ablehnen und Zurückziehen verschwinden doppelte Einträge gleich mit
const offerWeg = (id, beide) => { const o = S.offers[id] || {}; return Object.fromEntries([['offers/' + id, null], ...Object.entries(S.offers).filter(([, x]) => (x.from === o.from && x.to === (o.to === '*' && o.from !== ich ? ich : o.to)) || (beide && x.from === ich && x.to === o.from)).map(([k]) => ['offers/' + k, null])]); };
const pending = () => Object.entries(S.games).filter(([, g]) => g.status === 'pending' && dabei(g));
const anzahl = () => meine().filter(([, g]) => g.turn === ich).length + anMich().length + pending().filter(([, g]) => g.by !== ich).length;
const ausgang = (g, p) => g.res === '1/2-1/2' ? 'Remis' : (g.res === '1-0') === (g.w === p) ? 'Sieg' : 'Niederlage';

// Für den Verwalter: Meldungen ohne Antwort. Für alle anderen: Antworten, die auf diesem Gerät noch nicht angesehen wurden
const neueMeldungen = () => leitung() ? Me.meldungen(S.players).filter(x => !x.st && x.von !== ich && darfBei(x.von)).length : 0;
const neueAntworten = () => { const ab = +merke.get('antwort-' + ich) || 0; return S.admin === ich || ansicht === 'ideen' ? 0 : Me.meldungen(S.players, ich).filter(x => x.st && x.ats > ab).length; };
function hinweise() {
  const l = [], nM = neueMeldungen(), nA = neueAntworten();
  if (nM || nA) l.push(`<li class="ruf"><div><b>${nM ? nM === 1 ? 'Eine neue Meldung' : `${nM} neue Meldungen` : nA === 1 ? 'Antwort auf deine Meldung' : `${nA} Antworten auf deine Meldungen`}</b><p>Ideen und Fehler</p></div><div class="reihe"><a class="b voll" href="#ideen">Ansehen</a></div></li>`);
  if (dienst() && !meinGeraet() && !merke.get('pushspaeter') && (Pu.kann() ? Notification.permission !== 'denied' : Pu.apfel())) l.push(`<li class="ruf"><div><b>Benachrichtigungen</b><p>Erfahre sofort, wenn du dran bist, auch bei geschlossener App.</p></div><div class="reihe"><button class="b" data-a="pushspaeter">Nicht jetzt</button><button class="b voll" data-a="pushhilfe">Einschalten</button></div></li>`);
  for (const u of Ab.umfragen(S.players, S.admin)) if (!u.ende && !Ab.meine(S.players, ich, u).length) l.push(`<li class="ruf"><div><b>Abstimmung</b><p>${esc(u.t)}</p></div><div class="reihe"><a class="b voll" href="#abstimmung">Abstimmen</a></div></li>`);
  for (const [id, t] of Object.entries(turniere())) {
    if (t.status === 'offen' && !S.players[ich]?.dabei?.[id]) l.push(`<li class="ruf"><div><b>${esc(t.name)}</b><p>Jeder gegen jeden, ${gemeldetFuer(id).length} angemeldet</p></div><div class="reihe"><button class="b voll" data-a="mitmachen" data-v="${esc(id)}">Mitmachen</button></div></li>`);
    if (t.status === 'laeuft' && t.dabei?.[ich]) { const n = Eh.turnierStand(t, W).paare.filter(p => !p.g && (p.a === ich || p.b === ich)).length; if (n) l.push(`<li class="ruf"><div><b>${esc(t.name)}</b><p>Dir ${n === 1 ? 'fehlt noch 1 Partie' : `fehlen noch ${n} Partien`}</p></div><div class="reihe"><a class="b" href="#turnier">Zum Turnier</a></div></li>`); }
  }
  return l.length ? `<ul class="liste">${l.join('')}</ul>` : '';
}

// ---------- Rätsel des Tages ----------
// Ein Kasten für alles Tägliche: oben die Aufgabe, darunter Rätsel, Bot und Dienstpass
const tagwerk = () => {
  const jetzt = store.now(), t = S.players[ich]?.taler, heute = Ta.tagVon(jetzt), da = Ta.raetselTage(t).some(x => x.tag === heute), b = Ta.botTage(t).find(x => x.tag === heute)?.n || 0, max = Ta.LOHN.bot[4], x = aufgabenJetzt(), d = x.tag, P = passVon(ich).jetzt, haken = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
  return `<section class="heute"><a class="auftrag" href="#aufgaben"><span><small>${d.fertig ? 'Aufgabe geschafft' : 'Aufgabe des Tages'}</small><b>${d.fertig ? 'Alle Aufgaben ansehen' : d.a[1]}${!d.fertig && d.a[2] > 1 ? ` (${d.n}/${d.a[2]})` : ''}</b></span>${d.fertig ? haken : taler(`+${d.a[3] ? Au.PREIS.partie : Au.PREIS.allein}`)}</a>
    <div class="drei3"><a href="#raetsel"><b>Rätsel</b><small>${da ? `${haken}Gelöst` : `+${Ta.LOHN.raetsel} Taler`}</small></a><button type="button" data-a="bot"><b>Tagesbot</b><small>${b === max ? `${haken}Besiegt` : b ? `noch +${max - b}` : `bis +${max} Taler`}</small></button><a href="#pass"><b>Dienstpass</b><small>${Ps.laeuft(jetzt) ? `Stufe ${P.stufe} von ${Ps.STUFEN}` : 'Bald'}</small></a></div></section>`;
};
// ---------- Aufgaben ----------
const aufgabenJetzt = () => Au.stand(ich, { W, L, t: S.players[ich]?.taler, jetzt: store.now() });
const wochenPunkte = x => `<span class="wtage" aria-label="${x.woche.tage} von ${x.noetig} Tagen geschafft">${x.wochentage.map(t => `<i class="${t.fertig ? 'da' : ''}${t.heute && x.laeuft ? ' heute' : ''}"></i>`).join('')}</span>`;
function vAufgaben() {
  const x = aufgabenJetzt(), d = x.tag, w = x.woche, P = Au.PREIS, k = L.liste[0], sitz = L.thron.at(-1)?.p === k ? k : null;
  const zeile = (titel_, text, n, ziel, preis, fertig) => `<li class="${fertig ? 'fertig' : ''}"><div>${titel_ ? `<em>${titel_}</em>` : ''}<b>${text}</b><span class="balken"><i style="width:${Math.min(1, n / ziel) * 100}%"></i></span><small>${fertig ? '✓ Geschafft' : ziel > 1 ? `${n} von ${ziel}` : 'Noch offen'}</small></div>${taler(`+${preis}`)}</li>`;
  const thron_ = [...(sitz === ich || w.verteidigt ? [zeile('Du sitzt auf dem Thron', 'Verteidige ihn gegen 2 verschiedene Leute', w.verteidigt ? 2 : w.wehr.size, 2, P.verteidigen, w.verteidigt)] : []), ...(sitz !== ich || w.gefordert ? [zeile('', sitz && sitz !== ich ? `Fordere ${nm(sitz)} vom Thron heraus und spiel die Partie zu Ende` : 'Spiel eine Partie gegen den Thronbesitzer', +w.gefordert, 1, P.fordern, w.gefordert)] : [])];
  return `<main id="aufgaben"><p><a href="#spielen">Zurück</a></p><h1>Aufgaben</h1>${x.laeuft ? '' : '<p><b>Los geht es am 1. Januar.</b> Hier siehst du schon, was dich erwartet.</p>'}
    <h2>${x.laeuft ? 'Heute' : 'Am ersten Tag'}</h2><ul class="liste aufgaben">${zeile('', d.a[1], d.n, d.a[2], d.a[3] ? P.partie : P.allein, d.fertig)}</ul>${x.laeuft && !d.fertig && !d.a[3] ? d.a[0] === 'raetsel' ? '<p><a class="b voll" href="#raetsel">Zum Rätsel</a></p>' : '<p><button class="b voll" data-a="bot">Gegen Bot spielen</button></p>' : ''}
    <div class="wbonus"><div><b>Wochenbonus</b><small>${w.bonus ? '✓ Geschafft' : `An ${x.noetig} Tagen die Tagesaufgabe schaffen, bisher ${w.tage}`}</small>${wochenPunkte(x)}</div>${taler(`+${P.bonus}`)}</div>
    <h2>Diese Woche <small>${x.rest === 1 ? 'nur noch heute' : `noch ${x.rest} Tage`}</small></h2><ul class="liste aufgaben">${zeile(`Herausforderung für die Gruppe ${Au.GRUPPE[w.stufe]}`, w.a[1], w.n, w.a[2], P.herausforderung[w.stufe], w.fertig)}</ul>
    <p class="klein">Die Gruppe richtet sich nach deinem Elo-Platz am Montag. Je weiter oben, desto schwerer die Aufgabe und desto mehr Taler: ${Au.GRUPPE.map((g, i) => `${g} ${P.herausforderung[i]}`).join(', ')}.</p>
    <h2>Thron</h2><ul class="liste aufgaben">${thron_.join('')}</ul><p class="klein">${sitz === ich ? 'Ein Sieg oder ein Remis reicht, solange du den Thron behältst.' : 'Auch wenn du verlierst, zählt es. Hauptsache, du traust dich.'}</p>
    <h2>Tägliche Belohnung</h2>${stempelKarte(Ta.loginTage(S.players[ich]?.taler).at(-1)?.nr || 0)}<p class="klein">Öffne die App einmal am Tag und hol dir einen Stempel. Die Belohnung steigt von Stempel zu Stempel, ausgelassene Tage schaden nicht.</p>
    <h2>Gut zu wissen</h2><p class="klein">Es zählt immer der Tag, an dem die Partie zu Ende geht. Partien mit weniger als 5 Zügen zählen nur bei Schachmatt. Für die Woche und den Thron zählen nur gewertete Online-Partien. Verpasst du etwas, verlierst du nichts.</p>
    <p><a class="b breit" href="#pass">Aufgaben für den Dienstpass ansehen</a></p></main>`;
}
let rz = null, rzBrett = null, rzUhr = null;
const rzGeloest = () => Ta.raetselTage(S.players[ich]?.taler).some(x => x.tag === rz.tag);
function rzNeu(tag) { clearTimeout(rzUhr); rz = { tag, ...raetselAm(tag), moves: '', text: '', tipp: false, fertig: false, warte: false, gezeigt: merke.get('rzweg-' + ich) === tag }; }
function vRaetsel() {
  const tag = Ta.tagVon(store.now()); if (rz?.tag !== tag) rzNeu(tag);
  const wer = rz.fen.split(' ')[1] === 'w' ? 'Weiß' : 'Schwarz';
  return `<main id="raetsel"><p><a href="#spielen">Zurück</a></p><h1>Rätsel des Tages</h1><p><b>${wer} ist am Zug und setzt in ${rz.art === 1 ? 'einem Zug' : 'zwei Zügen'} matt.</b> Du spielst ${wer}.</p><div id="rbrett"></div><div id="rtext" role="status"></div><div class="reihe links" id="rknopf"></div><div id="rserie"></div>
    <p class="klein">${rz.art === 1 ? 'Matt heißt: Der König steht im Schach und kommt nicht mehr davon.' : 'Du ziehst, der Gegner antwortet, und dein nächster Zug setzt matt. Es gibt genau einen richtigen ersten Zug.'} Du darfst so oft probieren, wie du willst. Alle in der Gruppe haben heute dasselbe Rätsel.</p></main>`;
}
function rzBild() {
  if (!$('#raetsel') || !rzBrett) return;
  const P = partie(rz), c = P.c, l = P.zuege.at(-1), dran = c.turn(), t = S.players[ich]?.taler, frei = !rz.fertig && !rz.warte, k = `${c.turn()}k`;
  rzBrett({ fen: c.fen(), flip: rz.fen.split(' ')[1] === 'b', letzter: l ? [l.from, l.to] : null, schach: c.inCheck() ? k : null, matt: c.isCheckmate(), ende: c.isCheckmate(), zuege: frei ? c.moves({ verbose: true }) : [], still: rz.still });
  $('#rtext').innerHTML = rz.text ? `<p>${rz.text}</p>` : rzGeloest() && !rz.moves ? '<p>Heute schon gelöst. Du kannst es zum Üben noch einmal spielen.</p>' : rz.gezeigt && !rz.moves ? '<p>Du hast dir die Lösung zeigen lassen. Morgen gibt es ein neues Rätsel.</p>' : '';
  $('#rknopf').innerHTML = rz.fertig ? '<button class="b" data-a="rzneu">Noch einmal</button>' : `<button class="b" data-a="rztipp"${frei ? '' : ' disabled'}>Tipp</button><button class="b" data-a="rzloesung"${frei ? '' : ' disabled'}>Lösung zeigen</button>`;
  const n = Ta.serie(t, store.now()), voll = n && n % Ta.SERIE === 0 ? Ta.SERIE : n % Ta.SERIE;
  $('#rserie').innerHTML = `<h2>Deine Serie</h2><div class="rserie" aria-label="${voll} von ${Ta.SERIE} Tagen">${Array.from({ length: Ta.SERIE }, (_, i) => `<i class="${i < voll ? 'an' : ''}">${i + 1}</i>`).join('')}</div><p class="klein">Jedes Rätsel bringt ${Ta.LOHN.raetsel} Taler, der ${Ta.SERIE}. Tag in Folge ${Ta.LOHN.serie} extra.</p>`;
}
async function rzZug(zs) {
  const z = zs.length > 1 ? await umwandlung(zs) : zs[0]; if (!z || rz.warte || rz.fertig) return rzBild();
  const R = rz, vor = R.moves, u = z.from + z.to + (z.promotion || ''), c = new Chess(partie(R).c.fen()), x = pruefeZug(c, u, R.art === 2 && !vor ? 2 : 1), nach = f => { clearTimeout(rzUhr); rzUhr = setTimeout(() => { if (rz === R && $('#raetsel')) f(); }, 1100); };
  R.still = false; R.moves = `${vor} ${u}`.trim(); ton(330);
  if (x.matt) { R.fertig = true; R.text = '<b>Schachmatt, richtig gelöst!</b>'; rzBild(); return rzLohn(R); }
  R.warte = true;
  if (x.richtig) { R.text = '<b>Richtig!</b> Jetzt antwortet der Gegner.'; rzBild(); return nach(() => { ton(440); R.moves += ' ' + x.antwort.lan; R.warte = false; R.text = `Der Gegner spielt ${esc(inWort(x.antwort))}. <b>Setze jetzt matt.</b>`; rzBild(); }); }
  R.text = `${esc(gross(inWort(z)))} reicht nicht. ${x.antwort ? `Dann rettet sich der Gegner mit: <b>${esc(inWort(x.antwort))}</b>.` : 'Dann ist die Partie remis.'} Versuch es noch einmal.`; rzBild();
  const zurueck = () => { R.moves = vor; R.warte = false; R.still = true; rzBild(); };
  nach(() => { if (!x.antwort) return zurueck(); R.moves += ' ' + x.antwort.lan; rzBild(); nach(zurueck); });
}
const gross = x => x[0].toUpperCase() + x.slice(1);
async function rzLohn(R) {
  if (R.gezeigt || rzGeloest()) return;
  const jetzt = store.now(); if (Ta.tagVon(jetzt) !== R.tag) return toast('Inzwischen ist ein neuer Tag. Das neue Rätsel wartet schon.');
  if (!await tu({ [`players/${ich}/taler/raetsel/${R.tag}`]: jetzt })) return;
  const l = Ta.raetselTage({ raetsel: { ...S.players[ich]?.taler?.raetsel, [R.tag]: jetzt } }).at(-1);
  feiere(() => geldFenster(`<h2>${l.voll ? `${Ta.SERIE} Tage in Folge!` : 'Rätsel gelöst!'}</h2><p>Du bekommst ${taler(Ta.LOHN.raetsel + (l.voll ? Ta.LOHN.serie : 0))}</p><p class="klein">${l.voll ? 'Morgen beginnt eine neue Serie.' : `Tag ${(l.lauf - 1) % Ta.SERIE + 1} von ${Ta.SERIE} deiner Serie. Morgen kommt das nächste Rätsel.`}</p>`, 'Danke!'), 2600);
}
// ---------- Schach lernen (lernen.js, erst beim ersten Öffnen geladen) ----------
let Le = null, ub = null, ubBrett = null, ubUhr = null, ubWdh = false;
const lernStand = () => S.players[ich]?.lernen, tagen = n => n === 1 ? 'morgen' : `in ${n} Tagen`;
function ubAus() { clearTimeout(ubUhr); ub = null; }
function vLernen(was) {
  if (!Le) { import('./lernen.js').then(m => { Le = m; if (ich && ansicht.startsWith('lernen')) render(); }, () => toast('Die Übungen lassen sich gerade nicht laden. Bist du online?')); return '<main id="lernen"><h1>Schach lernen</h1><p class="leer">Die Übungen werden geladen …</p></main>'; }
  const l = lernStand(), x = was && Le.uebung(was), K = Le.KAPITEL.find(k => k.k === (x?.k || was)), balken = s => `<span class="balken"><i style="width:${s.da / s.alle * 100}%"></i></span>`;
  if (x) { if (ub?.x.id !== x.id) ubNeu(x); return `<main id="ueben"><p><a href="#lernen-${K.k}">Zurück zu „${K.n}“</a></p><h1>${x.t}</h1><p class="uauf">${x.f} <b>Du spielst ${ub.ich === 'w' ? 'Weiß' : 'Schwarz'}.</b></p><div class="utisch"><div id="ubrett"></div><div><div id="utext" role="status"></div><div class="reihe links" id="uknopf"></div></div></div></main>`; }
  if (K) return `<main id="lernen"><p><a href="#lernen">Zurück zur Übersicht</a></p><h1>${K.n}</h1><p>${K.x}</p><ol class="liste ueb">${K.l.map((q, i) => { const s = l?.[q.id]; return `<li><a href="#lernen-${q.id}"><i class="${s ? s.s > 0 ? 'da' : 'halb' : ''}">${s?.s > 0 ? '✓' : i + 1}</i><b>${q.t}</b><small>${s ? s.s > 0 ? 'Sicher' : 'Noch mal üben' : q.ziel ? 'Ausspielen' : ''}</small></a></li>`; }).join('')}</ol></main>`;
  const dran = Le.faellig(l, store.now()), s = Le.stand(l), n = Le.naechste(l, '');
  return `<main id="lernen"><p><a href="#spielen">Zurück</a></p><h1>Schach lernen</h1><p>Echte Stellungen mit Erklärung, von einfachen Mattbildern bis zum Endspiel. Jede Übung kommt in wachsenden Abständen wieder, damit sie hängen bleibt.</p>
    ${dran.length ? `<div class="wbonus"><div><b>${dran.length === 1 ? 'Eine Wiederholung' : `${dran.length} Wiederholungen`}</b><small>Frisch sie auf, bevor du sie vergisst</small></div><button class="b voll" data-a="wiederholen">Starten</button></div>` : ''}
    ${n ? `<div class="wbonus"><div><b>${s.da ? 'Weiter' : 'Los geht’s'}: ${n.t}</b><small>${Le.KAPITEL.find(k => k.k === n.k).n}</small></div><a class="b${dran.length ? '' : ' voll'}" href="#lernen-${n.id}">Üben</a></div>` : '<p><b>Du hast alles einmal geschafft. Stark!</b></p>'}
    <h2>Kapitel</h2><ul class="liste kap">${Le.KAPITEL.map(k => { const q = Le.stand(l, k.l); return `<li><a href="#lernen-${k.k}"><b>${k.n}</b><small>${q.da === q.alle ? '✓ Geschafft' : `${q.da} von ${q.alle}`}</small>${balken(q)}</a></li>`; }).join('')}</ul>
    <p class="klein">${s.da} von ${s.alle} Übungen geschafft, ${s.sicher} davon ohne Fehler und ohne gezeigte Lösung. Taler gibt es hier keine, dafür bessere Partien.</p></main>`;
}
akt.wiederholen = () => { const x = Le.faellig(lernStand(), store.now())[0]; if (x) { ubWdh = true; location.hash = 'lernen-' + x.id; } };
function ubNeu(x) { clearTimeout(ubUhr); ub = { x, ich: x.fen.split(' ')[1], z: [], text: '', tipp: 0, fehler: false, hilfe: false, warte: false, fertig: false, falsch: false, pfeile: null }; }
const ubStellung = () => { const c = new Chess(ub.x.fen); for (const z of ub.z) c.move({ from: z.slice(0, 2), to: z.slice(2, 4), promotion: z[4] }); return c; };
const pfeil = (z, art) => [[z.slice(0, 2), z.slice(2, 4), art]];
function ubBild() {
  if (!$('#ueben') || !ubBrett || !ub) return;
  const c = ubStellung(), l = ub.z.at(-1) || ub.x.letzter, frei = !ub.warte && !ub.fertig && !ub.falsch && c.turn() === ub.ich, zahl_ = Math.ceil(ub.z.length / 2);
  ubBrett({ fen: c.fen(), flip: ub.ich === 'b', letzter: l ? [l.slice(0, 2), l.slice(2, 4)] : null, schach: c.inCheck() ? `${c.turn()}k` : null, matt: c.isCheckmate(), ende: c.isCheckmate(), zuege: frei ? c.moves({ verbose: true }) : [], still: ub.still, pfeile: ub.pfeile });
  $('#utext').innerHTML = `${ub.text ? `<p class="${ub.fertig ? 'gut' : ub.falsch ? 'nein' : ''}">${ub.text}</p>` : ''}${ub.x.ziel && !ub.fertig ? `<p class="klein">Zug ${Math.min(zahl_ + +frei, ub.x.max)} von höchstens ${ub.x.max}</p>` : ''}`;
  $('#uknopf').innerHTML = ub.fertig ? '<button class="b voll" data-a="ubweiter">Nächste Übung</button><button class="b" data-a="ubneu">Noch einmal</button>'
    : ub.falsch ? `<button class="b voll" data-a="ubzurueck">${ub.ende ? 'Neu beginnen' : 'Noch einmal versuchen'}</button>`
    : `<button class="b" data-a="ubtipp"${frei ? '' : ' disabled'}>${ub.tipp && ub.x.ziel !== 'remis' ? ub.x.ziel ? 'Guten Zug zeigen' : 'Lösung zeigen' : 'Tipp'}</button>${ub.x.ziel && ub.z.length ? `<button class="b" data-a="ubzug"${frei ? '' : ' disabled'}>Zug zurück</button><button class="b" data-a="ubneu">Von vorn</button>` : ''}`;
}
const ubNach = (U, f, ms) => { clearTimeout(ubUhr); ubUhr = setTimeout(() => { if (ub === U && $('#ueben')) f(); }, ms); };
async function ubFertig(text) {
  const U = ub, sauber = !U.fehler && !U.hilfe, alt = lernStand()?.[U.x.id], neu = Le.danach(alt, sauber, store.now()); U.fertig = true; U.warte = false; U.pfeile = null; ton(659, 880);
  U.text = `<b>${text}</b> ${[].concat(U.x.w).at(-1)} <span class="klein">${neu ? `Kommt ${tagen(Le.ABSTAND[neu.s])} zur Wiederholung.` : ''}</span>`; ubBild();
  if (neu) await tu({ [`players/${ich}/lernen/${U.x.id}`]: neu });
}
async function ubZug(zs) {
  const U = ub, z = zs.length > 1 ? await umwandlung(zs) : zs[0]; if (ub !== U) return; if (!z || U.warte || U.fertig || U.falsch) return ubBild();
  const u = z.from + z.to + (z.promotion || ''), vor = [...U.z], x = U.x; U.still = false; U.pfeile = null; U.z.push(u); ton(330);
  if (x.ziel) return ubSpiel(U);
  const i = vor.length, c = ubStellung();
  if (u === x.z[i] || c.isCheckmate() || (!i && x.auch?.includes(u))) {
    if (u !== x.z[i] && x.w.length > 1 && !c.isCheckmate()) U.x = { ...x, w: ['Das hält genauso. Spiel die Übung ruhig noch einmal, dann siehst du den üblichen Weg.'] };
    if (i >= x.z.length - 1 || u !== x.z[i]) return ubFertig('Richtig!');
    U.warte = true; U.tipp = 0; U.text = `<b>Richtig!</b> ${x.w[i / 2]}`; ubBild();
    return ubNach(U, () => { const a = ubStellung().move({ from: x.z[i + 1].slice(0, 2), to: x.z[i + 1].slice(2, 4), promotion: x.z[i + 1][4] }); ton(440); U.z.push(x.z[i + 1]); U.warte = false; U.text += ` Der Gegner spielt: ${esc(inWort(a))}. <b>Du bist dran.</b>`; ubBild(); }, 1000);
  }
  U.warte = true; U.text = 'Mal sehen, was dann passiert …'; ubBild();
  let p; try { p = await frageEngine({ moves: vor, zug: u, fen: x.fen }); } catch (e) { console.warn(e); } if (ub !== U || U.z.length !== i + 1) return;
  const vz = U.ich === 'w' ? 1 : -1, a = p ? p.vorher.wert * vz : 0, b = p ? p.nachher.wert * vz : -300, zugT = esc(gross(inWort(z))), best = p?.nachher.best; U.warte = false; U.falsch = true; U.vor = vor;
  if (p && chance(a) - chance(b) < .045 && a < 29000) { U.text = `${zugT} ist auch kein schlechter Zug. Hier suchen wir aber einen anderen.`; return ubBild(); }
  if (b > 29000) { U.text = `${zugT} gewinnt auch. Es geht aber noch schneller.`; return ubBild(); }
  U.fehler = true; let grund = '';
  if (p) try { const f = new Chess(x.fen); vor.forEach(q => f.move({ from: q.slice(0, 2), to: q.slice(2, 4), promotion: q[4] })); grund = erklaere(f.fen(), { gespielt: u, besser: x.z[i], vorher: a, nachher: b }, best ? [best] : [], [x.z[i]]).schlecht; } catch (e) { console.warn(e); }
  const r = best && !c.isGameOver() && c.move({ from: best.slice(0, 2), to: best.slice(2, 4), promotion: best[4] });
  U.text = `<b>${zugT} ist es noch nicht.</b> ${esc(grund)}${r && !grund.includes(inWort(r)) && a > 29000 ? ` Der Gegner antwortet: ${esc(inWort(r))}.` : ''}`; if (r) U.pfeile = pfeil(best, 'schlecht'); ubBild();
}
async function ubSpiel(U) {
  const pruef = () => { const c = ubStellung(), e = Le.ausgang(U.x, c, U.ich, Math.ceil(U.z.length / 2)); if (!e) return false; if (e[0]) ubFertig(e[1]); else { U.warte = false; U.falsch = U.ende = U.fehler = true; U.text = `<b>${e[1]}</b> ${U.x.w[0]}`; ubBild(); } return true; };
  if (pruef()) return; U.warte = true; U.text = ''; ubBild(); const n = U.z.length, t0 = Date.now(); let a; try { a = (await frageEngine({ moves: U.z, stufe: 4, fen: U.x.fen })).zug; } catch (e) { console.warn(e); }
  if (ub !== U || U.z.length !== n) return; if (!a) { U.z.pop(); U.warte = false; U.text = 'Der Computer antwortet gerade nicht. Zieh noch einmal.'; return ubBild(); }
  ubNach(U, () => { ton(440); U.z.push(a); U.warte = false; if (!pruef()) ubBild(); }, Math.max(0, 500 - (Date.now() - t0)));
}
Object.assign(akt, {
  ubneu() { const x = Le.uebung(ub.x.id); ubNeu(x); ub.still = true; ubBild(); },
  ubzurueck() { if (ub.ende) return akt.ubneu(); ub.z = ub.vor; ub.falsch = false; ub.pfeile = null; ub.still = true; ub.text = ''; ubBild(); },
  ubzug() { ub.z.splice(-2); ub.hilfe = true; ub.pfeile = null; ub.still = true; ub.text = ''; ubBild(); },
  async ubtipp() {
    const U = ub, x = U.x, i = U.z.length; if (!U.tipp || x.ziel === 'remis') { U.tipp = 1; // beim Remishalten irrt sich auch die Engine, dort hilft nur die Regel
      const m = !x.ziel && ubStellung().moves({ verbose: true }).find(q => q.lan === x.z[i]); U.text = i && m ? `Tipp: Zieh ${{ p: 'einen Bauern', k: 'den König', q: 'die Dame', r: 'einen Turm', b: 'einen Läufer', n: 'einen Springer' }[m.piece]}.` : `Tipp: ${x.tipp}`; return ubBild(); }
    U.hilfe = true; let z = x.z[i]; if (x.ziel) { U.warte = true; U.text = 'Ich rechne kurz …'; ubBild(); try { z = (await frageEngine({ moves: U.z, stufe: 4, fen: x.fen })).zug; } catch {} if (ub !== U || U.z.length !== i) return; U.warte = false; }
    U.pfeile = z ? pfeil(z, 'gut') : null; U.text = 'Der grüne Pfeil zeigt einen guten Zug. Spiel ihn selbst.'; ubBild();
  },
  ubweiter() { const l = lernStand(), d = ubWdh ? Le.faellig(l, store.now()).find(x => x.id !== ub.x.id) : null, n = d || Le.naechste(l, ub.x.id); if (!d) { if (ubWdh) { ubWdh = false; toast('Alle Wiederholungen geschafft!'); return void (location.hash = 'lernen'); } } location.hash = n ? 'lernen-' + n.id : 'lernen'; },
});
// ---------- Feste: nur an bestimmten Tagen im Jahr (feste.js) ----------
const keksHeute = () => Fe.kekse(S.players[ich]?.taler, ich).find(x => x.tag === tagVon(store.now()));
function festKarte() {
  const f = Fe.fest(store.now()); if (!f) return ''; const x = keksHeute(), jahr = tagVon(store.now()).slice(0, 4);
  return `<div class="fest">${[['76%', '20%', '#ff6b8b', 0], ['95%', '34%', '#6fc3ff', 1.3], ['82%', '88%', '#ffcf5a', 2.4]].map(([a, b, c, w]) => `<i style="--x:${a};--y:${b};--f:${c};--w:${w}s"></i>`).join('')}<h2>${f.gruss} ${jahr}!</h2><div><p>${x ? `„${x.spruch}“` : 'Dein Glückskeks für heute liegt bereit.'}</p><p><a href="#laden">Nur bis ${f.bisText} im Laden</a></p></div>${x ? '<button class="b" data-a="feuerwerk">Feuerwerk</button>' : '<button class="b" data-a="keks">Öffnen</button>'}</div>`;
}
const festRegal = kachel => { const f = Fe.fest(store.now()); if (!f) return ''; const l = f.waren.map(wareTeil), t = l.filter(([r]) => r === 'titel'); return `<h2>${f.name}</h2><p>Gibt es nur bis ${f.bisText}. Was du kaufst, behältst du.</p><div class="waren w-bild">${l.filter(x => !t.includes(x)).map(kachel).join('')}</div><div class="waren w-titel">${t.map(kachel).join('')}</div><h2>Immer im Laden</h2>`; };
akt.feuerwerk = () => { if (dlg.open) dlg.close(); Em.auftritt('🎆', 'feuerwerk', Fx.stufe() === 'aus'); };
let keksLaeuft = false;
akt.keks = async () => {
  const jetzt = store.now(); if (keksLaeuft || keksHeute() || !Fe.fest(jetzt)) return;
  keksLaeuft = true; const ok = await tu({ [`players/${ich}/taler/keks/${tagVon(jetzt)}`]: jetzt }); keksLaeuft = false; const x = ok && keksHeute(); if (!x) return;
  ton(659, 880, 1175); navigator.vibrate?.(40);
  zeigeDlg(`<div class="keksf"><h2>Dein Glückskeks</h2><svg viewBox="0 0 200 92" aria-hidden="true"><g stroke="#8a5414" stroke-width="3" stroke-linejoin="round"><path class="kl" d="M92 20Q40 4 14 44 6 72 34 82 66 86 88 62l-9-12 12-9-7-10z" fill="#e9ab55"/><path class="kr" d="M108 20Q160 4 186 44 194 72 166 82 134 86 112 62l9-12-12-9 7-10z" fill="#e2a04a"/></g></svg><blockquote>${x.spruch}</blockquote><p>${taler(`+${x.n}`)}</p><p class="klein">${tagVon(jetzt).slice(5) === Fe.FESTE.neujahr.bis ? 'Das war der letzte für dieses Jahr.' : 'Morgen gibt es einen neuen.'}</p><div class="reihe"><button type="button" class="b" data-a="zu">Weiter</button><button type="button" class="b voll" data-a="feuerwerk">Feuerwerk zünden</button></div></div>`);
};
function vSpielen() {
  const m = meine(), an = anMich(), von = vonMir(), pe = pending();
  const zuTun = [
    ...an.map(([id, o]) => `<li class="ruf"><div><b>${nm(o.from)}</b> <span class="z">${elo(o.from)}</span><p>fordert ${o.to === '*' ? 'alle' : 'dich'} heraus, ${zeitText(o.tc, o.inc)}${o.col === 'r' ? '' : `, du spielst ${o.col === 'w' ? 'Schwarz' : 'Weiß'}`}</p>${rufModus(o)}</div><div class="reihe">${o.to === '*' ? '' : `<button class="b" data-a="weg" data-v="${esc(id)}">Ablehnen</button>`}<button class="b voll" data-a="annehmen" data-v="${esc(id)}">Annehmen</button></div></li>`),
    ...pe.filter(([, g]) => g.by !== ich).map(([id, g]) => `<li class="ruf"><div><b>${nm(g.by)}</b><p>hat eingetragen: ${{ Sieg: 'Du hast gewonnen', Niederlage: 'Du hast verloren', Remis: 'Remis' }[ausgang(g, ich)]}, ${wann(g.end)}</p></div><div class="reihe"><button class="b" data-a="verwerfen" data-v="${esc(id)}">Stimmt nicht</button><button class="b voll" data-a="bestaetigen" data-v="${esc(id)}">Bestätigen</button></div></li>`),
  ].join('');
  const wart = [...von.map(([id, o]) => `<li><div><b>${o.to === '*' ? 'Alle' : nm(o.to)}</b><p>herausgefordert ${wann(o.ts)}, ${zeitText(o.tc, o.inc)}${o.modus ? `, ${modusName(o)}` : ''}</p></div><button class="b" data-a="weg" data-v="${esc(id)}">Zurückziehen</button></li>`),
    ...pe.filter(([, g]) => g.by === ich).map(([id, g]) => `<li><div><b>${nm(gegner(g))}</b><p>muss bestätigen: ${ausgang(g, ich)} für dich</p></div><button class="b" data-a="verwerfen" data-v="${esc(id)}">Zurückziehen</button></li>`)].join('');
  const offene = leitung() ? Object.entries(S.games).filter(([, g]) => g.status === 'pending' && !dabei(g)) : [];
  const andere = Object.entries(S.games).filter(([, g]) => g.status === 'live' && !dabei(g));
  const ges = gesucht();
  const leute = aktive().filter(p => p !== ich).sort((a, b) => online(b) - online(a) || elo(b) - elo(a));
  return `<main class="zwei"><section>${festKarte()}
    <div class="haupt"><button class="b voll gross" data-a="fordern" data-v="">Herausfordern</button><button class="b" data-a="bot">${bot?.status === 'live' ? 'Bot: weiter' : 'Gegen Bot'}</button><a class="b" href="#lernen">Lernen</a><button class="b" data-a="spass">Spaßpartie</button><button class="b" data-a="eintragen" data-v="">Eintragen</button></div>
    ${zuTun ? `<ul class="liste">${zuTun}</ul>` : ''}${m.length ? `<h2>Deine Partien</h2><div class="karten">${m.map(([id, g]) => `<a class="karte${g.turn === ich ? ' dran' : ''}" href="#spiel-${esc(id)}">${miniBrett(g.modus === 'nebel' ? Mo.nebelFen(partie(g).c.fen(), farbe(g, ich)) : partie(g).c.fen(), g.b === ich)}<div><b>${nm(gegner(g))}</b><span class="stat">${g.turn === ich ? 'Du bist dran' : 'Wartet auf Zug'}</span><small>${g.modus ? `${modusName(g)}, ` : ''}Zug ${Math.floor(g.n / 2) + 1}, ${g.tc && g.n > 1 ? wann(g.last) : frist(g)}</small>${ungelesen(id) ? `<span class="neuchat">${ungelesen(id) === 1 ? 'Neue Nachricht' : `${ungelesen(id)} neue Nachrichten`}</span>` : ''}</div></a>`).join('')}</div>` : ''}
    ${tagwerk()}${hinweise()}
    ${wart ? `<h2>Wartet auf andere</h2><ul class="liste">${wart}</ul>` : ''}
    ${offene.length ? `<h2>Offene Ergebnisse</h2><p class="klein">Nur Verwalter und Stellvertreter sehen das. Bestätige, wenn der Gegner es vergisst.</p><ul class="liste">${offene.map(([id, g]) => `<li><div><b>${nm(g.w)} ${g.res === '1/2-1/2' ? '½ : ½' : g.res.replace('-', ' : ')} ${nm(g.b)}</b><p>eingetragen von ${nm(g.by)}, ${wann(g.end)}</p></div><div class="reihe"><button class="b" data-a="verwerfen" data-v="${esc(id)}">Löschen</button><button class="b" data-a="bestaetigen" data-v="${esc(id)}">Bestätigen</button></div></li>`).join('')}</ul>` : ''}
    ${ges.length ? `<h2>Gesucht</h2><p class="klein">Wer sie als Nächstes in einer gewerteten Partie schlägt, kassiert das Kopfgeld.</p><div class="steckbriefe">${ges.map(steckbrief).join('')}</div>` : ''}
    ${wettListe()}${andere.length ? `<h2>Zuschauen</h2><ul class="liste">${andere.map(([id, g]) => `<li><a href="#spiel-${esc(id)}"><b>${nm(g.w)}</b> gegen <b>${nm(g.b)}</b></a><small>${Ta.wettbar(g) && !S.players[ich]?.taler?.wette?.[id] ? 'Wetten offen' : `Zug ${Math.floor(g.n / 2) + 1}`}</small></li>`).join('')}</ul>` : ''}
  </section><section><h2>Mitspieler</h2>${leute.length ? `<ul class="liste leute">${leute.map(p => `<li>${pbild(p, '', true)}<a href="#spieler-${esc(p)}"><b>${nm(p)}</b>${platz(p) === 1 ? krone : ''} <span class="z">${platz(p) > 1 ? `Platz ${platz(p)}` : ''}</span>${beiname(p)}${bilanzText(p) ? `<small class="bil">du ${bilanzText(p)}</small>` : ''}${zuletzt(p) ? `<small class="bil">${zuletzt(p)}</small>` : ''}</a><button class="b" data-a="fordern" data-v="${esc(p)}">${gefordert(p) ? 'Gefordert' : 'Fordern'}</button></li>`).join('')}</ul>` : '<p class="leer">Noch niemand da. Schick der Dienstgruppe den Link und den Gruppencode.</p>'}
  <button class="b breit" data-a="einladen">Link teilen</button><a class="b breit" href="#ideen">Idee vorschlagen oder Fehler melden</a>${S.admin === ich || Ab.umfragen(S.players, S.admin).some(u => !u.ende) ? '<a class="b breit" href="#abstimmung">Abstimmung</a>' : ''}</section></main>`;
}
akt.einladen = () => teile('Komm in unser Dienstgruppenschach! Den Gruppencode bekommst du von mir.');

const form = l => `<span class="form" aria-label="Letzte Partien: ${l.join(' ')}">${l.map(x => `<i class="${x}">${x}</i>`).join('')}</span>`;
const reiter = h => `<div class="reiter" role="navigation" aria-label="Wertungen">${[['rangliste', 'Thron'], ['elo', 'Elo'], ['turnier', 'Turnier']].map(([k, t]) => `<a href="#${k}"${h === k ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</div>`;
const suz = x => `${x.s} S, ${x.u} U, ${x.n} N`;
function vThron() {
  const f = folge(), [k, ...rest] = f, jetzt = store.now(), m = Eh.monat(jetzt), zeit = Eh.thronzeit(L, m, jetzt), alt = Eh.meister(L, jetzt), t = titel(), mein = platz(ich) || Infinity;
  const sitz = L.thron.at(-1), stat = p => { const s = W.stats[p]; return `${suz(s)}, Elo ${s.elo}`; }, chronik = L.thron.filter(x => x.vorher).slice(-5).reverse();
  return `<main><h1>Thron</h1>${reiter('rangliste')}${k ? `<a class="erster" href="#spieler-${esc(k)}">${an(k).bild ? pbild(k, 'gr') : figur('w', 'k')}<div><span>Auf dem Thron</span><b>${nm(k)}</b>${beiname(k)}${kopfAuf(k) ? `<small class="kg">Kopfgeld ${taler(kopfAuf(k))}</small>` : ''}<small>${sitz.p === k ? `seit ${tage(jetzt - sitz.von).replace('Tage', 'Tagen').replace('unter 1 Tag', 'heute')}` : ''}</small>${form(W.stats[k].letzte)}</div><strong>${krone}</strong></a>
    ${k !== ich ? `<button class="b voll breit gross" data-a="fordern" data-v="${esc(k)}">Um den Thron spielen</button>` : ''}
    ${L.faellig && f[1] && sitz.p === k ? `<p class="frist">${k === ich ? 'Spielst du' : `Spielt ${nm(k)}`} bis ${new Date(L.faellig).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })} keine Partie, geht der Thron an ${f[1] === ich ? 'dich' : nm(f[1])}.</p>` : ''}
    <ol class="rang leiter">${rest.map((p, i) => `<li${p === ich ? ' class="ich"' : ''}><a href="#spieler-${esc(p)}"><span class="pl">${i + 2}</span>${pbild(p)}<span class="wer"><b>${nm(p)}${t[p] ? pokal(t[p][0].art) : ''}</b>${beiname(p)}<small>${stat(p)}</small>${kopfAuf(p) ? `<small class="kg">Kopfgeld ${taler(kopfAuf(p))}</small>` : ''}</span></a>${i + 2 < mein && p !== ich ? `<button class="b" data-a="fordern" data-v="${esc(p)}">${gefordert(p) ? 'Gefordert' : 'Fordern'}</button>` : ''}</li>`).join('')}</ol>` : '<p class="leer">Der Thron ist noch leer. Wer die erste Partie gewinnt, setzt sich darauf.</p>'}
    <h2>So geht’s</h2><p>Schlägst du jemanden, der über dir steht, nimmst du sofort seinen Platz ein. Alle dazwischen rutschen einen Platz nach unten. Bei Remis bleibt alles, wie es ist. Mit einem einzigen Sieg gegen die Nummer 1 sitzt du also auf dem Thron.</p><p class="klein">Neue steigen mit ihrer ersten Partie unten ein. Wer auf dem Thron 14 Tage nicht spielt, verliert ihn an Platz 2, sobald der seitdem gespielt hat.</p>
    ${zeit.length ? `<h2>Pokal im ${esc(Eh.monatsname(m))}</h2><p>Den Pokal bekommt, wer diesen Monat am längsten auf dem Thron sitzt.</p><ul class="liste">${zeit.map(x => `<li><div><b>${nm(x.p)}</b></div><span class="z">${tage(x.ms)}</span></li>`).join('')}</ul>` : ''}
    ${chronik.length ? `<h2>Letzte Thronwechsel</h2><ul class="liste">${chronik.map(x => `<li>${x.id ? `<a href="#spiel-${esc(x.id)}"><b>${nm(x.p)}</b> hat <b>${nm(x.vorher)}</b> gestürzt</a>` : `<div><b>${nm(x.p)}</b> übernimmt, <b>${nm(x.vorher)}</b> hat zu lange pausiert</div>`}<small>${wann(x.von)}</small></li>`).join('')}</ul>` : ''}
    ${alt.length ? `<h2>Bisherige Meister</h2><ul class="liste">${alt.map(a => `<li>${pokal('monat')}<div style="order:1"><b>${nm(a.p)}</b><p>${Eh.monatsname(a.monat)}, ${tage(a.ms)} auf dem Thron</p></div></li>`).join('')}</ul>` : ''}</main>`;
}
let paarAlle = false; akt.paaralle = () => { paarAlle = !paarAlle; render(); };
const halb = x => String(x).replace(/^0\.5$/, '½').replace('.5', '½');
function vTurnier() {
  const admin = leitung(), l = Object.entries(turniere()).sort(([, a], [, b]) => (a.status === 'ende') - (b.status === 'ende') || b.neu - a.neu);
  return `<main><h1>Turnier</h1>${reiter('turnier')}${l.map(([id, t]) => {
    if (t.status === 'offen') { const da = gemeldetFuer(id), mit = da.includes(ich); return `<section class="turnier"><h2>${esc(t.name)}</h2><p>Die Anmeldung läuft. Jeder spielt einmal gegen jeden.</p><p>${da.length ? `Dabei (${da.length}): ${da.map(nm).join(', ')}` : 'Noch niemand angemeldet.'}</p><div class="reihe links">${mit ? `<button class="b" data-a="absagen" data-v="${esc(id)}">Abmelden</button>` : `<button class="b voll" data-a="mitmachen" data-v="${esc(id)}">Mitmachen</button>`}${admin ? `<button class="b voll" data-a="turnierstart" data-v="${esc(id)}">Turnier starten</button><button class="b" data-a="turnierweg" data-v="${esc(id)}">Löschen</button>` : ''}</div></section>`; }
    const s = Eh.turnierStand(t, W), mein = s.paare.filter(p => !p.g && (p.a === ich || p.b === ich)).map(p => p.a === ich ? p.b : p.a), offenP = s.paare.filter(p => !p.g && p.a !== ich && p.b !== ich), laeuft = p => Object.entries(S.games).find(([, g]) => g.status === 'live' && !g.modus && dabei(g) && gegner(g) === p && g.start >= t.start)?.[0];
    return `<section class="turnier"><h2>${esc(t.name)}</h2>${s.sieger.length ? `<p class="sieger">${pokal('turnier')}<b>${s.sieger.map(nm).join(' und ')}</b> ${s.sieger.length > 1 ? 'gewinnen' : 'gewinnt'} das Turnier</p>` : s.fertig ? '<p>Beendet, ohne Sieger.</p>' : `<p>${s.paare.length - s.offen} von ${s.paare.length} Partien gespielt</p><progress max="${s.paare.length}" value="${s.paare.length - s.offen}"></progress>`}
      <ol class="rang">${s.tabelle.map(x => `<li${x.p === ich ? ' class="ich"' : ''}><a href="#spieler-${esc(x.p)}"><span class="pl">${x.platz}</span><span class="wer"><b>${nm(x.p)}</b><small>${suz(x)}</small></span><strong>${halb(x.pkt)}</strong></a></li>`).join('')}</ol>
      ${!s.fertig && mein.length ? `<h3>Deine offenen Partien</h3><ul class="liste">${mein.map(p => { const g = laeuft(p); return `<li><div><b>${nm(p)}</b></div>${g ? `<a class="b" href="#spiel-${esc(g)}">Läuft, zur Partie</a>` : `<button class="b" data-a="eintragen" data-v="${esc(p)}">Eintragen</button><button class="b voll" data-a="fordern" data-v="${esc(p)}">${gefordert(p) ? 'Gefordert' : 'Fordern'}</button>`}</li>`; }).join('')}</ul>` : ''}
      ${!s.fertig && offenP.length ? `<h3>${mein.length ? 'Weitere offene' : 'Offene'} Paarungen</h3><p>${(paarAlle ? offenP : offenP.slice(0, 8)).map(p => `${nm(p.a)} – ${nm(p.b)}`).join('<br>')}</p>${offenP.length > 8 ? `<button class="b" data-a="paaralle">${paarAlle ? 'Weniger zeigen' : `Alle ${offenP.length} zeigen`}</button>` : ''}` : ''}
      ${!s.fertig ? '<p class="klein" style="margin-top:12px">Es zählt eure erste Partie nach dem Turnierstart, online oder am Brett. Bei Gleichstand entscheidet, wer gegen die Stärkeren gepunktet hat.</p>' : ''}
      ${admin ? `<div class="reihe links">${!s.fertig ? `<button class="b" data-a="turnierende" data-v="${esc(id)}">Jetzt beenden</button>` : ''}<button class="b" data-a="turnierweg" data-v="${esc(id)}">Löschen</button></div>` : ''}</section>`;
  }).join('') || `<p class="leer">Gerade gibt es kein Turnier.${admin ? '' : ' Der Verwalter kann eines anlegen.'}</p>`}${admin ? '<button class="b voll breit" data-a="turnierneu">Neues Turnier</button>' : ''}</main>`;
}
function vRang() {
  const t = titel();
  const r = rang();
  const [eins, ...rest] = r.gewertet;
  const zahl = p => { const s = W.stats[p]; return `${s.s} S, ${s.u} U, ${s.n} N`; };
  return `<main><h1>Elo-Rangliste</h1>${reiter('elo')}${eins ? `<a class="erster" href="#spieler-${esc(eins)}">${figur('w', 'k')}<div><span>Platz 1</span><b>${nm(eins)}${t[eins] ? pokal(t[eins][0].art) : ''}</b><small>${zahl(eins)}</small>${form(W.stats[eins].letzte)}</div><strong>${elo(eins)}</strong></a>
    <ol class="rang">${rest.map(p => `<li${p === ich ? ' class="ich"' : ''}><a href="#spieler-${esc(p)}"><span class="pl">${r.plaetze[p]}</span><span class="wer"><b>${nm(p)}${t[p] ? pokal(t[p][0].art) : ''}</b><small>${zahl(p)}</small></span>${form(W.stats[p].letzte)}<strong>${elo(p)}</strong></a></li>`).join('')}</ol>`
    : '<p class="leer">Noch keine gewertete Partie. Nach dem ersten Ergebnis steht hier die Rangliste.</p>'}
    ${r.ohne.length ? `<h2>Noch ohne Partie</h2><p>${r.ohne.map(p => `<a href="#spieler-${esc(p)}">${nm(p)}</a>`).join(', ')}</p>` : ''}
    <p class="klein">Elo zeigt, wer auf Dauer am stärksten ist. Alle starten mit ${START} Punkten. In den ersten 10 Partien bewegt sich die Wertung doppelt so stark, damit sich jeder schnell einpendelt.</p></main>`;
}
const verlauf = p => [...W.liste, ...W.spass, ...Object.entries(geteilt())].filter(([, g]) => !p || g.w === p || g.b === p).sort(([, a], [, b]) => b.end - a.end);
const zeile = ([id, g]) => { const d = W.delta[id]; return `<li><a href="#spiel-${esc(id)}"><span class="paar"><b class="${g.res === '1-0' ? 'sieg' : ''}">${nm(g.w)}</b><small>${d ? vorz(d.w) : ''}</small></span><strong>${g.res === '1/2-1/2' ? '½ : ½' : g.res.replace('-', ' : ')}</strong><span class="paar re"><b class="${g.res === '0-1' ? 'sieg' : ''}">${nm(g.b)}</b><small>${d ? vorz(d.b) : ''}</small></span><small class="info">${g.kind === 'real' ? 'Am Brett' : g.kind === 'bot' ? `Gegen Bot${g.modus ? `, ${modusName(g)}` : ''}, ohne Wertung` : (g.modus ? `Spaßpartie ${modusName(g)}, ` : 'Online, ') + grund(g)} · ${wann(g.end)}</small></a></li>`; };
let letztesSpiel = null, mehr = 40; akt.mehr = () => { mehr += 40; render(); };
let nurMeine = false;
const vPartien = () => { const alle = verlauf(), l = nurMeine ? verlauf(ich) : alle; return `<main><h1>Partien</h1>${alle.length ? `<div class="reiter wahl2">${[['', 'Alle'], ['ich', 'Meine']].map(([v, t]) => `<button type="button" data-a="partienwahl" data-v="${v}" aria-pressed="${nurMeine === !!v}">${t}</button>`).join('')}</div>` : ''}${l.length ? `<ul class="partien">${l.slice(0, mehr).map(zeile).join('')}</ul>${l.length > mehr ? '<button class="b breit" data-a="mehr">Ältere anzeigen</button>' : ''}` : `<p class="leer">${nurMeine ? 'Hier erscheinen deine beendeten Partien.' : 'Hier erscheinen alle beendeten Partien, online und am Brett.'}</p>`}</main>`; };

function kurve(v) {
  if (v.length < 3) return '';
  const lo = Math.min(...v), hi = Math.max(...v), y = e => 92 - (e - lo) / (hi - lo || 1) * 72, x = i => 2 + i / (v.length - 1) * 296;
  const pts = v.map((e, i) => `${x(i).toFixed(1)},${y(e).toFixed(1)}`).join(' ');
  return `<figure class="kurve"><svg viewBox="0 0 300 100" preserveAspectRatio="none" role="img" aria-label="Elo-Verlauf von ${v[0]} bis ${v.at(-1)}"><polygon points="2,100 ${pts} 298,100"/><polyline points="${pts}"/></svg><figcaption><span>Tiefststand <b>${lo}</b></span><span>Höchststand <b>${hi}</b></span></figcaption></figure>`;
}
let erfAlle = false; akt.erfalle = () => { erfAlle = !erfAlle; render(); };
function erfolgTeil(p, hat, stand) {
  const alle = Object.entries(Eh.ERFOLGE), nah = k => stand[k] ? stand[k][0] / stand[k][1] : 0, da = alle.filter(([k]) => hat.has(k)).sort(([, a], [, b]) => b[2] - a[2]);
  const offen_ = p === ich ? alle.filter(([k]) => !hat.has(k)).sort(([a, x], [b, y]) => !!x[4] - !!y[4] || nah(b) - nah(a) || x[2] - y[2]) : [], zeig = erfAlle ? offen_ : offen_.slice(0, 6);
  const karte = ([k, [n, wie, st, , geheim]]) => { const zu = !hat.has(k), v = zu && stand[k]; return `<li class="${zu ? '' : 'hat s' + st}">${medaille(k, zu)}<div><b>${zu && verdeckt(geheim) ? 'Geheim' : n}</b><small>${zu && verdeckt(geheim) ? 'Findest du nur beim Spielen heraus' : wie}${zu && geheim && !verdeckt(geheim) ? '. Für alle anderen geheim' : ''}</small>${v ? `<span class="balken"><i style="width:${v[0] / v[1] * 100}%"></i></span><small>${v[0]} von ${v[1]}${k[0] === 'e' ? ' Elo-Punkten' : ''}</small>` : ''}</div></li>`; };
  return `<h2>Erfolge <small>${hat.size} von ${alle.length}</small></h2><p class="stufen">${[3, 2, 1].map(st => `<span class="s${st}"><i></i>${da.filter(([, x]) => x[2] === st).length} ${STUFE[st]}</span>`).join('')}</p>
    ${da.length ? `<ul class="erfolge">${da.map(karte).join('')}</ul>` : p === ich ? '' : '<p class="leer">Noch keine.</p>'}
    ${zeig.length ? `<h3>${erfAlle ? 'Noch offen' : 'Als Nächstes'}</h3><ul class="erfolge">${zeig.map(karte).join('')}</ul>` : ''}${offen_.length > 6 ? `<button class="b breit" data-a="erfalle">${erfAlle ? 'Weniger zeigen' : `Alle ${offen_.length} offenen zeigen`}</button>` : ''}`;
}
const pushTeil = () => `<h2>Benachrichtigungen</h2><p class="klein">${pushAn() ? 'Auf diesem Gerät eingeschaltet.' : 'Auf diesem Gerät ausgeschaltet.'}</p><div class="reihe links">${pushAn() ? '<button class="b" data-a="pushwahl">Worüber?</button><button class="b" data-a="pushtest">Test senden</button><button class="b" data-a="pushaus">Ausschalten</button>' : '<button class="b voll" data-a="pushhilfe">Einschalten</button>'}</div>`;
// Alles, was man für sich selbst einstellt, an einer Stelle; rechts steht, was gerade gilt
function vEinstellungen() {
  const p = S.players[ich] || {}, z = (a, t, w, k = '') => `<li><button type="button" data-a="${a}"><b>${t}</b>${k ? `<small>${k}</small>` : ''}<span>${w}</span></button></li>`;
  return `<main><p><a href="#spieler-${esc(ich)}">Zurück zum Profil</a></p><h1>Einstellungen</h1><ul class="einst">
    ${z('fragen', 'Züge bestätigen', { ohne: 'Nur ohne Uhr', immer: 'Immer' }[p.fragen] || 'Aus', 'Vor dem Abschicken noch einmal nachfragen')}
    ${z('ruhe', 'Reaktionen', { zu: 'Nur vom Gegner', alle: 'Keine' }[ruhe(ich)] || 'Alle', 'Emojis und Zurufe während der Partie')}
    ${z('ton', 'Töne', merke.get('ton') === 'aus' ? 'Aus' : 'An', 'Nur auf diesem Gerät')}
    ${z('zuletzt', 'Zuletzt online', p.zuletzt === 'an' ? 'Sichtbar' : 'Ausgeblendet', 'Ob die anderen sehen, wann du da warst')}
    ${z('name', 'Name', nm(ich))}
    <li><a href="#design"><b>Design</b><small>Farben, Brett, Figuren und Animationen</small><span>Ansehen</span></a></li></ul>
    ${dienst() ? pushTeil() : ''}
    <h2>Dieses Gerät</h2><div class="reihe links"><button class="b" data-a="abmelden">Abmelden</button></div></main>`;
}
function vSpieler(p) {
  if (!S.players[p]) return '<main><p class="leer">Diesen Spieler gibt es nicht.</p></main>';
  const s = W.stats[p], l = verlauf(p);
  const bil = p !== ich && bilanzText(p), t = titel()[p] || [], { hat, stand } = meinStand(p);
  const chef = S.admin === ich, admin = leitung(), verw = darfBei(p);
  return `<main><div class="profil">${pbild(p, 'gr')}<div><h1${name(p).split(/[\s-]/).some(x => x.length > 8) ? ' class="lang"' : ''}>${nm(p)}${platz(p) === 1 ? krone : ''}</h1>${beiname(p)}${hiess(S.players[p].taler, store.now()) ? `<p>Hieß vorher ${esc(hiess(S.players[p].taler, store.now()))}</p>` : ''}<p>${platz(p) ? platz(p) === 1 ? 'Sitzt auf dem Thron' : `Platz ${platz(p)} in der Thronfolge` : 'Noch ohne Wertung'}${s ? `, ${s.s} ${s.s === 1 ? "Sieg" : "Siege"}, ${s.u} Remis, ${s.n} ${s.n === 1 ? "Niederlage" : "Niederlagen"}` : ''}</p>${p === ich ? '' : online(p) ? '<p>Gerade online</p>' : zuletzt(p) ? `<p>${zuletzt(p).replace('z', 'Z')}</p>` : ''}${bil ? `<p>Du gegen ${nm(p)}: <b>${bil}</b></p>` : ''}${kopfAuf(p) ? `<p class="kg">Kopfgeld ${taler(kopfAuf(p))}</p>` : ''}</div><strong>${elo(p)}${chef ? `<small class="ptaler">${taler(guthaben(p))}</small>` : ''}</strong></div>
    ${s ? kurve(s.verlauf) : ''}
    <div class="reihe links">${p === ich ? `<a class="b voll" href="#einstellungen">Einstellungen</a><a class="b" href="#ideen">Ideen und Fehler</a><button class="b" data-a="neues">Was ist neu?</button><button class="b" data-a="tour">Einführung ansehen</button>` : `<button class="b voll" data-a="fordern" data-v="${esc(p)}">Herausfordern</button><button class="b" data-a="eintragen" data-v="${esc(p)}">Ergebnis eintragen</button><button class="b" data-a="gabe" data-v="${esc(p)}">Taler schenken</button><button class="b" data-a="kopfgeld" data-v="${esc(p)}">Kopfgeld aussetzen</button>`}</div>
    ${t.length ? `<h2>Pokale</h2><ul class="pokale">${t.map(x => `<li>${pokal(x.art)}<b>${x.art === 'monat' ? 'Meister' : 'Turniersieg'}</b><small>${esc(x.text)}</small></li>`).join('')}</ul>` : ''}
    ${ordenTeil(p)}
    ${beuteTeil(p)}
    ${erfolgTeil(p, hat, stand)}
    ${l.length ? `<h2>Letzte Partien</h2><ul class="partien">${l.slice(0, 15).map(zeile).join('')}</ul>` : ''}
    ${admin ? `<h2>Verwaltung</h2><p class="klein">${chef ? `Nur du siehst das, weil du die App eingerichtet hast.${vertritt(p) ? ` ${nm(p)} ist dein Stellvertreter.` : ''}${p === ich ? '' : ' Die Taler oben beim Elo siehst auch nur du.'}` : verw ? 'Du siehst das als Stellvertreter.' : `${nm(p)} ist Verwalter. Name und PIN kannst du hier nicht ändern.`}</p><div class="reihe links"><button class="b" data-a="schenken" data-v="${esc(p)}">Taler und Titel vergeben</button>${verw ? `<button class="b" data-a="pinweg" data-v="${esc(p)}">PIN zurücksetzen</button>` : ''}${p === ich || !verw ? '' : `<button class="b" data-a="nameweg" data-v="${esc(p)}">Name ändern</button><button class="b" data-a="bann" data-v="${esc(p)}">${S.players[p].off === 'bann' ? 'Bann aufheben' : S.players[p].off ? 'Wieder anzeigen' : 'Bannen'}</button>`}${chef && p !== ich ? `<button class="b" data-a="vertreter" data-v="${esc(p)}">${vertritt(p) ? 'Nicht mehr Stellvertreter' : 'Zum Stellvertreter machen'}</button>` : ''}${chef && p === ich ? `<a class="b" href="#konten">Taler von allen</a><button class="b" data-a="sicherung">Sicherung herunterladen</button><button class="b" data-a="gruppencode">Neuer Gruppencode</button>${PUSH_EINRICHTEN || dienst() ? `<button class="b" data-a="pushsetup">Benachrichtigungen ${dienst() ? 'verwalten' : 'einrichten'}</button>` : ''}` : ''}</div>${chef && p === ich ? `<p class="klein" style="margin-top:10px">${merke.get('sicherung') ? `Letzte Sicherung auf diesem Gerät: ${wann(+merke.get('sicherung'))}.` : 'Auf diesem Gerät gibt es noch keine Sicherung.'}</p>` : ''}` : ''}</main>`;
}

const WERT = { p: 1, n: 3, b: 3, r: 5, q: 9 };
// Beim ersten Öffnen einer frischen Partie: Schnitt durchs Brett mit dem Design des Gegners, einmal je Partie
let startEnde = null;
function startSchnitt() {
  const id = offen, g = S.games[id], el = $('#spiel #brett'), k = 'start-' + ich;
  if (!g || dreiAn(g) || !el || g.kind !== 'online' || g.status !== 'live' || g.n > 1 || !dabei(g) || dlg.open || document.hidden || Fx.stufe() === 'aus') return;
  const war = (merke.get(k) || '').split(',').filter(Boolean); if (war.includes(id)) return;
  merke.set(k, [...war, id].slice(-40).join()); startEnde?.(); startEnde = schnitt(el, S.players[gegner(g)]?.stil);
}
function spielBild() {
  const id = offen, g = hole(id), el = $('#spiel'); if (!g || !el) return;
  const P = partie(g), n = P.zuege.length, i = ply ?? n, live = g.status === 'live', d = W.delta[id];
  const unten = (g.b === ich) !== drehung ? 'b' : 'w', oben = unten === 'w' ? 'b' : 'w';
  const c = i === n ? P.c : new Chess(P.fens[i]);
  // Im Nebel sieht man während der Partie nur, was die eigenen Figuren erreichen
  const meine_ = live && g.modus === 'nebel' && dabei(g) ? farbe(g, ich) : null, seh = meine_ && Mo.sicht(P.fens[i], meine_), zeigFen = seh ? Mo.nebelFen(P.fens[i], meine_, seh) : P.fens[i];
  const lz = i ? P.zuege[i - 1] : null, letzter = lz && (!seh || lz.color === meine_) ? [lz.from, lz.to] : null, dr = f => g.modus === 'drei' ? `<small class="dr">${Mo.schachs(P.zuege.slice(0, i), f)} von 3 Schachs</small>` : '';
  let mat = 0; if (!seh) for (const x of P.fens[i].split(' ')[0]) if (WERT[x.toLowerCase()]) mat += WERT[x.toLowerCase()] * (x < 'a' ? 1 : -1);
  // Geschlagene Figuren, Bauern zuerst; daneben der Vorsprung in Punkten
  const beute = (f, m) => {
    const l = seh ? [] : P.zuege.slice(0, i).filter(z => z.color === f && z.captured).map(z => z.captured).sort((a, b) => 'pnbrq'.indexOf(a) - 'pnbrq'.indexOf(b)); if (!l.length && !(m > 0)) return '';
    const gruppen = [...'pnbrq'].map(t => l.filter(x => x === t)).filter(x => x.length);
    return `<button type="button" class="beute" data-a="werte" aria-label="Geschlagen: ${gruppen.map(x => `${x.length} ${FIGNAME[x[0]]}`).join(', ') || 'nichts'}${m > 0 ? `, ${m} Punkte Vorsprung` : ''}. Was zählt wie viel?">${gruppen.map(x => `<i>${x.map(t => figur(f === 'w' ? 'b' : 'w', t)).join('')}</i>`).join('')}${m > 0 ? `<b>+${m}</b>` : ''}</button>`;
  };
  const leiste = f => { const p = g[f], m = f === 'w' ? mat : -mat; return `<div class="spieler${live && g.turn === p ? ' zug' : ''}">${pbild(p, '', true)}<div class="mitte">${wer(p, `<b>${nm(p)}</b>${platz(p) === 1 ? krone : ''} <span class="z">${istBot(p) ? '' : elo(p)}</span>`)}${beute(f, m)}</div>${dr(f)}${d ? `<small class="d">${vorz(d[f])} Elo</small>` : ''}${g.tc ? `<time data-uhr="${f}">${uhr(rest(g, f))}</time>` : ''}</div>`; };
  const a = !live && analysen.get(aKey(g))?.fertig, fehlerBei = Object.fromEntries((a?.fehler || []).map(x => [x.zug, x.zeichen])), hierF = a?.fehler?.find(x => x.zug === i);
  $('#oben').innerHTML = leiste(oben); $('#unten').innerHTML = leiste(unten);
  const vs = vorschlagJetzt(id, g), rat = vs ? vs.z.from + vs.z.to : live && i === n && tipp?.id === id && tipp.n === g.n && tipp.zug;
  const fi = film?.id === id && a ? film : null;
  if (fi) { const c = new Chess(fi.fens[fi.j]), m = fi.zuege[fi.j - 1]; setBrett({ fen: fi.fens[fi.j], flip: unten === 'b', letzter: m ? [m.from, m.to] : null, still: !fi.j, matt: false, pfeile: null, schach: c.isCheck() ? c.turn() + 'k' : null, zuege: [] }); }
  else setBrett({ dia: { w: an(g.w).dia, b: an(g.b).dia }, gold: Ta.goldFelder(P.fens[0], P.zuege.slice(0, i), { w: an(g.w).gold, b: an(g.b).gold }), fen: zeigFen, sicht: seh, huegel: g.modus === 'huegel' ? Mo.HUEGEL : null, flip: unten === 'b', letzter, still: ply != null, ende: !live && g.why === 'matt' && !g.art, matt: !seh && c.isCheckmate() && `${name(c.turn() === 'w' ? g.b : g.w)} gewinnt`, pfeile: rat ? [[rat.slice(0, 2), rat.slice(2, 4), 'gut']] : hierF ? [[hierF.gespielt.slice(0, 2), hierF.gespielt.slice(2, 4), 'schlecht'], [hierF.besser.slice(0, 2), hierF.besser.slice(2, 4), 'gut']] : null,
    schach: c.isCheck() && (!seh || c.turn() === meine_) ? c.turn() + 'k' : null, zuege: live && g.turn === ich && P.ok && i === n ? P.c.moves({ verbose: true }) : [] });
  let status = '';
  if (!P.ok) status = '<b>Ungültiger Zug in dieser Partie</b> Bitte beim Verwalter melden.';
  else if (!live) status = `<b>${g.res === '1/2-1/2' ? 'Remis' : `${nm(g.res === '1-0' ? g.w : g.b)} gewinnt`}</b> ${grund(g)}${g.kind === 'bot' || g.modus ? ', ohne Wertung' : ''}${g.trainer ? ', mit Trainer' : g.hilfe ? ', mit zurückgenommenen Zügen' : ''}${aufstieg(id) ? `<span class="auf">${aufstieg(id)}</span>` : ''}${dabei(g) && konto().partie[id] ? `<span class="auf">${taler(`+${konto().partie[id]}`)}${passVon(ich).partie[id] ? ` <a class="passpkt" href="#pass">+${passVon(ich).partie[id]} Passpunkte</a>` : ''}</span>` : ''}${dabei(g) && konto().ohne[id] ? `<span class="ohne">${ohneText(id)}</span>` : g.kind === 'bot' && dabei(g) ? '<span class="ohne">Partien gegen den Bot bringen keine Taler.</span>' : ''}`;
  else if (vs) status = `<b>${zugText(vs.z)}?</b> ${vs.verdacht ? 'Die App fragt nach, falls das ein Versehen beim Entsperren war.' : ''}<span class="zugfrage"><button class="b" data-a="zugnein">Zurück</button><button class="b voll" data-a="zugja">Ziehen</button></span>`;
  else if (g.draw && g.draw !== ich && dabei(g)) status = `<b>${nm(g.draw)} bietet Remis an</b> Ziehen lehnt ab.`;
  else if (g.turn === ich) status = `<b>Du bist dran</b> ${P.c.isCheck() ? 'Du stehst im Schach.' : g.tc && g.n < 2 ? 'Die Uhr startet nach dem ersten Zug beider Seiten.' : g.tc || g.kind === 'bot' ? '' : `${frist(g)} für deinen Zug`.replace('noch', 'Noch')}`;
  else if (istBot(g.turn)) status = `<b>${nm(g.turn)} überlegt</b>`;
  else if (!verbunden && merke.get('unterwegs')?.includes(`"${id}"`)) { unterwegs = id; status = '<b>Zug noch nicht gesendet</b> Er geht raus, sobald du wieder Internet hast, auch wenn du die App schließt und später öffnest.'; }
  else status = `<b>${nm(g.turn)} ist am Zug</b> ${g.draw === ich ? 'Remis ist angeboten.' : g.tc ? '' : frist(g)}`;
  if (!prueft || id !== 'bot') $('#status').innerHTML = status; $('#status').className = live ? g.turn === ich ? 'dran' : '' : 'ende';
  const jk = ['w', 'b'].filter(f => g.joker?.[f]).map(f => g[f] === ich ? 'Du hast deinen Joker eingesetzt.' : `${nm(g[f])} hat den Joker eingesetzt.`).join(' ');
  $('#modus').innerHTML = g.modus && Mo.MODI[g.modus] ? `<span class="mchip">${modusName(g)}</span> ${Mo.MODI[g.modus][1]}${jk ? `<br><b>${jk}</b>` : ''}` : '';
  const wahlB = (a, t, k = '', v = '') => `<button class="b ${k}" data-a="${a}" data-v="${esc(v)}">${t}</button>`;
  $('#knoepfe').innerHTML = g.kind === 'bot' ? (id !== 'bot' ? wahlB('pgn', 'Züge kopieren') + (g.von === ich ? wahlB('botweg', 'Nicht mehr teilen', '', id) : '')
    : live ? wahlB('aufgeben', 'Aufgeben') + (g.n > (g.w === ich ? 0 : 1) ? wahlB('zurueck', 'Zug zurücknehmen') : '') : wahlB('botteilen', 'Ergebnis teilen', 'voll') + wahlB('botneu', 'Neue Partie') + wahlB('pgn', 'Züge kopieren')) : live && dabei(g) ? [
    abgelaufen(g) && g.turn !== ich ? wahlB('sieg', 'Sieg wegen Zeit beanspruchen', 'voll') : '',
    g.modus === 'joker' && g.turn === ich && !g.joker?.[farbe(g, ich)] ? wahlB('joker', 'Joker: Bot fragen', 'voll') : '',
    g.n < 2 ? wahlB('abbrechen', 'Abbrechen') : wahlB('aufgeben', 'Aufgeben'),
    g.draw === ich ? '' : wahlB('remis', g.draw ? 'Remis annehmen' : 'Remis anbieten', g.draw ? 'voll' : ''),
    g.turn !== ich ? wahlB('erinnern', 'Erinnern') : ''].join('') : (dabei(g) && !live ? wahlB('revanche', 'Revanche', 'voll') : '') + wahlB('pgn', 'Züge kopieren') + (leitung() ? wahlB('loeschen', 'Löschen', '', id) : '');
  // Gezogen, und woanders wartet noch jemand: direkt dorthin, am längsten Wartende zuerst
  const w = g.kind === 'online' && dabei(g) && !(live && (g.turn === ich || g.tc)) ? meine().filter(([k, x]) => k !== id && x.turn === ich).sort((x, y) => (x[1].last || 0) - (y[1].last || 0)) : [];
  if (w.length) $('#knoepfe').insertAdjacentHTML('afterbegin', `<a class="b voll" href="#spiel-${esc(w[0][0])}">Nächste Partie${w.length > 1 ? ` (${w.length} warten)` : `: ${nm(gegner(w[0][1]))}`}</a>`);
  if (dreiDarf(g) && !(g.status === 'done' && analysen.has(aKey(g)))) $('#knoepfe').insertAdjacentHTML('beforeend', wahlB('drei', dreiWill() ? 'Normales Brett' : 'Zauberschach'));
  if (!live && n > 3 && P.ok && !['huegel', 'drei'].includes(g.modus) && !analysen.has(aKey(g))) $('#knoepfe [data-a=pgn]')?.insertAdjacentHTML('beforebegin', wahlB('analyse', 'Partie analysieren'));
  $('#reakt').innerHTML = reaktLeiste(g); $('#zuschauer').innerHTML = zuschauerBild(id); if ($('#pchat')) chatBild(id);
  $('#wetten').innerHTML = wettBild(id, g);
  analyseBild(g);
  const zl = $('#zuege'); zl.innerHTML = P.zuege.map((z, k) => `${k % 2 ? '' : `<i>${k / 2 + 1}.</i>`}<button data-a="ply" data-v="${k + 1}"${k + 1 === i ? ' aria-current="true"' : ''}>${esc(seh && z.color !== meine_ ? '???' : seh ? deutsch(z.san).replace(/[+#]/, '') : deutsch(z.san)) + (fehlerBei[k] ? `<sup>${fehlerBei[k]}</sup>` : '')}</button>`).join('') || '<small>Noch kein Zug</small>';
  const cur = zl.querySelector('[aria-current]'); if (cur) { zl.scrollLeft = cur.offsetLeft - zl.clientWidth / 2; zl.scrollTop = cur.offsetTop - zl.clientHeight / 2; }
  for (const [q, v, aus] of [['#anf', 0, !i], ['#zur', i - 1, !i], ['#vor', i + 1, i === n], ['#endl', n, i === n]]) { $(q).dataset.v = v; $(q).disabled = aus; }
}
// Zuschauer tippen, wer gewinnt; alle sehen, wer worauf gesetzt hat
const zahl = q => String(q).replace('.', ',');
// Für alle sichtbar: wer auf wen wie viel setzt, offene zuerst, Entschiedenes noch drei Tage
function wettListe() {
  const l = Ta.wetten(S.players, S.games).filter(x => S.games[x.id] && S.players[x.auf] && x.stand === 'offen').sort((a, b) => b.ts - a.ts).slice(0, 12);
  if (!l.length) return '';
  const wer_ = p => p === ich ? 'Du' : nm(p), auf = p => p === ich ? 'dich' : nm(p);
  return `<h2>Wetten</h2><ul class="liste">${l.map(x => { const g = S.games[x.id]; return `<li><a href="#spiel-${esc(x.id)}"><b>${wer_(x.von)}</b> ${x.von === ich ? 'hast' : 'hat'} ${x.n} auf <b>${auf(x.auf)}</b> gesetzt<small class="bil">gegen ${auf(g.w === x.auf ? g.b : g.w)}, Quote ${zahl(x.q)}</small></a><small>läuft</small></li>`; }).join('')}</ul>`;
}
// Für die Spieler selbst: wer an sie glaubt und wer nicht, mit einem Spruch, der je Wette gleich bleibt
const GEGEN = [n => `${n} hält das wohl für leicht verdientes Geld.`, n => `${n} glaubt nicht an dich. Lässt du dir das gefallen?`, n => `${n} sucht im Laden schon aus, was es dafür gibt.`, () => 'Autsch. Zeit, dass das richtig teuer wird.', n => `Da ist sich ${n} aber sehr sicher.`];
const AUF = [n => `Kein Druck. Nur das Geld von ${n} hängt an dir.`, () => 'Jetzt bloß nicht blamieren.', n => `${n} vertraut dir. Mutig.`, n => `Wenn du verlierst, erklärst du das ${n}.`, () => 'Wenigstens einer glaubt an dich.'];
const wettSpruch = (x, p) => { const l = x.auf === p ? AUF : GEGEN; return l[[...x.id + x.von].reduce((a, c) => a + c.charCodeAt(0), 0) % l.length](name(x.von)); };
const wettSatz = x => { const n = `<b>${nm(x.von)}</b>`, t = taler(x.n), mich = x.auf === ich; return { offen: `${n} setzt ${t} ${mich ? 'auf' : 'gegen'} dich!`, gewonnen: mich ? `${n} hat auf dich gesetzt und dank dir ${taler(`+${x.aus - x.n}`)} verdient.` : `${n} hat gegen dich gesetzt und ${taler(`+${x.aus - x.n}`)} kassiert. Autsch.`, verloren: mich ? `${n} hat auf dich gesetzt und ${t} verloren. Ups.` : `${n} hat gegen dich gesetzt und ${t} verloren. Selbst schuld!`, zurueck: `${n} bekommt den Einsatz zurück.` }[x.stand]; };
// Neue Wetten auf die eigene Partie: groß auf dem Brett, bei Partien mit Uhr nur oben, außerhalb der Partie als Fenster
function wettMelde() {
  if (document.hidden) return; const k = 'wetten-' + ich, kenne = new Set((merke.get(k) || '').split(',')), alle = Ta.wetten(S.players, S.games).filter(x => x.stand === 'offen' && dabei(S.games[x.id])), neu = alle.filter(x => !kenne.has(`${x.id}/${x.von}`));
  if (!neu.length) return; merke.set(k, alle.map(x => `${x.id}/${x.von}`).join()); if (ruhe(ich)) return;
  for (const id of new Set(neu.map(x => x.id))) {
    const l = neu.filter(x => x.id === id).sort((a, b) => b.n - a.n), x = l[0], mehr_ = l.length > 1 ? ` und ${l.length - 1} weitere ${l.length > 2 ? 'Wetten' : 'Wette'}` : '';
    if (offen === id && $('#brett')) {
      if (S.games[id].tc) { zeigeZuruf(x.von, `setzt ${x.n} Taler ${x.auf === ich ? 'auf' : 'gegen'} dich!`, 5000); continue; }
      const b = document.createElement('div'); b.className = `mattband wettband${x.auf === ich ? ' fuer' : ''}`; b.setAttribute('role', 'status');
      b.innerHTML = `<small>${nm(x.von)}${mehr_}</small><b>${x.n} Taler ${x.auf === ich ? 'auf' : 'gegen'} dich!</b><span>${esc(wettSpruch(x, ich))}</span>`; brettEl().append(b);
      ton(...(x.auf === ich ? [784, 988, 1319] : [392, 330, 262])); navigator.vibrate?.([80, 60, 160]); setTimeout(() => b.classList.add('da'), 60); setTimeout(() => b.classList.remove('da'), 4200); setTimeout(() => b.remove(), 4600);
    } else feiere(() => { if (S.games[id]?.status !== 'live') return; ton(...(x.auf === ich ? [784, 988, 1319] : [392, 330, 262])); geldFenster(`<h2>${nm(x.von)} setzt ${x.n} Taler ${x.auf === ich ? 'auf' : 'gegen'} dich!</h2><p>${esc(wettSpruch(x, ich))}</p>${mehr_ ? `<p class="klein">Dazu ${l.length - 1} weitere ${l.length > 2 ? 'Wetten' : 'Wette'}.</p>` : ''}`, 'Zur Partie', 'spiel-' + id, pbild(x.von, 'gr')); }, 800);
  }
}
function wettBild(id, g) {
  if (g.kind !== 'online' || g.modus) return '';
  const l = Ta.wetten(S.players, S.games).filter(x => x.id === id), mein = l.find(x => x.von === ich), offen_ = !dabei(g) && !mein && Ta.wettbar(g); if (!l.length && !offen_) return '';
  if (dabei(g)) return `<section class="wetten meine"><h3>${l.some(x => x.stand === 'offen') ? 'Auf dich wird gewettet' : 'Wetten'}</h3><ul>${l.sort((a, b) => b.n - a.n).map(x => `<li class="${x.auf === ich ? 'fuer' : 'gegen'}">${pbild(x.von, 'kl')}<div>${wettSatz(x)}${x.stand === 'offen' && !ruhe(ich) ? `<small>${esc(wettSpruch(x, ich))}</small>` : ''}</div></li>`).join('')}</ul></section>`;
  const text = x => `${x.von === ich ? '<b>Du</b>' : `<b>${nm(x.von)}</b>`}: ${x.n} auf ${nm(x.auf)}, ${{ offen: `Quote ${zahl(x.q)}`, gewonnen: `gewonnen, ${taler(`+${x.aus - x.n}`)}`, verloren: 'verloren', zurueck: 'Einsatz zurück' }[x.stand]}`;
  return `<section class="wetten"><h3>Wetten</h3>${offen_ ? `<p>Wer gewinnt?</p><div class="reihe">${['w', 'b'].map(f => `<button class="b" data-a="wette" data-v="${f}">${nm(g[f])} <span class="z">${zahl(Ta.quote(elo(g[f]), elo(g[f === 'w' ? 'b' : 'w'])))}</span></button>`).join('')}</div>` : ''}${l.length ? `<ul>${l.map(x => `<li>${text(x)}</li>`).join('')}</ul>` : ''}</section>`;
}
// ---------- Laden ----------
async function rueck(w) {
  const [, k] = wareTeil(w), n = Ta.REGALE.gold[1][k][0], wert = Ta.zurueckWert(w); // Fenster nicht vorher schließen, sonst hält frage() das für „Abbrechen“
  if (!await frage(`${n} zurückgeben? Du bekommst ${wert} Taler, gekostet hat es ${Ta.preisVon(w)}.`, 'Zurückgeben', true)) return;
  const von = S.players[ich]?.taler?.kauf?.[w]; if (!von) return;
  const weg = k.length === 1 ? Object.keys(Ta.GOLD).filter(x => x[0] === k && !hatEinzeln(x)) : [];
  tu({ [`players/${ich}/taler/kauf/${w}`]: null, [`players/${ich}/taler/zurueck/${neueId()}`]: { w, von, ts: store.TS }, ...Object.fromEntries([k, ...weg].map(x => [`players/${ich}/taler/an/gold/${x}`, null])) }, `Zurückgegeben, ${wert} Taler sind wieder da.`);
}
const hatEinzeln = k => !!S.players[ich]?.taler?.kauf?.[`gold-${k}`] || !!gaben().waren[ich]?.has(`gold-${k}`);
// Die eigenen zwei Reihen zum Antippen
const diaBild = () => `<span class="goldp">${figur('w', 'q', 'dia')}${figur('b', 'n', 'dia')}</span>`;
const diaFenster = () => {
  ton(784, 988, 1175, 1568, 1976); navigator.vibrate?.([50, 40, 50, 40, 220]);
  geldFenster('<h2>Diamant freigeschaltet!</h2><p>Deine goldene Armee ist komplett. Ab jetzt kannst du alle 16 Figuren in Diamant spielen, und jeder am Brett sieht es.</p>', 'Später', '', diaBild());
  dlg.querySelector('.reihe').insertAdjacentHTML('afterbegin', '<button type="button" class="b voll" id="gleich">Gleich anlegen</button>'); $('#gleich').onclick = () => { dlg.close(); akt.diamant('an'); };
};
// Vorher sieht das nur der Verwalter, alle anderen bekommen eine Andeutung
const diaFeld = n => { const auf = an(ich).dia; return n < 16 && S.admin !== ich ? '' : `<section class="diafeld">${diaBild()}<div><h3>Diamant</h3><p>${n === 16 ? auf ? 'Alle deine Figuren funkeln in Diamant.' : 'Freigeschaltet, weil du alle 16 in Gold hast.' : 'Geheim, das siehst nur du als Verwalter. Wer alle 16 Figuren in Gold hat, schaltet es frei.'}</p></div>${n === 16 ? `<button class="b" data-a="diamant" data-v="${auf ? 'aus' : 'an'}">${auf ? 'Zurück zu Gold' : 'Diamant anlegen'}</button>` : ''}</section>`; };
function goldBrett() {
  const mein = Object.keys(Ta.GOLD).filter(k => hatWare(ich, 'gold', k)), traeg = an(ich).gold, nach = Object.keys(Ta.GOLD).sort((a, b) => (b[0] === 'p') - (a[0] === 'p')), einzel = f => Object.entries(Ta.GOLD).find(([k]) => k[0] === f)[1][1];
  return `<p>Tippe die Figur an, die golden werden soll. Sie glänzt dann in jeder Partie, egal wohin sie zieht. Mit Schwarz ist es die Figur auf derselben Linie.</p>
    <div class="goldbrett">${nach.map(k => { const [n, preis] = Ta.GOLD[k], da = mein.includes(k), auf = traeg.includes(k), i = 'abcdefgh'.indexOf(k[1]) + (k[0] === 'p' ? 0 : 1); return `<button class="${i & 1 ? 'd' : 'h'}${da ? auf ? ' an' : ' da' : ''}" data-a="ware" data-v="gold-${k}" aria-label="${n}, ${auf ? 'angelegt' : da ? 'gehört dir' : `${preis} Taler`}">${figur('w', k[0], da && (an(ich).dia ? 'dia' : true))}</button>`; }).join('')}</div>
    <p class="goldstand"><b>${mein.length} von 16</b> ${mein.length === 16 ? 'Deine goldene Armee ist komplett.' : 'gehören dir. Wer alle hat, bekommt den Erfolg „Goldene Armee“.'}</p><progress max="16" value="${mein.length}"></progress>${mein.length < 16 ? '<p class="klein">Man munkelt, dass danach noch etwas kommt …</p>' : ''}${diaFeld(mein.length)}
    <ul class="liste lohn">${[['p', 'Bauer'], ['n', 'Springer'], ['b', 'Läufer'], ['r', 'Turm'], ['q', 'Dame'], ['k', 'König']].map(([f, n]) => `<li><div>${n}</div>${taler(einzel(f))}</li>`).join('')}</ul>
    <p class="klein">Selbst Gekauftes kannst du für die Hälfte zurückgeben, Geschenktes nicht.</p>`;
}
let regal = 'bild';
const EIN = { partien: 'Gewertete Partien', spass: 'Spaßpartien', thron: 'Thron', erfolge: 'Erfolge', pokale: 'Pokale', kopf: 'Kassierte Kopfgelder', wetten: 'Gewonnene Wetten', geschenke: 'Geschenke', trost: 'Trostpäckchen', pass: 'Dienstpass', raetsel: 'Rätsel des Tages', bot: 'Bot des Tages', aufgaben: 'Aufgaben', login: 'Tägliche Belohnung', keks: 'Glückskekse' };
// Lange Wörter an der richtigen Stelle trennbar machen
const trenn = t => t.replace(/(Glücks|Kuchen|Schnecken|Stimmungs|Schwert|Motorrad|Juwelen|Sonnen|Publikums|Ehren|Stehauf|Nacht|Kaffee|Innen|Bauern|Dauer|Taktik|Flucht|Genie|Platz|Blech|Blumen|Groß)(?=[a-zäöüß]{4})/g, '$1\u00ad');
const probeBild = (r, k) => { const t = an(ich); return r === 'bild' ? bildVon({ bild: k }, ich, 'mi') : r === 'rahmen' ? bildVon({ ...t, rahmen: k }, ich, 'mi') : r === 'gold' ? `<span class="goldp">${figur('w', k[0], true)}${figur('b', k[0], true)}</span>` : r === 'orden' ? orden(k) : r === 'emoji' ? `<span class="emob">${Ta.EMOJI[k][2]}</span>` : r === 'design' ? `<svg class="dbild" viewBox="0 0 4 2" aria-hidden="true">${['wk', 'bq', 'wn', 'bb', 'br', 'wp', 'bp', 'wq'].map((x, i) => { const X = i % 4, Y = i >> 2, b = De.BRETTER[De.DESIGNS[k].brett]; return `<rect x="${X}" y="${Y}" width="1" height="1" fill="${(X + Y) % 2 ? b.md : b.mh}"/><image href="${figurBild(De.DESIGNS[k].satz, x)}" x="${X + .04}" y="${Y + .04}" width=".92" height=".92"/>`; }).join('')}</svg>` : r === 'extra' ? `<span class="zbild">${figur('b', 'p')}<b>×${Eh.beute(ich, W).n.p}</b></span>` : `<em class="beiname gr">${trenn(Ta.TITEL[k][0])}</em>`; };
const orden = k => `<span class="orden"><i></i><span>${Ta.ORDEN[k][2]}</span></span>`;
function beuteTeil(p) {
  if (an(p).extra !== 'zaehler') return p === ich && !hatWare(ich, 'extra', 'zaehler') ? '<h2>Beute</h2><p class="leer">Wie viele Bauern und Damen hast du schon geschlagen? Der Beutezähler zeigt es.<br><button class="b" data-a="zumregal" data-v="extra" style="margin-top:12px">Im Laden ansehen</button></p>' : '';
  const x = Eh.beute(p, W), top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0], mit = top(x.mit), geg = top(x.gegen), zeile_ = (a, b) => `<li><div>${a}</div><b>${b}</b></li>`;
  return `<h2>Beute</h2><ul class="beutezahl">${[...'pnbrq'].map(t => `<li aria-label="${x.n[t]} ${FIGNAME[t]}">${figur('b', t)}<b>${x.n[t]}</b></li>`).join('')}<li aria-label="${x.matt} Könige mattgesetzt">${figur('b', 'k')}<b>${x.matt}</b></li></ul>
    ${x.summe ? `<ul class="liste beuteliste">${zeile_('Figuren zusammen', x.summe)}${zeile_('Wert in Punkten', x.punkte)}${zeile_('Schlägt am häufigsten', `${FIGNAME[mit[0]]}, ${mit[1]}-mal`)}${S.players[geg[0]] ? zeile_('Meiste Beute gegen', `${nm(geg[0])}, ${geg[1]}`) : ''}<li><a href="#spiel-${esc(x.beste.id)}">Beste Partie</a><b>${x.beste.n} ${x.beste.n === 1 ? 'Figur' : 'Figuren'}</b></li></ul>` : '<p class="leer">Noch nichts geschlagen.</p>'}
    <p class="klein">Aus ${x.partien} beendeten Online-${x.partien === 1 ? 'Partie' : 'Partien'}. Beim König zählen die Mattsiege.</p>`;
}
function ordenTeil(p) {
  const m = {}; for (const x of gaben().l) if (x.an === p && x.ware?.startsWith('orden-')) (m[x.ware.slice(6)] ??= []).push(x); const l = Object.entries(m); if (!l.length) return '';
  return `<h2>Orden</h2><ul class="orden-liste">${l.map(([k, v]) => `<li>${orden(k)}<div><b>${Ta.ORDEN[k][0]}${v.length > 1 ? ` ×${v.length}` : ''}</b><small>von ${[...new Set(v.map(x => x.von))].map(nm).join(', ')}</small>${v[0].grund ? `<small>„${esc(v[0].grund)}“</small>` : ''}</div></li>`).join('')}</ul>`;
}
const wareTeil = w => { const i = w.indexOf('-'); return [w.slice(0, i), w.slice(i + 1)]; }, wareName = w => { const [r, k] = wareTeil(w), n = Ta.REGALE[r][1][k][0]; return r === 'titel' ? `Titel „${n}“` : n; };
const aktiv = (r, k) => r === 'design' ? De.stil.d === k : r === 'gold' ? an(ich).gold.some(x => x === k || x[0] === k) : an(ich)[r] === k;
// ---------- Dienstpass ----------
const tageText = n => n === 1 ? 'nur noch heute' : `noch ${n} Tage`;
const passBalken = x => x.stufe >= Ps.STUFEN ? 100 : x.punkte % Ps.JE_STUFE;
const passLohn = x => typeof x === 'number' ? `<span class="lohnbild">${muenze}</span><b>${x} Taler</b>` : (([r, k]) => `<span class="lohnbild">${r === 'titel' ? '<span class="schild">Titel</span>' : probeBild(r, k)}</span><b>${trenn(Ta.REGALE[r][1][k][0])}</b>`)(wareTeil(x));
function vPass() {
  const t = store.now(), da = Ps.laeuft(t), P = passVon(ich), x = P.jetzt, m = da ? P.monat : Ps.ERSTE, th = Ps.thema(m), voll = x.stufe >= Ps.STUFEN, wR = Ps.wocheRest(t);
  const feld = (st, spur) => {
    const l = th[spur][st]; if (!l) return '<div class="stufenfeld leer_"></div>';
    const erreicht = da && x.stufe >= st, hab = erreicht && (spur === 'frei' || x.gold), ware = typeof l === 'string', text = `${hab ? 'Bekommen' : spur === 'gold' && !x.gold ? 'Goldspur' : 'Noch offen'}`;
    return `<${ware ? `button data-a="ware" data-v="${l}"` : 'div'} class="stufenfeld ${spur}${hab ? ' hab' : ''}${ware ? ' gross' : ''}">${passLohn(l)}<small>${hab ? '✓ ' : ''}${text}</small></${ware ? 'button' : 'div'}>`;
  };
  return `<main class="passseite t-${th.k}"><div class="passkopf"><h1>${th.name}</h1><p>Dienstpass ${Eh.monatsname(m)}${da ? `, ${tageText(Ps.restTage(t))}` : ''}</p>
      ${da ? `<div class="passstand"><strong>Stufe ${x.stufe}</strong><span>${voll ? 'Alle Stufen geschafft!' : `noch ${Ps.JE_STUFE - x.punkte % Ps.JE_STUFE} Punkte bis Stufe ${x.stufe + 1}`}</span></div><span class="balken"><i style="width:${passBalken(x)}%"></i></span>` : '<p><b>Start am 1. Januar.</b> Hier siehst du schon, was es zu holen gibt.</p>'}</div>
    ${da && !x.gold ? `<div class="goldspur"><div><b>Goldspur</b><p>Alles in der rechten Spalte dazu, auch für Stufen, die du schon hast.</p></div><button class="b voll" data-a="goldspur">${taler(Ps.GOLDPREIS)}</button></div>` : ''}
    ${da ? `<h2>Aufgaben der Woche <small>${wR === 1 ? 'nur noch heute' : `noch ${wR} Tage`}</small></h2><ul class="liste aufgaben">${P.woche.map(a => `<li class="${a.fertig ? 'fertig' : ''}"><div><b>${a.text}</b><span class="balken"><i style="width:${a.n / a.ziel * 100}%"></i></span><small>${a.fertig ? '✓ Geschafft' : `${a.n} von ${a.ziel}`}</small></div><strong>+${Ps.PKT.aufgabe}</strong></li>`).join('')}</ul>` : ''}
    <h2>Belohnungen</h2><div class="passbahn"><span></span><b>Für alle</b><b class="g">Goldspur${x.gold ? ' ✓' : ''}</b>${Array.from({ length: Ps.STUFEN }, (_, i) => i + 1).map(st => `<span class="stnr${da && x.stufe >= st ? ' hab' : ''}">${st}</span>${feld(st, 'frei')}${feld(st, 'gold')}`).join('')}</div>
    <p class="klein">Was du bekommst, landet sofort bei dir. Bilder, Titel, Rahmen und Designs legst du durch Antippen an.</p>
    <h2>So sammelst du Punkte</h2><ul class="liste lohn">${[['Gewertete Partie', Ps.PKT.partie], ['Sieg, zusätzlich', Ps.PKT.sieg], ['Remis, zusätzlich', Ps.PKT.remis], ['Spaßpartie', Ps.PKT.spass], ['Wochenaufgabe', Ps.PKT.aufgabe]].map(([a, b]) => `<li><div>${a}</div><b>+${b}</b></li>`).join('')}</ul>
    <p class="klein">Jede Stufe braucht ${Ps.JE_STUFE} Punkte. Pro Tag zählen höchstens ${Ps.AM_TAG} Partien, davon ${Ps.PAAR_AM_TAG} gegen dieselbe Person. Sehr kurze Partien ohne Matt zählen nicht. Partien gegen den Bot auch nicht.</p>
    <p class="klein">Am Monatsende beginnt eine neue Saison. Verpasste Bilder, Titel und Rahmen kommen danach in den Laden.</p></main>`;
}
// Der Verwalter hat den Namen geändert: einmal Bescheid geben. Der gemerkte Name für die Anmeldung zieht immer mit
function namenMelde() {
  if (S.players[ich]?.name && merke.get('name') !== name(ich)) merke.set('name', name(ich));
  const v = vomVerwalter(S.players[ich]?.taler); if (!v || merke.get('namev-' + ich) === String(v.ts)) return; merke.set('namev-' + ich, v.ts);
  feiere(() => zeigeDlg(`<h2>Du heißt jetzt ${esc(v.auf)}</h2><p>Der Verwalter hat deinen Namen geändert. Melde dich künftig damit an, deine PIN bleibt gleich.</p><button type="button" class="b voll breit" data-a="zu">Alles klar</button>`), 1200);
}
// Neue Stufen feiern, jede nur einmal pro Gerät. Gemerkt wird die höchste gefeierte Stufe der Saison
function passMelde() {
  const P = passVon(ich), x = P.jetzt, k = 'pass-' + ich, [m, alt] = (merke.get(k) || '').split(' '); if (!Ps.laeuft(store.now())) return;
  const war = m === P.monat ? +alt : 0; if (x.stufe <= war) { if (m !== P.monat) merke.set(k, P.monat + ' 0'); return; }
  merke.set(k, `${P.monat} ${x.stufe}`);
  const th = Ps.thema(P.monat), l = []; for (let st = war + 1; st <= x.stufe; st++) for (const spur of x.gold ? ['frei', 'gold'] : ['frei']) if (th[spur][st]) l.push(th[spur][st]);
  feiere(() => stufenFenster(`Stufe ${x.stufe}!`, l), 1600);
}
function stufenFenster(titel_, l) {
  ton(659, 784, 988, 1319); const geld = l.filter(y => typeof y === 'number').reduce((a, b) => a + b, 0), waren = l.filter(y => typeof y === 'string'), schau_ = waren.at(-1);
  geldFenster(`<h2>${titel_}</h2><p>Dienstpass „${Ps.thema(passVon(ich).monat).name}“${l.length ? `. Neu für dich: <b>${[...waren.map(wareName), ...geld ? [`${geld} Taler`] : []].join(', ')}</b>` : ''}</p>`, 'Zum Dienstpass', 'pass', schau_ && probeBild(...wareTeil(schau_)));
}
// ---------- Zauberschach ----------
// Das 3D-Brett wird erst geladen, wenn es jemand öffnet. Ob es an ist, gilt je Gerät
let drei = null, dreiKaputt = false;
const dreiHat = () => hatWare(ich, 'spezial', 'steinschach'), dreiGast = g => !dreiHat() && g.kind === 'online' && dabei(g) && hatWare(gegner(g), 'spezial', 'steinschach'), dreiWill = () => dreiHat() ? merke.get('drei') !== 'aus' : merke.get('dreigast') === 'an';
// Besitzt es einer der beiden, dürfen in dieser Partie beide darauf spielen
const dreiDarf = g => (dreiHat() || dreiGast(g)) && !dreiKaputt && !['nebel', 'huegel'].includes(g.modus);
const dreiAn = g => dreiDarf(g) && dreiWill() && !(g.status === 'done' && analysen.has(aKey(g)));
const brettEl = () => $('.raum3d.da') || $('#brett'), ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
async function dreiLade(el) {
  const p = document.createElement('p'); p.className = 'meissel'; p.setAttribute('role', 'status'); p.textContent = 'Statuen werden gemeißelt …'; el.append(p);
  try {
    const M = await import('./drei/spiel.js'), B = await M.lade({ ruhig: ruhig(), verloren: () => { drei = null; $('.tisch .raum3d')?.remove(); if ($('#spiel')) spielBild(); else if ($('#schau3')) zauberRuhe(); } }, x => { p.textContent = `Statuen werden gemeißelt … ${Math.round(x * 100)} %`; });
    if (!el.isConnected) return null; p.remove(); el.classList.add('da'); el.prepend(B.el); B.hin(el); B.klang.an(merke.get('ton') !== 'aus'); return { M, B };
  } catch (e) { console.error(e); p.remove(); dreiKaputt = true; toast(navigator.onLine === false ? 'Das Zauberschach braucht beim ersten Laden Internet.' : 'Das Zauberschach läuft auf diesem Gerät leider nicht.'); return null; }
}
// Schaltet in der Partie zwischen normalem Brett und Zauberschach um
function zweiDrei(flach) {
  let raum = drei = null;
  const weg = () => { raum?.remove(); raum = drei = null; $('#spiel')?.classList.remove('in3d'); };
  return st => {
    if (raum && !raum.isConnected) weg(); // Grafik verloren, neu aufbauen
    if (!dreiAn(hole(offen))) { if (raum) { weg(); st = { ...st, still: true }; } return flach(st); }
    if (drei && raum) return drei.setz(st);
    flach(st); if (raum) return; // so lange lädt es noch
    const r = raum = document.createElement('div'); r.className = 'raum3d'; $('#brett').after(r);
    dreiLade(r).then(x => {
      if (raum !== r || !r.isConnected) return; if (!x) { weg(); return spielBild(); }
      const matt = wer_ => { const b = document.createElement('div'); b.className = 'mattband'; b.setAttribute('role', 'status'); b.innerHTML = `<b>Schachmatt</b><span>${esc(typeof wer_ === 'string' ? wer_ : '')}</span>`; r.append(b); setTimeout(() => b.classList.add('da'), 1900); setTimeout(() => b.remove(), 5400); };
      r.insertAdjacentHTML('beforeend', `<div class="dreileiste">${[['schraeg', 'Schräg'], ['oben', 'Von oben']].map(([a, t], i) => `<button type="button" data-a="drei3blick" data-v="${a}" aria-pressed="${!i}">${t}</button>`).join('')}</div>`);
      drei = { setz: x.M.spielbrett(x.B, ziehe, { schnell: () => !!hole(offen)?.tc, aus: () => Fx.stufe() === 'aus', matt }) }; $('#spiel').classList.add('in3d'); spielBild();
    });
  };
}
// Dem Gegner einmal je Partie sagen, dass er mitspielen darf
function dreiEinladen() {
  const id = offen, g = hole(id), k = 'dreiruf-' + ich; if (!g || g.status !== 'live' || !dreiGast(g) || !dreiDarf(g) || dreiWill()) return;
  const war = (merke.get(k) || '').split(',').filter(Boolean); if (war.includes(id)) return; merke.set(k, [...war, id].slice(-40).join());
  toast(`${name(gegner(g))} hat das Zauberschach. In dieser Partie darfst du mit darauf spielen.`, 'Einschalten', () => { if (offen === id && !dreiWill()) akt.drei(); });
}
const STATUE = { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' }, statue = (f, wach) => `<span class="statue${wach ? ' wach' : ''}" style="--i:${'pnbrqk'.indexOf(f)}"></span>`;
function zauberBand() {
  const da = dreiHat(), l = Eh.pruefungen(ich, W), n = l.filter(x => x.wach).length;
  return `<a class="zauberband" href="#zauberschach"><span>Spezialgegenstand</span><b>Zauberschach</b><small>${da ? 'Gehört dir' : n === 6 ? `Alle Statuen sind wach. ${Ta.SPEZIAL.steinschach[1]} Taler` : `${n} von 6 Statuen wach`}</small></a>`;
}
function zauberTeil() {
  const l = Eh.pruefungen(ich, W), offen_ = l.filter(x => !x.wach).length, preis = Ta.SPEZIAL.steinschach[1], fehlt = preis - konto().stand;
  if (dreiHat()) return `<p class="zstand"><b>Gehört dir.</b> ${dreiKaputt ? 'Auf diesem Gerät läuft es leider nicht.' : merke.get('drei') === 'aus' ? 'Auf diesem Gerät ist es gerade ausgeschaltet.' : 'Deine Partien laufen auf diesem Gerät im Zauberschach.'}</p>${dreiKaputt ? '' : `<button class="b breit${merke.get('drei') === 'aus' ? ' voll' : ''}" data-a="drei">${merke.get('drei') === 'aus' ? 'Einschalten' : 'Ausschalten'}</button>`}<p class="klein">Wer gegen dich spielt, darf in dieser Partie auch das Zauberschach einschalten. Für Nebelschach, König auf dem Hügel und die Analyse bleibt das normale Brett.</p>`;
  return `<h2>Erst die Statuen wecken</h2><p>Schlage mit jeder Figur oft genug, dann erwacht ihre Statue. Den König weckst du mit Mattsiegen. Alle bisherigen Online-Partien zählen mit, Partien gegen den Bot nicht.</p>
    <ul class="statuen">${l.map(x => `<li class="${x.wach ? 'wach' : ''}">${statue(x.f, x.wach)}<b>${STATUE[x.f]}</b><span class="balken"><i style="width:${x.n / x.soll * 100}%"></i></span><small>${x.wach ? '✓ Wach' : `${x.n} von ${x.soll} ${x.f === 'k' ? 'Mattsiegen' : 'geschlagen'}`}</small></li>`).join('')}</ul>
    ${offen_ ? `<p class="zstand"><b>${offen_ === 1 ? 'Noch 1 Statue schläft.' : `Noch ${offen_} Statuen schlafen.`}</b> Danach kostet das Zauberschach ${taler(preis)}.</p>` : fehlt > 0 ? `<p class="zstand"><b>Alle Statuen sind wach!</b> Dir fehlen noch ${taler(fehlt)} von ${taler(preis)}.</p>` : `<p class="zstand"><b>Alle Statuen sind wach!</b> Du hast ${taler(konto().stand)}.</p><button class="b voll breit" data-a="zauberkauf">Für ${preis} Taler kaufen</button>`}`;
}
const zauberBild = () => { const el = $('#zteil'); if (el) el.innerHTML = zauberTeil(); };
const vZauber = () => `<main id="zauber"><p><a href="#laden">Zurück zum Laden</a></p><h1>Zauberschach</h1><div id="schau3" class="raum3d schau"></div><p>Ein Brett in 3D mit Statuen aus Stein. Sie schleifen über das Feld, holen aus und zerschlagen, was im Weg steht. Du kannst es drehen, heranholen und darauf ganz normal deine Partien spielen. Einer kauft es, beide können darauf spielen: Dein Gegner darf es in euren Partien mitbenutzen.</p><div id="zteil">${zauberTeil()}</div></main>`;
function zauberRuhe(t = 'Vorschau ansehen') { const el = $('#schau3'); if (el) { el.className = 'raum3d schau'; el.innerHTML = `<img src="bilder/zauberschach.webp" alt="Das Zauberschach: Statuen aus Stein auf einem Steinbrett" width="900" height="1000"><button class="b voll" data-a="zauberschau">${t}</button>`; } }
async function zauberSchau() {
  const el = $('#schau3'); el.querySelector('button')?.remove(); const x = await dreiLade(el); if (!x) return zauberRuhe();
  el.querySelector('img')?.remove(); x.M.vorfuehrung(x.B, () => { if (el.isConnected && !el.querySelector('button')) el.insertAdjacentHTML('beforeend', '<button class="b voll" data-a="zauberschau">Nochmal ansehen</button>'); });
}
function vLaden() {
  const c = konto(), [, ware] = Ta.REGALE[regal], L_ = Ta.LOHN, meineK = Ta.kopfgelder(S.players, W, store.now()).filter(k => k.von === ich).slice(0, 8), meineW = Ta.wetten(S.players, S.games).filter(x => x.von === ich && x.stand === 'offen').sort((a, b) => b.ts - a.ts).slice(0, 8);
  const meineG = gaben().l.filter(x => x.von === ich || x.an === ich).slice(0, 10);
  // Alles sieht nur der Verwalter, sonst jeder nur, was er selbst bekommen oder als Stellvertreter vergeben hat
  const gs = [...Ta.geschenke(S.players, S.admin), ...Ta.verliehen(S.players, S.admin)].filter(x => S.admin === ich || x.an === ich || x.von === ich).sort((a, b) => b.ts - a.ts).slice(0, 15);
  // Reine Geschenke stehen in ihrem eigenen Regal und bei den anderen nur, wenn man sie schon bekommen hat
  const nurG = w => Ta.NUR_GABE.has(w), alle = regal === 'orden' ? [...Ta.NUR_GABE].map(wareTeil) : Object.keys(ware).map(k => [regal, k]).filter(([r, k]) => (!nurG(`${r}-${k}`) && !Ta.NUR_ADMIN.has(`${r}-${k}`) && zuKaufen(`${r}-${k}`)) || hatWare(ich, r, k)), preis = ([r, k]) => Ta.REGALE[r][1][k][1];
  const reihen = regal === 'orden' ? alle : alle.sort((a, b) => hatWare(ich, ...b) - hatWare(ich, ...a) || (`${a.join('-')}` in Ta.TROST) - (`${b.join('-')}` in Ta.TROST) || (regal === 'bild' ? 0 : preis(a) - preis(b)));
  const nurR = (...r) => reihen.filter(x => r.includes(x[0])), teile = regal === 'orden' ? [['Orden', 'bild', nurR('orden')], ['Titel', 'titel', nurR('titel')], ['Bilder und Rahmen', 'bild', nurR('bild', 'rahmen')]] : [['', regal, reihen]];
  const kachel = ([r, k]) => { const x = Ta.REGALE[r][1][k], da = regal !== 'orden' && hatWare(ich, r, k), auf = da && aktiv(r, k); return `<button class="ware${auf ? ' an' : ''}" data-a="ware" data-v="${r}-${k}">${probeBild(r, k)}${r === 'titel' ? '' : `<b>${trenn(x[0])}</b>`}<small>${auf ? 'Angelegt' : da ? 'Gehört dir' : Ta.TROST[`${r}-${k}`] ? `Trostpreis, ab ${Ta.TROST[`${r}-${k}`]} Niederlagen` : taler(x[1])}</small></button>`; };
  return `<main><h1>Laden</h1><div class="schaufenster">${pbild(ich, 'gr')}<div><b>${nm(ich)}</b>${beiname(ich)}</div><strong>${taler(c.stand)}<small>Guthaben</small></strong></div>
    ${zauberBand()}${festRegal(kachel)}
    <div class="reiter regale">${Object.entries(Ta.REGALE).filter(([k, [, l]]) => k !== 'spezial' && (k !== 'design' || Object.keys(l).some(x => hatWare(ich, k, x) || zuKaufen(`${k}-${x}`)))).map(([k, [n]]) => `<button data-a="regal" data-v="${k}"${k === regal ? ' aria-current="true"' : ''}>${n}</button>`).join('')}</div>
    ${regal === 'gold' ? goldBrett() : ''}
    ${regal === 'orden' ? '<p>Das alles kannst du nur anderen schenken. Orden hängen danach für alle sichtbar am Profil, auch mehrmals.</p>' : ''}
    ${regal === 'gold' ? '' : teile.map(([titel, art, l]) => `${titel ? `<h3>${titel}</h3>` : ''}<div class="waren w-${art}">${l.map(kachel).join('')}</div>`).join('')}
    <h2>So verdienst du Taler</h2><ul class="liste lohn">${[['Gewertete Partie', L_.partie], ['Sieg, zusätzlich', L_.sieg], ['Niederlage: Trostpäckchen, zusätzlich', '5 bis 50'], ['Thron erobert', L_.thron], ['Jeder Tag auf dem Thron', L_.throntag], ['Erfolg in Bronze, Silber, Gold', Object.values(L_.erfolg).join(' / ')], ['Turniersieg oder Monatspokal', L_.pokal], ['Tägliche Belohnung, steigt mit jedem Stempel', `${L_.login[0]} bis ${L_.login.at(-1)}`], ['Aufgabe des Tages', `${Au.PREIS.allein} / ${Au.PREIS.partie}`], ['Herausforderung der Woche, je nach Gruppe', Au.PREIS.herausforderung.join(' / ')], ['Rätsel des Tages', L_.raetsel], [`Rätsel an ${Ta.SERIE} Tagen in Folge, zusätzlich`, L_.serie], ['Erster Sieg des Tages gegen den Bot, je nach Stärke', `${L_.bot[1]} / ${L_.bot[3]} / ${L_.bot[4]}`], ['Spaßpartie, bei Sieg', `${L_.spass} / ${L_.spassSieg}`]].map(([a, b]) => `<li><div>${a}</div>${taler(b)}</li>`).join('')}</ul>
    <p class="klein">Pro Tag zählen höchstens ${Ta.PARTIEN_AM_TAG} gewertete Partien, davon ${Ta.PAAR_AM_TAG} gegen dieselbe Person, und ${Ta.SPASS_AM_TAG} Spaßpartien. Taler sind reines Spielgeld und bringen am Brett keinen Vorteil.</p>
    <h2>Dein Konto</h2><ul class="liste lohn">${Object.entries(c.ein).filter(([, n]) => n).map(([k, n]) => `<li><div>${EIN[k]}</div>${taler(`+${n}`)}</li>`).join('')}${c.aus ? `<li><div>Ausgegeben, verschenkt und verwettet</div>${taler(`−${c.aus}`)}</li>` : ''}<li><div><b>Guthaben</b></div>${taler(c.stand)}</li></ul><p><a class="b breit" href="#auszug">Kontoauszug ansehen</a></p>
    ${gs.length ? `<h2>Vom Verwalter</h2>${S.admin === ich ? '<p class="klein">Die ganze Liste siehst nur du. Alle anderen sehen nur, was sie selbst betrifft.</p>' : ''}<ul class="liste">${gs.map(x => `<li><div><b>${nm(x.an)}</b><p>${x.ware ? `${wareName(x.ware)}, ` : ''}${esc(x.grund)}, ${x.von !== S.admin ? `von ${nm(x.von)}, ` : ''}${wann(x.ts)}</p></div>${x.ware ? '' : taler(x.n)}${S.admin === ich || (leitung() && x.von === ich) ? `<button class="b" data-a="${x.ware ? 'verleihweg' : 'geschenkweg'}" data-v="${esc(x.id)}" aria-label="Geschenk an ${nm(x.an)} zurücknehmen">×</button>` : ''}</li>`).join('')}</ul>` : ''}
    ${meineG.length ? `<h2>Deine Geschenke</h2><ul class="liste">${meineG.map(x => `<li><div><b>${x.von === ich ? `An ${nm(x.an)}` : `Von ${nm(x.von)}`}</b><p>${[x.ware ? wareName(x.ware) : '', esc(x.grund), wann(x.ts)].filter(Boolean).join(', ')}</p></div>${x.von === ich ? taler(`−${x.n}`) : x.ware ? '' : taler(`+${x.n}`)}</li>`).join('')}</ul>` : ''}
    ${meineK.length ? `<h2>Deine Kopfgelder</h2><ul class="liste">${meineK.map(k => `<li><div><b>${nm(k.auf)}</b><p>${k.stand === 'offen' ? `offen bis ${new Date(k.bis).toLocaleDateString('de-DE')}` : k.stand === 'verfallen' ? 'nicht geholt, Taler zurück' : `kassiert von ${nm(k.wer)}`}</p></div>${taler(k.n)}</li>`).join('')}</ul>` : ''}
    ${meineW.length ? `<h2>Deine Wetten</h2><ul class="liste">${meineW.map(x => `<li><div><b>${nm(x.auf)}</b><p>läuft noch, Quote ${zahl(x.q)}</p></div>${taler(x.n)}</li>`).join('')}</ul>` : ''}</main>`;
}
function vIdeen() {
  const admin = leitung(), l = Me.meldungen(S.players, admin ? null : ich), alt = +merke.get('antwort-' + ich) || 0, neu = Math.max(0, ...l.filter(x => x.von === ich).map(x => x.ats)); if (neu > alt) merke.set('antwort-' + ich, neu);
  const zeile = x => { const v = esc(`${x.von}/${x.id}`); return `<li class="meld"><p class="mkopf"><b>${Me.ART[x.art]}</b> ${admin ? `von ${nm(x.von)}, ` : ''}${wann(x.ts)}<span class="mst ${x.st}">${Me.STAND[x.st] || 'Offen'}</span></p><p class="mtext">${esc(x.t)}</p>${x.a ? `<p class="mantw"><b>Antwort</b>${esc(x.a)}</p>` : ''}${admin ? `<p class="klein">Version ${x.v}${x.g ? `, ${esc(x.g)}` : ''}${x.p && S.games[x.p] ? `, <a href="#spiel-${esc(x.p)}">zuletzt geöffnete Partie</a>` : ''}</p>` : ''}<div class="reihe links">${admin && darfBei(x.von) ? `<button class="b${x.st ? '' : ' voll'}" data-a="antworten" data-v="${v}">${x.st ? 'Antwort ändern' : 'Antworten'}</button>` : ''}${x.von === ich || darfBei(x.von) ? `<button class="b" data-a="meldweg" data-v="${v}">Löschen</button>` : ''}</div></li>`; };
  return `<main><h1>Ideen und Fehler</h1><p>Dir fehlt etwas, oder etwas klappt nicht? Schreib es hier auf.</p><button class="b voll breit" data-a="melden">Idee oder Fehler melden</button>
    <h2>${admin ? 'Alle Meldungen' : 'Deine Meldungen'}</h2>${admin && Me.offen(l).length ? '<p><button class="b" data-a="meldkopie">Offene als Text kopieren</button></p>' : ''}${l.length ? `<ul class="liste">${l.slice(0, mehr).map(zeile).join('')}</ul>${l.length > mehr ? '<button class="b breit" data-a="mehr">Ältere anzeigen</button>' : ''}` : `<p class="leer">${admin ? 'Noch hat niemand etwas gemeldet.' : 'Du hast noch nichts gemeldet.'}</p>`}</main>`;
}
// Jede Buchung einzeln, neueste zuerst
// Nur für den Verwalter: wer wie viele Taler hat
function vKonten() {
  const l = aktive().map(p => [p, guthaben(p)]).sort(([a, x], [b, y]) => y - x || name(a).localeCompare(name(b), 'de'));
  return `<main><p><a href="#spieler-${esc(ich)}">Zurück zum Profil</a></p><h1>Taler von allen</h1><p>Zusammen ${taler(l.reduce((a, [, n]) => a + n, 0))} bei ${l.length} ${l.length === 1 ? 'Person' : 'Leuten'}. Eingesetzte Taler aus laufenden Wetten und Kopfgeldern sind schon abgezogen.</p>
    <ul class="liste konten">${l.map(([p, n]) => `<li><div><a href="#spieler-${esc(p)}"><b>${nm(p)}</b></a></div>${taler(n)}</li>`).join('')}</ul><p class="klein">Diese Übersicht siehst nur du.</p></main>`;
}
function vAuszug() {
  const l = auszug(ich, { ...kontoDaten(), bot: S.players[ich]?.bot, titel: titel()[ich] || [] }), geg = x => nm(x.wer), ERG = { sieg: 'Sieg', remis: 'Remis', nieder: 'Niederlage' };
  const text = { partie: x => `${ERG[x.erg]} gegen ${geg(x)}`, trost: x => `Trostpäckchen, Niederlage gegen ${geg(x)}`, spass: x => `Spaßpartie gegen ${geg(x)}`, raetsel: x => `Rätsel des Tages${x.voll ? `, ${Ta.SERIE} Tage in Folge` : ''}`, login: x => `Tägliche Belohnung, Stempel ${x.nr}`, keks: () => 'Glückskeks', aufgabe: x => `Aufgabe geschafft: ${esc(x.was)}`, bot: x => `Bot des Tages: ${esc(name('~' + x.stufe))} besiegt`, thron: () => 'Thron erobert', throntage: x => `${x.tage} ${x.tage === 1 ? 'Tag' : 'Tage'} auf dem Thron`, erfolg: x => `Erfolg „${x.was}“`, pokal: x => `Pokal: ${esc(x.was)}`, verwalter: x => `Geschenk vom Verwalter${x.grund ? `: ${esc(x.grund)}` : ''}`, schenkt: x => `Geschenk an ${geg(x)}${x.ware ? `: ${wareName(x.ware)}` : ''}`, bekommt: x => `Geschenk von ${geg(x)}${x.grund ? `: ${esc(x.grund)}` : ''}`, name: () => 'Name geändert', kauf: x => `Gekauft: ${wareName(x.ware)}`, zurueck: x => `Zurückgegeben: ${wareName(x.ware)}`, kopf: x => `Kopfgeld auf ${geg(x)} ausgesetzt`, kopfweg: x => `Kopfgeld auf ${geg(x)} nicht geholt, zurück`, kopfgeld: x => `Kopfgeld auf ${geg(x)} kassiert`, wette: x => `Wette auf ${geg(x)}${{ offen: ', läuft noch', verloren: ', verloren' }[x.stand] || ''}`, wetteaus: x => x.stand === 'gewonnen' ? `Wette auf ${geg(x)} gewonnen` : `Wette auf ${geg(x)}, Einsatz zurück`, pass: () => 'Belohnung aus dem Dienstpass', goldspur: () => 'Goldspur im Dienstpass' };
  let tag = '';
  const zeile = x => { const t = tagName(x.ts), kopf_ = t === tag ? '' : `${tag ? '</ul>' : ''}<h2>${t}</h2><ul class="liste ausz">`, da = x.id && S.games[x.id]; tag = t; return `${kopf_}<li><div>${da ? `<a href="#spiel-${esc(x.id)}">${text[x.art](x)}</a>` : text[x.art](x)}<small>${uhrzeit(x.ts)}${x.n ? '' : `. ${ohneText(x.id)}`}</small></div><div class="betrag"><b class="${x.n > 0 ? 'plus' : x.n ? 'minus' : ''}">${x.n > 0 ? '+' : x.n ? '−' : ''}${Math.abs(x.n)}</b><small>Stand ${Math.max(0, x.stand)}</small></div></li>`; };
  return `<main><p><a href="#laden">Zurück zum Laden</a></p><h1>Kontoauszug</h1><p>Dein Guthaben: ${taler(konto().stand)}</p>${l.length ? l.slice(0, mehr).map(zeile).join('') + '</ul>' : '<p class="leer">Noch keine Buchungen. Spiel deine erste Partie!</p>'}${l.length > mehr ? '<button class="b breit" data-a="mehr">Ältere anzeigen</button>' : ''}
    <p class="klein">Dein Guthaben wird nie zurückgesetzt. Löscht der Verwalter eine Partie, verschwinden auch die Taler daraus.</p></main>`;
}
function vSpiel(id) {
  const g = hole(id);
  if (!g) return '<main><p class="leer">Diese Partie gibt es nicht mehr.</p><p><a href="#spielen">Zurück zur Übersicht</a></p></main>';
  if (g.kind === 'real') { const d = W.delta[id]; return `<main><h1>Partie am Brett</h1><div class="echt"><div>${figur('w', 'k')}<b>${nm(g.w)}</b><small>${d ? vorz(d.w) + ' Elo' : ''}</small></div><strong>${g.res === '1/2-1/2' ? '½ : ½' : g.res.replace('-', ' : ')}</strong><div>${figur('b', 'k')}<b>${nm(g.b)}</b><small>${d ? vorz(d.b) + ' Elo' : ''}</small></div></div><p>${g.status === 'pending' ? 'Noch nicht bestätigt. ' : ''}Eingetragen von ${nm(g.by)}, ${wann(g.end)}.</p>${aufstieg(id) ? `<p><b>${aufstieg(id)}</b></p>` : ''}${S.admin === ich ? `<div class="reihe links">${g.status === 'pending' ? `<button class="b voll" data-a="bestaetigen" data-v="${esc(id)}">Als Verwalter bestätigen</button>` : ''}<button class="b" data-a="loeschen" data-v="${esc(id)}">Löschen</button></div>` : ''}</main>`; }
  return `<main id="spiel" class="spiel"><div class="tisch"><div id="oben"></div><div id="brett"></div><div id="unten"></div></div><aside><p id="status"></p><p id="modus" class="klein"></p><div id="zuschauer"></div><div id="wetten"></div><div id="reakt"></div><div class="reihe links" id="knoepfe"></div><div id="analyse"></div><div id="zuege"></div><div class="blaettern">${[['anf', '⏮', 'Zum Anfang'], ['zur', '◀', 'Zug zurück'], ['vor', '▶', 'Zug vor'], ['endl', '⏭', 'Zum Ende']].map(([i, t, l]) => `<button class="b" id="${i}" data-a="ply" aria-label="${l}">${t}&#xFE0E;</button>`).join('')}<button class="b" data-a="drehen">Drehen</button></div>${g.kind === 'online' ? `<section id="pchat"><h3>Chat zur Partie</h3><ul class="verlauf"></ul>${chatFeld(id, 'Nachricht schreiben')}<p class="klein">Hier dürfen alle mitschreiben und mitlesen. Bitte keine Züge verraten.</p></section>` : ''}</aside></main>`;
}

function vDesign() {
  const s = De.stil, t = De.teile(s), eig = s.b || s.f || s.h || s.a;
  const frei = x => !x.ware || hatWare(ich, ...wareTeil(x.ware));
  const karte = (id, d) => {
    const b = De.BRETTER[d.brett], f = De.farbenVon(id, s.m), v = `v-${d.satz}-`;
    const bild = ['wk', 'bq', 'wn', 'bb', 'br', 'wp', 'bp', 'wq'].map((x, i) => { const X = i % 4, Y = i >> 2; return `<rect x="${X}" y="${Y}" width="1" height="1" fill="${(X + Y) % 2 ? b.md : b.mh}"/><use href="#${v}${x}" x="${X + .04}" y="${Y + .04}" width=".92" height=".92"/>`; }).join('');
    return `<button type="button" class="dk"${frei(d) ? ` data-a="design" data-v="${id}"` : ` data-a="ware" data-v="${d.ware}"`} aria-pressed="${s.d === id && !eig}" style='background:${De.grundCss(d.grund, f.bg) === 'none' ? f.gr : De.grundCss(d.grund, f.bg)};background-size:cover;background-position:center'><svg viewBox="0 0 4 2" aria-hidden="true">${bild}</svg><span style="background:${f.gr}${d.schrift ? `;font-family:'${d.schrift}'` : ''}">${d.name}${frei(d) ? '' : '<small>Aus dem Dienstpass</small>'}</span></button>`;
  };
  const chips = (a, l, akt_) => `<div class="chips">${Object.entries(l).filter(([, x]) => frei(x)).map(([id, x]) => `<button type="button" data-a="${a}" data-v="${id}" aria-pressed="${akt_ === id}">${a === 'brett' ? `<svg viewBox="0 0 2 2" aria-hidden="true"><path fill="${x.mh}" d="M0 0h2v2H0z"/><path fill="${x.md}" d="M1 0h1v1H1zM0 1h1v1H0z"/></svg>` : a === 'satz' ? `<svg viewBox="0 0 2 1" class="zwei2" aria-hidden="true"><use href="#v-${id}-wn" width="1" height="1"/><use href="#v-${id}-bk" x="1" width="1" height="1"/></svg>` : ''}${x.name}</button>`).join('')}</div>`;
  return `<main><svg width="0" height="0" style="position:absolute" aria-hidden="true">${De.vorrat()}</svg><h1>Design</h1><p>Nur du siehst dein Design, dein Gegner bekommt es kurz beim Start der Partie zu sehen. Es gilt auf allen Geräten, auf denen du angemeldet bist.</p>
    ${De.ARTEN.map(([art, titel]) => `<h2>${titel}</h2><div class="dks">${Object.entries(De.DESIGNS).filter(([, d]) => d.art === art).map(([id, d]) => karte(id, d)).join('')}</div>`).join('')}
    <h2>Animationen</h2>${chips('leben', Fx.STUFEN, Fx.stufe())}<p class="klein">Spart Akku, wenn du sie ausschaltest. Gilt nur für dieses Gerät.</p>
    ${De.istWelt(t.satz) ? `<h2>Aussehen der Figuren</h2>${chips('zeichen', { '': { name: 'Klar erkennbar' }, c: { name: 'Mit Charakter und Zeichen' }, cz: { name: 'Mit Charakter' } }, s.z)}<p class="klein">Mit Charakter heißt: eigene Gestalten statt klassischer Formen. Das kleine Zeichen verrät, welche Figur es ist.</p>` : ''}
    <h2>Selbst mischen</h2><div class="mix"><div>
    ${De.DESIGNS[s.d].art === 'farbe' ? `<h3>Helligkeit</h3>${chips('modus', { auto: { name: 'Wie das Handy' }, hell: { name: 'Hell' }, dunkel: { name: 'Dunkel' } }, s.m)}` : ''}
    <h3>Brett</h3>${chips('brett', De.BRETTER, t.brett)}<h3>Figuren</h3>${chips('satz', De.SAETZE, t.satz)}<h3>Hintergrund</h3>${chips('grund', De.GRUENDE, t.grund)}<h3>Animation beim Ziehen und Schlagen</h3>${chips('zugart', De.SAETZE, t.art)}<p class="klein">Klappt mit allen Figuren. Zum Ausprobieren gibt es den Knopf „Schlagzug vorspielen“.</p></div>
    <div class="probe"><div class="figname">${[['k', 'König'], ['q', 'Dame'], ['r', 'Turm'], ['b', 'Läufer'], ['n', 'Springer'], ['p', 'Bauer']].map(([f, n]) => `<div>${figur('w', f)}${figur('b', f)}<small>${n}</small></div>`).join('')}</div><div id="probe" inert></div><button type="button" class="b breit" data-a="vorspielen">Schlagzug vorspielen</button><button type="button" class="b breit" data-a="mattspielen">Matt vorspielen</button></div></div></main>`;
}

// Vorschau: spielt einen Schlagzug vor, damit man die Effekte des Designs sieht
let probe, probeUhr;
const PROBE = [{ fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R w KQkq - 0 5', letzter: ['g8', 'f6'], zuege: [] }, { fen: 'r1bqk2r/pppp1Bpp/2n2n2/2b1p3/4P3/2P2N2/PP1P1PPP/RNBQK2R b KQkq - 0 5', letzter: ['c4', 'f7'], schach: 'bk', zuege: [] }];
function probeZug() { clearTimeout(probeUhr); probeUhr = setTimeout(() => { if ($('#probe') && Fx.stufe() !== 'aus') probe(PROBE[1]); }, 700); }

const gebannt = () => S.players[ich]?.off === 'bann';
function render() {
  if (!ich) return;
  if (gebannt()) { offen = null; ansicht = ''; if (dlg.open) dlg.close(); app.innerHTML = `<div class="login">${figur('w', 'n')}<div><h1>Du bist gebannt</h1><p>Du kannst gerade nicht mitspielen. Wende dich an den Verwalter, wenn das ein Versehen ist.</p><button class="b breit" data-a="abmelden">Abmelden</button></div></div>`; return; }
  const h = decodeURIComponent(location.hash.slice(1)) || 'spielen', m = h.match(/^(spiel|spieler)-(.+)$/);
  const neu = h !== ansicht; ansicht = h;
  if (neu) { filmAus(); ply = null; drehung = false; mehr = 40; }
  if (m?.[1] === 'spiel') {
    const war = offen; offen = letztesSpiel = m[2]; const g = hole(offen);
    if (g && g.kind !== 'real' && war === offen && $('#spiel')) { kopfNeu(); schau(); return spielBild(); }
    seite(vSpiel(offen));
    if ($('#spiel')) { setBrett = zweiDrei(brett($('#brett'), ziehe, Fx)); schau(); wachHalten(); spielBild(); dreiEinladen(); }
  } else if (h === 'chat' && !neu && $('#chat')) { chatBild(''); kopfNeu(); $('.chatkopf .b').textContent = merke.get('chatstumm') === 'ja' ? 'Hinweise einschalten' : 'Stumm schalten'; return schau(); // Schreibfeld in Ruhe lassen
  } else if (h === 'raetsel' && !neu && $('#raetsel') && rz.tag === Ta.tagVon(store.now())) { kopfNeu(); rzBild(); return schau(); // laufende Züge nicht unterbrechen
  } else if (ub && h === 'lernen-' + ub.x.id && !neu && $('#ueben')) { kopfNeu(); ubBild(); return schau(); // laufende Übung nicht unterbrechen
  } else if (h === 'zauberschach' && !neu && $('#zauber')) { kopfNeu(); zauberBild(); return schau(); // Vorschau weiterlaufen lassen
  } else {
    offen = null; drei = null;
    const y = scrollY;
    seite(m ? vSpieler(m[2]) : h === 'rangliste' ? vThron() : h === 'elo' ? vRang() : h === 'turnier' ? vTurnier() : h === 'einstellungen' ? vEinstellungen() : h === 'partien' ? vPartien() : h === 'design' ? vDesign() : h === 'abstimmung' ? vAbstimmung() : h === 'raetsel' ? vRaetsel() : h === 'laden' ? vLaden() : h === 'aufgaben' ? vAufgaben() : /^lernen(-|$)/.test(h) ? vLernen(h.slice(7)) : h === 'auszug' ? vAuszug() : h === 'zauberschach' ? vZauber() : h === 'konten' && S.admin === ich ? vKonten() : h === 'pass' ? vPass() : h === 'ideen' ? vIdeen() : h === 'chat' ? vChat() : vSpielen());
    if (h === 'chat') chatBild('', true);
    if (h === 'raetsel') { rzBrett = brett($('#rbrett'), rzZug, Fx); rz.still = true; rzBild(); }
    if ($('#ueben')) { ubBrett = brett($('#ubrett'), ubZug, Fx); ub.still = true; ubBild(); } else if (ub) ubAus();
    if (h === 'zauberschach') zauberRuhe();
    if ($('#probe')) { probe = brett($('#probe'), () => {}, Fx); probe(PROBE[0]); }
    if (!neu && scrollY !== y) scrollTo(0, y);
  }
  if (neu && h !== 'chat') scrollTo(0, 0);
  schau();
}
addEventListener('hashchange', () => { $('#toast').className = ''; if (dlg.open) dlg.close(); render(); });

// Eigene Partien, die nach 24 Stunden von selbst zu Ende gingen, einmal ansagen
function fristMelde() {
  const l = Object.entries(S.games).filter(([, g]) => g.still && dabei(g)).map(([id]) => id), k = 'frist-' + ich, alt = (merke.get(k) || '').split(','), neu = l.filter(id => !alt.includes(id));
  if (!neu.length) return;
  merke.set(k, l.join()); const g = S.games[neu[0]], a = ausgang(g, ich);
  toast(neu.length > 1 ? `${neu.length} Partien sind zu Ende, weil 24 Stunden niemand gezogen hat.` : `${a} gegen ${name(gegner(g))}: 24 Stunden kein Zug.`, 'Ansehen', () => location.hash = neu.length > 1 ? 'partien' : 'spiel-' + neu[0]);
}
// Neues melden: Zug des Gegners, Herausforderung, Ergebnis
function melde() {
  wettMelde();
  const jetzt = new Map();
  for (const [id, g] of meine()) if (g.turn === ich) jetzt.set('g' + id + g.n, [g.n ? `${name(gegner(g))} hat gezogen.` : `Partie gegen ${name(gegner(g))} hat begonnen.`, 'Zur Partie', 'spiel-' + id]);
  for (const [id, o] of anMich()) jetzt.set('o' + id, [`${name(o.from)} fordert ${o.to === '*' ? 'alle' : 'dich'} heraus.`, 'Ansehen', 'spielen']);
  for (const [id, g] of pending()) if (g.by !== ich) jetzt.set('p' + id, [`${name(g.by)} hat ein Ergebnis eingetragen.`, 'Ansehen', 'spielen']);
  for (const [id, g] of Object.entries(S.games)) if (g.status === 'live' && dabei(g)) jetzt.set('l' + id, null);
  if (gemeldet) for (const [k, v] of jetzt) if (!gemeldet.has(k)) {
    if (!v) { if (S.games[k.slice(1)].turn !== ich) toast(`${name(gegner(S.games[k.slice(1)]))} hat angenommen.`, 'Zur Partie', () => location.hash = 'spiel-' + k.slice(1)); continue; }
    ton(440, 587); navigator.vibrate?.(80);
    if (v[2] !== 'spiel-' + offen && !(v[2] === 'spielen' && ansicht === 'spielen')) toast(v[0], v[1], () => location.hash = v[2]);
  }
  gemeldet = new Set(jetzt.keys()); reaktMelde(); chatMelde();
  fristMelde(); thronMelde(); talerMelde(); passMelde(); namenMelde();
  const st = meinStand().hat, hat = Object.keys(Eh.ERFOLGE).filter(k => st.has(k)), kenne = merke.get('erfolge-' + ich); // beim ersten Mal still merken
  const neu = kenne == null ? [] : hat.filter(k => !kenne.split(',').includes(k));
  // Einmal Erreichtes wird nicht noch einmal gefeiert, auch wenn eine Partie gelöscht wird
  if (kenne == null || neu.length) merke.set('erfolge-' + ich, [...new Set([...(kenne || '').split(',').filter(Boolean), ...hat])].join());
  if (neu.length) zeigeErfolge(neu);
  const n = anzahl(); document.title = (n ? `(${n}) ` : '') + 'Dienstgruppenschach';
  if (n) navigator.setAppBadge?.(n).catch(() => {}); else navigator.clearAppBadge?.().catch(() => {});
}

// ---------- Abstimmungen ----------
function vAbstimmung() {
  const chef = S.admin === ich, l = Ab.umfragen(S.players, S.admin).filter(u => chef || !u.ende);
  const eine = u => {
    const mein = Ab.meine(S.players, ich, u), e = chef ? Ab.ergebnis(S.players, u) : null, max = chef ? Math.max(1, ...Object.values(e.je).map(x => x.length)) : 1;
    const zeile = x => {
      const an = mein.includes(x.k), wer = e?.je[x.k];
      return `<li><button type="button" class="wahlk" data-a="stimme" data-v="${esc(`${u.id}/${x.k}`)}" aria-pressed="${an}"${u.ende ? ' disabled' : ''}><i aria-hidden="true">${an ? '✓' : ''}</i><span><b>${esc(x.t)}</b>${x.d ? `<small>${esc(x.d)}</small>` : ''}${x.von ? `<small>${x.von === ich ? 'Dein Vorschlag' : chef ? `Vorschlag von ${nm(x.von)}` : 'Vorschlag aus der Gruppe'}</small>` : ''}</span></button>
        ${chef ? `<div class="stand"><span class="balk"><i style="width:${wer.length / max * 100}%"></i></span><b>${wer.length}</b>${wer.length ? `<small>${wer.map(nm).join(', ')}</small>` : ''}</div>` : ''}
        ${x.von && (chef || x.von === ich) && !u.ende ? `<button class="b" data-a="vorschlagweg" data-v="${esc(`${x.von}/${u.id}/${x.k}`)}">Vorschlag löschen</button>` : ''}</li>`;
    };
    return `<section class="umfrage"><h2>${esc(u.t)}</h2>${u.ende ? `<p>Beendet ${wann(u.ende)}.</p>` : `<p>${mein.length ? 'Deine Stimme ist gespeichert. Du kannst sie jederzeit ändern.' : 'Tippe an, was dir gefällt. Du kannst auch mehrere Antworten wählen.'}</p>`}
      ${chef ? `<p class="nurich">${e.leute.length} von ${aktive().length} haben abgestimmt. Zahlen und Namen siehst nur du.</p>` : ''}<ul>${u.o.map(zeile).join('')}</ul>
      ${u.eigene && !u.ende ? `<button class="b voll breit" data-a="vorschlag" data-v="${esc(u.id)}">Eigenen Vorschlag machen</button>` : ''}
      ${chef ? `<div class="reihe links">${u.ende ? '' : `<button class="b" data-a="umfrageende" data-v="${esc(u.id)}">Beenden</button>`}<button class="b" data-a="umfrageweg" data-v="${esc(u.id)}">Löschen</button></div>` : ''}</section>`;
  };
  return `<main><h1>Abstimmung</h1><p class="klein">Die anderen sehen weder das Ergebnis noch, wer abgestimmt hat. Nur der Verwalter sieht, wer wofür gestimmt hat.</p>${chef ? '<p><button class="b" data-a="umfrageneu">Neue Abstimmung</button></p>' : ''}${l.map(eine).join('') || '<p class="leer">Gerade läuft keine Abstimmung.</p>'}</main>`;
}
// ---------- Anmeldung ----------
async function login(fehler) {
  const mitglied = await store.istMitglied(), neuGruppe = !mitglied && !await store.gegruendet();
  const huelle = t => { app.innerHTML = `<div class="login">${figur('w', 'n')}<div><h1>Dienstgruppenschach</h1>${t}</div></div>`; };
  if (!mitglied) {
    huelle(`<form id="f"><p>${neuGruppe ? 'Du bist die erste Person hier. Leg einen Gruppencode fest, den nur eure Dienstgruppe kennt. Du wirst damit Verwalter.' : 'Gib den Gruppencode eurer Dienstgruppe ein.'}</p><label class="feld">Gruppencode<input id="code" name="code" required minlength="4" autocomplete="off" autocapitalize="off"></label><p class="fehler" role="alert"></p><button class="b voll breit">Weiter</button></form>`);
    $('#f').onsubmit = async e => { e.preventDefault(); try { await store.beitreten($('#code').value); const p = await store.wer(); if (p) start(p); else await login(); } catch (x) { $('.fehler').textContent = /permission/i.test(x.message) ? 'Der Gruppencode stimmt nicht.' : 'Keine Verbindung.'; } };
    return;
  }
  const players = await new Promise(r => { let f; f = store.on('players', v => { r(v || {}); setTimeout(() => f?.(), 0); }, () => r({})); });
  const liste = Object.entries(players).filter(([, p]) => !p.off).sort(([, a], [, b]) => a.name.localeCompare(b.name, 'de'));
  let pid = null;
  huelle(`<form id="f"><label class="feld">Dein Name<input id="name" name="name" required maxlength="24" autocomplete="off" list="namen" value="${esc(merke.get('name') || '')}"></label>${liste.length ? `<div class="namen">${liste.map(([, p]) => `<button type="button">${esc(p.name)}</button>`).join('')}</div>` : ''}
    <label class="feld"><span id="pinl">PIN</span><input id="pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" required autocomplete="off" title="4 bis 8 Ziffern"></label><p class="fehler" role="alert">${esc(fehler || '')}</p><button class="b voll breit">Anmelden</button></form>`);
  const pruef = () => {
    pid = pidZu(players, $('#name').value); const da = players[pid];
    $('#pinl').textContent = store.demo ? 'PIN (in der Demo beliebig, z. B. 1234)' : !pid ? 'PIN' : da ? 'Deine PIN' : 'Neue PIN ausdenken (4 bis 8 Ziffern)';
    document.querySelectorAll('.namen button').forEach(b => b.classList.toggle('an', pidZu(players, b.textContent) === pid));
  };
  $('#name').oninput = pruef; pruef();
  app.querySelectorAll('.namen button').forEach(b => b.onclick = () => { $('#name').value = b.textContent; pruef(); $('#pin').focus(); });
  $('#f').onsubmit = async e => {
    e.preventDefault(); pruef(); if (!pid) return void ($('.fehler').textContent = 'Bitte einen Namen mit Buchstaben eingeben.');
    const n = players[pid]?.name ?? sauber($('#name').value), pin = $('#pin').value;
    try {
      // Erst mit bestehender PIN versuchen; gibt es noch keine, wird sie angelegt
      try { await store.anmelden(pid, n, pin, false); } catch (x) { if (!/permission/i.test(x.message)) throw x; await store.anmelden(pid, n, pin, true); }
      merke.set('name', n); start(pid);
    } catch (x) { console.warn(x); $('.fehler').textContent = /permission/i.test(x.message) ? 'Die PIN passt nicht zu diesem Namen.' : 'Keine Verbindung.'; $('#pin').value = ''; }
  };
}

function start(pid) {
  ich = pid; neuGezeigt = false; merke.set('drin', '1'); let da = 0, plan, erstesMal = true, zeigTour = true; botLade();
  if (!$('.vorbild')) app.innerHTML = '<p class="lade">Lade Partien …</p>';
  const raus = () => { if (!ich) return; abos.forEach(f => f()); abos = []; ich = null; schautGerade = null; gemeldet = null; reaktDa = null; chatDa = null; if (dlg.open) dlg.close(); login('Bitte neu anmelden.'); };
  for (const k of ['players', 'games', 'offers', 'presence', 'admin']) {
    let erst = true;
    abos.push(store.on(k, v => {
      S[k] = v ?? (k === 'admin' ? null : {});
      if (k !== 'presence' && k !== 'offers') vergiss();
      if (k === 'games') { roh = S.games; spieleNeu(); }
      if (erst) { erst = false; da++; }
      if (da === 5) { clearTimeout(plan); plan = setTimeout(() => { if (!ich) return; if (gebannt()) return render(); if (erstesMal) { erstesMal = false; const st = S.players[ich]?.stil; if (st) { De.setze(st); merke.set('stil', De.alsText()); } botDran(); pushPflege(); zugNachreichen(); } const erst_ = zeigTour; zeigTour = false; L = Eh.leiter(W, store.now()); vergiss(); if (!neuGezeigt) { neuGezeigt = true; neuigkeiten(); zuletztFrage(); pushHinweis(); tagesLohn(); } melde(); render(); if (erst_ && !S.players[ich]?.tour && ansicht === 'spielen' && !dlg.open) tour(); }, 0); }
    }, raus));
  }
  if (!store.demo) { let t; abos.push(store.on('.info/connected', v => { clearTimeout(t); t = setTimeout(() => { if (verbunden !== !!v) { verbunden = !!v; render(); } }, v ? 0 : 4000); })); }
  abos.push(store.praesenz(pid)); vertreterAbo();
}
// Solange die neuen Regeln fehlen, lehnt die Datenbank das Lesen ab. Dann gibt es eben keine Stellvertreter
let vertreterAus = null;
function vertreterAbo() {
  vertreterAus?.(); const ab = store.on('vertreter', v => {
    vertreterGeht = true; S.vertreter = v ?? {}; if (!S.players[ich]) return; render();
    if (vertritt(ich) && !merke.get('vertreter-' + ich)) { merke.set('vertreter-' + ich, '1'); feiere(() => zeigeDlg('<h2>Du bist jetzt Stellvertreter</h2><p>Du kannst Taler und Titel vergeben, Turniere leiten, Ergebnisse bestätigen, Meldungen beantworten und bei Problemen mit Namen oder PIN helfen.</p><p>Die Knöpfe findest du unten in jedem Profil unter „Verwaltung“.</p><button type="button" class="b voll breit" data-a="zu">Alles klar</button>')); }
    if (!vertritt(ich)) merke.set('vertreter-' + ich, '');
  }, () => { vertreterGeht = false; S.vertreter = {}; });
  vertreterAus = ab; abos.push(ab);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && ich && S.players[ich] && !gebannt()) { wettMelde(); tagesLohn(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && ich && vertreterGeht === false) vertreterAbo(); });

// Beim Öffnen sofort die zuletzt gesehene Startseite zeigen, bis die Daten da sind. Knöpfe darin reagieren erst danach
function bildMerken() {
  if (!ich || !S.players[ich] || gebannt() || store.demo) return;
  try { const t = JSON.stringify([Ne.VERSION, kopf('spielen'), vSpielen()]); merke.set('bild', t.length < 6e5 ? t : ''); } catch {}
}
addEventListener('pagehide', bildMerken); document.addEventListener('visibilitychange', () => { if (document.hidden) bildMerken(); });
if (merke.get('drin')) try {
  const [v, k, m] = JSON.parse(merke.get('bild') || '[]');
  if (v === Ne.VERSION) app.innerHTML = `<div id="kopf">${k}</div><div class="vorbild">${/^#?(spielen)?$/.test(location.hash) ? m : '<p class="lade">Lade …</p>'}</div>`;
} catch {}
// Dauert das Verbinden zu lange: sagen, woran es liegt, und von selbst weitermachen, sobald wieder Netz da ist
const ohneNetz = () => { const l = $('.lade'), vb = $('.vorbild'); if (!(l || vb) || $('#ohnenetz')) return; if (!l) return vb.insertAdjacentHTML('afterbegin', '<p class="demo rot" id="ohnenetz">Keine Verbindung. Du siehst den letzten Stand, er aktualisiert sich von selbst.</p>'); l.innerHTML = '<b id="ohnenetz">Keine Verbindung</b><br>Sobald du wieder Internet hast, geht es von selbst weiter.<br><br><button class="b" onclick="location.reload()">Erneut versuchen</button>'; };
setTimeout(ohneNetz, navigator.onLine === false ? 1500 : 9000); addEventListener('online', () => { if ($('#ohnenetz')) location.reload(); });
try {
  const config = CONFIG || (globalThis.SCHACH_CONFIG ?? null);
  store = config ? await (await import('./store.js')).firebaseStore(config) : (await import('./demo.js')).demoStore();
  const vorabAus = merke.get('drin') && store.vorab?.(), p = await store.wer();
  if (p) start(p); else { vorabAus?.(); await login(); }
  if (p) vorabAus?.();
} catch (e) {
  console.error(e);
  app.innerHTML = `<div class="login">${figur('w', 'n')}<div><h1>Dienstgruppenschach</h1><p>Die Datenbank ist nicht erreichbar. Prüfe deine Internetverbindung.</p><button class="b voll" onclick="location.reload()">Neu laden</button></div></div>`;
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', versionDa);
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('message', e => { if (typeof e.data?.hash === 'string') location.hash = e.data.hash; });
}
