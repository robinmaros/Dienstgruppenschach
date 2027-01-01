// Taler: Spielgeld ohne Gegenwert. Das Guthaben wird nie gespeichert, sondern aus Partien, Thron, Erfolgen und Ausgaben berechnet.
// Gespeichert wird nur, was jemand gekauft, angelegt, ausgesetzt oder gewettet hat, jeweils unter players/<eigene pid>/taler.
import { tagVon as tag_ } from './zeit.js';
import { ERFOLGE } from './ehren.js';
import { erwartung } from './elo.js';
import { stand as aufgabenStand } from './aufgaben.js';
import { kekse } from './feste.js';
import { NAME_PREIS, namenKosten, namenZahlungen } from './namen.js';

export const LOHN = { partie: 5, sieg: 15, spass: 2, spassSieg: 5, thron: 50, throntag: 5, pokal: 100, erfolg: { 1: 10, 2: 25, 3: 50 }, raetsel: 5, serie: 15, login: [2, 3, 4, 5, 6, 7, 15], bot: { 1: 3, 2: 3, 3: 6, 4: 10 } };
export const PAAR_AM_TAG = 5, PARTIEN_AM_TAG = 10, SPASS_AM_TAG = 3; // mehr bringt am selben Tag keine Taler
export const KOPF_FRIST = 30 * 864e5, KOPF_MIN = 1, KOPF_MAX = 200, WETT_ZUEGE = 10, WETT_MAX = 100, QUOTE_MAX = 4;
const TAG = { format: tag_ };

