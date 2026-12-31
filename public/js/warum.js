// Erklärt einen Fehler in einfachen Worten. Jede Aussage wird am Brett nachgerechnet (Schlagfolgen, Doppelangriffe, Matt);
// passt kein Grund sicher, steht dort nur, wie es weitergehen könnte.
import { Chess } from '../vendor/chess.js';

const WERT = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const NAME = { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' };
const der = t => (t === 'q' ? 'die ' : 'der ') + NAME[t], den = t => t === 'q' ? 'die Dame' : 'den ' + { p: 'Bauern', n: 'Springer', b: 'Läufer', r: 'Turm', k: 'König' }[t];
const des = t => t === 'q' ? 'der Dame' : 'des ' + { p: 'Bauern', n: 'Springers', b: 'Läufers', r: 'Turms', k: 'Königs' }[t];
const gross = s => s[0].toUpperCase() + s.slice(1), punkte = n => n === 1 ? '1 Punkt' : `${n} Punkte`;
const es = t => t === 'q' ? 'sie' : 'er', ihn = t => t === 'q' ? 'sie' : 'ihn';
const uci = z => ({ from: z.slice(0, 2), to: z.slice(2, 4), promotion: z[4] });
const spiel = (fen, z) => { const c = new Chess(fen), m = c.move(uci(z)); return { c, m, fen: c.fen() }; };
const andere = f => f === 'w' ? 'b' : 'w';
// Zug in Worten: „Springer nach f3“, „Läufer schlägt auf f7“
export const inWort = m => m.san.startsWith('O-O') ? 'die Rochade' : m.promotion ? `Bauer nach ${m.to}, er wird zu ${m.promotion === 'q' ? 'einer Dame' : `einem ${NAME[m.promotion]}`}` : `${NAME[m.piece]} ${m.captured ? 'schlägt' : 'nach'} ${m.captured ? 'auf ' : ''}${m.to}`;

export const MERKE = {
  haengt: 'Schau vor jedem Zug nach: Welche deiner Figuren sind angegriffen, und sind sie gedeckt?',
  tausch: 'Bauer 1, Springer und Läufer 3, Turm 5, Dame 9 Punkte. Gib nichts Wertvolles für etwas Billigeres her.',
  gabel: 'Eine Gabel greift zwei Figuren gleichzeitig an. Retten kannst du nur eine.',
  matt: 'Prüfe vor jedem Zug: Kann der Gegner Schach geben, und wohin könnte dein König dann noch?',
  mattsuche: 'Schau dir zuerst immer alle Züge an, mit denen du Schach geben kannst.',
  umsonst: 'Schau vor jedem Zug, ob du etwas schlagen kannst, das mehr einbringt, als es kostet.',
  patt: 'Bei Patt kann der Gegner nicht mehr ziehen, steht aber nicht im Schach. Das ist Remis. Lass ihm bei großem Vorsprung immer noch einen Zug.',
  umwandlung: 'Ein Bauer, der die letzte Reihe erreicht, wird zur Dame. Halte gegnerische Bauern früh auf.',
  aufbau: 'Bring am Anfang Springer und Läufer ins Spiel und bring deinen König mit der Rochade in Sicherheit.',
};

// Was bringt es der Seite am Zug, auf diesem Feld zu schlagen? In Punkten, wenn beide so weit schlagen, wie es sich lohnt
export function lohnt(fen, feld) {
  const c = new Chess(fen), l = c.moves({ verbose: true }).filter(m => m.to === feld && m.captured).sort((a, b) => WERT[a.piece] - WERT[b.piece] || (b.promotion === 'q') - (a.promotion === 'q'));
  if (!l.length) return 0; const m = l[0]; c.move(m); return Math.max(0, WERT[m.captured] + (m.promotion ? WERT[m.promotion] - 1 : 0) - lohnt(c.fen(), feld));
}
// Dieselbe Frage für einen bestimmten Schlagzug
const ertrag = (m, nach) => (m.captured ? WERT[m.captured] : 0) + (m.promotion ? WERT[m.promotion] - 1 : 0) - lohnt(nach, m.to);
const getauscht = fen => { const t = fen.split(' '); t[1] = andere(t[1]); t[3] = '-'; try { const c = new Chess(t.join(' ')); return c.fen(); } catch { return null; } };
// War die Figur auf dem Feld schon bedroht, wenn der Gegner am Zug gewesen wäre?
function bedroht(fen, feld) { if (new Chess(fen).isCheck()) return 0; const t = getauscht(fen); return t ? lohnt(t, feld) : 0; }
const material = (fen, f) => [...fen.split(' ')[0]].reduce((a, x) => a + (WERT[x.toLowerCase()] || 0) * ((x < 'a') === (f === 'w') ? 1 : -1), 0);
// Folge nachspielen; am Ende zählt noch mit, was sofort geschlagen werden kann
function folge(fen, zuege) {
  const z = []; for (const u of zuege || []) { try { const s = spiel(fen, u); z.push({ m: s.m, vor: fen, nach: s.fen }); fen = s.fen; } catch { break; } }
  return z;
}
const folgeText = z => z.map(x => x.m.san.replace(/[KQRBN]/g, y => ({ K: 'K', Q: 'D', R: 'T', B: 'L', N: 'S' })[y])).join(' ');
function gewinn(z, f) { // Materialgewinn für f, nur gezählt, wenn am Ende Ruhe ist
  if (!z.length) return 0; const e = z.at(-1), c = new Chess(e.nach); if (c.isCheckmate()) return 0;
  let bester = 0; for (const m of c.moves({ verbose: true })) if (m.captured || m.promotion) { const n = new Chess(e.nach); n.move(m); bester = Math.max(bester, ertrag(m, n.fen())); }
  return material(e.nach, f) - material(z[0].vor, f) + (c.turn() === f ? 0 : -bester); // eigene Chancen am Ende nicht mitzählen
}
// Doppelangriff durch den ersten Zug der Folge, bestätigt dadurch, dass dieselbe Figur danach eins der Ziele schlägt
function gabel(z) {
  const [a, , b] = z; if (!a || !b || b.m.from !== a.m.to || !b.m.captured || ertrag(b.m, b.nach) < 1) return null;
  const c = new Chess(a.nach), f = a.m.color, t = a.m.promotion || a.m.piece, ziele = [];
  for (const r of c.board()) for (const q of r) if (q && q.color !== f && c.attackers(q.square, f).includes(a.m.to) && (q.type === 'k' || WERT[q.type] > WERT[t] || !c.attackers(q.square, q.color).length)) ziele.push({ t: q.type, f: q.square });
  if (ziele.length < 2 || !ziele.some(x => x.f === b.m.to)) return null;
  const beute = ziele.find(x => x.f === b.m.to), neben = ziele.filter(x => x !== beute).sort((x, y) => (y.t === 'k') - (x.t === 'k') || WERT[y.t] - WERT[x.t])[0];
  return { fig: t, beute, neben, punkte: ertrag(b.m, b.nach) };
}
const mattIn = w => Math.max(1, Math.ceil((30000 - Math.abs(w)) / 2)), zuege = n => n === 1 ? 'im nächsten Zug' : `in ${n} Zügen`;

// f: { gespielt, besser, vorher, nachher } aus auswerten(), schlecht = Antwort des Gegners und weitere Züge, gut = der bessere Zug und weitere Züge
export function erklaere(fen, f, schlecht = [], gut = []) {
  const a = spiel(fen, f.gespielt), b = spiel(fen, f.besser), ich = a.m.color, er = andere(ich), zs = folge(a.fen, schlecht), zg = folge(fen, gut.length ? gut : [f.besser]);
  const r = zs[0], r1 = r?.m; let s = '', g = '', merke = '', opfer = null;
  const mattEr = f.nachher < -29000, mattIch = f.vorher > 29000, zwar = a.m.captured ? `Der Zug schlägt zwar ${den(a.m.captured)}, aber ` : '';

  // ---------- Was war schlecht? ----------
  const er1 = r1 && (r1.captured || r1.promotion) ? ertrag(r1, r.nach) : 0, gb = gabel(zs), verlust = gewinn(zs, er), netto = verlust - (a.m.captured ? WERT[a.m.captured] : 0);
  if (a.c.isStalemate()) { s = 'Danach hat der Gegner keinen erlaubten Zug mehr, steht aber nicht im Schach. Das ist Patt, also Remis.'; merke = 'patt'; }
  else if (mattEr && r1) {
    s = r1.san.includes('#') ? `Danach ist die Partie sofort vorbei: ${gross(inWort(r1))} und setzt matt.` : `Danach kann der Gegner ${zuege(mattIn(f.nachher))} matt setzen. Es beginnt mit: ${inWort(r1)}.`; merke = 'matt';
  } else if (mattIch) { s = `Hier war ${mattIn(f.vorher) === 1 ? 'sofort Matt' : `Matt in ${mattIn(f.vorher)} Zügen`} möglich. Der Zug lässt diese Chance aus.`; merke = 'mattsuche'; }
  else if (r1?.promotion && er1 >= 2) { s = `Danach kommt der gegnerische Bauer auf ${r1.to} durch und wird zu ${r1.promotion === 'q' ? 'einer Dame' : 'einer neuen Figur'}.`; merke = 'umwandlung'; }
  else if (r1?.captured && er1 >= 1 && netto >= 1) {
    const t = r1.captured, wo = r1.flags.includes('e') ? r1.to[0] + r1.from[1] : r1.to; opfer = { t, wo, von: r1.from };
    const deckt = !r1.flags.includes('e') && new Chess(a.fen).attackers(wo, ich).length > 0, billig = WERT[r1.piece] < WERT[t] && r1.piece !== 'k';
    const grund = !deckt ? `und niemand deckt ${ihn(t)}` : billig ? `und ${es(t)} ist mehr wert als der Angreifer (${WERT[t]} gegen ${WERT[r1.piece]})` : `und ${es(t)} ist nicht oft genug gedeckt`;
    const wer = `${der(r1.piece)} auf ${r1.from}`;
    s = wo === a.m.to ? `${zwar ? `${zwar}${der(t)}` : gross(der(t))} steht auf ${wo} im Angriff: ${gross(wer)} kann ${ihn(t)} schlagen, ${grund}.`
      : bedroht(fen, wo) >= 1 ? `${zwar ? `${zwar}${der(t)}` : gross(der(t))} auf ${wo} war schon vorher angegriffen, und der Zug hilft ${t === 'q' ? 'ihr' : 'ihm'} nicht. ${gross(wer)} kann ${ihn(t)} schlagen, ${grund}.`
      : `${zwar ? `${zwar}jetzt` : 'Jetzt'} ist ${der(t)} auf ${wo} in Gefahr: ${gross(wer)} kann ${ihn(t)} schlagen, ${grund}.`;
    s += ` Das kostet ${netto < er1 && netto > 0 ? 'unterm Strich ' : ''}${punkte(Math.min(er1, netto))}.`; merke = deckt && billig ? 'tausch' : 'haengt';
  } else if (gb && netto >= 1) {
    s = `${gross(zwar ? `${zwar}danach` : 'danach')} kommt eine Gabel: ${gross(inWort(r1))} greift gleichzeitig ${den(gb.neben.t)} auf ${gb.neben.f} und ${den(gb.beute.t)} auf ${gb.beute.f} an. Nur eins davon lässt sich retten.`; opfer = { t: gb.beute.t, wo: gb.beute.f, von: r1.from }; merke = 'gabel';
  } else if (netto >= 1 && zs.length > 1) {
    const x = zs.find((q, i) => i % 2 === 0 && q.m.captured && ertrag(q.m, q.nach) >= 1);
    s = `${gross(zwar ? `${zwar}danach` : 'danach')} geht nach und nach Material verloren${x ? `, dabei fällt zum Beispiel ${der(x.m.captured)} auf ${x.m.to}` : ''}. So könnte es laufen: ${folgeText(zs)}.`; merke = 'haengt';
  }

  // ---------- Warum ist der andere Zug besser? ----------
  const m = b.m, eg = (m.captured || m.promotion) ? ertrag(m, b.fen) : 0, gg = gabel(zg), plus = gewinn(zg, ich), W_ = gross(m.san.startsWith('O-O') ? 'die Rochade' : `${der(m.piece)} ${m.captured ? 'schlägt' : 'geht'} ${m.captured ? 'auf' : 'nach'} ${m.to}`);
  // Nur wenn die bedrohte Figur schon vorher dort stand; die gezogene steht beim besseren Zug ja noch woanders
  const da = opfer && opfer.wo !== a.m.to && b.c.get(opfer.wo)?.color === ich && b.c.get(opfer.wo).type === opfer.t, jetztSicher = da && lohnt(b.fen, opfer.wo) < 1;
  if (m.san.includes('#')) g = `${W_} und setzt sofort matt.`;
  else if (mattIch) g = `${W_}. Damit ist das Matt ${zuege(mattIn(f.vorher))} nicht mehr aufzuhalten.`;
  else if (m.promotion && eg >= 2) g = `Der Bauer erreicht ${m.to} und wird zu ${m.promotion === 'q' ? 'einer Dame' : 'einer neuen Figur'}.`;
  else if (m.captured && eg >= 1 && plus >= 1) {
    const frei = lohnt(b.fen, m.to) === 0 && !b.c.attackers(m.to, er).length;
    g = `${W_} und holt ${den(m.captured)}${frei ? ', den niemand deckt'.replace('den', m.captured === 'q' ? 'die' : 'den') : ''}. Das bringt ${punkte(eg)}.`; if (!merke) merke = 'umsonst';
  } else if (gg && plus >= 1) { g = `${W_} und greift gleichzeitig ${den(gg.neben.t)} auf ${gg.neben.f} und ${den(gg.beute.t)} auf ${gg.beute.f} an. Das ist eine Gabel.`; if (!merke) merke = 'gabel'; }
  else if (mattEr) g = `${W_} und verhindert das Matt.`;
  else if (opfer && opfer.wo !== a.m.to && m.from === opfer.wo) g = `${W_} und bringt sich in Sicherheit.`.replace('und bringt', lohnt(b.fen, m.to) < 1 ? 'und bringt' : 'und rettet');
  else if (jetztSicher && m.to === opfer.von) g = `${W_} und beseitigt den Angreifer.`;
  else if (jetztSicher && bedroht(fen, opfer.wo) >= 1) g = b.c.attackers(opfer.wo, ich).includes(m.to) ? `${W_} und deckt ${den(opfer.t)} auf ${opfer.wo}.` : `${W_}. Danach ist ${der(opfer.t)} auf ${opfer.wo} nicht mehr in Gefahr.`;
  else if (jetztSicher) g = `${W_}. ${gross(der(opfer.t))} auf ${opfer.wo} bleibt dabei in Sicherheit.`;
  else if (m.san.startsWith('O-O')) g = 'Die Rochade bringt den König in Sicherheit und den Turm ins Spiel.';
  else if (bedroht(fen, m.from) >= 1 && lohnt(b.fen, m.to) < 1) g = `${W_}. Dort ist ${es(m.piece)} sicher, vorher war ${es(m.piece)} angegriffen.`;
  else if (plus >= 1 && zg.length > 2) { g = `${W_} und gewinnt kurz danach Material. So könnte es laufen: ${folgeText(zg)}.`; }
  else if (+fen.split(' ')[5] <= 12 && 'nb'.includes(m.piece) && m.from[1] === (ich === 'w' ? '1' : '8')) { g = `${W_} und kommt so ins Spiel.`; if (!merke) merke = 'aufbau'; }
  else if (b.c.isCheck()) g = `${W_} und gibt Schach.`;
  else g = `${W_}.${zg.length > 1 ? ` So könnte es weitergehen: ${folgeText(zg)}.` : ''}`;

  const steil = f.vorher - f.nachher >= 200;
  if (!s) s = (eg >= 1 || gg) && plus >= 1 ? 'Der Zug verliert nicht direkt etwas, lässt aber eine gute Gelegenheit aus.' : steil && zs.length > 1 ? `Der Schaden zeigt sich erst ein paar Züge später. So könnte es laufen: ${folgeText(zs)}.` : `Es geht nicht sofort eine Figur verloren, aber die Stellung wird schlechter.${r1 ? ` Stark für den Gegner ist jetzt: ${inWort(r1)}.` : ''}`;
  return { schlecht: s, gut: g, merke: MERKE[merke] || '' };
}
