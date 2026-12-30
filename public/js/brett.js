// Schachbrett: Antippen oder Ziehen, zeigt erlaubte Felder, letzten Zug und Schach.
const FELD = (i, flip) => { const r = flip ? i >> 3 : 7 - (i >> 3), f = flip ? 7 - (i & 7) : i & 7; return 'abcdefgh'[f] + (r + 1); };
const NAMEN = { k: 'König', q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer', p: 'Bauer' };
export const figur = (c, p) => `<svg class="fig" viewBox="0 0 40 40" aria-hidden="true"><use href="#${c}${p}"/></svg>`;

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
  let st = null, wahl = null, zieh = null, vorher = '';
  el.className = 'brett'; el.innerHTML = Array.from({ length: 64 }, () => '<button type="button"></button>').join('');
  const felder = [...el.children];
  const ziele = v => (st.zuege || []).filter(z => z.from === v);
  const feldEl = f => felder.find(b => b.dataset.f === f);

  function zeichne() {
    const m = ausFen(st.fen), zs = wahl ? ziele(wahl) : [];
    felder.forEach((b, i) => {
      const f = FELD(i, st.flip), p = m[f], x = i & 7, y = i >> 3;
      b.dataset.f = f;
      b.className = [(x + y) & 1 ? 'd' : 'h', st.letzter?.includes(f) && 'letzt', f === wahl && 'wahl', p && st.schach === p && 'schach',
        zs.some(z => z.to === f) && (p ? 'schlag' : 'ziel'), ziele(f).length && 'kann'].filter(Boolean).join(' ');
      b.setAttribute('aria-label', f + (p ? ` ${p[0] === 'w' ? 'weißer' : 'schwarzer'} ${NAMEN[p[1]]}` : ''));
      const html = (p ? figur(p[0], p[1]) : '') + (y === 7 ? `<i class="l">${f[0]}</i>` : '') + (x === 0 ? `<i class="z">${f[1]}</i>` : '');
      if (b._h !== html) { b.innerHTML = html; b._h = html; }
    });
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
      if (z && versuch(f, z.dataset.f)) return;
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
    const alt = wechsel ? ausFen(vorher) : null, geist = alt && feldEl(neu.letzter[1])?.querySelector('.fig')?.cloneNode(true);
    st = neu; vorher = neu.fen; zeichne();
    if (wechsel && fx && fx.stufe() !== 'aus') {
      const [von, nach] = neu.letzter, p = alt[von], mitte = f => { const r = feldEl(f).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, g: r.width }; };
      const a = mitte(von), z = feldEl(nach), b = mitte(nach), dx = a.x - b.x, dy = a.y - b.y, fig = z.querySelector('.fig');
      const sprung = p?.[1] === 'n' ? `translate(${dx / 2}px,${dy / 2 - b.g * .5}px) scale(1.22)` : `translate(${dx / 2}px,${dy / 2}px) scale(1.08)`;
      if (fig) { fig.style.zIndex = 9; fig.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: sprung }, { transform: 'none' }], { duration: 260, easing: 'ease-in-out' }).onfinish = () => { fig.style.zIndex = ''; }; }
      if (!p) return; // zurückgenommener Zug: nur gleiten
      const opfer = alt[nach] && alt[nach][0] !== p[0], ep = !opfer && p[1] === 'p' && von[0] !== nach[0];
      if (opfer && geist) { // geschlagene Figur wird weggeschleudert
        const w = Math.hypot(dx, dy) || 1; Object.assign(geist.style, { position: 'fixed', left: `${b.x - b.g / 2}px`, top: `${b.y - b.g / 2}px`, width: `${b.g}px`, height: `${b.g}px`, zIndex: 7, pointerEvents: 'none', transform: '' }); document.body.append(geist);
        geist.animate([{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: .25 }, { transform: `translate(${-dx / w * b.g * .9}px,${-dy / w * b.g * .9 - b.g * .3}px) rotate(${dx > 0 ? -70 : 70}deg) scale(.5)`, opacity: 0 }], { duration: 560, easing: 'ease-out' }).onfinish = () => geist.remove();
      }
      const kf = neu.schach && Object.entries(ausFen(neu.fen)).find(([, x]) => x === neu.schach)?.[0];
      fx.zug({ x: b.x, y: b.y, vx: a.x, vy: a.y, g: b.g, weiss: p[0] === 'w', schlag: opfer || ep, koenig: kf && mitte(kf) });
      if (neu.ende) fx.jubel(el.getBoundingClientRect());
    }
  };
}
