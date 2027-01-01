// Designs: jeder wählt für sich ein Komplett-Design und kann Brett, Figuren und Hintergrund einzeln tauschen.
import { SAETZE, umriss, symbole } from './figuren.js';
import * as Fx from './effekte.js';

const FARBEN = { gruen: ['Grün', 155, 48], blau: ['Blau', 214, 58], tuerkis: ['Türkis', 188, 62, 25], violett: ['Violett', 266, 40], rosa: ['Rosa', 332, 52, 39], rot: ['Rot', 354, 62, 31], orange: ['Orange', 22, 76, 33], grau: ['Grau', 215, 7] };
const hsl = (h, s, l) => `hsl(${h} ${Math.round(s)}% ${l}%)`;
const hell = (h, s, l = 21) => ({ bg: '#ffffff', fl: hsl(h, s * .5, 95), ink: hsl(h, 25, 11), leise: hsl(h, 12, 36), linie: hsl(h, 16, 85), gr: hsl(h, s, l), gr2: hsl(h, s * .9, l + 8), link: hsl(h, s, Math.min(l + 3, 36)), auf: '#ffffff', rot: '#c9371f' });
const dunkel = (h, s, l = 21) => ({ bg: hsl(h, s * .55, 7), fl: hsl(h, s * .5, 12), ink: hsl(h, 14, 94), leise: hsl(h, 10, 69), linie: hsl(h, 20, 23), gr: hsl(h, s * .95, l + 2), gr2: hsl(h, s * .9, l + 11), link: hsl(h, 45, 76), auf: 'transparent', rot: '#d9472e', dunkel: true });

// h/d: helle und dunkle Felder (über der Textur t), mh/md: deckende Farben für kleine Vorschauen
export const BRETTER = {
  ...Object.fromEntries(Object.entries(FARBEN).map(([k, [n, h, s]]) => { const a = k === 'gruen' ? '#eef0dc' : hsl(h, s * .7, 92), b = k === 'gruen' ? '#5b8f6e' : hsl(h, s * .62, 50); return [k, { name: n, h: a, d: b, mh: a, md: b }]; })),
  holz: { name: 'Holz', t: 'holz', h: 'rgb(255 226 172 / .62)', d: 'rgb(92 44 14 / .58)', mh: '#e6c48c', md: '#83502a', rand: '#4a260f' },
  marmor: { name: 'Marmor', t: 'marmor', h: 'rgb(255 255 255 / .35)', d: 'rgb(58 66 76 / .66)', mh: '#f3f1ec', md: '#78808a', rand: '#3b4048' },
  metall: { name: 'Stahl', t: 'metall', h: 'rgb(240 246 252 / .6)', d: 'rgb(48 62 78 / .66)', mh: '#d6dde4', md: '#586675', rand: '#242c35' },
  stein: { name: 'Burgstein', t: 'stein', h: 'rgb(240 224 190 / .6)', d: 'rgb(66 48 88 / .66)', mh: '#d6c8a8', md: '#665676', rand: '#2a1f42' },
  pergament: { name: 'Pergament', t: 'pergament', h: 'rgb(255 244 214 / .5)', d: 'rgb(92 98 52 / .66)', mh: '#f0dfb4', md: '#858653', rand: '#4c3a1c' },
  glas: { name: 'Glas', h: '#c3dfec', d: '#4d8bb0', mh: '#c3dfec', md: '#4d8bb0', rand: '#16405c', glanz: true },
  holo: { name: 'Hologramm', h: '#b4cbe8', d: '#4e74aa', mh: '#b4cbe8', md: '#4e74aa', rand: '#3fa9ff', netz: true },
  sakura: { name: 'Kirschblüte', h: '#fff4f1', d: '#f0a3ba', mh: '#fff4f1', md: '#f0a3ba', rand: '#b8527c' },
  wiese: { name: 'Waldwiese', h: '#f7f0cf', d: '#83b066', mh: '#f7f0cf', md: '#83b066', rand: '#5f4427' },
  asphalt: { name: 'Asphalt', h: '#e3e9f0', d: '#6f86a3', mh: '#e3e9f0', md: '#6f86a3', rand: '#0e2a5c' },
  rollfeld: { name: 'Rollfeld', h: '#e9edf0', d: '#7f9bae', mh: '#e9edf0', md: '#7f9bae', rand: '#f2b600' },
  eis: { name: 'Eisfläche', ware: 'design-winter', h: '#eef7fc', d: '#79abcc', mh: '#eef7fc', md: '#79abcc', rand: '#1b4263', glanz: true },
  mond: { name: 'Mondnacht', h: '#efe6da', d: '#6b75a8', mh: '#efe6da', md: '#6b75a8', rand: '#1a1022' },
};
export const GRUENDE = { keiner: { name: 'Schlicht' }, holz: { name: 'Holz', b: 'holz.jpg', o: .66 }, marmor: { name: 'Marmor', b: 'marmor.jpg', o: .5 }, metall: { name: 'Stahl', b: 'metall.jpg', o: .72 }, stein: { name: 'Burgstein', b: 'stein.jpg', o: .66 }, pergament: { name: 'Pergament', b: 'pergament.jpg', o: .5 },
  zauber: { name: 'Nachtschloss', b: 'zauber.svg', o: .3 }, gefaehrten: { name: 'Weites Land', b: 'gefaehrten.svg', o: .36 }, galaxis: { name: 'Weltraum', b: 'galaxis.svg', o: .22 }, blaulicht: { name: 'Nachtschicht', b: 'blaulicht.svg', o: .18 }, flughafen: { name: 'Flughafen', b: 'flughafen.svg', o: .14 }, winter: { name: 'Winternacht', ware: 'design-winter', b: 'winter.svg', o: .2 }, wald: { name: 'Sommerwald', b: 'wald.svg', o: .16 }, klinge: { name: 'Blutmond', b: 'klinge.svg', o: .2 }, anime: { name: 'Kirschblüten', b: 'anime.svg', o: .34 } };