// ---------- Laden ----------
// Profilbild: [Name, Preis, Figurensatz, Figur, Hintergrund]. Was in NUR_GABE steht, kann man nicht für sich selbst kaufen.
export const BILDER = {
  frischling: ['Frischling', 40, 'blaulicht', 'wp', '#9cc7f0'], hund: ['Diensthund', 100, 'blaulicht', 'wb', '#ffd98a'], streife: ['Auf Streife', 90, 'blaulicht', 'wq', '#bfe3c8'], motorrad: ['Motorradstreife', 120, 'blaulicht', 'wn', '#ffc2a1'], chef: ['Der Chef', 150, 'blaulicht', 'wk', '#f3cf6b'], wache: ['Die Wache', 60, 'blaulicht', 'wr', '#cfd8ea'],
  ganove: ['Ganove', 40, 'blaulicht', 'bp', '#f0b8a8'], hacker: ['Hacker', 80, 'blaulicht', 'bb', '#1f5c46'], flucht: ['Fluchtwagen', 90, 'blaulicht', 'bn', '#c9d4dd'], diebin: ['Juwelendiebin', 100, 'blaulicht', 'bq', '#b9a6e8'], pate: ['Der Pate', 150, 'blaulicht', 'bk', '#d98f7a'], tresor: ['Tresor', 60, 'blaulicht', 'br', '#e8d9a8'],
  eule: ['Nachteule', 80, 'zauber', 'wb', '#4a4f9c'], hut: ['Zauberhut', 70, 'zauber', 'bk', '#f0d48a'], einhorn: ['Einhorn', 90, 'zauber', 'bn', '#f7c6da'], trank: ['Heiltrank', 40, 'zauber', 'wp', '#8fc9b4'], weiser: ['Alter Weiser', 100, 'gefaehrten', 'wb', '#8fb58a'], wanderer: ['Wanderer', 40, 'gefaehrten', 'wp', '#d9b98a'],
  helm: ['Finsterer Helm', 150, 'galaxis', 'bk', '#e06a5a'], kapuze: ['Rote Klinge', 100, 'galaxis', 'bb', '#c9cfd8'], droide: ['Blechkumpel', 60, 'galaxis', 'wp', '#7db4e0'], jaeger: ['Raumjäger', 80, 'galaxis', 'wn', '#26304f'],
  waldgeist: ['Waldgeist', 80, 'wald', 'wk', '#8cc48a'], spross: ['Sprössling', 40, 'wald', 'wp', '#c5dd8f'], pilz: ['Glückspilz', 60, 'wald', 'wb', '#e8a08a'], hirsch: ['Platzhirsch', 80, 'wald', 'wn', '#7fa89a'],
  fuchs: ['Fuchsmaske', 110, 'klinge', 'wb', '#e8a24a'], daemon: ['Dämon', 150, 'klinge', 'bk', '#f2a5a0'], klinge: ['Schwertkämpfer', 120, 'klinge', 'wk', '#a5d3e8'], schaedel: ['Totenmaske', 110, 'klinge', 'bb', '#a8c39a'], ronin: ['Ronin', 60, 'klinge', 'wp', '#d8c7a0'],
  prinz: ['Nachtprinz', 90, 'anime', 'bk', '#ffe08a'], prinzessin: ['Prinzessin', 90, 'anime', 'wq', '#ff9fbd'], ninja: ['Ninja', 80, 'anime', 'bb', '#9fe0e0'], schleim: ['Schleimi', 40, 'anime', 'bp', '#d9c8ff'],
  // Aus dem Dienstpass, Preise für später im Laden
  schneemann: ['Schneemann', 160, 'saison', 'schneemann', '#8fc4ee'], pinguin: ['Pinguin', 160, 'saison', 'pinguin', '#cfe9fb'], eisbaer: ['Eisbär', 220, 'saison', 'eisbaer', '#6aa9d8'], elch: ['Elch', 220, 'saison', 'elch', '#d3ecdf'],
  krapfen: ['Krapfen', 160, 'saison', 'krapfen', '#ffd0e0'], clown: ['Clown', 160, 'saison', 'clown', '#ffe58a'], hofnarr: ['Hofnarr', 220, 'saison', 'hofnarr', '#c8f0d0'], maske: ['Maskenball', 220, 'saison', 'maske', '#f5d9a0'],
  kueken: ['Küken', 160, 'saison', 'kueken', '#b9e3a0'], frosch: ['Froschkönig', 160, 'saison', 'frosch', '#bfe6f5'], biene: ['Fleißige Biene', 220, 'saison', 'biene', '#c9ec9f'], hase: ['Hase', 220, 'saison', 'hase', '#a8d88c'],
  // Nur an Neujahr im Laden (feste.js)
  glueck: ['Glücksschwein', 120, 'saison', 'glueck', '#bfe8b0'], klee: ['Glücksklee', 100, 'saison', 'klee', '#fff0b8'],
  sonne: ['Sonnenschein', 90, 'anime', 'wk', '#ffd75e'], blume: ['Blumenkind', 70, 'wald', 'wq', '#f5b8c8'], tropf: ['Tapferer Tropf', 0, 'anime', 'wp', '#a9d8f5'], zicke: ['Drama-Queen', 80, 'klinge', 'bq', '#c9a0e8'],
};
// Rahmen: [Name, Preis], Aussehen in style.css (.ra-…)
export const RAHMEN = { bronze: ['Bronze', 60], silber: ['Silber', 100], eis: ['Eis', 140], gold: ['Gold', 180], blaulicht: ['Blaulicht', 220], feuer: ['Feuer', 220], regenbogen: ['Regenbogen', 260], herz: ['Herz', 150], frost: ['Frost', 400], konfetti: ['Konfetti', 400], bluete: ['Blütenkranz', 400], feuerwerk: ['Feuerwerk', 300], pflaster: ['Pflaster', 0] };
// Goldene Figuren gibt es einzeln, Kürzel: Figur und Startlinie. SATZ sind die früheren ganzen Sätze, die behält, wer sie hat.
const REIHE = 'rnbqkbnr', WIE = { p: ['Goldener Bauer', 35], n: ['Goldener Springer', 80], b: ['Goldener Läufer', 80], r: ['Goldener Turm', 95], q: ['Goldene Dame', 220], k: ['Goldener König', 300] };
export const GOLD = Object.fromEntries([...'abcdefgh'].flatMap((l, i) => [['p' + l, 'p', l + 2], [REIHE[i] + l, REIHE[i], l + 1]]).map(([k, f, feld]) => [k, [`${WIE[f][0]} ${feld}`, WIE[f][1]]]));
export const SATZ = { p: ['Goldene Bauern', 250], n: ['Goldene Springer', 150], b: ['Goldene Läufer', 150], r: ['Goldene Türme', 180], q: ['Goldene Dame', 220], k: ['Goldener König', 300] };
export const TITEL = { frueh: ['Frühdienst', 50], nacht: ['Nachtschicht', 50], kaffee: ['Kaffeejunkie', 50], innen: ['Innendienst', 50], opfer: ['Bauernopfer', 50], sofa: ['Sofa-Großmeister', 80], stumm: ['Kein Kommentar', 80], gruebler: ['Dauergrübler', 80], fuchs: ['Taktikfuchs', 80], einsatz: ['Im Einsatz', 100], unbestechlich: ['Unbestechlich', 120], endgegner: ['Endgegner', 250], liebling: ['Publikumsliebling', 80], held: ['Held der Schicht', 100], ehre: ['Ehrenmitglied', 150], steh: ['Stehaufmännchen', 0], streu: ['Streudienst', 140], kaltstart: ['Eiskalt am Zug', 200], konfetti: ['Konfettibeauftragt', 140], oberjeck: ['Oberjeck', 200], putz: ['Putzkolonne', 140], bluete: ['Voll aufgeblüht', 200], vorsatz: ['Guter Vorsatz', 80], kater: ['Neujahrskater', 80],
  beta: ['Betatester', 0], tag1: ['Dabei seit Tag 1', 0], jaeger: ['Fehlerjäger', 0], ideen: ['Ideengeber', 0] };
