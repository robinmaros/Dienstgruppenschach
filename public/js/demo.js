// Demo ohne Datenbank: alles bleibt im Arbeitsspeicher, die Gegner ziehen zufällig.
import { Chess } from '../vendor/chess.js';
import { zusatz, sonderende } from './modi.js';

const TS = { '.sv': 'timestamp' };
export function demoStore() {
  const H = 36e5, t0 = Date.now(), hoerer = [];
  const namen = ['Alex', 'Jule', 'Timo', 'Kim', 'Sascha', 'Mika', 'Nele'];
  const db = { players: {}, games: {}, offers: {}, presence: { alex: { x: true }, kim: { x: true }, nele: { x: true } }, admin: null, vertreter: {} };
  for (const n of namen) db.players[n.toLowerCase()] = { name: n, seit: t0 - 900 * H, gesehen: t0 - (2 + n.charCodeAt(1) % 9 * 7) * H };
  db.players.jule.chat = { c1: { t: 'Wer hat heute Nacht Lust auf eine Runde?', ts: t0 - 5 * H } }; db.players.timo.chat = { c2: { t: 'Ich! Aber diesmal gewinne ich.', ts: t0 - 4.8 * H }, c3: { t: '😎', ts: t0 - 4.79 * H } };
  const paare = 'alex-jule-1,timo-kim-0,alex-timo-1,sascha-mika-5,jule-kim-1,nele-alex-0,mika-timo-1,kim-alex-5,jule-sascha-1,nele-mika-1,alex-kim-1,timo-jule-0,sascha-nele-1,jule-alex-1,mika-kim-0,jule-timo-1,alex-sascha-1,nele-jule-5'.split(',');
  paare.forEach((p, i) => {
    const [w, b, r] = p.split('-');
    db.games['demo' + String(i).padStart(2, '0')] = { kind: 'real', w, b, by: w, res: { 1: '1-0', 0: '0-1', 5: '1/2-1/2' }[r], status: 'done', end: t0 - (paare.length - i) * 9 * H };
  });
  const lies = p => p.split('/').reduce((o, k) => o?.[k], db) ?? null;
  const fertig = v => JSON.parse(JSON.stringify(v), (k, x) => x && x['.sv'] ? Date.now() : x);
  const melde = () => hoerer.forEach(h => h.cb(structuredClone(lies(h.path))));
  async function update(m) {
    for (const [p, v] of Object.entries(m)) {
      const k = p.split('/'), last = k.pop();
      const o = k.reduce((x, y) => x[y] ??= {}, db);
      if (v == null) delete o[last]; else o[last] = fertig(v);
    }
    melde(); setTimeout(gegner, 900);
  }
  let ich = null;
  function gegner() {
    if (!ich) return;
    for (const [id, o] of Object.entries(db.offers)) if (o.from === ich) {
      const g = o.to === '*' ? 'kim' : o.to, w = o.col === 'w' || (o.col === 'r' && Math.random() < .5) ? ich : g;
      return update({ ['offers/' + id]: null, ['games/' + id]: { kind: 'online', status: 'live', w, b: w === ich ? g : ich, turn: w, moves: '', n: 0, tc: o.tc, inc: o.inc, wt: o.tc, bt: o.tc, start: TS, last: TS, ...zusatz(o, (o.geber === 'ich') === (w === ich) ? 'w' : 'b') } });
    }
    for (const [id, g] of Object.entries(db.games)) {
      if (g.status === 'pending' && g.by === ich) return update({ ['games/' + id]: { ...g, status: 'done' } });
      if (g.status !== 'live' || g.turn === ich || (g.w !== ich && g.b !== ich)) continue;
      const c = new Chess(g.fen); for (const z of g.moves.split(' ').filter(Boolean)) c.move(z);
      const alle = c.moves({ verbose: true }), wert = z => 'pnbrqk'.indexOf(z.captured) + 1 + Math.random() * 1.5 + (z.san.includes('#') ? 99 : 0);
      const z = alle.sort((a, b) => wert(b) - wert(a))[0]; if (!z) continue;
      c.move(z);
      const art = sonderende(g.modus, c.history({ verbose: true }));
      const s = art || c.isCheckmate() ? { status: 'done', why: 'matt', ...(art ? { art } : {}), res: g.w === ich ? '0-1' : '1-0', end: TS } : c.isGameOver() ? { status: 'done', why: 'remis', res: '1/2-1/2', end: TS } : {};
      const { draw, ...rest } = g;
      return update({ ['games/' + id]: { ...rest, moves: (g.moves + ' ' + z.from + z.to + (z.promotion || '')).trim(), n: g.n + 1, turn: ich, last: TS, ...s } });
    }
  }
  function start(pid) {
    ich = pid; const gegen = pid === 'jule' ? 'alex' : 'jule';
    db.games.live1 = { kind: 'online', status: 'live', w: pid, b: gegen, turn: pid, moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6', n: 8, tc: 0, inc: 0, wt: 0, bt: 0, start: t0 - 5 * H, last: t0 - H };
    db.players.nele.schaut = { g: 'live1' };
    db.offers.o1 = { from: pid === 'kim' ? 'timo' : 'kim', to: pid, col: 'r', tc: 6e5, inc: 0, ts: t0 - 6e5 };
    db.games.p1 = { kind: 'real', status: 'pending', w: pid === 'mika' ? 'timo' : 'mika', b: pid, by: pid === 'mika' ? 'timo' : 'mika', res: '0-1', end: t0 - 2 * H };
  }
  return {
    demo: true, TS, now: () => Date.now(), update,
    on(path, cb) { const h = { path, cb }; hoerer.push(h); queueMicrotask(() => cb(structuredClone(lies(path)))); return () => hoerer.splice(hoerer.indexOf(h), 1); },
    gegruendet: async () => true, beitreten: async () => {}, istMitglied: async () => true,
    async anmelden(pid, name) { db.players[pid] ??= { name, seit: Date.now() }; db.admin = pid; if (!ich) start(pid); ich = pid; melde(); },
    wer: async () => null, abmelden: async () => {},
    praesenz(pid) { update({ [`presence/${pid}/x`]: true }); return () => {}; },
  };
}