const fest = (name, art, brett, satz, grund, farben, schrift) => ({ name, art, brett, satz, grund, farben, schrift });
export const DESIGNS = {
  ...Object.fromEntries(Object.entries(FARBEN).map(([k, [n]]) => [k, fest(n, 'farbe', k, 'klassisch', 'keiner')])),
  holz: fest('Holz', 'material', 'holz', 'holz', 'holz', { bg: '#23140a', fl: '#38220f', ink: '#fbf0de', leise: '#d1b795', linie: '#5c3d22', gr: '#7a4218', gr2: '#96571f', link: '#f0bf80', auf: 'transparent', rot: '#cf4526', dunkel: true }),
  marmor: fest('Marmor', 'material', 'marmor', 'marmor', 'marmor', { bg: '#f8f7f4', fl: '#ffffff', ink: '#1d2025', leise: '#565b63', linie: '#d3d1cb', gr: '#2d323a', gr2: '#4a515c', link: '#2d323a', auf: '#ffffff', rot: '#b5371f' }),
  metall: fest('Gold und Stahl', 'material', 'metall', 'metall', 'metall', { bg: '#12161b', fl: '#20272f', ink: '#f0f4f8', leise: '#a9b6c3', linie: '#3a4551', gr: '#3a4c5f', gr2: '#54697f', link: '#e9c566', auf: 'transparent', rot: '#d04a2e', dunkel: true }),
  glas: fest('Glas', 'material', 'glas', 'glas', 'keiner', { bg: '#0a2133', fl: '#13344c', ink: '#edf7fc', leise: '#a5c4d6', linie: '#28536f', gr: '#1c5f86', gr2: '#2a7aa8', link: '#8fd4f7', auf: 'transparent', rot: '#d9472e', dunkel: true }),
  zauber: fest('Zauberschule', 'welt', 'stein', 'zauber', 'zauber', { bg: '#120e29', fl: '#221a42', ink: '#fbf2dc', leise: '#c5b7d8', linie: '#43366c', gr: '#6e1f30', gr2: '#8c2e40', link: '#f1c75c', auf: 'transparent', rot: '#c9371f', dunkel: true }, 'Cinzel'),
  gefaehrten: fest('Gefährten', 'welt', 'pergament', 'gefaehrten', 'gefaehrten', { bg: '#1b2016', fl: '#2c3222', ink: '#f8eed3', leise: '#cbbf9b', linie: '#4c5338', gr: '#3c5529', gr2: '#54733a', link: '#f0c766', auf: 'transparent', rot: '#c4441f', dunkel: true }, 'MedievalSharp'),
  galaxis: fest('Galaxis', 'welt', 'holo', 'galaxis', 'galaxis', { bg: '#050813', fl: '#101a30', ink: '#eaf4ff', leise: '#9db4d1', linie: '#28406a', gr: '#154a86', gr2: '#1f66b5', link: '#ffd84a', auf: 'transparent', rot: '#d93636', dunkel: true }, 'Orbitron'),
  blaulicht: fest('Blaulicht', 'welt', 'asphalt', 'blaulicht', 'blaulicht', { bg: '#070d18', fl: '#121d30', ink: '#f1f6fd', leise: '#a6b8d0', linie: '#2b4166', gr: '#174a9c', gr2: '#2163c9', link: '#dcff4a', auf: 'transparent', rot: '#d8302f', dunkel: true }),
  flughafen: fest('Flughafen', 'welt', 'rollfeld', 'flughafen', 'flughafen', { bg: '#eef4f9', fl: '#ffffff', ink: '#14212d', leise: '#4d5f70', linie: '#cddae5', gr: '#1b2733', gr2: '#2f4458', link: '#0f5a92', auf: '#ffffff', rot: '#c9371f' }),
  winter: { ...fest('Winterdienst', 'welt', 'eis', 'winter', 'winter', { bg: '#0a1626', fl: '#14263d', ink: '#f2f8ff', leise: '#a9bfd6', linie: '#2c4763', gr: '#17507f', gr2: '#226aa5', link: '#ffb648', auf: 'transparent', rot: '#d9472e', dunkel: true }), ware: 'design-winter' },
  wald: fest('Anime: Waldgeister', 'welt', 'wiese', 'wald', 'wald', { bg: '#f3f8e6', fl: '#fffdf2', ink: '#26351f', leise: '#55664a', linie: '#d3ddb9', gr: '#3f6e35', gr2: '#548a47', link: '#33632a', auf: '#fffdf2', rot: '#c4441f' }, 'Kiwi Maru'),
  klinge: fest('Anime: Dämonenjäger', 'welt', 'mond', 'klinge', 'klinge', { bg: '#120a1a', fl: '#21142d', ink: '#fbf1ee', leise: '#c4afc6', linie: '#47305a', gr: '#8f1c30', gr2: '#b32a41', link: '#ffb04a', auf: 'transparent', rot: '#d9381f', dunkel: true }, 'Bangers'),
  anime: fest('Anime: Kawaii', 'welt', 'sakura', 'anime', 'anime', { bg: '#fff5f8', fl: '#ffffff', ink: '#3b2148', leise: '#75557f', linie: '#f3cfdd', gr: '#b3376f', gr2: '#cb5288', link: '#a02c62', auf: '#ffffff', rot: '#c9301f' }, 'Mochiy Pop One'),
};
export const ARTEN = [['farbe', 'Einfarbig'], ['material', 'Materialien'], ['welt', 'Welten']];
// a: Zug-Animation unabhängig von den Figuren, z: Figuren der Welten, '' = klassischer Umriss, 'c' = mit Charakter und kleinem Zeichen, 'cz' = mit Charakter ohne Zeichen
const STANDARD = { d: 'gruen', b: '', f: '', h: '', m: 'auto', a: '', z: '' };
// Welten, deren Figuren eine eigene Form haben; Flughafen und Winterdienst haben nur klassische Umrisse. ware: muss man sich erst verdienen
export const istWelt = satz => DESIGNS[satz]?.art === 'welt' && !['flughafen', 'winter'].includes(satz);
export let stil = { ...STANDARD };