// Diese Titel verleiht nur der Verwalter, kostenlos und an wen er möchte
export const NUR_ADMIN = new Set(['titel-beta', 'titel-tag1', 'titel-jaeger', 'titel-ideen']);
// Trostpreise: gibt es ab so vielen Niederlagen, nicht zu kaufen und nicht zu verschenken
export const TROST = { 'bild-tropf': 3, 'titel-steh': 10, 'rahmen-pflaster': 20 };
// Orden: [Name, Preis, Zeichen, wofür]. Man bekommt sie nur von anderen, auch mehrmals.
export const ORDEN = { kaffee: ['Kaffeeheld', 30, '☕', 'Hält alle wach'], kuchen: ['Kuchenspende', 30, '🍰', 'Denkt an die anderen'], retter: ['Retter in der Not', 50, '🛟', 'Ist eingesprungen'], fair: ['Fairer Gegner', 30, '🤝', 'Gewinnt und verliert mit Anstand'], lehrer: ['Guter Lehrer', 40, '🎓', 'Hat jemandem etwas beigebracht'], stimmung: ['Stimmungskanone', 40, '😂', 'Bringt alle zum Lachen'], nerven: ['Nerven aus Stahl', 50, '💪', 'Bleibt immer ruhig'], hirn: ['Geniestreich', 50, '🧠', 'Für einen richtig starken Zug'], schnecke: ['Schneckenorden', 20, '🐌', 'Braucht für jeden Zug eine Ewigkeit'], loeffel: ['Holzlöffel', 20, '🥄', 'Hat tapfer verloren'] };
// Extras fürs Profil: [Name, Preis, was es macht]
export const EXTRAS = { zaehler: ['Beutezähler', 120, 'Zeigt auf deinem Profil, wie viele Bauern, Springer, Läufer, Türme und Damen du schon geschlagen hast. Alle bisherigen Online-Partien zählen mit.'] };
// Designs aus dem Dienstpass, alle anderen sind frei (design.js)
// Spezialgegenstände: kosten Taler und müssen vorher freigespielt werden (Prüfungen in ehren.js). Haben eine eigene Seite im Laden, man kann sie nicht verschenken.
export const SPEZIAL = { steinschach: ['Zauberschach', 1000] };
export const DESIGN = { winter: ['Design „Winterdienst“', 500] };
// Emojis mit eigenem Auftritt: [Name, Preis, Zeichen, Auftritt in szenen.js]
export const EMOJI = {
  affe: ['Will ich nicht sehen', 30, '🙊', 'hoppla'], donut: ['Donut-Regen', 40, '🍩', 'donuts'], kaffee: ['Kaffeepause', 40, '☕', 'kaffee'], popcorn: ['Popcorn', 40, '🍿', 'popcorn'], schnecke: ['Zieh endlich', 50, '🐌', 'schnecke'],
  clown: ['Clown', 60, '🤡', 'clown'], geist: ['Geisterstunde', 60, '👻', 'spuk'], herz: ['Herzchen', 60, '💚', 'herzen'], streife: ['Streifenwagen', 80, '🚓', 'streife'], alarm: ['Alarm', 80, '🚨', 'alarm'],
  rakete: ['Raketenstart', 80, '🚀', 'start'], krone: ['Königlich', 90, '👑', 'krone'], geld: ['Geldregen', 90, '💸', 'geld'], bombe: ['Bombe', 100, '💣', 'bombe'], feuerwerk: ['Feuerwerk', 120, '🎆', 'feuerwerk'], dino: ['Dino', 130, '🦖', 'dino'], ufo: ['Ufo', 150, '🛸', 'ufo'],
};
export const emojiArt = z => Object.entries(EMOJI).find(([, x]) => x[2] === z)?.[0] ?? null;
export const NUR_GABE = new Set(['bild-sonne', 'bild-blume', 'bild-zicke', 'rahmen-herz', 'titel-liebling', 'titel-held', 'titel-ehre', ...Object.keys(ORDEN).map(k => `orden-${k}`)]);
export const REGALE = { bild: ['Profilbilder', BILDER], rahmen: ['Rahmen', RAHMEN], gold: ['Goldene Figuren', { ...GOLD, ...SATZ }], titel: ['Titel', TITEL], emoji: ['Emojis', EMOJI], extra: ['Extras', EXTRAS], design: ['Designs', DESIGN], spezial: ['Spezial', SPEZIAL], orden: ['Nur als Geschenk', ORDEN] };

