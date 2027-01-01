import { SZENEN } from './szenen.js';

// Emojis: die freien für alle und die Auftritte der gekauften (Liste und Preise in taler.js, gezeichnet in szenen.js)
export const FREI = ['👏', '😱', '😂', '🤔', '🔥', '🤝', '😎', '😅', '🥳', '😴', '👀', '🙈', '😤', '🤯', '💪', '🍀'];

let laeuft = null;
// Nur den Inhalt wackeln lassen: Ein verschobenes #app nähme der unteren Leiste ihren festen Platz
const beben = (st, n) => document.querySelector('#app > main')?.animate(Array.from({ length: n + 1 }, (_, i) => ({ transform: i === 0 || i === n ? 'none' : `translate(${(i % 2 ? 1 : -1) * st * (1 - i / n)}px,${(i % 3 - 1) * st * .6 * (1 - i / n)}px)` })), { duration: n * 55 });
// Malfläche mit allem, was die Szenen brauchen
export function flaeche(leinwand, B, H, stoss = () => {}) {
  const f = Math.min(2, devicePixelRatio || 1), c = leinwand.getContext('2d'), vorrat = new Map(), M = Math.min(B, H, 560); leinwand.width = B * f; leinwand.height = H * f;
  // Oft gezeichnete Kleinteile nur einmal malen und dann kopieren
  const bild = (k, r, s, tu) => { let b = vorrat.get(k); if (!b) { b = document.createElement('canvas'); b.width = b.height = r * 4; const x = b.getContext('2d'); x.scale(2, 2); x.translate(r, r); tu(x); vorrat.set(k, b); } c.drawImage(b, -r * s, -r * s, r * 2 * s, r * 2 * s); };
  return (art, t) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, leinwand.width, leinwand.height); c.scale(f, f); c.globalAlpha = 1; c.save(); SZENEN[art].z(c, t, { B, H, M, bild, stoss: (zeit, st, n = 7) => stoss(t, zeit, st, n) }); c.restore(); };
}
// Spielt den Auftritt über dem ganzen Bildschirm ab; mit ruhig erscheint nur das Emoji
export function auftritt(zeichen, art, ruhig) {
  laeuft?.remove();
  const f = document.createElement('div'), weg = () => { f.remove(); if (laeuft === f) laeuft = null; }; laeuft = f;
  f.className = 'auftritt'; f.setAttribute('aria-hidden', 'true'); f.popover = 'manual'; document.body.append(f);
  try { f.showPopover(); } catch { /* ältere Browser: liegt dann hinter offenen Fenstern */ }
  if (ruhig || !SZENEN[art]) {
    const e = document.createElement('span'); e.textContent = zeichen; e.style.fontSize = `${Math.min(innerWidth, innerHeight) * .48}px`; f.append(e);
    return void e.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 1800, fill: 'both' }).finished.then(weg, weg);
  }
  const l = document.createElement('canvas'), war = new Set(); f.append(l);
  const male = flaeche(l, innerWidth, innerHeight, (t, zeit, st, n) => { const k = zeit.toFixed(2); if (t < zeit || war.has(k)) return; war.add(k); if (t - zeit < .3) beben(st, n); }), start = performance.now();
  const lauf = () => { if (laeuft !== f) return; const t = (performance.now() - start) / 1000; if (t >= SZENEN[art].d) return weg(); try { male(art, t); } catch (e) { weg(); throw e; } requestAnimationFrame(lauf); };
  lauf();
}
