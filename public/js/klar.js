// Figuren der Welten mit klassischem Umriss (Winterdienst gibt es nur in dieser Form): Die Grundform sagt, welche Figur es ist, das Thema steckt in den Details.
import KLASSISCH from '../vendor/figuren.js';

const p = (d, f, s, w = 1.1) => `<path d="${d}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''}/>`;
const o = (x, y, r, f, s, w = 1.1, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}"` : ''}/>`;
const L = (d, f, w = 1.3) => p(d, 'none', f, w);
const pferd = c => KLASSISCH.match(/<symbol id="wn"[^>]*>(.*?)<\/symbol>/)[1].replace(/#FFFFFF/gi, c.a).replace(/#000000/g, c.s).replace(/stroke-width="1.5"/, 'stroke-width="1.2"');
const fuss = c => p('M10.4 31.6H29.6L31.6 34.4V37.4H8.4V34.4Z', c.a, c.s, 1.3) + L('M9 34.6H31', c.x, 1.8);
// Grundformen: K Krone mit Aufsatz, D Zackenkrone, T Zinnenturm, B Mütze mit Schlitz, S Pferdekopf, A Kugelkopf
const K = (c, auf, z = '', band = c.b) => auf + p('M11 31.6L8 24.4Q4.6 16.6 12 15.4Q17.4 15 20 20.4Q22.6 15 28 15.4Q35.4 16.6 32 24.4L29 31.6Z', c.a, c.s, 1.3) + p('M9.6 27.4Q20 23.6 30.4 27.4L29 31.6H11Z', band, c.s, 1.1) + z + fuss(c);
const TIPS = [[6, 12.8], [13, 8], [20, 6], [27, 8], [34, 12.8]];
const D = (c, spitze, z = '', band = c.b) => p('M10.6 31.6L6 14.4L12.6 21.4L13 9.6L18 20L20 7.6L22 20L27 9.6L27.4 21.4L34 14.4L29.4 31.6Z', c.a, c.s, 1.3) + p('M9.8 27.6Q20 24 30.2 27.6L29.4 31.6H10.6Z', band, c.s, 1.1) + TIPS.map(([x, y], i) => spitze(x, y, i)).join('') + z + fuss(c);
const T = (c, z = '', dach = '') => dach + p('M12.4 31.6L13.6 14H26.4L27.6 31.6Z', c.a, c.s, 1.3) + p('M8.6 5.4H13.6V8.4H17.4V5.4H22.6V8.4H26.4V5.4H31.4V12.4L28 16H12L8.6 12.4Z', c.a, c.s, 1.3) + z + fuss(c);
const B = (c, knopf, z = '', schlitz = c.s) => knopf + p('M20 7.6Q30.6 14.6 28 21.4Q26.6 24.6 23.6 25.4H16.4Q13.4 24.6 12 21.4Q9.4 14.6 20 7.6Z', c.m || c.a, c.s, 1.3) + z + L('M25 9.6L20.4 15.4', c.s, schlitz === c.s ? 2.2 : 3.2) + (schlitz === c.s ? '' : L('M25 9.6L20.4 15.4', schlitz, 1.5)) + p('M14 25.4H26V28.2H14Z', c.b, c.s, 1.1) + p('M16.6 28.2H23.4L25 31.6H15Z', c.a, c.s, 1.1) + fuss(c);
const S = (c, z = '', hinten = '') => hinten + pferd(c) + z + L('M12.6 33.2H31.4', c.x, 1.8);
const A = (c, kopf, leib = c.b, z = '', hinten = '') => hinten + p('M11.6 31.6Q12.6 22.6 17 20.4H23Q27.4 22.6 28.4 31.6Z', leib, c.s, 1.3) + z + kopf + fuss(c);
const kugel = (c, f = c.a) => o(20, 14.6, 6.4, f, c.s, 1.3);
const perle = (c, f, r = 2.3) => (x, y) => o(x, y, r, f, c.s, 1.1);
const stern = (x, y, r, f, s) => { let d = ''; for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .45 : r, a = -Math.PI / 2 + i * Math.PI / 5; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; } return p(d + 'Z', f, s, 1); };
const herz = (x, y, g, f, s) => p(`M${x} ${y + g}Q${x - 1.5 * g} ${y - .1 * g} ${x - .9 * g} ${y - .8 * g}Q${x - .3 * g} ${y - 1.2 * g} ${x} ${y - .4 * g}Q${x + .3 * g} ${y - 1.2 * g} ${x + .9 * g} ${y - .8 * g}Q${x + 1.5 * g} ${y - .1 * g} ${x} ${y + g}Z`, f, s, 1);
// Eiskristall mit sechs Armen
const flocke = (x, y, g, f, s, w = 1.3) => { const d = [0, 60, 120].map(a => { const c = Math.sin(a / 57.3) * g, e = Math.cos(a / 57.3) * g; return `M${(x - c).toFixed(1)} ${(y - e).toFixed(1)}L${(x + c).toFixed(1)} ${(y + e).toFixed(1)}`; }).join(''); return L(d, s, w + 1.8) + L(d, f, w); };
const auge = (x, y, f = '#1b1a2a', r = 1.5) => o(x, y, r, f, null, 0, r * 1.3) + o(x + .5, y - .7, r * .38, '#fff');
const suess = (c, x, y, w = 4) => auge(x - w, y, c.auge) + auge(x + w, y, c.auge) + L(`M${x - 1.3} ${y + 1.6}Q${x} ${y + 3} ${x + 1.3} ${y + 1.6}`, c.auge, 1) + o(x - w - 2, y + 2, 1.3, c.x, null, 0, .8) + o(x + w + 2, y + 2, 1.3, c.x, null, 0, .8);