export const preisVon = k => { const [r, x] = k.split('-'); return REGALE[r]?.[1][x]?.[1] ?? 0; };
// bekommen: Menge der geschenkten Waren, siehe gaben()
export function besitzt(t, regal, k, bekommen) {
  const w = `${regal}-${k}`; if (!REGALE[regal][1][k]) return false;
  if (GOLD[k] && regal === 'gold' && besitzt(t, 'gold', k[0], bekommen)) return true; // steckt im Satz
  return (!!t?.kauf?.[w] && !NUR_GABE.has(w) && !NUR_ADMIN.has(w) && !(w in TROST)) || !!bekommen?.has(w);
}
// Was jemand gerade trägt; Angelegtes ohne Kauf zählt nicht. gold: Kürzel der einzelnen Figuren
export function traegt(t, bekommen) {
  const an = t?.an || {}, ok = r => besitzt(t, r, an[r], bekommen) ? an[r] : null;
  // Diamant ist geheim: Den gibt es erst, wenn alle 16 Figuren golden sind, und dann für alle auf einmal
  const dia = !!an.diamant && goldZahl(t, bekommen) === 16;
  return { dia, bild: ok('bild'), rahmen: ok('rahmen'), titel: ok('titel'), extra: ok('extra'), gold: Object.keys(GOLD).filter(k => dia || (an.gold?.[k] ?? an.gold?.[k[0]]) && besitzt(t, 'gold', k, bekommen)) };
}
export const goldZahl = (t, bekommen) => Object.keys(GOLD).filter(k => besitzt(t, 'gold', k, bekommen)).length;
// Felder, auf denen nach diesen Zügen goldene Figuren stehen. gold: { w: Kürzel, b: Kürzel }
export function goldFelder(fen, zuege, gold) {
  const da = new Map(), reihen = fen.split(' ')[0].split('/');
  if (!gold.w?.length && !gold.b?.length) return new Set();
  for (const f of 'wb') for (const [z, y] of f === 'w' ? [[reihen[7], 1], [reihen[6], 2]] : [[reihen[0], 8], [reihen[1], 7]]) {
    const st = []; let x = 0; for (const c of z) if (c > '0' && c < '9') x += +c; else st.push([c.toLowerCase(), 'abcdefgh'[x++]]);
    // Erst was auf seinem gewohnten Feld steht, dann der Reihe nach (andere Grundstellungen)
    const frei = new Set(Object.keys(GOLD)), rest = st.filter(([c, l]) => { if (!frei.delete(c + l)) return true; da.set(l + y, f + c + l); return false; });
    for (const [c, l] of rest) { const k = [...frei].find(q => q[0] === c); if (k) { frei.delete(k); da.set(l + y, f + k); } }
  }
  for (const m of zuege) {
    const k = da.get(m.from); da.delete(m.from); if (m.flags.includes('e')) da.delete(m.to[0] + m.from[1]);
    if (k) da.set(m.to, k); else da.delete(m.to);
    const t = m.flags.includes('k') ? 'hf' : m.flags.includes('q') ? 'ad' : null, y = m.from[1];
    if (t && da.has(t[0] + y)) { da.set(t[1] + y, da.get(t[0] + y)); da.delete(t[0] + y); }
  }
  const g = new Set([...(gold.w || []).map(k => 'w' + k), ...(gold.b || []).map(k => 'b' + k)]);
  return new Set([...da].filter(([, k]) => g.has(k)).map(([feld]) => feld));
}
// Rückgabe: nur selbst gekauftes Gold, zur Hälfte. Unter zurueck steht { w: Ware, von: Kaufzeit, ts }
export const zurueckWert = w => Math.floor(preisVon(w) / 2);
export const rueckgabe = (t, k) => t?.kauf?.[`gold-${k}`] ? `gold-${k}` : t?.kauf?.[`gold-${k[0]}`] ? `gold-${k[0]}` : null;

