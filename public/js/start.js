// Partiestart: ein Schnitt quer durchs Brett zeigt auf der anderen Seite das Design des Gegners, dreht sich einmal und verschwindet.
import * as De from './design.js';

const DAUER = 3.05, weich = x => x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2, teil = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

// Lage des Schnitts zur Zeit t (Sekunden): Winkel, wie weit er aus dem Bild gewandert ist, wie weit die Linie schon gezogen ist
export const lage = t => ({ w: -Math.PI / 4 + weich(teil(t, 1, 2.35)) * 2 * Math.PI, raus: weich(teil(t, 2.5, 2.95)), linie: teil(t, .3, .55), offen: t >= .5 && t < 2.95, blitz: Math.max(0, 1 - Math.abs(t - .57) / .09) * .55 + Math.max(0, 1 - Math.abs(t - 2.95) / .1) * .3 });

export function schnitt(brett, stil) {
  const g = brett.offsetWidth, R = g * 1.5, C = g / 2, rand = brett.clientLeft, huelle = document.createElement('div');
  const kopie = De.gegnerBrett(brett, stil); huelle.className = 'schnitt'; huelle.setAttribute('aria-hidden', 'true');
  huelle.style.cssText = `inset:${-rand}px`; huelle.append(kopie);
  huelle.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 ${g} ${g}"><g stroke-linecap="round"><path stroke="#ffd75a" stroke-width="${g * .045}" opacity=".28"/><path stroke="#ffe9a3" stroke-width="${g * .024}" opacity=".6"/><path stroke="#fff" stroke-width="${g * .011}"/></g></svg><i></i>`);
  const seite = kopie, svg = huelle.querySelector(':scope > svg'), pfade = svg.querySelectorAll('path'), blitz = huelle.lastChild;
  let lauf = true, t0 = null; const ende = () => { if (!lauf) return; lauf = false; removeEventListener('pointerdown', ende, true); huelle.remove(); };
  addEventListener('pointerdown', ende, true); // Antippen bricht ab, niemand muss warten
  const bild = jetzt => {
    if (!lauf) return; t0 ??= jetzt; const t = (jetzt - t0) / 1e3; if (t > DAUER || !brett.isConnected) return ende();
    const l = lage(t), dx = Math.cos(l.w), dy = Math.sin(l.w), nx = dy, ny = -dx, ab = l.raus * g * .8, p = (a, h) => [C + dx * a + nx * h, C + dy * a + ny * h];
    seite.style.visibility = l.offen ? 'visible' : 'hidden';
    seite.style.clipPath = `polygon(${[p(-R, ab), p(R, ab), p(R, R + ab), p(-R, R + ab)].map(q => q.map(v => v.toFixed(1) + 'px').join(' ')).join(',')})`;
    const L = g * .72, d = `M${p(-L, ab)}L${p(-L + 2 * L * l.linie, ab)}`; pfade.forEach(x => x.setAttribute('d', d)); svg.style.opacity = l.linie ? 1 - l.raus : 0; blitz.style.opacity = l.blitz;
    requestAnimationFrame(bild);
  };
  seite.style.visibility = 'hidden'; svg.style.opacity = 0; brett.append(huelle);
  requestAnimationFrame(() => requestAnimationFrame(bild)); return ende;
}