const klar = (c, a) => c[0] === '#' ? c + Math.round(a * 255).toString(16).padStart(2, '0') : c.replace(')', ` / ${a})`);
const nacht = matchMedia('(prefers-color-scheme: dark)');
export const farbenVon = (id, m = 'auto') => DESIGNS[id].farben || (m === 'dunkel' || (m === 'auto' && nacht.matches) ? dunkel : hell)(...FARBEN[id].slice(1));
export const teile = s => { const d = DESIGNS[s.d]; return { brett: s.b || d.brett, satz: s.f || d.satz, grund: s.h || d.grund, art: s.a || s.f || d.satz }; };
const url = n => `url("${new URL('../bilder/' + n, import.meta.url).href}")`;
export function grundCss(g, bg) { const x = GRUENDE[g]; return x.b ? `linear-gradient(${klar(bg, x.o)},${klar(bg, x.o)}),${url(x.b)}` : 'none'; }

const alt = s => s.z === 'c' || s.z === 'cz';
function masken(satz, alt_) {
  let st = document.getElementById('masken'); if (!st) { st = document.createElement('style'); st.id = 'masken'; document.head.append(st); }
  st.textContent = ['w', 'b'].flatMap(f => [...'kqrbnp'].map(k => { const u = `url("${umriss(satz, f + k, alt_).replace(/'/g, '%27')}") center/100% 100% no-repeat`; return `.s-${f}${k}{-webkit-mask:${u};mask:${u}}`; })).join('');
}
export function anwenden() {
  const f = farbenVon(stil.d, stil.m), t = teile(stil), b = BRETTER[t.brett], w = document.documentElement, set = (k, v) => w.style.setProperty('--' + k, v);
  for (const k of ['bg', 'fl', 'ink', 'leise', 'linie', 'gr', 'gr2', 'link', 'auf', 'rot']) set(k, f[k]);
  set('hell', b.h); set('dunkel', b.d); set('mh', b.mh); set('md', b.md); set('rand', b.rand || 'transparent');
  set('btex', b.t ? url(b.t + '.jpg') : 'none'); set('ziel', '#0b1f1770'); set('grund', grundCss(t.grund, f.bg));
  set('hf', `${DESIGNS[stil.d].schrift ? `"${DESIGNS[stil.d].schrift}",` : ''}"Barlow Condensed","Arial Narrow",sans-serif`);
  w.style.colorScheme = f.dunkel ? 'dark' : 'light';
  w.dataset.grund = t.grund; w.dataset.satz = t.satz; w.dataset.schrift = DESIGNS[stil.d].schrift ? DESIGNS[stil.d].schrift.split(' ')[0].toLowerCase() : '';
  w.dataset.brett = [b.rand && 'rand', b.glanz && 'glanz', b.netz && 'netz'].filter(Boolean).join(' ');
  const svg = document.getElementById('figuren'); const wie = t.satz + (alt(stil) ? '-alt' : ''); if (svg.dataset.satz !== wie) { svg.innerHTML = symbole(t.satz, '', alt(stil)); svg.dataset.satz = wie; masken(t.satz, alt(stil)); }
  const hilfe = istWelt(t.satz) && stil.z === 'c'; w.dataset.hilfe = hilfe ? 'an' : '';
  let z = document.getElementById('zeichen'); if (hilfe && !z) { z = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); z.id = 'zeichen'; z.setAttribute('width', 0); z.setAttribute('height', 0); z.style.position = 'absolute'; z.innerHTML = symbole('klassisch', 'k-'); document.body.append(z); }
  Fx.stelle(undefined, t.grund, t.art);
  const tc = document.querySelector('meta[name=theme-color]'); if (tc && tc.content !== f.gr) tc.content = f.gr;
}
nacht.addEventListener('change', anwenden);
const lies = s => (([d, b, f, h, m, , z]) => ({ d: DESIGNS[d] ? d : STANDARD.d, b: BRETTER[b] ? b : '', f: SAETZE[f] ? f : '', h, m, z }))(String(s || '').split('|'));
// Kopie eines Bretts im Design eines anderen Spielers, für den Partiestart
export function gegnerBrett(el, text) {
  const s = lies(text), t = teile(s), b = BRETTER[t.brett], k = el.cloneNode(true), set = (n, v) => k.style.setProperty('--' + n, v);
  k.removeAttribute('id'); k.querySelectorAll('.schein,.pfeile,.hilf').forEach(x => x.remove()); k.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
  set('hell', b.h); set('dunkel', b.d); set('mh', b.mh); set('md', b.md); set('btex', b.t ? url(b.t + '.jpg') : 'none');
  k.style.borderColor = b.rand || b.md; k.style.boxShadow = 'none';
  k.querySelectorAll('use').forEach(u => u.setAttribute('href', '#geg-' + u.getAttribute('href').slice(1)));
  k.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute">${symbole(t.satz, 'geg-', alt(s))}</svg>`);
  return k;
}
export const alsText = () => [stil.d, stil.b, stil.f, stil.h, stil.m, stil.a, stil.z].join('|');
export function setze(s) {
  const n = typeof s === 'string' ? (([d, b, f, h, m, a, z]) => ({ d, b, f, h, m, a, z }))(s.split('|')) : { ...stil, ...s };
  stil = { d: DESIGNS[n.d] ? n.d : STANDARD.d, b: BRETTER[n.b] ? n.b : '', f: SAETZE[n.f] ? n.f : '', h: GRUENDE[n.h] ? n.h : '', m: ['hell', 'dunkel'].includes(n.m) ? n.m : 'auto', a: SAETZE[n.a] ? n.a : '', z: ['c', 'cz'].includes(n.z) ? n.z : '' };
  anwenden();
}
export const vorrat = () => Object.keys(SAETZE).map(s => symbole(s, `v-${s}-`, alt(stil))).join('');
export { SAETZE };