// ---------- Kopfgeld ----------
// Es kassiert, wer die Person als Erstes in einer gewerteten Partie schlägt, nur nicht wer es ausgesetzt hat. Nach 30 Tagen geht es zurück.
export function kopfgelder(players, W, jetzt) {
  const r = [];
  for (const [von, s] of Object.entries(players || {})) for (const [id, k] of Object.entries(s.taler?.kopf || {})) {
    if (!(k?.n > 0) || !players[k.auf] || k.auf === von) continue;
    const bis = k.ts + KOPF_FRIST, f = W.liste.find(([, g]) => { if (g.end <= k.ts || g.end > bis || g.res === '1/2-1/2') return false; const [s_, v] = g.res === '1-0' ? [g.w, g.b] : [g.b, g.w]; return v === k.auf && s_ !== von; });
    const wer = f ? f[1].res === '1-0' ? f[1].w : f[1].b : null;
    r.push({ id, von, auf: k.auf, n: k.n, ts: k.ts, bis, wer, partie: f?.[0] ?? null, stand: wer ? 'kassiert' : jetzt > bis ? 'verfallen' : 'offen' });
  }
  return r.sort((a, b) => b.ts - a.ts);
}
// ---------- Wetten ----------
export const quote = (elo, gegen) => Math.min(QUOTE_MAX, Math.max(1.1, Math.round(9.5 / erwartung(elo, gegen)) / 10));
export const wettbar = g => g?.status === 'live' && g.kind === 'online' && !g.modus && g.n < WETT_ZUEGE;
// Remis oder gelöschte Partie: Einsatz zurück
export function wetten(players, games) {
  const r = [];
  for (const [von, s] of Object.entries(players || {})) for (const [id, x] of Object.entries(s.taler?.wette || {})) {
    if (!(x?.n > 0)) continue;
    const g = games?.[id], n = Math.min(x.n, WETT_MAX), q = Math.min(QUOTE_MAX, Math.max(1, x.q || 1)), basis = { id, von, auf: x.auf, n, q, ts: x.ts };
    if (!g || g.w === von || g.b === von || (g.w !== x.auf && g.b !== x.auf) || !(x.bei < WETT_ZUEGE) || g.modus) r.push({ ...basis, stand: 'zurueck', aus: n });
    else if (g.status !== 'done') r.push({ ...basis, stand: 'offen', aus: 0 });
    else if (g.res === '1/2-1/2') r.push({ ...basis, stand: 'zurueck', aus: n });
    else { const ja = (g.res === '1-0' ? g.w : g.b) === x.auf; r.push({ ...basis, stand: ja ? 'gewonnen' : 'verloren', aus: ja ? Math.round(n * q) : 0 }); }
  }
  return r;
}

