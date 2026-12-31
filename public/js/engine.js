// Kleiner Schachbot: 0x88-Brett, Alpha-Beta-Suche mit Ruhesuche und Hashtabelle.
import { auswerten } from './analyse.js';
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const [B, S, L, T, D, K] = [1, 2, 3, 4, 5, 6], WERT = [0, 100, 320, 330, 500, 900, 0];
const Z = { [S]: [33, 31, 18, 14, -33, -31, -18, -14], [L]: [17, 15, -17, -15], [T]: [16, 1, -16, -1], [D]: [17, 15, -17, -15, 16, 1, -16, -1], [K]: [17, 15, -17, -15, 16, 1, -16, -1] };
// Feldwerte aus Sicht von Weiß, 8. Reihe zuerst (Michniewski, "Simplified Evaluation Function")
const FELD = { [B]: [0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
  [S]: [-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
  [L]: [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
  [T]: [0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
  [D]: [-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
  [K]: [-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20],
  7: [-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50] };
let samen = 1234567; const zufall32 = () => { samen ^= samen << 13; samen ^= samen >>> 17; samen ^= samen << 5; return samen | 0; };
const ZL = new Int32Array(13 * 128), ZH = new Int32Array(13 * 128), RL = new Int32Array(16), RH = new Int32Array(16), EL = new Int32Array(129), EH = new Int32Array(129);
for (const a of [ZL, ZH, RL, RH, EL, EH]) for (let i = 0; i < a.length; i++) a[i] = zufall32();
const SL = zufall32(), SH = zufall32();
const RECHT = new Uint8Array(128).fill(15); RECHT[0] = 13; RECHT[7] = 14; RECHT[4] = 12; RECHT[112] = 7; RECHT[119] = 11; RECHT[116] = 3;

const b = new Int8Array(128), kp = [0, 0];
let am, recht, ep, lo, hi, halb, stapel;
const setz = (s, p) => { lo ^= ZL[(p + 6) * 128 + s]; hi ^= ZH[(p + 6) * 128 + s]; };
export function lade(fen = START) {
  const [br, w, r, e] = fen.split(' '); b.fill(0); lo = hi = halb = 0; stapel = [];
  br.split('/').forEach((z, i) => { let f = 0; for (const c of z) { if (c > '0' && c < '9') { f += +c; continue; } const t = 'pnbrqk'.indexOf(c.toLowerCase()) + 1, p = c < 'a' ? t : -t, s = (7 - i) * 16 + f++; b[s] = p; setz(s, p); if (t === K) kp[p > 0 ? 0 : 1] = s; } });
  am = w === 'w' ? 1 : -1; recht = [...'KQkq'].reduce((a, c, i) => a | (r.includes(c) ? 1 << i : 0), 0); ep = e === '-' ? 128 : (e.charCodeAt(1) - 49) * 16 + e.charCodeAt(0) - 97;
  lo ^= RL[recht] ^ EL[ep]; hi ^= RH[recht] ^ EH[ep]; if (am < 0) { lo ^= SL; hi ^= SH; }
}
function bedroht(s, von) {
  let t = s - von * 15; if (!(t & 136) && b[t] === von * B) return true;
  t = s - von * 17; if (!(t & 136) && b[t] === von * B) return true;
  for (const d of Z[S]) if (!((t = s + d) & 136) && b[t] === von * S) return true;
  for (let i = 0; i < 8; i++) {
    const d = Z[K][i]; t = s + d; if (!(t & 136) && b[t] === von * K) return true;
    while (!(t & 136)) { const p = b[t]; if (p) { if (p === von * D || p === von * (i < 4 ? L : T)) return true; break; } t += d; }
  }
  return false;
}
export const imSchach = () => bedroht(kp[am > 0 ? 0 : 1], -am);
// Zug: von | nach<<7 | Umwandlung<<14 | Art<<17 (1 en passant, 2 Rochade, 4 Doppelschritt)
function zuege(nurSchlag) {
  const m = [];
  for (let s = 0; s < 120; s++) {
    if (s & 8) { s += 7; continue; }
    const p = b[s] * am; if (p <= 0) continue;
    if (p === B) {
      const reihe = s >> 4, um = reihe === (am > 0 ? 6 : 1), rein = (t, a = 0) => { if (um) for (const u of [D, S, T, L]) m.push(s | t << 7 | u << 14); else m.push(s | t << 7 | a << 17); };
      let t = s + 16 * am;
      if (!b[t] && (!nurSchlag || um)) { rein(t); if (reihe === (am > 0 ? 1 : 6) && !b[t + 16 * am] && !nurSchlag) rein(t + 16 * am, 4); }
      for (const d of [15, 17]) { t = s + d * am; if (t & 136) continue; if (b[t] * am < 0) rein(t); else if (t === ep) rein(t, 1); }
      continue;
    }
    for (const d of Z[p]) { let t = s + d; while (!(t & 136)) { const q = b[t] * am; if (q > 0) break; if (q < 0 || !nurSchlag) m.push(s | t << 7); if (q || p === S || p === K) break; t += d; } }
    if (p === K && !nurSchlag) {
      const r = am > 0 ? recht & 3 : recht >> 2;
      if (r && !bedroht(s, -am)) {
        if (r & 1 && !b[s + 1] && !b[s + 2] && !bedroht(s + 1, -am)) m.push(s | (s + 2) << 7 | 2 << 17);
        if (r & 2 && !b[s - 1] && !b[s - 2] && !b[s - 3] && !bedroht(s - 1, -am)) m.push(s | (s - 2) << 7 | 2 << 17);
      }
    }
  }
  return m;
}
function mach(m) {
  const v = m & 127, n = m >> 7 & 127, u = m >> 14 & 7, a = m >> 17, p = b[v], sf = a & 1 ? n - 16 * am : n, x = b[sf];
  stapel.push([m, x, recht, ep, lo, hi, halb]);
  lo ^= RL[recht] ^ EL[ep]; hi ^= RH[recht] ^ EH[ep];
  if (x) { setz(sf, x); b[sf] = 0; }
  setz(v, p); b[v] = 0; const q = u ? u * am : p; b[n] = q; setz(n, q);
  if (a & 2) { const tv = n > v ? v + 3 : v - 4, tn = (v + n) >> 1; setz(tv, T * am); b[tv] = 0; b[tn] = T * am; setz(tn, T * am); }
  if (p === K * am) kp[am > 0 ? 0 : 1] = n;
  recht &= RECHT[v] & RECHT[n]; ep = a & 4 ? (v + n) >> 1 : 128; halb = x || p === B * am ? 0 : halb + 1;
  lo ^= RL[recht] ^ EL[ep] ^ SL; hi ^= RH[recht] ^ EH[ep] ^ SH; am = -am;
  if (bedroht(kp[am > 0 ? 1 : 0], am)) { zurueck(); return false; }
  return true;
}
function zurueck() {
  am = -am; const [m, x, r, e, l, h, hz] = stapel.pop(), v = m & 127, n = m >> 7 & 127, a = m >> 17;
  b[v] = m >> 14 & 7 ? B * am : b[n]; b[n] = 0; if (x) b[a & 1 ? n - 16 * am : n] = x;
  if (a & 2) { b[(v + n) >> 1] = 0; b[n > v ? v + 3 : v - 4] = T * am; }
  if (b[v] === K * am) kp[am > 0 ? 0 : 1] = v;
  recht = r; ep = e; lo = l; hi = h; halb = hz;
}
export function perft(t) { if (!t) return 1; let n = 0; for (const m of zuege()) if (mach(m)) { n += perft(t - 1); zurueck(); } return n; }

function bewerte() {
  let w = 0, mat = 0, lw = 0, ls = 0; const bw = new Uint8Array(8), bs = new Uint8Array(8);
  for (let s = 0; s < 120; s++) { if (s & 8) { s += 7; continue; } const p = b[s], t = p < 0 ? -p : p; if (t > B && t < K) mat += WERT[t]; if (p === B) bw[s & 7]++; else if (p === -B) bs[s & 7]++; else if (p === L) lw++; else if (p === -L) ls++; }
  const end = mat < 2600;
  for (let s = 0; s < 120; s++) {
    if (s & 8) { s += 7; continue; } const p = b[s]; if (!p) continue;
    const t = p < 0 ? -p : p, f = s & 7, r = s >> 4;
    let v = WERT[t] + FELD[t === K && end ? 7 : t][(p > 0 ? 7 - r : r) * 8 + f];
    if (t === B) {
      const eig = p > 0 ? bw : bs, g = p > 0 ? bs : bw, weit = p > 0 ? r : 7 - r;
      if (eig[f] > 1) v -= 12; if (!eig[f - 1] && !eig[f + 1]) v -= 10;
      if (!g[f] && !g[f - 1] && !g[f + 1]) v += weit * weit * (end ? 4 : 2);
    } else if (t === T) { if (!(p > 0 ? bw : bs)[f]) v += (p > 0 ? bs : bw)[f] ? 10 : 20; }
    w += p > 0 ? v : -v;
  }
  if (lw > 1) w += 30; if (ls > 1) w -= 30;
  // Im gewonnenen Endspiel den König an den Rand treiben
  if (end && Math.abs(w) > 400) { const vz = w > 0 ? 1 : -1, o = kp[vz > 0 ? 1 : 0], e = kp[vz > 0 ? 0 : 1], rand = Math.max(Math.abs((o & 7) * 2 - 7), Math.abs((o >> 4) * 2 - 7)), ab = Math.max(Math.abs((o & 7) - (e & 7)), Math.abs((o >> 4) - (e >> 4))); w += vz * (rand * 6 - ab * 8); }
  return w * am + 8;
}
const GR = 1 << 18, HK = new Int32Array(GR), HZ = new Int32Array(GR), HW = new Int16Array(GR), HT = new Int8Array(GR), HF = new Int8Array(GR);
let killer = [], verlauf = new Int32Array(1 << 14), ende = 0, knoten = 0;
class Stopp extends Error {}
function sortiere(ms, best, tief) {
  const k = killer[tief] || [], w = m => { if (m === best) return 1e9; const x = b[m >> 7 & 127]; if (x) return 1e6 + Math.abs(x) * 100 - Math.abs(b[m & 127]); if (m >> 14 & 7) return 9e5 + (m >> 14 & 7); return m === k[0] ? 8e5 : m === k[1] ? 7e5 : verlauf[m & 16383]; };
  return ms.map(m => [w(m), m]).sort((a, c) => c[0] - a[0]).map(x => x[1]);
}
function ruhe(a, be, tief) {
  if (!(++knoten & 1023) && performance.now() > ende) throw new Stopp();
  const s = bewerte(); if (s >= be) return s; if (s > a) a = s; if (tief > 30) return a;
  for (const m of sortiere(zuege(true), 0, 99)) { const x = Math.abs(b[m >> 7 & 127]); if (s + WERT[x] + 200 < a && !(m >> 14 & 7) && x) continue; if (!mach(m)) continue; const v = -ruhe(-be, -a, tief + 1); zurueck(); if (v >= be) return v; if (v > a) a = v; }
  return a;
}
function doppelt() { for (let i = stapel.length - 2, g = stapel.length - halb; i >= g && i >= 0; i -= 2) if (stapel[i][4] === lo && stapel[i][5] === hi) return true; return false; }
function suche(t, a, be, tief, leer) {
  if (halb >= 100 || doppelt()) return 0;
  const sch = imSchach(); if (sch) t++;
  if (t <= 0) return ruhe(a, be, 0);
  if (!(++knoten & 1023) && performance.now() > ende) throw new Stopp();
  const i = lo & (GR - 1); let best = 0;
  if (HK[i] === hi && HF[i]) { best = HZ[i]; const w = HW[i]; if (HT[i] >= t && Math.abs(w) < 29000 && (HF[i] === 1 || (HF[i] === 2 && w >= be) || (HF[i] === 3 && w <= a))) return w; }
  const a0 = a; let top = -32000, bz = 0, n = 0;
  for (const m of sortiere(zuege(), best, tief)) {
    const still = !b[m >> 7 & 127] && !(m >> 14 & 7); if (!mach(m)) continue; n++;
    let v;
    if (n === 1) v = -suche(t - 1, -be, -a, tief + 1);
    else { const r = still && n > 4 && t > 2 && !sch ? 1 : 0; v = -suche(t - 1 - r, -a - 1, -a, tief + 1); if (v > a && (r || v < be)) v = -suche(t - 1, -be, -a, tief + 1); }
    zurueck();
    if (v > top) { top = v; bz = m; } if (v > a) a = v;
    if (a >= be) { if (still) { const k = killer[tief] ??= []; if (k[0] !== m) { k[1] = k[0]; k[0] = m; } verlauf[m & 16383] += t * t; } break; }
  }
  if (!n) return sch ? -30000 + tief : 0;
  HK[i] = hi; HZ[i] = bz; HW[i] = top; HT[i] = t; HF[i] = top >= be ? 2 : top > a0 ? 1 : 3;
  return top;
}
const text = m => { const f = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1); return f(m & 127) + f(m >> 7 & 127) + ['', '', 'n', 'b', 'r', 'q'][m >> 14 & 7]; };
export function spiele(uci) { const m = zuege().find(x => text(x) === uci); return !!m && mach(m); }

// Spielstärken: Suchtiefe oder Zeit, dazu absichtliche Ungenauigkeit
export const STUFEN = { 1: { tiefe: 1, streu: 260, patzer: .25 }, 2: { tiefe: 2, streu: 90, patzer: .06 }, 3: { tiefe: 3, streu: 25, patzer: 0 }, 4: { zeit: 1500 } };
export function denke(moves, stufe, { fen, zeit } = {}) {
  lade(fen); for (const z of moves) if (!spiele(z)) throw new Error('Ungültiger Zug ' + z);
  const st = STUFEN[stufe]; killer = []; verlauf.fill(0); HF.fill(0); knoten = 0; ende = performance.now() + (zeit || st.zeit || 4000);
  let l = sortiere(zuege(), 0, 0).filter(m => { const ok = mach(m); if (ok) zurueck(); return ok; }); if (!l.length) return null;
  if (st.patzer && Math.random() < st.patzer) return text(l[Math.random() * l.length | 0]);
  const tiefe0 = stapel.length;
  let wahl = l[0];
  try {
    if (st.tiefe) {
      let top = -1e9;
      for (const m of l) { mach(m); const v = -suche(st.tiefe - 1, -32000, 32000, 1); zurueck(); const w = v > 29000 ? 1e6 + v : v + (Math.random() - .5) * 2 * st.streu; if (w > top) { top = w; wahl = m; } }
    } else for (let t = 1; t < 30; t++) {
      let a = -32000, bz = l[0];
      for (const m of l) { mach(m); let v = a > -32000 ? -suche(t - 1, -a - 1, -a, 1) : 1e9; if (v > a) v = -suche(t - 1, -32000, -a, 1); zurueck(); if (v > a) { a = v; bz = m; wahl = m; } }
      wahl = bz; l = [bz, ...l.filter(m => m !== bz)]; if (Math.abs(a) > 29000) break;
    }
  } catch (e) { if (!(e instanceof Stopp)) throw e; while (stapel.length > tiefe0) zurueck(); }
  return text(wahl);
}

// Wert der aktuellen Stellung in Hundertstel Bauern aus Sicht von Weiß und bester Zug
function stellung(zeit) {
  const tiefe0 = stapel.length; killer = [];
  let l = sortiere(zuege(), 0, 0).filter(m => { const ok = mach(m); if (ok) zurueck(); return ok; }), wert = imSchach() ? -30000 : 0, best = null;
  if (l.length) {
    knoten = 0; ende = Infinity; const schluss = performance.now() + zeit;
    try {
      for (let t = 1; t < 30; t++) {
        let a = -32000, bz = l[0];
        for (const m of l) { mach(m); let v = a > -32000 ? -suche(t - 1, -a - 1, -a, 1) : 1e9; if (v > a) v = -suche(t - 1, -32000, -a, 1); zurueck(); if (v > a) { a = v; bz = m; } }
        wert = a; best = bz; l = [bz, ...l.filter(m => m !== bz)]; ende = schluss; // die erste Runde läuft immer zu Ende
        if (Math.abs(a) > 29000 || performance.now() > schluss) break;
      }
    } catch (e) { if (!(e instanceof Stopp)) throw e; while (stapel.length > tiefe0) zurueck(); }
  }
  return { wert: wert * am, best: best && text(best) };
}
const spieleVor = z => { if (!spiele(z)) throw new Error('Ungültiger Zug ' + z); };
export function* analysiere(moves, zeit = 250, fen) {
  lade(fen); killer = []; verlauf.fill(0); HF.fill(0);
  const w = [], best = [];
  for (let i = 0; i <= moves.length; i++) { const x = stellung(zeit); w.push(x.wert); best.push(x.best); if (i < moves.length) { yield { i, ...x }; spieleVor(moves[i]); } else yield { i, ...x, linien: linien(moves, w, best, fen) }; }
}
// Zu jedem Fehler: wie der Gegner ihn ausnutzt (schlecht) und wie es nach dem besseren Zug weitergeht (gut)
function linien(moves, w, best, fen) {
  const r = {}, weiter = (vor, l, n) => { lade(fen); vor.forEach(spieleVor); l.forEach(spieleVor); while (l.length < n) { const x = stellung(40).best; if (!x) break; l.push(x); spieleVor(x); } return l; };
  for (const f of auswerten(w, best, moves).fehler) { const vor = moves.slice(0, f.zug); r[f.zug] = { schlecht: weiter([...vor, f.gespielt], best[f.zug + 1] ? [best[f.zug + 1]] : [], 7), gut: weiter(vor, [f.besser], 5) }; }
  return r;
}
// Trainer: Stellung vor und nach einem geplanten Zug
export function pruefe(moves, zug, fen, zeit = 350) {
  lade(fen); verlauf.fill(0); HF.fill(0); moves.forEach(spieleVor);
  const vorher = stellung(zeit); spieleVor(zug); return { vorher, nachher: stellung(zeit) };
}
