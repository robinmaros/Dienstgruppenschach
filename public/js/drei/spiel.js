// Zauberschach in der App: lädt das 3D-Brett einmal und bedient es wie das normale Brett (brett.js).
import { Chess } from '../../vendor/chess.js';
import { ausFen } from '../brett.js';
import { brett3d } from './brett.js';
import { ableiten, fehlende } from './zuege.js';

let fertig = null, melder = () => {}, dran = 0; // dran: wer das Brett gerade benutzt; ältere Abläufe hören auf
export function lade({ ruhig, verloren }, melde) {
  melder = melde;
  return fertig ||= (async () => {
    const B = brett3d({ ruhig }); await B.bereit(p => melder(p));
    // Das Handy hat der App die Grafik weggenommen, etwa nach langer Pause im Hintergrund: beim nächsten Mal neu aufbauen
    B.el.querySelector('canvas').addEventListener('webglcontextlost', () => { fertig = null; dran++; B.el.remove(); verloren(); });
    return B;
  })().catch(e => { fertig = null; throw e; });
}
const koenig = z => z.schach ? Object.entries(ausFen(z.fen)).find(([, x]) => x === z.schach)?.[0] : null;

// Gleiche Bedienung wie brett(): liefert eine Funktion, die den neuen Stand bekommt. schnell: Partie mit Uhr, aus: ohne Animationen
export function spielbrett(B, onZug, { schnell, aus, matt }) {
  let st = null, da = '', wahl = null, laeuft = false, art = 'schraeg'; const ich = ++dran;
  const zeig = () => { const v = st.pfeile?.[0]; if (wahl) B.zeige(wahl, [...new Set(st.zuege.filter(z => z.from === wahl).map(z => z.to))], koenig(st)); else B.zeige(v?.[0], v ? [v[1]] : [], koenig(st)); };
  async function folge() {
    laeuft = true;
    while (da !== st.fen) {
      const z = st, m = ausFen(z.fen), zug = da && z.letzter && !z.still && !aus() && ableiten(ausFen(da), m, z.letzter); da = z.fen;
      if (!zug) { B.stelle(m, fehlende(m), z.letzter && { von: z.letzter[0], nach: z.letzter[1] }); continue; }
      B.tempo = schnell() ? 1.9 : 1.15; await B.zug({ ...zug, kino: !!zug.beute && !schnell() }); if (ich !== dran) return;
      if (z.matt && st.fen === z.fen) { B.tempo = 1; matt(z.matt); await B.matt(koenig(z)); if (ich !== dran) return; B.blick(art, st.flip ? 'b' : 'w'); }
      else await B.zurueck(); if (ich !== dran) return;
    }
    laeuft = false; zeig();
  }
  B.getippt = (figur, feld) => {
    if (laeuft) { B.tempo = 5; return; } // Ungeduldige tippen einfach weiter
    const zs = st?.zuege || [], nach = wahl && [figur, feld].find(f => zs.some(z => z.from === wahl && z.to === f));
    if (nach) { const l = zs.filter(z => z.from === wahl && z.to === nach); wahl = null; zeig(); return onZug(l); }
    const f = [figur, feld].find(k => k && zs.some(z => z.from === k)); wahl = f && f !== wahl ? f : null; zeig(); if (wahl) B.wackle(wahl);
  };
  const setz = neu => {
    const alt = st; st = neu; if (alt?.fen !== neu.fen) wahl = null;
    if (!alt || alt.flip !== neu.flip) B.blick(art, neu.flip ? 'b' : 'w', !alt);
    if (!laeuft) folge(); else if (alt.fen !== neu.fen) B.tempo = 5;
  };
  setz.blick = a => { art = a; B.blick(a, st?.flip ? 'b' : 'w'); };
  setz.laeuft = () => laeuft;
  return setz;
}

// Vorschau: der Schluss der Opernpartie (Morphy 1858), darin schlägt jede Figur außer dem König
const OPER = 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#'.split(' ');
export async function vorfuehrung(B, ende) {
  const ich = ++dran, g = new Chess(); for (const z of OPER.slice(0, 18)) g.move(z);
  const stand = () => ausFen(g.fen()), pause = ms => new Promise(r => setTimeout(r, ms));
  B.getippt = () => {}; B.tempo = 1; B.stelle(stand(), fehlende(stand())); B.blick('schraeg', 'w', true); await pause(1400);
  for (const s of OPER.slice(18)) {
    if (ich !== dran || !B.el.isConnected) return;
    const vor = stand(), z = g.move(s), zug = ableiten(vor, stand(), [z.from, z.to]); await B.zug({ ...zug, kino: !!zug.beute }); if (ich !== dran) return;
    B.zeige(null, [], g.isCheck() ? koenig({ fen: g.fen(), schach: g.turn() + 'k' }) : null); await pause(350);
  }
  await B.matt(koenig({ fen: g.fen(), schach: 'bk' })); if (ich === dran) ende();
}