// ---------- Geschenke ----------
// Nur was beim Verwalter eingetragen ist, zählt
export const GESCHENK_MAX = 200;
export const geschenke = (players, admin) => Object.entries(players?.[admin]?.taler?.geschenk || {}).filter(([, x]) => x?.n > 0 && players[x.an])
  .map(([id, x]) => ({ id, an: x.an, n: Math.min(GESCHENK_MAX, Math.floor(x.n)), grund: String(x.grund || '').slice(0, 60), ts: x.ts, von: players[x.von] ? x.von : admin })).sort((a, b) => b.ts - a.ts);

// Verliehene Titel stehen ebenfalls beim Verwalter, unter taler/verleih/<id> = { an, ware, grund, ts }
export const verliehen = (players, admin) => Object.entries(players?.[admin]?.taler?.verleih || {}).filter(([, x]) => NUR_ADMIN.has(x?.ware) && players[x.an])
  .map(([id, x]) => ({ id, an: x.an, ware: x.ware, grund: String(x.grund || '').slice(0, 60), ts: x.ts || 0, von: players[x.von] ? x.von : admin })).sort((a, b) => b.ts - a.ts);

// Untereinander: Taler aus eigener Tasche (höchstens GABE_AM_TAG pro Tag) oder eine Ware aus dem Laden.
// Was nicht zählt (über der Grenze, Ware schon vorhanden), wird auch nicht abgezogen.
export const GABE_AM_TAG = 100;
const hatteGekauft = (t, w, ts) => t?.kauf?.[w] <= ts || Object.values(t?.zurueck || {}).some(z => z?.w === w && z.von <= ts && ts < z.ts);
export function gaben(players) {
  const r = [], tag = {}, da = new Set();
  for (const [von, s] of Object.entries(players || {})) for (const [id, x] of Object.entries(s.taler?.gabe || {})) if (x && players[x.an] && x.an !== von) r.push({ id, von, an: x.an, n: Math.floor(x.n) || 0, ware: x.ware || null, grund: String(x.grund || '').slice(0, 60), ts: x.ts || 0 });
  return r.sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1)).filter(x => {
    if (x.ware) { const k = x.an + ' ' + x.ware; x.n = preisVon(x.ware); if (x.n && x.ware.startsWith('orden-')) return true; if (!x.n || da.has(k) || (!NUR_GABE.has(x.ware) && hatteGekauft(players[x.an].taler, x.ware, x.ts))) return false; da.add(k); return true; }
    const k = x.von + TAG.format(x.ts); if (!(x.n > 0) || (tag[k] || 0) + x.n > GABE_AM_TAG) return false; tag[k] = (tag[k] || 0) + x.n; return true;
  }).reverse();
}
export const heuteFrei = (l, p, jetzt) => GABE_AM_TAG - l.reduce((a, x) => a + (x.von === p && !x.ware && TAG.format(x.ts) === TAG.format(jetzt) ? x.n : 0), 0);

// ---------- Trostpäckchen ----------
// Nach einer gewerteten Niederlage, höchstens drei am Tag. Ab der dritten Niederlage in Folge doppelt. Sofort aufgegebene Partien zählen nicht.
const zufall = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
export function trost(p, W) {
  const r = [], tag = {}; let pech = 0;
  for (const [id, g] of W.liste) if (g.w === p || g.b === p) {
    if (g.res !== (g.w === p ? '0-1' : '1-0')) { pech = 0; continue; }
    pech++; if (g.kind === 'online' && g.why !== 'matt' && !(g.n >= 20)) continue;
    const t = TAG.format(g.end); if ((tag[t] = (tag[t] || 0) + 1) > 3) continue;
    const z = zufall(id + p), n = z > .9 ? 25 : 5 + Math.floor(z / .9 * 11); r.push({ id, n: pech >= 3 ? n * 2 : n, pech, gegen: g.w === p ? g.b : g.w, ts: g.end });
  }
  return r;
}