export const KLAR = {
  // Weiß ist Schnee und Eis, Schwarz die Nachtschicht vom Räumdienst mit Warnlicht
  winter: { w: { a: '#f7fcff', b: '#9fd2ee', s: '#1a3a56', x: '#3f9fd8', l: '#ffffff', rot: '#e0483e' }, b: { a: '#2b3d57', b: '#ff8a1e', s: '#070d16', x: '#ffa630', l: '#dcecf8', rot: '#ff8a1e' }, form: {
    // Eiskristall statt Kreuz, Schnee auf der Krone
    k: c => K(c, L('M20 16V10', c.s, 2.2) + flocke(20, 6.2, 5, c.dk ? c.l : c.x, c.s), p('M8 18.4Q8 15 12 14.8Q17 14.6 20 19.6Q23 14.6 28 14.8Q32 15 32.6 18.6Q30.4 20.6 28.6 18.8Q26.6 21.6 24.4 19.8Q22 23 20 22.6Q17.6 23 15.8 20Q13.6 21.6 11.8 19Q9.6 20.6 8 18.4Z', '#fff', c.s, 1) + L('M13 29.4H27', c.dk ? c.s : '#fff', 1.5)),
    // Eiszapfen gegen Warnlichter
    q: c => D(c, (x, y) => c.dk ? p(`M${x - 2.4} ${y + 2.2}V${y}Q${x - 2.4} ${y - 2.8} ${x} ${y - 2.8}Q${x + 2.4} ${y - 2.8} ${x + 2.4} ${y}V${y + 2.2}Z`, c.x, c.s) + o(x - .8, y - .8, .7, '#fff') : p(`M${x} ${y - 4.4}L${x + 2.6} ${y}L${x} ${y + 3.4}L${x - 2.6} ${y}Z`, '#a9dcf7', c.s) + L(`M${x - .2} ${y - 2.4}V${y + 1.4}`, '#fff', .9), L('M13.4 29.8L16 28.4L18.6 29.8L21.4 28.4L24 29.8L26.6 28.6', c.dk ? c.s : '#fff', 1.4)),
    // Schneehaube auf den Zinnen, warmes Fenster
    r: c => T(c, p('M8.4 6.6V5Q8.4 2.6 11.1 2.6Q13.8 2.6 13.8 5V8H17.2V5Q17.2 2.6 20 2.6Q22.8 2.6 22.8 5V8H26.2V5Q26.2 2.6 28.9 2.6Q31.6 2.6 31.6 5V6.6L30.4 11L28.8 8.8L27 12.6L25 9.6L22.8 11.4L20.4 9.8L18 12.8L16 9.8L13.6 11.6L11.6 9.2L10 11.4Z', '#fff', c.s, 1.1) + p('M16.8 24.4V20Q20 17.2 23.2 20V24.4Z', '#ffc94d', c.s, 1) + L('M20 18.6V24.4M16.8 22H23.2', c.s, .9) + p('M13 31.6Q14 27.8 17 29.4Q19.6 26.8 22.4 29.2Q26 27.6 27 31.6Z', '#fff', c.s, .9)),
    // Mütze mit Bommel und Strickmuster, der Schlitz bleibt
    b: c => B({ ...c, m: c.dk ? c.a : '#ffffff' }, o(20, 5.4, 3.1, c.dk ? c.x : '#ffffff', c.s, 1.2) + L('M18.6 4.6L19.4 5.6M21.4 4.4L20.8 5.6M20 7L20.2 6', c.dk ? c.s : c.x, .8), L('M12.8 17.4L15 15.2L17.2 17.4L19.4 15.2L21.6 17.4L23.8 15.2L26 17.4L27.6 15.8', c.rot, 1.7) + p('M11.8 20.6Q20 18 28.2 20.6Q27.4 24.4 23.6 25.4H16.4Q12.6 24.4 11.8 20.6Z', c.dk ? c.x : c.b, c.s, 1) + L('M15 20.4V24.4M18.3 19.8V25M21.7 19.8V25M25 20.4V24.4', c.s, .7)),
    // Schal um den Hals, Ohrwärmer
    n: c => S(c, auge(15.4, 14.6, c.dk ? '#fff' : '#10233a') + p('M18.4 22.8Q26 25.4 32.4 20.8L33 25.4Q26 30 17 27Z', c.rot, c.s, 1) + p('M27.6 25.4L32.8 24.2L34.6 32.6L30 33.4Z', c.rot, c.s, 1) + L('M21.4 24.4L20.8 27.6M25.4 24.6L25.6 27.8M29.4 23.2L30.2 26.4M30.6 29.4L33.6 28.8', '#fff', 1.2) + o(23, 11.6, 2.7, c.dk ? c.x : c.b, c.s, 1) + (c.dk ? '' : L('M27 11.6Q30 13.4 31 17.4', c.x, 1.6))),
    // Schneemann mit Hut gegen Räumdienst mit Warnweste
    p: c => c.dk ? A(c, kugel(c, '#e9bd95') + auge(17.8, 16.2, '#0b1420', 1) + auge(22.2, 16.2, '#0b1420', 1) + p('M12.4 13.6Q12.2 6.4 20 6.4Q27.8 6.4 27.6 13.6Z', c.a, c.s) + p('M12 11.4H28V14.6H12Z', c.l, c.s, .9) + o(20, 5.8, 2, c.l, c.s, .9), c.b, L('M13.4 25.4H26.6M12.6 29H27.4', '#fff2a8', 1.6))
      : A(c, kugel(c, '#fff') + auge(17.6, 13.8, '#10233a', 1.1) + auge(22.4, 13.8, '#10233a', 1.1) + p('M20 15L26.6 17L20 17.4Z', '#ff8a2a', c.s, .7) + p('M15.4 9.8V3.6H24.6V9.8Z', c.s, c.s, .8) + L('M15.8 8H24.2', c.rot, 1.7) + L('M12.6 9.8H27.4', c.s, 2.2), '#fff', p('M14 21.4Q20 24.6 26 21.4L26.6 24Q20 27.4 13.4 24Z', c.rot, c.s, .9) + o(20, 28.6, 1, c.s)) } },
  zauber: { w: { a: '#fbf3dd', b: '#b3303f', s: '#3d2a12', x: '#e9b63b', l: '#fff' }, b: { a: '#4b3a78', b: '#2f9b84', s: '#130c26', x: '#c9d3e6', l: '#f1ecff' }, form: {
    // Zauberstab-Kreuz mit Stern, Mondkrone
    k: c => K(c, L('M20 16V8M16.4 10.6H23.6', c.s, 3.2) + L('M20 16V8M16.4 10.6H23.6', c.x, 1.3) + stern(20, 5, 4, c.x, c.s), L('M20 20.4V24.6', c.s, 1.2) + stern(20, 29.2, 2.2, c.x)),
    q: c => D(c, (x, y) => o(x, y, 2.6, '#a9d7f2', c.s, 1.1) + o(x - .7, y - .8, .7, '#fff'), stern(20, 29.4, 2.2, c.x)),
    r: c => T(c, p('M16.8 31.6V25Q20 21.4 23.2 25V31.6Z', c.b, c.s, 1) + p('M18 20.6V18.6Q20 16.6 22 18.6V20.6Z', '#ffd95e', c.s, .9) + L('M15 24H17M23.6 21.6H25.6', c.s, .9) + L('M10 12H30', c.x, 1.3)),
    // Eulengesicht auf der Mütze
    b: c => B(c, o(20, 5.6, 2.3, c.x, c.s), o(16.6, 19.4, 2.7, c.l, c.s, .9) + o(23.4, 19.4, 2.7, c.l, c.s, .9) + o(16.8, 19.4, 1.2, '#1b1a2a') + o(23.2, 19.4, 1.2, '#1b1a2a') + p('M20 20L18.8 22H21.2Z', c.x, c.s, .7)),
    n: c => S(c, L('M24.4 9.6Q31 14 31.4 27', c.b, 2.6) + auge(15.4, 14.6), p('M12.6 11L8.4 .8L16.4 8.6Z', c.x, c.s, 1) + L('M10.4 5.4L12.6 4.6M11.6 8.2L14.6 6.8', c.s, .8)),
    // Zauberschüler mit Brille und Schal
    p: c => A(c, kugel(c) + p('M13.4 13.6Q13.6 7 20 7Q26.4 7 26.6 13.6Q23 9.8 20 12Q16.8 9.8 13.4 13.6Z', c.b, c.s) + o(17.4, 15.4, 2, 'none', c.s, 1) + o(22.6, 15.4, 2, 'none', c.s, 1), c.b, L('M14.6 22.4Q20 26 25.4 22.4M23 24L24 30', c.x, 2.6)) } },
  gefaehrten: { w: { a: '#eceadb', b: '#6d9a62', s: '#2f3724', x: '#d9a93a', l: '#fff' }, b: { a: '#4c4643', b: '#7a3b1c', s: '#120e0d', x: '#ff7a24', l: '#c9bfb4' }, form: {
    // Schwert als Kreuz
    k: c => K(c, p('M18.6 11.4L18.6 3.4L20 .8L21.4 3.4V11.4Z', c.l, c.s) + p('M14.8 10.4H25.2V12.6H14.8Z', c.x, c.s) + L('M20 12.6V17', c.s, 3) + L('M20 12.6V17', c.x, 1.2), L('M20 20.4V24.6', c.s, 1.2) + L('M20 30.6V27M17 28.6Q20 29.4 23 28.6', c.x, 1.3)),
    q: c => D(c, (x, y, i) => `<g transform="rotate(${(i - 2) * 11} ${x} ${y})">${p(`M${x} ${y + 3}Q${x - 3.4} ${y} ${x} ${y - 4.4}Q${x + 3.4} ${y} ${x} ${y + 3}Z`, c.x, c.s) + L(`M${x} ${y + 2}V${y - 2}`, c.s, .7)}</g>`, L('M13 29.6Q16.5 27.6 20 29.6Q23.5 31.4 27 29.4', c.x, 1.2)),
    r: c => T(c, L('M14 20H19M21 20H26M16.6 24H23M13.4 27.6H17M23.4 27.6H27M20 16.4V20M16.6 20V24M23 20V24', c.s, .8) + p('M17.8 31.6V27.4Q20 25 22.2 27.4V31.6Z', c.s) + o(20, 11.6, 3.4, c.x, c.s, 1, 1.9) + p('M20 10L20.7 11.6L20 13.2L19.3 11.6Z', c.s)),
    // Zauberer mit Bart
    b: c => B(c, o(20, 5.6, 2.3, c.x, c.s), p('M12.6 19.6Q20 16.6 27.4 19.6L25.4 25.4H14.6Z', '#f3cfa8', c.s, .9) + p('M13.4 21.6Q17 21 20 22.4Q23 21 26.6 21.6L24 27.4L20 30L16 27.4Z', c.l, c.s, .9) + auge(17.2, 20, '#1b1a14', 1) + auge(22.8, 20, '#1b1a14', 1)),
    n: c => S(c, L('M24.4 9.6Q31 14 31.4 27', c.x, 2.4) + L('M9.6 21.6Q14 21.6 17.6 18.4L21.6 9.6', c.b, 1.7) + auge(15.4, 14.6)),
    // Wanderer mit Kapuze
    p: c => A(c, p('M12.6 21Q11.6 7.6 20 6.4Q28.4 7.6 27.4 21Q20 24.6 12.6 21Z', c.b, c.s, 1.3) + o(20, 15.4, 4.4, '#f3cfa8', c.s, 1, 4.8) + auge(18.4, 15, '#1b1a14', .9) + auge(21.6, 15, '#1b1a14', .9), c.a, o(20, 24.6, 1.6, c.x, c.s, .9)) } },
  galaxis: { w: { a: '#f3f6fa', b: '#9fb6cc', s: '#22324a', x: '#2f9dff', l: '#fff' }, b: { a: '#3e4450', b: '#5d6472', s: '#07090d', x: '#ff3b3b', l: '#c3c9d4' }, form: {
    // Lichtklinge mit Parierstange als Kreuz
    k: c => K(c, L('M20 11V2.4', c.x, 3.6) + L('M20 11V2.4', '#fff', 1.4) + L('M16 10.6H24', c.x, 2.8) + L('M16.6 10.6H23.4', '#fff', 1) + p('M18.4 11.4H21.6V17H18.4Z', c.b, c.s), L('M13.4 21.4L18 23M26.6 21.4L22 23', c.x, 1.9) + L('M15 29.4H25', c.x, 1.4)),
    q: c => D(c, (x, y, i) => stern(x, y, 3.2, i % 2 ? c.l : c.x, c.s), L('M13.4 29.6H16M18.6 29.6H21.4M24 29.6H26.6', c.x, 1.8)),
    r: c => T(c, L('M11 11.6H29', c.x, 1.7) + p('M16.8 18.4H23.2V21H16.8Z', c.x, c.s, .9) + L('M16 24.4H24M16 27.4H24', c.s, 1), L('M11 5.4V1.6M29 5.4V1.6', c.s, 1.2) + o(11, 1.8, 1.1, c.x) + o(29, 1.8, 1.1, c.x)),
    // Ordensritter: dunkle Kapuze, Augen leuchten, der Schlitz ist die Klinge
    b: c => B(c, o(20, 5.6, 2.3, c.x, c.s), p('M14.4 21.4Q14.6 15.6 20 15.4Q25.4 15.6 25.6 21.4Q23 24 20 24Q17 24 14.4 21.4Z', '#11151d', c.s, .9) + o(17.8, 19.8, 1.1, c.x) + o(22.2, 19.8, 1.1, c.x), c.x),
    // Kampfross mit Panzerplatten
    n: c => S(c, p('M23.4 9L29.6 13.4L26.4 15.4L31.6 20L28 21.4L32.4 27.4L27.6 27.4Q28 16 21.6 10.6Z', c.b, c.s, 1) + p('M12.2 15.4L18.6 12.4L18 15.6L12.8 17.4Z', c.x, c.s, .9) + L('M10 22.4L15 20.6', c.s, 1.1)),
    // Droide
    p: c => A(c, p('M13 18.6Q13 7.4 20 7.4Q27 7.4 27 18.6V20H13Z', c.a, c.s, 1.3) + o(20, 13, 2.6, '#11151d', c.s, .9) + o(20, 13, 1.2, c.x) + L('M13.4 17.4H26.6', c.x, 1.3), c.b, p('M17 24H23V26.4H17Z', c.x, c.s, .8) + L('M16.4 28.8H23.6', c.s, 1)) } },
  blaulicht: { w: { a: '#ffffff', b: '#2360b8', s: '#0f1a2c', x: '#2f8bff', l: '#e9ff5a' }, b: { a: '#4a4056', b: '#1f1a26', s: '#08060b', x: '#e0303f', l: '#efe9f2' }, form: {
    k: c => K(c, L('M20 16V9', c.s, 2) + stern(20, 6, 5.4, c.dk ? c.x : '#ffd24a', c.s), L('M20 20.4V24.6', c.s, 1.2) + L('M13 29.4H27', c.dk ? c.x : '#ffd24a', 1.6)),
    q: c => D(c, (x, y) => c.dk ? p(`M${x - 2.4} ${y - 1.6}H${x + 2.4}L${x + 3} ${y}L${x} ${y + 3}L${x - 3} ${y}Z`, '#8fe8ff', c.s) : p(`M${x - 2.4} ${y + 2.2}V${y}Q${x - 2.4} ${y - 2.8} ${x} ${y - 2.8}Q${x + 2.4} ${y - 2.8} ${x + 2.4} ${y}V${y + 2.2}Z`, c.x, c.s) + o(x - .8, y - .8, .6, '#fff'), L('M13 29.6H27', c.l, 1.5)),
    // Wache mit Blaulicht gegen Tresor
    r: c => c.dk ? T(c, o(20, 23, 4.6, '#b9b1c6', c.s) + o(20, 23, 1.6, c.x, c.s, .8) + L('M20 18.8V21M20 25V27.2M15.8 23H18M22 23H24.2', c.s, 1.3) + L('M11 12H29', c.x, 1.4)) : T(c, p('M13 17.4H27L27.2 21H12.8Z', c.b, c.s, .9) + p('M17 31.6V25H23V31.6Z', '#8fc4ea', c.s, 1) + L('M20 25V31.6', c.s, .8) + L('M11 12H29', c.x, 1.5), p('M17.6 7V3.6Q17.6 .8 20 .8Q22.4 .8 22.4 3.6V7Z', c.x, c.s)),
    // Diensthund gegen Hacker, jeweils auf der Mütze
    b: c => B({ ...c, m: c.dk ? c.a : '#d69a58' }, o(20, 5.6, 2.3, c.x, c.s), c.dk ? p('M14 18.4Q20 15.4 26 18.4L25 23.4Q20 25.4 15 23.4Z', '#0b0e14', c.s, .9) + L('M16.4 20.4H18.6M21.4 20.4H23.6', '#54ff9a', 1.7) + L('M18.4 23H21.6', '#54ff9a', .9) : p('M13 17L12 22.6L16 21ZM27 17L28 22.6L24 21Z', '#3a271c', c.s, .9) + auge(17, 18.4, '#0d0a08', 1.1) + auge(23, 18.4, '#0d0a08', 1.1) + p('M17.8 20.6H22.2L20 23.2Z', '#0d0a08')),
    // Reiterstaffel gegen Pferd mit Diebesmaske
    n: c => S(c, c.dk ? p('M10.6 15.6Q15 10.4 21.6 11.4L20.6 16.4Q15 15.6 12.4 18.4Z', '#0b080f', c.s, .8) + o(15.4, 14.6, 1.5, '#fff') + o(15.2, 14.8, .8, '#0b080f') + L('M20.8 13.4L29.6 15.4', '#0b080f', 1.8) + L('M22 24.6L32.2 24.8', c.x, 2.4) : auge(15.4, 14.6) + L('M9.6 21.6Q14 21.6 17.6 18.4L21.6 9.6', c.b, 1.8) + p('M19.8 24L32.2 22.4L32.8 29L18 30.4Z', c.b, c.s, 1) + L('M19.6 27.2L32 25.8', c.l, 1.8)),
    p: c => A(c, c.dk ? kugel(c, '#e3b48c') + p('M13.4 13.4H26.6V17.4H13.4Z', '#14101a', c.s, .8) + o(17.4, 15.4, 1.2, '#fff') + o(22.6, 15.4, 1.2, '#fff') + p('M13.2 13.4Q13.2 7 20 7Q26.8 7 26.8 13.4Z', c.b, c.s) : kugel(c, '#f3cba6') + auge(17.8, 16.4, '#10203c', 1) + auge(22.2, 16.4, '#10203c', 1) + p('M12 12.8Q12 5.6 20 5.6Q28 5.6 28 12.8L26.6 14H13.4Z', c.b, c.s) + p('M12.6 13.2Q20 10.8 27.4 13.2L26 15.2Q20 13.4 14 15.2Z', '#0f1a2c') + stern(20, 9.2, 2, '#ffd24a'), c.dk ? c.l : c.b, c.dk ? L('M14 25H26M12.8 29H27.2', c.b, 2.2) : L('M16.4 21.6L17.4 31M23.6 21.6L22.6 31', c.l, 1.9)) } },
  wald: { w: { a: '#f7eed8', b: '#6fae4a', s: '#4b3b26', x: '#d95b43', l: '#fffaf0', auge: '#33291c' }, b: { a: '#5c6b78', b: '#3f7a5a', s: '#141a21', x: '#9fc4ff', l: '#d5dee2', auge: '#0f141a' }, form: {
    // Geweih und Blattkreuz
    k: c => K(c, L('M13 15.4Q8.4 11 8.6 5M9.4 9.4L5.4 7.6M27 15.4Q31.6 11 31.4 5M30.6 9.4L34.6 7.6', c.s, 2.7) + L('M13 15.4Q8.4 11 8.6 5M9.4 9.4L5.4 7.6M27 15.4Q31.6 11 31.4 5M30.6 9.4L34.6 7.6', '#c79a5e', 1.2) + L('M20 16V8', c.s, 2) + p('M20 11Q15.6 8.6 20 2Q24.4 8.6 20 11ZM19.6 12.4Q14.6 14 13.4 9.4Q18 8.6 19.6 12.4ZM20.4 12.4Q25.4 14 26.6 9.4Q22 8.6 20.4 12.4Z', c.b, c.s), auge(16, 21.6, c.auge) + auge(24, 21.6, c.auge) + L('M13 29.4H27', c.x, 1.3)),
    q: c => D(c, (x, y, i) => [0, 72, 144, 216, 288].map(w => o(+(x + Math.sin(w / 57.3) * 1.9).toFixed(1), +(y - Math.cos(w / 57.3) * 1.9).toFixed(1), 1.5, i % 2 ? c.l : c.x, c.s, .7)).join('') + o(x, y, 1.2, '#ffd34a', c.s, .5), L('M12.8 29.8Q15 27.8 17.4 29.8Q20 31.4 22.6 29.4Q25 27.8 27.2 29.6', c.l, 1.1)),
    // Bemooster Turm
    r: c => T(c, p('M17 31.6V26Q20 23 23 26V31.6Z', '#6b4a2c', c.s, 1) + p('M17.6 21.4V19Q20 17 22.4 19V21.4Z', '#ffe08a', c.s, .9) + p('M8.6 10.4H31.4V12.4L28 16Q27 19 25.4 16H20Q18.8 21 17 16H14.4Q13.4 18 12 16L8.6 12.4Z', c.b, c.s, .9)),
    // Pilzhut als Mütze
    b: c => B({ ...c, m: c.dk ? c.a : c.x }, o(20, 5.6, 2.1, c.b, c.s), o(15.4, 15.6, 1.8, c.l) + o(23.6, 18, 1.5, c.l) + o(18.4, 11.6, 1.1, c.l) + p('M11.9 21.2Q20 18.4 28.1 21.2Q26.6 24.6 23.6 25.4H16.4Q13.4 24.6 11.9 21.2Z', c.l, c.s, .9) + auge(17.6, 22.6, '#33291c', 1) + auge(22.4, 22.6, '#33291c', 1)),
    n: c => S(c, auge(15.4, 14.6, c.auge) + [[25, 10.6], [28.6, 14.4], [30.8, 19], [32, 24.4]].map(([x, y], i) => `<g transform="rotate(${i * 18 + 40} ${x} ${y})">${p(`M${x} ${y + 3}Q${x - 3.2} ${y} ${x} ${y - 3.6}Q${x + 3.2} ${y} ${x} ${y + 3}Z`, c.b, c.s, .9)}</g>`).join('') + o(21.4, 10.4, 1.9, c.x, c.s, .8) + o(21.4, 10.4, .7, '#ffd34a')),
    // Baumgeist mit Spross
    p: c => A(c, L('M20 8.6V4.4', c.s, 1.6) + p('M20 5.4Q15 6 13.8 1.8Q18.8 .8 20 5.4ZM20 5.4Q25 6 26.2 1.8Q21.2 .8 20 5.4Z', c.b, c.s, 1) + kugel(c) + o(17.4, 14, 1.3, c.auge) + o(22.6, 14, 1.6, c.auge) + o(20, 17.8, 1, c.auge), c.a, L('M15.4 27.6Q20 29.4 24.6 27.6', c.b, 1.7)) } },
  klinge: { w: { a: '#fbf3e4', b: '#2f8fd6', s: '#1d1a26', x: '#e0394a', l: '#bfeaff', auge: '#1d1a26' }, b: { a: '#8a2a42', b: '#3a1030', s: '#10060b', x: '#ffb04a', l: '#ffd9b0', auge: '#10060b' }, form: {
    // Schwert als Kreuz, der Dämonenkönig trägt Hörner
    k: c => K(c, (c.dk ? p('M12.4 16Q6 13 7.4 5.4Q10.6 10 16 13.6ZM27.6 16Q34 13 32.6 5.4Q29.4 10 24 13.6Z', c.l, c.s) : '') + p('M18.7 11L19 3.6Q19.6 1 21.4 .6L21.3 11Z', '#e8f1f7', c.s) + o(20, 11.8, 4, c.x, c.s, 1.1, 1.6) + L('M20 13V17.4', c.s, 3) + L('M20 13V17.4', c.x, 1.1), c.dk ? L('M13.6 20.4L17.6 22.6M26.4 20.4L22.4 22.6', c.x, 1.9) : L('M20 20.4V24.6', c.s, 1.2) + L('M13 29.4H27', c.l, 1.4)),
    q: c => D(c, (x, y) => p(`M${x} ${y - 5}Q${x + 3.6} ${y - 1} ${x + 2.4} ${y + 1.6}Q${x} ${y + 3.6} ${x - 2.4} ${y + 1.6}Q${x - 3} ${y - .6} ${x - 1} ${y - 1.6}Q${x - .6} ${y - 3} ${x} ${y - 5}Z`, c.dk ? c.x : c.b, c.s) + o(x, y + .9, 1, '#fff'), L('M13 29.6L15.4 28.2L17.8 29.6L20.2 28.2L22.6 29.6L25 28.2L27 29.4', c.dk ? c.x : c.l, 1.2)),
    // Pagodendach unter den Zinnen
    r: c => T(c, p('M5.6 17Q11 16 12.4 12.4H27.6Q29 16 34.4 17Q30 20 20 19.6Q10 20 5.6 17Z', c.dk ? c.b : c.x, c.s) + p('M17 31.6V25.4H23V31.6Z', c.dk ? c.x : c.b, c.s, 1) + L('M20 25.4V31.6M14 23H26', c.s, .9)),
    // Fuchsmaske gegen Totenmaske
    b: c => B(c, o(20, 5.6, 2.3, c.x, c.s), c.dk ? p('M14.6 17.4Q20 14.6 25.4 17.4Q26 21 23.4 22.4V24.6H16.6V22.4Q14 21 14.6 17.4Z', '#f1e9dc', c.s, .9) + o(17.6, 19.4, 1.5, c.s) + o(22.4, 19.4, 1.5, c.s) + L('M18.6 22.8V24.4M20 22.8V24.4M21.4 22.8V24.4', c.s, .8) : L('M14.6 18.4L18 20M25.4 18.4L22 20', c.s, 1.7) + L('M14 21.6L17 22.2M26 21.6L23 22.2M20 15.4V17.6', c.x, 1.5) + p('M18.8 22H21.2L20 23.6Z', c.s)),
    n: c => S(c, p('M21.6 9.6Q27.4 6.6 28.4 9.4L27 11.6Q32.6 11.6 32.4 15L30 16.4Q35 18.4 34 22L31.6 22.6Q35 26 32.6 29L28.4 29Q30 17 21.6 9.6Z', c.dk ? c.x : c.b, c.s, 1) + auge(15.4, 14.6, c.dk ? '#ffe14a' : c.auge) + (c.dk ? '' : L('M10 21.8L15 20.4', c.x, 1.2))),
    // Ronin mit Strohhut gegen kleinen Dämon mit Hörnern
    p: c => A(c, c.dk ? p('M14.4 11.4Q11.4 8 12.6 3.6Q15.6 6.4 18.4 8.8ZM25.6 11.4Q28.6 8 27.4 3.6Q24.4 6.4 21.6 8.8Z', c.l, c.s) + kugel(c, '#c23a4a') + L('M15.8 13L18.6 14.4M24.2 13L21.4 14.4', c.s, 1.5) + o(17.6, 15.6, 1, '#ffe14a') + o(22.4, 15.6, 1, '#ffe14a') + p('M17.6 18.2H22.4L21.6 19.8L20.8 18.4L19.2 18.4L18.4 19.8Z', '#fff') : kugel(c, '#f3cfa8') + auge(17.8, 16.6, c.auge, 1) + auge(22.2, 16.6, c.auge, 1) + p('M9.6 14.4Q14 6.4 20 5.4Q26 6.4 30.4 14.4Q20 11.4 9.6 14.4Z', '#dcb45e', c.s, 1.2) + L('M20 6V11.8M15 8.8L14 12.6M25 8.8L26 12.6', c.s, .7), c.dk ? c.b : c.b, L('M17 21L20 25.4L23 21', c.dk ? c.x : '#fff', 1.6)) } },
  anime: { w: { a: '#fffaf2', b: '#ffb3c7', s: '#7a4a62', x: '#ff86a8', l: '#fff', auge: '#4a2b6b' }, b: { a: '#7565bd', b: '#28bccb', s: '#1d1440', x: '#ff9fc4', l: '#d9d0ff', auge: '#120d2e' }, form: {
    // Herz statt Kreuz, alle mit Gesicht
    k: c => K(c, L('M20 16V10', c.s, 2) + herz(20, 6.4, 4.4, c.dk ? c.b : '#ff5f8c', c.s), suess(c, 20, 20.8, 4.6) + stern(20, 29.4, 1.9, '#ffcf3f')),
    q: c => D(c, (x, y, i) => i % 2 ? o(x, y, 2.3, '#ffcf3f', c.s) : herz(x, y, 2.9, c.dk ? c.b : '#ff5f8c', c.s), suess(c, 20, 23.4, 3.4) + L('M13 29.8H27', '#ffcf3f', 1.3)),
    r: c => T(c, suess(c, 20, 20.4, 3.6) + p('M17.4 31.6V28Q20 25.6 22.6 28V31.6Z', c.b, c.s, 1) + L('M11 11.8H29', c.x, 1.5)),
    // Ninja-Stirnband
    b: c => B(c, o(20, 5.6, 2.3, '#ffcf3f', c.s), suess(c, 20, 20.6, 3.6) + p('M11.8 16.4Q20 13.6 28.2 16.4L28.2 18.4Q20 15.8 11.8 18.4Z', c.b, c.s, .9)),
    n: c => S(c, p('M22.4 8.6Q29.4 7.4 29.6 12.6Q34.4 14.4 32.6 19Q36 23 33 27.4H28.6Q30.4 16 22.4 8.6Z', c.dk ? c.b : '#ff9ebb', c.s, 1) + auge(15.6, 14.6, c.auge, 1.9) + o(12.8, 19.4, 1.5, c.x, null, 0, 1)),
    p: c => A(c, kugel(c) + suess(c, 20, 14.2, 2.8), c.b, stern(20, 26.4, 2.4, '#ffcf3f', c.s)) } },
};
