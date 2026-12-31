import { nebel } from './nebel.js';
// Schachbrett: Antippen oder Ziehen, zeigt erlaubte Felder, letzten Zug und Schach.
const FELD = (i, flip) => { const r = flip ? i >> 3 : 7 - (i >> 3), f = flip ? 7 - (i & 7) : i & 7; return 'abcdefgh'[f] + (r + 1); };
const NAMEN = { k: 'König', q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer', p: 'Bauer' };
const bildchen = (c, p, k) => `<svg class="${k}" viewBox="0 0 40 40" aria-hidden="true"><use href="#${c}${p}"/></svg>`;
// Goldene Figuren bekommen einen Lichtschein darüber, auf ihre Form zugeschnitten (Masken setzt design.js)
// gold: true oder 'dia' für die Diamantfiguren
export const figur = (c, p, gold) => gold ? `<span class="fig gfig${gold === 'dia' ? ' dfig' : ''}" aria-hidden="true">${bildchen(c, p, `${gold === 'dia' ? 'dia' : 'gold'}-${c}`)}<span class="schein s-${c}${p}${gold === 'dia' ? ' dia' : ''}"><i></i></span></span>` : bildchen(c, p, 'fig');
// In den Welten trägt jede Figur außer dem Bauern ein kleines klassisches Zeichen, damit man sie sofort erkennt
const mitZeichen = (c, p, gold) => { if (p === 'p' || document.documentElement.dataset.hilfe !== 'an') return figur(c, p, gold); const z = `<span class="hilf"><svg viewBox="0 0 40 40"><use href="#k-w${p}"/></svg></span></span>`; return gold ? figur(c, p, gold).replace(/<\/span>$/, z) : `<span class="fig gfig ohne" aria-hidden="true">${bildchen(c, p, '')}${z}`; };
const TAKT = 5; // Sekunden, wie die Animation „schein“ in style.css

export function ausFen(fen) {
  const m = {};
  fen.split(' ')[0].split('/').forEach((z, r) => { let f = 0; for (const c of z) { if (c > '0' && c < '9') f += +c; else m['abcdefgh'[f++] + (8 - r)] = (c < 'a' ? 'w' : 'b') + c.toLowerCase(); } });
  return m;
}

export function miniBrett(fen, flip) {
  const m = ausFen(fen); let s = '';
  for (let i = 0; i < 64; i++) {
    const x = i & 7, y = i >> 3, f = m[FELD(i, flip)];
    if ((x + y) & 1) s += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    if (f) s += `<use href="#${f}" x="${x}" y="${y}" width="1" height="1"/>`;
  }
  return `<svg class="mini" viewBox="0 0 8 8" aria-hidden="true">${s}</svg>`;
}

export function brett(el, onZug, fx) {
  let st = null, wahl = null, zieh = null, vorher = '', gezogen = false, ankunft = null, ankunftUhr, fall = null, fallUhr = [], band = null; // ankunft: Feld, dessen Markierung wartet, bis die Figur dort landet; fall: der mattgesetzte König 'steht' noch, 'faellt' oder liegt (null)
  el.className = 'brett'; el.innerHTML = Array.from({ length: 64 }, () => '<button type="button"></button>').join('');
  const felder = [...el.children];
  el.insertAdjacentHTML('beforeend', '<svg class="pfeile" viewBox="0 0 8 8" aria-hidden="true"></svg>');
  const pfeile = el.lastChild, dunst = nebel(el, () => !fx || fx.stufe() === 'aus' || matchMedia('(prefers-reduced-motion: reduce)').matches);
  const ziele = v => (st.zuege || []).filter(z => z.from === v);
  const feldEl = f => felder.find(b => b.dataset.f === f);

  function zeichne() {
    const m = ausFen(st.fen), zs = wahl ? ziele(wahl) : [];
    felder.forEach((b, i) => {
      const f = FELD(i, st.flip), p = m[f], x = i & 7, y = i >> 3;
      b.dataset.f = f;
      b.className = [(x + y) & 1 ? 'd' : 'h', st.letzter?.includes(f) && f !== ankunft && 'letzt', f === wahl && 'wahl', p && st.schach === p && !ankunft && 'schach', st.matt && st.schach === p && fall !== 'steht' && (fall ? 'matt faellt' : 'matt'), st.sicht && !st.sicht.has(f) && 'nebel', st.huegel?.includes(f) && 'huegel',
        zs.some(z => z.to === f) && (p ? 'schlag' : 'ziel'), ziele(f).length && 'kann'].filter(Boolean).join(' ');
      b.setAttribute('aria-label', f + (p ? ` ${p[0] === 'w' ? 'weißer' : 'schwarzer'} ${NAMEN[p[1]]}${st.matt && st.schach === p ? ', schachmatt' : ''}` : ''));
      const html = (p ? mitZeichen(p[0], p[1], st.gold?.has(f) && (st.dia?.[p[0]] ? 'dia' : true)) : '') + (y === 7 ? `<i class="l">${f[0]}</i>` : '') + (x === 0 ? `<i class="z">${f[1]}</i>` : '');
      if (b._h !== html) {
        b.innerHTML = html; b._h = html;
        const s = b.querySelector('.schein i'); if (s) s.style.animationDelay = `${((x + y) * .1 - performance.now() / 1e3 % TAKT).toFixed(2)}s`; // als Welle übers Brett, auch nach einem Zug im Takt
      }
    });
  }
  const dunstNeu = () => dunst(st.sicht ? felder.map(b => +!st.sicht.has(b.dataset.f)) : null);
  // Schachmatt: Der Zug landet, der König kippt um und bleibt liegen, dazu kurz der Schriftzug auf der freien Bretthälfte
  function mattEnde() { fallUhr.forEach(clearTimeout); fallUhr = []; band?.remove(); band = null; fall = null; }
  function mattZeigen(bewegt) {
    const kf = felder.findIndex(b => ausFen(st.fen)[b.dataset.f] === st.schach), b = band = document.createElement('div'), t = document.createElement('b'), u = document.createElement('span');
    b.className = `mattband${kf < 32 ? ' tief' : ''}`; b.setAttribute('role', 'status'); t.textContent = 'Schachmatt'; u.textContent = typeof st.matt === 'string' ? st.matt : ''; b.append(t, u); el.append(b);
    const los = bewegt ? 650 : 0; if (bewegt) { fall = 'steht'; fallUhr.push(setTimeout(() => { fall = 'faellt'; zeichne(); }, los), setTimeout(() => { fall = null; zeichne(); }, los + 1300)); }
    fallUhr.push(setTimeout(() => b.classList.add('da'), los + (bewegt ? 750 : 0)), setTimeout(() => { b.remove(); if (band === b) band = null; }, los + 3900));
  }
  // Pfeile der Analyse: [von, nach, Art]
  function male() {
    const m = f => { const x = f.charCodeAt(0) - 97, y = 8 - f[1]; return st.flip ? [7.5 - x, 7.5 - y] : [x + .5, y + .5]; };
    pfeile.innerHTML = (st.pfeile || []).map(([v, n, art]) => {
      const [a, b] = m(v), [c, d] = m(n), l = Math.hypot(c - a, d - b), x = (c - a) / l, y = (d - b) / l, p = (t, q) => `${(a + x * t - y * q).toFixed(2)},${(b + y * t + x * q).toFixed(2)}`;
      return `<polygon class="${art}" points="${[p(.2, -.09), p(l - .42, -.09), p(l - .42, -.25), p(l, 0), p(l - .42, .25), p(l - .42, .09), p(.2, .09)].join(' ')}"/>`;
    }).join('');
  }
  function versuch(von, nach) {
    const zs = ziele(von).filter(z => z.to === nach);
    if (!zs.length) return false;
    wahl = null; onZug(zs); return true;
  }
  el.addEventListener('pointerdown', e => {
    const b = e.target.closest('button'); if (!b || e.button) return;
    const f = b.dataset.f;
    if (wahl && wahl !== f && versuch(wahl, f)) { e.preventDefault(); return; }
    if (!ziele(f).length) { wahl = null; return zeichne(); }
    const war = wahl === f; wahl = f; zeichne();
    zieh = { f, war, x: e.clientX, y: e.clientY, fig: b.querySelector('.fig'), aktiv: false };
    if (b.hasPointerCapture?.(e.pointerId)) b.releasePointerCapture(e.pointerId);
    try { el.setPointerCapture(e.pointerId); } catch {}
  });
  el.addEventListener('pointermove', e => {
    if (!zieh) return;
    const dx = e.clientX - zieh.x, dy = e.clientY - zieh.y;
    if (!zieh.aktiv && Math.hypot(dx, dy) < 6) return;
    zieh.aktiv = true; zieh.fig.classList.add('zieh'); zieh.fig.style.transform = `translate(${dx}px,${dy}px) scale(1.25)`;
  });
  const los = e => {
    if (!zieh) return;
    const { f, war, fig, aktiv } = zieh; zieh = null;
    fig.classList.remove('zieh'); fig.style.transform = '';
    if (aktiv && e.type === 'pointerup') {
      const z = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.dataset?.f);
      if (z) { gezogen = true; if (versuch(f, z.dataset.f)) return; gezogen = false; }
      wahl = null; zeichne();
    } else if (war) { wahl = null; zeichne(); }
  };
  el.addEventListener('pointerup', los); el.addEventListener('pointercancel', los);
  el.addEventListener('click', e => { // Tastatur
    if (e.detail) return;
    const f = e.target.closest('button')?.dataset.f; if (!f) return;
    if (wahl && wahl !== f && versuch(wahl, f)) return;
    wahl = wahl !== f && ziele(f).length ? f : null; zeichne();
  });

  return neu => {
    const wechsel = vorher && vorher !== neu.fen && neu.letzter && !neu.still;
    if (st && st.fen !== neu.fen) { wahl = null; if (zieh) { zieh.fig.classList.remove('zieh'); zieh.fig.style.transform = ''; zieh = null; } }
    const alt = wechsel ? ausFen(vorher) : null;
    // Feld der geschlagenen Figur, auch en passant
    const opferFeld = () => { const [v, n] = neu.letzter, p = alt[v]; return !p ? null : alt[n] && alt[n][0] !== p[0] ? n : p[1] === 'p' && v[0] !== n[0] && !alt[n] ? n[0] + v[1] : null; };
    const of = alt && opferFeld(), geist = of && feldEl(of)?.querySelector('.fig')?.cloneNode(true);
    if (st?.fen !== neu.fen) { clearTimeout(ankunftUhr); ankunft = wechsel && !gezogen && fx && fx.stufe() !== 'aus' && alt[neu.letzter[0]] ? neu.letzter[1] : null; }
    if (st?.fen !== neu.fen) mattEnde();
    const frisch = wechsel && neu.matt && neu.schach && alt[neu.letzter[0]]; st = neu; vorher = neu.fen; if (frisch) mattZeigen(!!fx && fx.stufe() !== 'aus');
    zeichne(); male(); dunstNeu();
    if (wechsel && fx && fx.stufe() !== 'aus') {
      const [von, nach] = neu.letzter, mitte = f => { const r = feldEl(f).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, g: r.width }; };
      const a = mitte(von), b = mitte(nach), dx = a.x - b.x, dy = a.y - b.y, fig = feldEl(nach).querySelector('.fig');
      if (!alt[von]) fig?.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' }); // zurückgenommen: nur gleiten
      else {
        if (geist) { const o = mitte(of); geist.removeAttribute('style'); Object.assign(geist.style, { position: 'fixed', left: `${o.x - o.g / 2}px`, top: `${o.y - o.g / 2}px`, width: `${o.g}px`, height: `${o.g}px`, zIndex: 7, pointerEvents: 'none' }); document.body.append(geist); }
        const kf = neu.schach && Object.entries(ausFen(neu.fen)).find(([, x]) => x === neu.schach)?.[0];
        fx.zug({ x: b.x, y: b.y, vx: a.x, vy: a.y, dx, dy, g: b.g, weiss: alt[von][0] === 'w', fig, opfer: geist, brett: el, r: el.getBoundingClientRect(), koenig: kf && mitte(kf), koenigEl: kf && feldEl(kf).querySelector('.fig'), ende: neu.ende && kf, gezogen });
        // Zielfeld und Schach leuchten erst auf, wenn die Figur ankommt; bei der Rochade zieht der Turm im selben Takt mit
        const dauer = Math.max(0, ...(fig?.getAnimations() || []).map(x => x.effect.getComputedTiming().endTime));
        if (ankunft) {
          const da = () => { if (st.fen !== neu.fen) return; clearTimeout(ankunftUhr); if (ankunft) { ankunft = null; zeichne(); } };
          const schau = () => { if (!ankunft || st.fen !== neu.fen) return; const r = fig.getBoundingClientRect(), z = mitte(nach); Math.hypot(r.x + r.width / 2 - z.x, r.y + r.height / 2 - z.y) < z.g * .22 ? da() : requestAnimationFrame(schau); };
          ankunftUhr = setTimeout(da, dauer); requestAnimationFrame(schau);
        }
        if (alt[von][1] === 'k' && Math.abs(von.charCodeAt(0) - nach.charCodeAt(0)) === 2) {
          const kurz = nach[0] === 'g', turm = feldEl((kurz ? 'f' : 'd') + nach[1])?.querySelector('.fig'), t = mitte((kurz ? 'h' : 'a') + nach[1]), u = mitte((kurz ? 'f' : 'd') + nach[1]);
          turm?.animate([{ transform: `translate(${t.x - u.x}px,${t.y - u.y}px)` }, { transform: 'none' }], { duration: Math.min(480, Math.max(230, dauer)), easing: 'ease-in-out' });
        }
      }
    }
    gezogen = false;
  };
}