// ---------- Rätsel und Bot des Tages ----------
// Gespeichert unter taler/raetsel/<Tag> = Zeitpunkt und taler/bot/<Tag> = { s: stärkste besiegte Stufe, ts }
export const SERIE = 7;
export const tagVon = ts => TAG.format(ts);
const echt = (tag, ts) => typeof ts === 'number' && Number.isFinite(ts) && TAG.format(ts) === tag;
export function raetselTage(t) {
  let lauf = 0, vor = 0;
  return Object.entries(t?.raetsel || {}).filter(([k, ts]) => echt(k, ts)).sort(([a], [b]) => a < b ? -1 : 1)
    .map(([tag, ts]) => { const nr = Date.parse(tag) / 864e5; lauf = nr === vor + 1 ? lauf + 1 : 1; vor = nr; return { tag, ts, lauf, voll: lauf % SERIE === 0 }; });
}
// Tage in Folge bis heute, der heutige darf noch offen sein
export function serie(t, jetzt) { const x = raetselTage(t).at(-1); return x && Date.parse(tagVon(jetzt)) - Date.parse(x.tag) <= 864e5 ? x.lauf : 0; }
export const botTage = t => Object.entries(t?.bot || {}).filter(([k, x]) => LOHN.bot[x?.s] && echt(k, x.ts)).map(([tag, x]) => ({ tag, s: x.s, ts: x.ts, n: LOHN.bot[x.s] }));
// Was ein Sieg gegen diese Stufe heute noch bringt
export const botRest = (t, stufe, jetzt) => Math.max(0, LOHN.bot[stufe] - (botTage(t).find(x => x.tag === tagVon(jetzt))?.n || 0));

// ---------- Tägliche Belohnung ----------
// Gespeichert unter taler/login/<Tag> = Zeitpunkt. Steigt von Stempel zu Stempel, nach dem siebten beginnt eine neue Karte. Ausgelassene Tage schaden nicht
export const loginTage = t => Object.entries(t?.login || {}).filter(([k, ts]) => echt(k, ts)).sort(([a], [b]) => a < b ? -1 : 1).map(([tag, ts], i) => ({ tag, ts, nr: i % LOHN.login.length + 1, n: LOHN.login[i % LOHN.login.length] }));

// ---------- Guthaben ----------
// hat: erreichte Erfolge, pokale: Zahl der Turnier- und Monatspokale
// posten: einzelne Buchungen für den Kontoauszug (Erfolge, Pokale und Dienstpass ergänzt konto.js), ohne: Partien über der Tagesgrenze
export function konto(p, { players, games, W, L, hat, pokale, jetzt, admin, pass }) {
  const ein = { partien: 0, spass: 0, thron: 0, erfolge: 0, pokale: pokale * LOHN.pokal, kopf: 0, wetten: 0, trost: 0, raetsel: 0, bot: 0, login: 0, keks: 0, aufgaben: 0, pass: pass?.taler || 0, geschenke: geschenke(players, admin).reduce((a, x) => a + (x.an === p ? x.n : 0), 0) }, partie = {}, tage = {}, paare = {}, spassT = {}, thronT = new Set(), posten = [], ohne = {}, buche = (art, ts, n, x) => posten.push({ art, ts, n, ...x });
  const mit = g => g.w === p || g.b === p, siegt = g => g.res === (g.w === p ? '1-0' : '0-1');
  for (const [id, g] of W.liste) if (mit(g)) {
    const t = TAG.format(g.end), k = t + (g.w === p ? g.b : g.w); tage[t] = (tage[t] || 0) + 1; paare[k] = (paare[k] || 0) + 1;
    const b = { id, wer: g.w === p ? g.b : g.w, erg: siegt(g) ? 'sieg' : g.res === '1/2-1/2' ? 'remis' : 'nieder' };
    if (paare[k] > PAAR_AM_TAG || tage[t] > PARTIEN_AM_TAG) { ohne[id] = paare[k] > PAAR_AM_TAG ? { art: 'paar', max: PAAR_AM_TAG, nr: paare[k], wer: b.wer } : { art: 'tag', max: PARTIEN_AM_TAG, nr: tage[t] }; buche('partie', g.end, 0, b); continue; }
    ein.partien += partie[id] = LOHN.partie + (siegt(g) ? LOHN.sieg : 0); buche('partie', g.end, partie[id], b);
  }
  for (const x of trost(p, W)) { ein.trost += x.n; buche('trost', x.ts, x.n, { id: x.id, wer: x.gegen }); partie[x.id] = (partie[x.id] || 0) + x.n; }
  for (const [id, g] of W.spass || []) if (mit(g)) { const t = TAG.format(g.end); const b = { id, wer: g.w === p ? g.b : g.w }; if ((spassT[t] = (spassT[t] || 0) + 1) <= SPASS_AM_TAG) { ein.spass += partie[id] = siegt(g) ? LOHN.spassSieg : LOHN.spass; buche('spass', g.end, partie[id], b); } else { ohne[id] = { art: 'spass', max: SPASS_AM_TAG, nr: spassT[t] }; buche('spass', g.end, 0, b); } }
  for (const x of L.thron) if (x.p === p) {
    const d = Math.max(0, Math.floor(((x.bis ?? jetzt) - x.von) / 864e5)); ein.thron += d * LOHN.throntag; if (d) buche('throntage', x.von + d * 864e5, d * LOHN.throntag, { tage: d });
    const t = TAG.format(x.von); if (x.id && !thronT.has(t)) { thronT.add(t); ein.thron += LOHN.thron; buche('thron', x.von, LOHN.thron, { id: x.id }); partie[x.id] = (partie[x.id] || 0) + LOHN.thron; }
  }
  for (const k of hat) if (ERFOLGE[k]) ein.erfolge += LOHN.erfolg[ERFOLGE[k][2]];
  let aus = pass?.aus || 0; const t = players[p]?.taler;
  for (const x of raetselTage(t)) { const n = LOHN.raetsel + (x.voll ? LOHN.serie : 0); ein.raetsel += n; buche('raetsel', x.ts, n, { voll: x.voll }); }
  for (const x of loginTage(t)) { ein.login += x.n; buche('login', x.ts, x.n, { nr: x.nr }); }
  for (const x of kekse(t, p)) { ein.keks += x.n; buche('keks', x.ts, x.n); }
  for (const x of botTage(t)) { ein.bot += x.n; buche('bot', x.ts, x.n, { stufe: x.s }); }
  for (const x of aufgabenStand(p, { W, L, t, jetzt }).posten) { ein.aufgaben += x.n; buche('aufgabe', x.ts, x.n, { was: x.was, k: x.k, id: x.id }); if (x.id) partie[x.id] = (partie[x.id] || 0) + x.n; }
  for (const x of geschenke(players, admin)) if (x.an === p) buche('verwalter', x.ts, x.n, { grund: x.grund });
  for (const x of gaben(players)) { if (x.von === p) { aus += x.n; buche('schenkt', x.ts, -x.n, { wer: x.an, ware: x.ware }); } if (x.an === p && !x.ware) { ein.geschenke += x.n; buche('bekommt', x.ts, x.n, { wer: x.von, grund: x.grund }); } }
  aus += namenKosten(t); for (const ts of namenZahlungen(t)) buche('name', ts, -NAME_PREIS);
  for (const [k, ts] of Object.entries(t?.kauf || {})) if (preisVon(k)) { aus += preisVon(k); buche('kauf', ts, -preisVon(k), { ware: k }); }
  for (const z of Object.values(t?.zurueck || {})) if (z?.w?.startsWith('gold-')) { aus += preisVon(z.w) - zurueckWert(z.w); buche('kauf', z.von, -preisVon(z.w), { ware: z.w }); buche('zurueck', z.ts, zurueckWert(z.w), { ware: z.w }); }
  for (const k of kopfgelder(players, W, jetzt)) { if (k.von === p) { buche('kopf', k.ts, -k.n, { wer: k.auf }); if (k.stand === 'verfallen') buche('kopfweg', k.bis, k.n, { wer: k.auf }); else aus += k.n; } if (k.wer === p) { ein.kopf += k.n; buche('kopfgeld', games[k.partie].end, k.n, { id: k.partie, wer: k.auf }); partie[k.partie] = (partie[k.partie] || 0) + k.n; } }
  for (const x of wetten(players, games)) if (x.von === p) { buche('wette', x.ts, -x.n, { id: x.id, wer: x.auf, stand: x.stand }); if (x.aus) buche('wetteaus', games?.[x.id]?.end ?? x.ts + 1, x.aus, { id: x.id, wer: x.auf, stand: x.stand }); const d = x.aus - x.n; if (d > 0) ein.wetten += d; else aus -= d; }
  const summe = Object.values(ein).reduce((a, b) => a + b, 0);
  return { ein, summe, aus, stand: Math.max(0, summe - aus), partie, posten, ohne };
}
