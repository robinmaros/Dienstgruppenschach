// Auftritte der gekauften Emojis: selbst gezeichnet, damit sie auf jedem Gerät gleich aussehen und sich richtig bewegen.
// Jede Szene: d = Dauer in Sekunden, z(c, t, u) malt den Zeitpunkt t. u: B, H = Bildschirm, M = Maß, stoss(zeit, stärke) = Beben
const TAU = Math.PI * 2, { sin, cos, min, max, abs, hypot, atan2, acos, exp, floor, PI } = Math, K = '#1d1a24';
const w = i => { const x = sin(i * 127.1 + 11.7) * 43758.5453; return x - floor(x); }; // fester „Zufall“
const g01 = (a, b, t) => max(0, min(1, (t - a) / (b - a))), weich = x => x * x * (3 - 2 * x), aus = x => 1 - (1 - x) ** 3, mix = (a, b, x) => a + (b - a) * x;
const feder = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - exp(-5 * x) * cos(x * 15); // schwingt ein
const pfade = new Map(), P = s => { if (!pfade.has(s)) pfade.set(s, new Path2D(s)); return pfade.get(s); };
const form = (c, s, f, r = K, b = 3.5) => { const p = typeof s === 'string' ? P(s) : s; c.lineJoin = c.lineCap = 'round'; if (f) { c.fillStyle = f; c.fill(p); } if (r) { c.strokeStyle = r; c.lineWidth = b; c.stroke(p); } };
const oval = (c, x, y, a, b, f, r = K, d = 3.5, dreh = 0) => { c.beginPath(); c.ellipse(x, y, max(0, a), max(0, b), dreh, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } if (r) { c.strokeStyle = r; c.lineWidth = d; c.stroke(); } };
const zug = (c, pkt, f, b) => { c.beginPath(); pkt.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = f; c.lineWidth = b; c.stroke(); };
const glied = (c, pkt, f, b, rand = 7) => { zug(c, pkt, K, b + rand); zug(c, pkt, f, b); };
const bei = (c, x, y, s, d, tu) => { c.save(); c.translate(x, y); c.rotate(d || 0); Array.isArray(s) ? c.scale(s[0], s[1]) : c.scale(s, s); tu(); c.restore(); };
const schein = (c, x, y, r, f, a = 1) => { const v = c.createRadialGradient(x, y, 0, x, y, max(1, r)); v.addColorStop(0, f); v.addColorStop(1, f.slice(0, 7) + '00'); c.save(); c.globalAlpha *= max(0, min(1, a)); c.fillStyle = v; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
const nacht = (c, u, a, f = '#070b1c') => { c.save(); c.globalAlpha *= a; c.fillStyle = f; c.fillRect(0, 0, u.B, u.H); c.restore(); };
const wort = (c, t, x, y, g, f = '#fff', d = 0) => { c.save(); c.translate(x, y); c.rotate(d); c.font = `700 ${g}px "Barlow Condensed",Barlow,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = K; c.lineWidth = g * .2; c.strokeText(t, 0, 0); c.fillStyle = f; c.fillText(t, 0, 0); c.restore(); };
const rauch = (c, x, y, r, a, f = '#e9e6e0') => { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.fillStyle = f; c.beginPath(); for (const [i, j, k] of [[0, 0, 1], [-.7, .25, .7], [.7, .2, .75], [.1, -.5, .75]]) { c.moveTo(x + i * r + k * r, y + j * r); c.arc(x + i * r, y + j * r, k * r, 0, TAU); } c.fill(); c.restore(); };
const stern = (c, x, y, r, f, a = 1) => { if (a <= 0 || r <= 0) return; c.save(); c.globalAlpha *= min(1, a); c.translate(x, y); c.fillStyle = f; c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * .22 : r, z = i * PI / 4; c.lineTo(cos(z) * q, sin(z) * q); } c.fill(); c.restore(); };
const HERZ = 'M0 34 C-52 -2 -40 -40 -16 -38 C-6 -37 0 -30 0 -22 C0 -30 6 -37 16 -38 C40 -40 52 -2 0 34Z';
// Bein mit Knie: Hüfte, Fuß, Längen, Knierichtung
const knie = (hx, hy, fx, fy, a, b, r) => { const d = min(a + b - .5, hypot(fx - hx, fy - hy)), z = atan2(fy - hy, fx - hx), q = acos(max(-1, min(1, (a * a + d * d - b * b) / (2 * a * d)))); return [hx + cos(z - q * r) * a, hy + sin(z - q * r) * a]; };

function schnecke(c, p, blick, zu) { // Blick nach rechts, Ursprung am Boden
  const s = sin(p), l = 1 + .07 * s; c.scale(l, 1 / l);
  form(c, 'M-72 0 Q-44 -20 -12 -20 L26 -18 Q36 -20 36 -38 Q36 -54 50 -54 Q68 -54 66 -34 Q64 0 42 0Z', '#f0c98d');
  for (let i = 0; i < 6; i++) { const q = ((i / 6 - p / TAU) % 1 + 1) % 1; oval(c, -58 + q * 96, -2, 6, 3 * sin(q * PI), '#c98f4c', null); }
  for (const [x, k] of [[46, -1], [58, 1]]) { const ex = x + k * 5 + sin(p * .7 + k) * 3 + (blick ? 0 : 5), ey = -80 + k * 3 + s * 2; glied(c, [[x, -50], [ex, ey]], '#f0c98d', 5); oval(c, ex, ey, 7.5, zu ? 1.6 : 8, '#fff'); if (!zu) oval(c, ex + (blick ? 0 : 3), ey + 1, 3.4, 4, K, null); }
  c.beginPath(); c.arc(56, -32, 7, .2, 2.4); c.strokeStyle = K; c.lineWidth = 3; c.stroke(); oval(c, 46, -32, 5, 3.5, '#f29a86', null);
  bei(c, -14, -42, 1, s * .06, () => { oval(c, 0, 0, 34, 32, '#b5652f'); c.beginPath(); for (let i = 0; i < 60; i++) { const a = i * .24 - 1, r = 28 - i * .46; c.lineTo(cos(a) * r, sin(a) * r * .94); } c.strokeStyle = '#7a3c17'; c.lineWidth = 5; c.stroke(); oval(c, -12, -17, 8, 4, '#ffffff66', null, 0, -.5); });
}
function dino(c, p, maul, kopf) { // Blick nach rechts; p: Schrittphase (1 = zwei Schritte), maul und kopf 0…1
  const F = '#4fa652', D = '#3a7f41', L = '#c9e59a', auf = abs(sin(p * TAU)) * 4, hy = -70 - auf, sw = sin(p * TAU) * 9;
  const bein = (q, f) => { q -= floor(q); const steht = q < .5, x = steht ? 30 - q * 120 : -30 + weich((q - .5) * 2) * 60, h = steht ? 0 : sin((q - .5) * TAU) * 22, [kx, ky] = knie(0, hy + 8, x - 4, -10 - h, 36, 34, 1); glied(c, [[0, hy + 8], [kx, ky]], f, 23); glied(c, [[kx, ky], [x - 4, -10 - h]], f, 13); zug(c, [[0, hy + 8], [kx, ky]], f, 23); const n = steht ? 0 : .35 * sin((q - .5) * TAU); bei(c, x, -5 - h, 1, n, () => { form(c, 'M-13 5 Q-13 -8 0 -8 Q20 -7 22 5Z', f); for (const z of [6, 13, 20]) oval(c, z, 4, 2.6, 2.6, '#fff8dc', null); }); };
  bein(p + .5, D);
  form(c, `M14 ${hy - 34} Q-50 ${hy - 26} -122 ${hy - 6 + sw} Q-66 ${hy + 12} -12 ${hy + 26}Z`, F);
  oval(c, 12, hy - 6, 42, 33, F, K, 3.5, -.45); c.save(); c.beginPath(); c.ellipse(12, hy - 6, 40, 31, -.45, 0, TAU); c.clip(); oval(c, 34, hy + 14, 34, 26, L, null, 0, -.5); c.restore();
  form(c, `M14 ${hy - 34} Q-50 ${hy - 26} -122 ${hy - 6 + sw} Q-66 ${hy + 12} -12 ${hy + 22} L10 ${hy}Z`, F, null);
  for (let i = 0; i < 6; i++) { const x = 18 - i * 21, y = hy - 36 + i * 3.6 + i * i * .35 + sw * i / 7; form(c, new Path2D(`M${x - 8} ${y + 3} L${x - 3} ${y - 12 + i} L${x + 7} ${y + 1}Z`), '#e0863a', K, 3); }
  bei(c, 36, hy - 24, 1, kopf * -.42 + sin(p * TAU * 2) * .04, () => {
    glied(c, [[-6, 10], [12, -26]], F, 32);
    bei(c, 16, -30, 1, maul * .62, () => { form(c, 'M-6 -4 L56 0 Q58 13 44 15 L2 14 Q-10 10 -6 -4Z', F); if (maul > .1) { form(c, 'M4 0 L50 2 L46 7 L6 7Z', '#c8374a', null); for (let i = 0; i < 5; i++) form(c, `M${18 + i * 8} 1 l3.5 -8 l3.5 8Z`, '#fff', null); } });
    form(c, 'M-12 -24 Q-10 -58 18 -58 Q44 -56 66 -48 Q80 -42 76 -26 L14 -24 Q2 -12 -12 -24Z', F); for (let i = 0; i < 6; i++) form(c, `M${22 + i * 8.6} -26 l4 ${8 + maul * 2} l4 -8Z`, '#fff', K, 1.4);
    oval(c, 22, -45, 7, 7.5, '#fff'); oval(c, 24.5, -44, 3.4, 4.2, K, null); zug(c, [[12, -55], [30, -51]], K, 4.5); oval(c, 67, -42, 2.4, 2, K, null);
  });
  const am = sin(p * TAU * 2) * 4 - maul * 6; glied(c, [[42, hy - 6], [54, hy + 4 + am], [62, hy - 3 + am]], F, 7, 6);
  bein(p, F);
}
function wagen(c, dreh, blau, nick) { // Streifenwagen, fährt nach rechts, Ursprung am Boden
  oval(c, 0, 1, 92, 5, '#00000055', null);
  bei(c, 0, -14, 1, nick, () => {
    form(c, 'M-86 -4 L-88 -30 Q-86 -38 -70 -40 L-46 -44 L-26 -66 Q-22 -70 -14 -70 L22 -70 Q30 -70 35 -64 L52 -43 L78 -36 Q90 -32 90 -20 L90 -4Z', '#eef1f5'); form(c, 'M-87 -24 L90 -20 L90 -8 L-86 -8Z', '#1769d2', null); form(c, 'M-86 -4 L-88 -30 Q-86 -38 -70 -40 L-46 -44 L-26 -66 Q-22 -70 -14 -70 L22 -70 Q30 -70 35 -64 L52 -43 L78 -36 Q90 -32 90 -20 L90 -4Z', null);
    form(c, 'M-36 -45 L-20 -63 L0 -63 L0 -45Z', '#9fd0ee', K, 3); form(c, 'M7 -63 L22 -63 Q27 -63 30 -59 L41 -45 L7 -45Z', '#9fd0ee', K, 3); zug(c, [[3.5, -42], [3.5, -6]], K, 2.5); zug(c, [[-14, -34], [-7, -34]], K, 3);
    c.font = '700 13px "Barlow Condensed",Barlow,sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('POLIZEI', -20, -15.500);
    form(c, 'M80 -31 L90 -26 L90 -20 L82 -22Z', '#fff3b0', K, 2.5); form(c, 'M-88 -32 L-80 -31 L-81 -24 L-88 -25Z', '#e23b3b', K, 2.5);
    form(c, 'M-14 -71 L-12 -80 L18 -80 L20 -71Z', '#4a4f5c'); form(c, 'M-12 -72 L-10 -81 L2 -81 L2 -72Z', blau ? '#7fd0ff' : '#1250b8', K, 2.5); form(c, 'M4 -72 L4 -81 L16 -81 L18 -72Z', blau ? '#1250b8' : '#7fd0ff', K, 2.5);
  });
  for (const x of [-52, 54]) bei(c, x, -15, 1, dreh, () => { oval(c, 0, 0, 16, 16, '#26262e'); oval(c, 0, 0, 8.5, 8.5, '#cfd5de', null); for (let i = 0; i < 5; i++) zug(c, [[0, 0], [cos(i * TAU / 5) * 8, sin(i * TAU / 5) * 8]], '#5b6270', 2.6); });
}
function rakete(c, t, an) { // steht senkrecht, Ursprung am Düsenende
  if (an) { const f = 1 + .22 * sin(t * 61) + .14 * sin(t * 97); form(c, new Path2D(`M-13 -2 Q-22 ${34 * f} 0 ${74 * f} Q22 ${34 * f} 13 -2Z`), '#ff8a1f', null); form(c, new Path2D(`M-8 -2 Q-12 ${22 * f} 0 ${46 * f} Q12 ${22 * f} 8 -2Z`), '#ffe672', null); }
  form(c, 'M-20 -46 Q-44 -28 -42 2 L-18 -14Z', '#d8323f'); form(c, 'M20 -46 Q44 -28 42 2 L18 -14Z', '#d8323f'); form(c, 'M-12 -8 L-15 3 L15 3 L12 -8Z', '#555c6b');
  form(c, 'M-20 -8 Q-34 -74 0 -140 Q34 -74 20 -8Z', '#f3f5f8'); form(c, 'M-18.500 -96 Q-12 -118 0 -140 Q12 -118 18.500 -96 Q0 -88 -18.500 -96Z', '#d8323f'); form(c, 'M9 -9 Q22 -66 6 -120 Q34 -74 20 -8Z', '#00000014', null);
  oval(c, 0, -66, 12, 12, '#7cc6f2'); oval(c, -4, -70, 4, 3, '#ffffffcc', null); form(c, 'M-3.500 -34 L3.500 -34 L4 4 L-4 4Z', '#d8323f');
}
function ufo(c, t) {
  c.save(); c.beginPath(); c.ellipse(0, -14, 34, 36, 0, PI, TAU); c.closePath(); c.fillStyle = '#a9ecffcc'; c.fill(); c.strokeStyle = K; c.lineWidth = 3.5; c.stroke(); c.restore();
  oval(c, 0, -26, 12, 14, '#7ed957'); oval(c, -5, -28, 4, 6, K, null, 0, .3); oval(c, 5, -28, 4, 6, K, null, 0, -.3); oval(c, -14, -38, 8, 4, '#ffffffaa', null, 0, -.6);
  oval(c, 0, 0, 84, 21, '#a7afc0'); oval(c, 0, -5, 70, 13, '#ccd3e0', null); oval(c, 0, 12, 30, 8, '#6a7388');
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 23, y = 4 + 7 * cos(x / 60), an = floor(t * 9) % 7 === i || floor(t * 9 + 3.5) % 7 === i; oval(c, x, y, 5, 4.5, an ? '#fff27a' : ['#ff5a6a', '#50d8a0', '#5aa8ff'][i % 3], K, 2); if (an) schein(c, x, y, 18, '#fff27a', .7); }
}
function kuh(c, t, zappel) { // Blick nach rechts, Ursprung am Boden
  const b = (x, i) => { const q = zappel ? sin(t * 17 + i * 1.8) * .7 : 0; bei(c, x, -24, 1, q, () => { glied(c, [[0, 0], [0, 20]], '#fff', 9, 6); zug(c, [[0, 19], [0, 22]], '#4a4148', 10); }); }; b(-26, 0); b(20, 1);
  glied(c, [[-40, -46], [-52, -34 + sin(t * 8) * 6], [-50, -20 + sin(t * 8 + 1) * 8]], '#fff', 3, 5); oval(c, -4, -24, 9, 7, '#f5a9b4');
  form(c, 'M-42 -50 Q-42 -62 -28 -62 L24 -62 Q38 -62 38 -46 Q38 -22 22 -22 L-26 -22 Q-42 -22 -42 -50Z', '#fff'); c.save(); c.clip(P('M-42 -50 Q-42 -62 -28 -62 L24 -62 Q38 -62 38 -46 Q38 -22 22 -22 L-26 -22 Q-42 -22 -42 -50Z')); oval(c, -26, -52, 15, 12, K, null); oval(c, 8, -34, 15, 10, K, null); oval(c, 26, -62, 11, 9, K, null); c.restore(); b(-32, 2); b(28, 3);
  bei(c, 42, -62, 1, zappel ? sin(t * 11) * .22 : .12, () => { form(c, 'M-6 -18 L-10 -28 L0 -20Z', '#e8d9b0', K, 3); form(c, 'M14 -18 L20 -28 L10 -20Z', '#e8d9b0', K, 3); oval(c, -14, -10, 8, 5, '#fff', K, 3, .5); form(c, 'M-10 -14 Q4 -26 18 -14 L22 8 Q20 18 8 18 Q-6 16 -10 -14Z', '#fff'); oval(c, 13, 9, 12, 9, '#f5a9b4', K, 3); oval(c, 9, 9, 2, 2.5, K, null); oval(c, 17, 9, 2, 2.5, K, null); const g = zappel ? 5 : 3; oval(c, 0, -6, g, g, '#fff', K, 2); oval(c, 0, -6, 2, 2, K, null); oval(c, 13, -6, g, g, '#fff', K, 2); oval(c, 13, -6, 2, 2, K, null); });
}
function geist(c, p, buh) {
  const s = new Path2D(); s.moveTo(-34, 30); s.lineTo(-34, -10); s.bezierCurveTo(-34, -58, 34, -58, 34, -10); s.lineTo(34, 30); for (let i = 0; i <= 24; i++) { const x = 34 - i * 68 / 24; s.lineTo(x, 32 + sin(x * .27 + p * 5) * 7); } s.closePath();
  const arm = sin(p * 3) * .25 + buh * .8; for (const k of [-1, 1]) bei(c, k * 30, -2, 1, -k * (.5 + arm), () => oval(c, k * 12, 2, 15, 8, '#f6f7ff')); form(c, s, '#f6f7ff');
  for (const k of [-1, 1]) { oval(c, k * 12, -20, 6 + buh * 2, 8 + buh * 3, K, null); oval(c, k * 12 + 2, -24, 2, 2.6, '#fff', null); oval(c, k * 22, -7, 5, 3, '#ffb3c4', null); } oval(c, 0, 0, 6 + buh * 6, 4 + buh * 12, '#7a2140', K, 3);
}
function donut(c, i) {
  oval(c, 0, 0, 40, 40, '#d99a52'); oval(c, 0, -1, 34, 34, ['#ff8fc0', '#7a4526', '#f8f0e4', '#8fd6f2'][i % 4], null); c.beginPath(); for (let k = 0; k <= 36; k++) { const a = k / 36 * TAU, r = 33 + sin(k * 2.1) * 2.4; c.lineTo(cos(a) * r, sin(a) * r); } c.fillStyle = ['#ff8fc0', '#7a4526', '#f8f0e4', '#8fd6f2'][i % 4]; c.fill();
  for (let k = 0; k < 15; k++) { const a = k / 15 * TAU + w(k) * .3, r = 19 + w(k + 30) * 10; bei(c, cos(a) * r, sin(a) * r, 1, w(k + 9) * 6, () => zug(c, [[-3, 0], [3, 0]], ['#ffe14d', '#ffffff', '#4dc3ff', '#ff4d6d', '#7be07b'][k % 5], 3)); }
  c.save(); c.globalCompositeOperation = 'destination-out'; oval(c, 0, 0, 11.5, 11.5, '#000', null); c.restore(); oval(c, 0, 0, 12, 12, null, '#8d5a24', 4);
}
const korn = (c, i) => { for (const [x, y, r] of [[-8, 3, 10], [8, 4, 10], [0, -8, 11], [1, 9, 8]]) oval(c, x, y, r, r, null, '#b98a3a', 4); for (const [x, y, r] of [[-8, 3, 10], [8, 4, 10], [0, -8, 11], [1, 9, 8]]) oval(c, x, y, r, r, i % 4 ? '#fff6dc' : '#ffe9a8', null); oval(c, 1, 2, 4, 3, '#e8b54a', null); };

export const SZENEN = {
  hoppla: { d: 3.6, z(c, t, u) { // Affe: hört nichts, sagt nichts, sieht nichts – und linst doch
    const s = u.M / 150 * feder(g01(0, .7, t)) * (1 - g01(3.3, 3.6, t) ** 2); if (s <= 0) return;
    bei(c, u.B / 2, u.H / 2, s, sin(t * 3) * .05, () => {
      for (const k of [-1, 1]) { oval(c, k * 47, -6, 16, 17, '#8a5a35'); oval(c, k * 47, -6, 9, 10, '#f1c79a', null); } oval(c, 0, -6, 47, 46, '#8a5a35'); form(c, 'M0 -34 C-14 -46 -38 -34 -34 -10 C-44 8 -34 36 0 36 C34 36 44 8 34 -10 C38 -34 14 -46 0 -34Z', '#f1c79a', null); form(c, 'M-6 -52 Q-14 -66 -2 -64 Q-2 -72 8 -66 Q18 -62 6 -51Z', '#8a5a35', K, 3);
      const linse = g01(2.55, 2.7, t) - g01(3.05, 3.15, t); for (const k of [-1, 1]) { oval(c, k * 14, -12, 6, 7, K, null); oval(c, k * 14 + 2, -15, 2, 2.4, '#fff', null); } oval(c, -4, 6, 2, 1.6, K, null); oval(c, 4, 6, 2, 1.6, K, null); c.beginPath(); c.arc(0, 12, 13, .3, PI - .3); c.strokeStyle = K; c.lineWidth = 3; c.stroke();
      const O = [48, -6], X = [9, 19], A = [15, -12], a = weich(g01(.95, 1.15, t)), b = weich(g01(1.75, 1.95, t)); for (const k of [-1, 1]) { let x = mix(mix(O[0], X[0], a), A[0], b), y = mix(mix(O[1], X[1], a), A[1], b); if (k > 0) { x += linse * 14; y += linse * 16; } glied(c, [[k * 62, 66], [k * 60, 34], [k * x, y]], '#8a5a35', 13, 7); bei(c, k * x, y, 1, 0, () => { oval(c, 0, 0, 14, 12, '#a9714a'); for (const f of [-6, 0, 6]) zug(c, [[f, -10], [f, -3]], K, 2.5); }); }
    });
  } },
  donuts: { d: 4, z(c, t, u) { // fallen, prallen unten auf und hüpfen weiter
    for (let i = 0; i < 20; i++) {
      const s = u.M / 300 * (.75 + w(i) * .7), r = 40 * s, ab = i * .085 + w(i + 5) * .15, G = u.H * 2.4, y0 = -r * 2, tief = u.H - r, T = Math.sqrt(2 * (tief - y0) / G); let q = t - ab, y = tief, q2 = 0; if (q < 0) continue;
      if (q < T) y = y0 + G * q * q / 2; else { let v = G * T * .52, z = q - T, n = 0; while (z > 2 * v / G && n++ < 6) { z -= 2 * v / G; v *= .52; } if (n < 6) y = tief - v * z + G * z * z / 2; q2 = z < .07 ? 1 - z / .07 : 0; }
      const x = u.B * w(i + 40) + (w(i + 60) - .5) * u.B * .35 * q; c.save(); c.globalAlpha = 1 - g01(3.5, 4, t); bei(c, x, y + r * q2 * .2, [s * (1 + q2 * .22), s * (1 - q2 * .22)], 0, () => { c.rotate((w(i + 80) - .5) * 7 * q); u.bild('donut' + i % 4, 88, 1, b => donut(b, i % 4)); }); c.restore();
    }
  } },
  kaffee: { d: 4, z(c, t, u) { // wird eingeschenkt und dampft
    const s = u.M / 190, rein = aus(g01(0, .4, t)), voll = weich(g01(.6, 1.7, t)), y0 = u.H / 2 + 30 * s, weg_ = g01(3.65, 4, t); c.globalAlpha = 1 - weg_;
    bei(c, u.B / 2, y0 + (1 - rein) * u.H * .6, s, 0, () => {
      oval(c, 0, 58, 84, 13, '#e8edf2'); oval(c, 0, 55, 58, 7, '#c3ccd6', null); c.beginPath(); c.arc(56, 8, 22, -1.5, 1.7); c.lineCap = 'round'; c.strokeStyle = K; c.lineWidth = 17; c.stroke(); c.strokeStyle = '#f7f9fb'; c.lineWidth = 10; c.stroke();
      form(c, 'M-60 -30 Q-58 34 -30 54 L30 54 Q58 34 60 -30Z', '#f7f9fb'); form(c, 'M34 -20 Q32 30 16 50 L30 50 Q54 32 56 -20Z', '#0000000f', null); bei(c, -2, 14, .42, 0, () => form(c, HERZ, '#2f7d57', null)); oval(c, 0, -30, 60, 14, '#dfe5ec'); c.save(); c.beginPath(); c.ellipse(0, -30, 58, 12, 0, 0, TAU); c.clip(); oval(c, 0, -14 - 14 * voll, 54, 12, '#5a3119', null); if (voll > .5) oval(c, sin(t * 2) * 3, -28, 30 * voll, 5, '#a9703f', null); c.restore();
    });
    if (t > .5 && t < 1.8) { const ob = -20 + g01(1.55, 1.8, t) * (y0 - 20 * s), un = -20 + g01(.5, .65, t) * (y0 - 8 * s), b = 6 * s; c.beginPath(); c.moveTo(u.B / 2 - b, ob); for (let i = 0; i <= 12; i++) c.lineTo(u.B / 2 - b * (1 - i / 30) + sin(i * 1.3 - t * 26) * s, mix(ob, un, i / 12)); for (let i = 12; i >= 0; i--) c.lineTo(u.B / 2 + b * (1 - i / 30) + sin(i * 1.3 - t * 26 + 1) * s, mix(ob, un, i / 12)); c.fillStyle = '#6b3b1e'; c.fill(); for (let i = 0; i < 6; i++) { const q = (t * 3 + i / 6) % 1; if (t > .7) oval(c, u.B / 2 + (w(i) - .5) * 60 * s * q, y0 - 34 * s - sin(q * PI) * 18 * s, 3 * s, 3 * s, '#6b3b1e', null); } }
    if (t > 1.5) for (let k = -1; k < 2; k++) { c.beginPath(); for (let i = 0; i <= 22; i++) { const q = i / 22; c.lineTo(u.B / 2 + k * 24 * s + sin(q * 8 - t * 4 + k * 2) * 11 * s * q, y0 - 44 * s - q * 92 * s * aus(g01(1.5, 2.4, t))); } const v = c.createLinearGradient(0, y0 - 44 * s, 0, y0 - 136 * s); v.addColorStop(0, '#ffffffe0'); v.addColorStop(1, '#ffffff00'); c.lineCap = 'round'; c.strokeStyle = v; c.lineWidth = 11 * s; c.stroke(); }
    c.globalAlpha = 1;
  } },
  popcorn: { d: 4.2, z(c, t, u) { // die Tüte platzt fast, alles fliegt heraus
    const s = u.M / 210, an = aus(g01(0, .35, t)), y0 = u.H * .78 + (1 - an) * u.H * .5 + g01(3.8, 4.2, t) ** 2 * u.H * .5, x0 = u.B / 2, zitter = t > .5 && t < 3.2 ? sin(t * 70) * 2.2 : 0, koerner = vorn => { for (let i = 0; i < 46; i++) { const q = t - .55 - i * .055; if ((i % 2 === 0) !== vorn || q < 0) continue; const vx = (w(i) - .5) * u.B * .95, vy = -u.H * (.75 + w(i + 20) * .5), y = y0 - 62 * s + vy * q + u.H * 1.15 * q * q; if (y > u.H + 60) continue; bei(c, x0 + vx * q, y, s * min(1, .35 + q * 6) * (.8 + w(i + 7) * .6), q * (w(i + 3) - .5) * 14, () => u.bild('korn' + (i % 4 ? 1 : 0), 26, 1, b => korn(b, i % 4))); } };
    koerner(false);
    bei(c, x0 + zitter * s, y0, s * (1 + abs(zitter) * .006), zitter * .008, () => {
      for (let i = 0; i < 9; i++) bei(c, -36 + i * 9, -62 - (i % 2) * 10 + sin(t * 30 + i) * (t > .5 && t < 3.2 ? 3 : 0), 1, i, () => korn(c, i));
      const T = 'M-50 -58 L-36 66 L36 66 L50 -58 L38 -50 L25 -59 L12 -50 L0 -59 L-12 -50 L-25 -59 L-38 -50Z'; form(c, T, '#fff'); c.save(); c.clip(P(T)); for (let i = -2; i < 3; i++) form(c, `M${i * 21 - 5.5} -64 L${i * 21 + 5.5} -64 L${i * 15 + 4} 70 L${i * 15 - 4} 70Z`, '#e0313f', null); c.restore(); form(c, T, null); oval(c, 0, 8, 33, 14, '#ffd84a'); c.font = '700 11px "Barlow Condensed",Barlow,sans-serif'; c.fillStyle = K; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('POPCORN', 0, 9);
    });
    koerner(true);
  } },
  schnecke: { d: 6.6, z(c, t, u) { // kriecht von links nach rechts, wartet, blinzelt und kriecht weiter
    const s = u.M / 260, a = -80 * s, b = u.B * .46, e = u.B + 90 * s, halt = t > 2.6 && t < 4.4, l = t < 2.6 ? t / 2.6 : 1, r = g01(4.4, 6.6, t), p = (min(t, 2.6) + max(0, t - 4.4)) * 7.5, ruck = x => x - sin(x * TAU * 4) / (TAU * 4) * .75, x = r ? mix(b, e, ruck(r)) : mix(a, b, ruck(l)), y = u.H * .62;
    const v = c.createLinearGradient(x - u.B * .8, 0, x, 0); v.addColorStop(0, '#cfeedd00'); v.addColorStop(1, '#cfeeddcc'); c.strokeStyle = v; c.lineWidth = 7 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - u.B * .8, y - 2 * s); c.lineTo(x - 60 * s, y - 2 * s); c.stroke();
    bei(c, x, y, s, 0, () => schnecke(c, p, halt, halt && ((t > 3 && t < 3.12) || (t > 3.9 && t < 4.02))));
    const o = feder(g01(2.75, 3.3, t)) * (1 - g01(4.25, 4.4, t)); if (o > 0) bei(c, x + 20 * s, y - 128 * s, s * o, 0, () => { form(c, 'M-62 -24 Q-62 -34 -52 -34 L52 -34 Q62 -34 62 -24 L62 6 Q62 16 52 16 L30 16 L30 34 L12 16 L-52 16 Q-62 16 -62 6Z', '#fff'); c.font = '700 21px "Barlow Condensed",Barlow,sans-serif'; c.fillStyle = K; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Zieh endlich!', 0, -8); });
  } },
  clown: { d: 4, z(c, t, u) { // springt aus der Kiste und schwingt auf der Feder
    const s = u.M / 230, x = u.B / 2, y = u.H * .74 + (1 - aus(g01(0, .3, t))) * u.H * .4 + g01(3.6, 4, t) ** 2 * u.H * .5, f = t < .9 ? 0 : t < 1.9 ? 1 - exp(-5 * (t - .9)) * cos((t - .9) * 17) : 1, neig = t > .9 ? sin((t - .9) * 7) * .3 * exp(-(t - .9) * .75) : 0, h = 105 * f, w_ = t > .3 && t < .9 ? sin(t * 60) * .035 : 0; if (t > .9) u.stoss(.9, 6);
    bei(c, x, y, s, w_, () => {
      form(c, 'M-46 -6 L46 -6 L46 4 L-46 4Z', '#4b1d6b'); bei(c, -46, -8, 1, t > .9 ? -2 - .25 * exp(-(t - .9) * 3) * sin(t * 20) : 0, () => form(c, 'M0 -6 L94 -6 L94 4 L0 4Z', '#ffce3a'));
      if (f > .02) { const kx = sin(neig) * h * 1.1, ky = -8 - cos(neig) * h, pk = []; for (let i = 0; i <= 14; i++) { const q = i / 14; pk.push([kx * q * q + (i % 2 ? 13 : -13), mix(0, ky + 34, q)]); } glied(c, pk, '#c9d0dc', 4, 5);
        bei(c, kx, ky - 14, 1, neig, () => { for (const k of [-1, 1]) for (const [a, b, r] of [[34, -14, 15], [42, 4, 15], [34, 20, 13]]) oval(c, k * a, b, r, r, '#ff7a1f'); form(c, 'M-24 38 L-44 30 L-40 52 L0 44 L40 52 L44 30 L24 38Z', '#36a3e0'); oval(c, 0, 0, 37, 38, '#fff4ea'); form(c, 'M-20 -34 L0 -80 L20 -34 Q0 -42 -20 -34Z', '#7a35c9'); oval(c, 0, -80, 7, 7, '#ffce3a'); oval(c, -5, -52, 4, 4, '#ffce3a', null); for (const k of [-1, 1]) { form(c, `M${k * 14} -26 L${k * 14 + 6} -11 L${k * 14} 3 L${k * 14 - 6} -11Z`, '#58c4f0', null); oval(c, k * 14, -11, 4.6, 6, K, null); oval(c, k * 14 + 1.6, -13, 1.6, 2, '#fff', null); } form(c, 'M-25 8 Q0 22 25 8 Q22 32 0 32 Q-22 32 -25 8Z', '#e0313f'); form(c, 'M-15 15 Q0 22 15 15 Q12 25 0 25 Q-12 25 -15 15Z', '#7a1322', null); const n = 1 - .4 * (t > 2.2 && t < 2.4 ? sin((t - 2.2) / .2 * PI) : 0); oval(c, 0, 2, 10.5 / n, 10.5 * n, '#ff2f3f'); oval(c, -3, -2, 3, 2.4, '#ffffffbb', null); }); }
      form(c, 'M-46 -2 L46 -2 L46 72 L-46 72Z', '#e0313f'); form(c, 'M-46 -2 L-15 -2 L-15 72 L-46 72Z M15 -2 L46 -2 L46 72 L15 72Z', '#2f6fd6', null); form(c, 'M-46 -2 L46 -2 L46 72 L-46 72Z', null); stern(c, 0, 35, 22, '#ffce3a');
    });
    const q = t - .9; if (q > 0 && q < 2.4) for (let i = 0; i < 44; i++) { const a = -PI / 2 + (w(i) - .5) * 2.2, v = u.H * (.5 + w(i + 50) * .6), kx = x + cos(a) * v * (1 - exp(-2.2 * q)) / 2.2, ky = y + sin(a) * v * (1 - exp(-2.2 * q)) / 2.2 * 1.5 + 150 * q * q; bei(c, kx, ky, 1, q * 6 + i, () => { c.globalAlpha = 1 - g01(1.8, 2.4, q); c.fillStyle = ['#ff4f6d', '#ffd23a', '#4dc3ff', '#7be07b', '#c48bff'][i % 5]; c.fillRect(-5, -4 * abs(sin(q * 9 + i)), 10, 8 * abs(sin(q * 9 + i))); }); }
    const tt = g01(2.25, 2.5, t); if (tt && t < 3.4) wort(c, 'Trööt!', x + 62 * s, y - 188 * s, 27 * s * feder(tt), '#ffd23a', .16);
  } },
  spuk: { d: 4.4, z(c, t, u) { // es wird dunkel, Geister ziehen durch, einer erschreckt dich
    const an = g01(0, .4, t) - g01(4, 4.4, t); nacht(c, u, .62 * an, '#0c0a24');
    for (let i = 0; i < 7; i++) { const r = i % 2 ? 1 : -1, q = (t * (.17 + w(i) * .1) + w(i + 4)) % 1.2 - .1, x = r > 0 ? q * u.B : u.B - q * u.B, y = u.H * (.12 + i * .125) + sin(t * 2.4 + i * 2) * 20; bei(c, x, y, [u.M / 420 * (.8 + w(i + 9) * .5) * r, u.M / 420 * (.8 + w(i + 9) * .5)], sin(t * 2 + i) * .12, () => { c.globalAlpha = an * (.45 + .35 * sin(t * 2 + i * 1.7)); geist(c, t + i, 0); }); }
    const k = g01(1.5, 2.1, t), b = g01(2.1, 2.25, t) - g01(3.3, 3.6, t); if (t > 1.5) { if (t > 2.12) u.stoss(2.12, 7); bei(c, u.B / 2 + sin(t * 2.4) * 8, mix(u.H * .8, u.H * .5, aus(k)) + sin(t * 3) * 8, u.M / 200 * (.25 + .75 * aus(k) + b * .35) * (1 - g01(3.5, 4, t)), b * sin(t * 40) * .02, () => { c.globalAlpha = min(1, k * 1.6) * .96; geist(c, t, b); }); if (b > 0) wort(c, 'Buh!', u.B / 2, u.H * .5 - u.M * .47, u.M * .2 * b, '#c9f3ff', -.08); }
  } },
  herzen: { d: 4, z(c, t, u) { // ein großes Herz schlägt und zerspringt in viele kleine
    const x = u.B / 2, y = u.H / 2, q = (t * 1.5) % 1, puls = 1 + .16 * exp(-((q - .12) ** 2) / .003) + .1 * exp(-((q - .34) ** 2) / .004), pl = 1.95;
    const h = (r, f, l = 0) => { form(c, HERZ, f, '#0d5c37', r < .5 ? 5 : 3); oval(c, -19, -20, 9, 6, '#ffffff99', null, 0, -.7); };
    if (t < pl) { const s = u.M / 130 * feder(g01(0, .6, t)) * (t > .6 ? puls : 1) * (1 + g01(1.75, pl, t) * .35); for (let i = 0; i < 2; i++) { const e = (q + .55 - i * .22) % 1; if (t > .7) bei(c, x, y, s * (1 + e * .7), 0, () => { c.globalAlpha = (1 - e) * .5; form(c, HERZ, null, '#35d07f', 3); }); } bei(c, x, y, s, 0, () => h(1, '#2fbf71')); }
    else for (let i = 0; i < 40; i++) { const e = t - pl, a = w(i) * TAU, v = u.M * (.5 + w(i + 30) * 1.5), k = (1 - exp(-3 * e)) / 3, s = u.M / 700 * (.6 + w(i + 60) * 1.3); bei(c, x + cos(a) * v * k * 1.7 + sin(e * 3 + i) * 14 * e, y + sin(a) * v * k * 1.7 - 90 * e * e * (.6 + w(i + 8)), s * min(1, .3 + e * 5), sin(e * 3 + i) * .3, () => { c.globalAlpha = 1 - g01(1.3, 2, e); h(.4, ['#2fbf71', '#52dd92', '#1f9d5b', '#8ff0b8'][i % 4]); }); }
    if (t > pl) { u.stoss(pl, 5); const e = g01(pl, pl + .35, t); if (e < 1) { c.beginPath(); c.arc(x, y, e * u.M * .7, 0, TAU); c.strokeStyle = `rgba(143,240,184,${1 - e})`; c.lineWidth = 14 * (1 - e); c.stroke(); } }
  } },
  streife: { d: 4.4, z(c, t, u) { // kommt mit Blaulicht, bremst, gibt wieder Gas
    const s = u.M / 250, a = -110 * s, m = u.B / 2, e = u.B + 120 * s, q1 = g01(0, 1.3, t), q2 = g01(2.7, 4.2, t), x = q2 ? mix(m, e, q2 * q2) : mix(a, m, 1 - (1 - q1) ** 2.2), y = u.H * .58, brems = t > .75 && t < 1.3 ? sin((t - .75) / .55 * PI) : 0, blau = floor(t * 9) % 2 === 0, an = g01(0, .3, t) - g01(4, 4.4, t), nick = brems * .045 - (q2 > 0 && q2 < .5 ? sin(q2 * TAU) * .04 : 0) + (t > 1.3 && t < 1.8 ? -.03 * exp(-(t - 1.3) * 6) * cos((t - 1.3) * 18) : 0);
    nacht(c, u, .3 * an); const lx = x + (blau ? -5 : 11) * s, ly = y - 92 * s; schein(c, lx, ly, u.M * 1.1, '#2f8bff', .75 * an); c.save(); c.globalAlpha = .3 * an; for (const k of [0, PI]) { const r = t * 7 + k; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + cos(r - .16) * 1200, ly + sin(r - .16) * 300); c.lineTo(lx + cos(r + .16) * 1200, ly + sin(r + .16) * 300); c.fillStyle = '#7fc0ff'; c.fill(); } c.restore();
    c.save(); const v = c.createLinearGradient(x + 85 * s, 0, x + 250 * s, 0); v.addColorStop(0, '#fff6c0b0'); v.addColorStop(1, '#fff6c000'); c.fillStyle = v; c.beginPath(); c.moveTo(x + 86 * s, y - 40 * s); c.lineTo(x + 250 * s, y - 66 * s); c.lineTo(x + 250 * s, y + 6 * s); c.lineTo(x + 86 * s, y - 32 * s); c.fill(); c.restore();
    for (const [ab, wo] of [[.85, .8], [1, .88], [1.13, .95], [2.75, 1], [2.85, 1.02], [2.95, 1.05]]) { const l = t - ab; if (l > 0 && l < .8) rauch(c, m * wo - 60 * s - l * 34 * s, y - 8 * s - l * 26 * s, (7 + l * 24) * s, .6 * (1 - l / .8)); } if (brems) zug(c, [[x - 130 * s, y], [x - 45 * s, y]], '#1b1b20aa', 5 * s);
    bei(c, x, y, s, 0, () => wagen(c, (x - a) / (16 * s), blau, nick)); if (blau && an > .5) schein(c, lx, ly, 44 * s, '#bfe4ff', .95);
  } },
  alarm: { d: 3.8, z(c, t, u) { // Rundumleuchte mit umlaufendem Licht
    const an = g01(0, .3, t) - g01(3.4, 3.8, t), x = u.B / 2, y = u.H * .52, s = u.M / 190 * feder(g01(0, .5, t)) * (1 - g01(3.6, 3.8, t)), r = t * 6.5, L = hypot(u.B, u.H); nacht(c, u, .5 * an, '#1a0308');
    c.save(); for (const k of [0, PI]) { const v = c.createRadialGradient(x, y - 20 * s, 0, x, y - 20 * s, L * .7); v.addColorStop(0, '#ff5a4ae0'); v.addColorStop(1, '#ff2a1a00'); c.fillStyle = v; c.beginPath(); c.moveTo(x, y - 20 * s); c.arc(x, y - 20 * s, L * .7, r + k - .3, r + k + .3); c.globalAlpha = an * .85; c.fill(); } c.restore();
    schein(c, x, y - 20 * s, u.M * .75, '#ff3a2a', an * (.35 + .35 * abs(cos(r)))); if (s > 0) bei(c, x, y, s, 0, () => { form(c, 'M-52 34 L52 34 L58 58 L-58 58Z', '#4b5161'); form(c, 'M-44 22 L44 22 L50 36 L-50 36Z', '#8b93a5'); const G = 'M-38 22 L-38 -20 Q-38 -58 0 -58 Q38 -58 38 -20 L38 22Z'; form(c, G, '#d81f2c'); c.save(); c.clip(P(G)); const lx = cos(r) * 34; schein(c, lx, -14, 46, '#fff2c8', sin(r) > 0 ? 1 : .55); form(c, `M${(lx * .3 - 9).toFixed(1)} 22 L${(lx * .3 - 9).toFixed(1)} -26 L${(lx * .3 + 9).toFixed(1)} -26 L${(lx * .3 + 9).toFixed(1)} 22Z`, '#ffd9b0aa', null); oval(c, -20, -32, 6, 14, '#ffffff77', null, 0, .4); c.restore(); form(c, G, null); });
    for (let i = 0; i < 3; i++) for (const k of [-1, 1]) { const q = (t * 2 + i / 3) % 1; c.beginPath(); c.arc(x, y - 20 * s, u.M * (.3 + q * .28), k > 0 ? -.5 : PI - .5, k > 0 ? .5 : PI + .5); c.strokeStyle = `rgba(255,225,190,${an * (1 - q) * .9})`; c.lineWidth = 5; c.lineCap = 'round'; c.stroke(); }
  } },
  start: { d: 4.4, z(c, t, u) { // zählt herunter, zündet, hebt ab
    const s = u.M / 230, x = u.B / 2, bod = u.H * .8, zu = 1.5, q = max(0, t - zu - .45), hoch = q * q * u.H * .42, an = t > zu, wackel = an && q < .8 ? sin(t * 75) * 2 : 0, y = bod + (1 - aus(g01(0, .35, t))) * u.H * .5 - hoch;
    if (an) { u.stoss(zu, 6, 22); schein(c, x, y + 20 * s, u.M * .55, '#ffb04a', .7); for (let i = 0; i < 44; i++) { const e = t - zu - i * .05; if (e < 0 || e > 1.7) continue; const h = max(0, zu + i * .05 - zu - .45), ys = bod - h * h * u.H * .42, am = ys > bod - 60 * s; rauch(c, x + (w(i) - .5) * (am ? 420 : 60) * s * (1 - exp(-2 * e)), (am ? bod + 34 * s : ys + 40 * s) + (am ? -14 : 60) * e * s, (10 + e * 28) * s, .85 * (1 - e / 1.7), i % 3 ? '#eceae6' : '#cfcbc6'); } }
    bei(c, x + wackel, y, s, wackel * .004, () => rakete(c, t, an)); for (let i = 0; i < 3; i++) { const e = t - .3 - i * .4; if (e > 0 && e < .4) { c.globalAlpha = 1 - g01(.28, .4, e); wort(c, String(3 - i), x, u.H * .3, u.M * .34 * (1.5 - .5 * aus(g01(0, .16, e))), '#ffd23a'); c.globalAlpha = 1; } }
  } },
  krone: { d: 4, z(c, t, u) { // fällt herab, setzt auf, strahlt und funkelt
    const s = u.M / 150, x = u.B / 2, y = u.H / 2, T = .55, G = 2 * (y + 90 * s) / T / T, an = g01(T, T + .5, t) - g01(3.5, 4, t), bod = y + 34 * s; let h = 0, q = 0; if (t < T) h = (y + 90 * s) - G * t * t / 2; else { let v = G * T * .28, z = t - T; for (let n = 0; n < 3 && z > 2 * v / G; n++) { z -= 2 * v / G; v *= .4; q = n + 1; } h = q < 3 ? max(0, v * z - G * z * z / 2) : 0; } if (t > T) u.stoss(T, 8);
    c.save(); c.translate(x, y); c.rotate(t * .35); for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); const v = c.createLinearGradient(0, 0, u.M * .95, 0); v.addColorStop(0, `rgba(255,214,90,${.75 * an})`); v.addColorStop(1, 'rgba(255,214,90,0)'); c.fillStyle = v; c.beginPath(); c.moveTo(0, 0); c.lineTo(u.M * .95, -u.M * .1); c.lineTo(u.M * .95, u.M * .1); c.fill(); } c.restore();
    c.globalAlpha = 1 - g01(3.6, 4, t); const kipp = t < T ? (T - t) * -1.1 : sin((t - T) * 14) * .12 * exp(-(t - T) * 4), sq = t > T && t < T + .16 ? sin((t - T) / .16 * PI) * .16 : 0;
    bei(c, x, bod - h, [s * (1 + sq), s * (1 - sq)], kipp, () => {
      const Kr = 'M-50 0 L-60 -58 L-30 -32 L0 -76 L30 -32 L60 -58 L50 0 Q0 12 -50 0Z'; form(c, 'M-46 -4 L-44 -26 Q0 -16 44 -26 L46 -4 Q0 6 -46 -4Z', '#a8172b'); form(c, Kr, '#ffcb3d'); c.save(); c.clip(P(Kr)); form(c, 'M-60 -58 L-30 -32 L0 -76 L0 14 L-54 14Z', '#ffe28a88', null); const gl = ((t * .8) % 1) * 260 - 130; c.save(); c.translate(gl, 0); c.rotate(.4); c.fillStyle = '#ffffff99'; c.fillRect(-7, -120, 14, 200); c.restore(); c.restore(); form(c, 'M-52 -12 Q0 0 52 -12 L50 2 Q0 14 -50 2Z', '#f0a92a'); for (const [a, b, r, f] of [[-60, -60, 7, '#ff4f6d'], [0, -79, 9, '#4dc3ff'], [60, -60, 7, '#ff4f6d']]) { oval(c, a, b, r, r, f); oval(c, a - 2, b - 2, r * .3, r * .3, '#fff', null); } for (const [a, f] of [[-30, '#38c172'], [0, '#e0313f'], [30, '#38c172']]) oval(c, a, -2.5 + (a ? -2 : 0), 6.5, 5.5, f, K, 2.5);
    }); c.globalAlpha = 1;
    if (t > T) { const e = t - T; if (e < .5) for (const k of [-1, 1]) for (let i = 0; i < 4; i++) rauch(c, x + k * (50 + e * 150 * (1 + i * .3)) * s, bod - e * 20 * i * s, 9 * s, .6 * (1 - e * 2)); for (let i = 0; i < 12; i++) { const f = (t * .9 + w(i)) % 1; stern(c, x + (w(i + 9) - .5) * 190 * s, y - 30 * s + (w(i + 19) - .5) * 150 * s, 13 * s * sin(f * PI), '#fffbe0', an); } }
  } },
  geld: { d: 4.4, z(c, t, u) { // Scheine trudeln, Münzen fallen und drehen sich
    c.globalAlpha = 1 - g01(4, 4.4, t); for (let i = 0; i < 34; i++) { const q = t - w(i) * 1.5; if (q < 0) continue; const s = u.M / 330 * (.75 + w(i + 3) * .6);
      if (i % 3 === 0) { const y = -40 + q * u.H * .28 + q * q * u.H * .34, d = cos(q * 11 + i); bei(c, u.B * w(i + 50), y, [s * max(.12, abs(d)), s], 0, () => { oval(c, 0, 0, 22, 22, '#ffc93a'); oval(c, 0, 0, 15, 15, null, '#c98a14', 3); c.font = '700 22px Barlow,sans-serif'; c.fillStyle = '#9a6508'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('€', 0, 1); }); }
      else { const f = q * 2.6 + i * 2, y = -50 + q * u.H * (.33 + w(i + 7) * .13), x = u.B * w(i + 50) + sin(f) * 42 * s, kl = cos(f * 1.5), F = ['#7fb2de', '#e9a35c', '#7fb2de'][i % 3]; bei(c, x, y, s, cos(f) * .5, () => { c.transform(1, kl * .16, 0, mix(.25, 1, abs(kl)), 0, 0); form(c, 'M-42 -22 Q-20 -27 0 -22 Q20 -17 42 -22 L42 22 Q20 27 0 22 Q-20 17 -42 22Z', kl > 0 ? F : '#dfe9d8'); form(c, 'M-36 -17 Q-18 -21 0 -17 Q18 -12 36 -17 L36 17 Q18 21 0 17 Q-18 12 -36 17Z', null, '#ffffffaa', 2.2); oval(c, 0, 0, 11, 11, '#ffffffcc', null); c.font = '700 17px Barlow,sans-serif'; c.fillStyle = '#24533a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['€', '50', '20'][i % 3], 0, 1); }); } } c.globalAlpha = 1;
  } },
  bombe: { d: 4.2, z(c, t, u) { // rollt herein, die Lunte brennt ab, dann knallt es
    const s = u.M / 190, x0 = u.B / 2, y0 = u.H * .56, X = 2.4;
    if (t < X) { const q = aus(g01(0, .8, t)), x = mix(-70 * s, x0, q), br = g01(.7, X - .1, t), eng = g01(1.5, X, t), zu = 1 + .07 * eng * sin(t * t * 13) + .1 * eng ** 4, d = (q - 1) * (x0 + 70 * s) / (42 * s); oval(c, x, y0 + 43 * s, 40 * s, 6 * s, '#00000055', null);
      const L = [[0, -44], [2, -62], [16, -72], [30, -66], [40, -78]], pk = v => { const f = v * 4, i = min(3, floor(f)), z = f - i; return [mix(L[i][0], L[i + 1][0], z), mix(L[i][1], L[i + 1][1], z)]; }, ende = 1 - br * .93, pt = []; for (let i = 0; i <= 14; i++) pt.push(pk(ende * i / 14)); const [fx, fy] = pk(ende);
      bei(c, x + (eng > .5 ? sin(t * 90) * 2 * eng : 0), y0, s * zu, d, () => { glied(c, pt, '#d9b98a', 4.5, 5); oval(c, 0, 0, 42, 42, '#2b2d38'); if (eng) oval(c, 0, 0, 41, 41, `rgba(255,60,40,${.55 * eng * (.5 + .5 * sin(t * t * 13))})`, null); form(c, 'M-13 -38 L-12 -50 L12 -50 L13 -38Z', '#5a5e6e'); oval(c, -16, -17, 11, 7, '#ffffff66', null, 0, -.7); for (const k of [-1, 1]) { oval(c, k * 13, -2, 7, 8 + eng * 3, '#fff', K, 2.5); oval(c, k * 13 + (fx - 13) * .08, -5, 3, 3.5, K, null); zug(c, [[k * 21, -16 - eng * 3], [k * 7, -13 - eng * 8]], '#fff', 3); } oval(c, 0, 19, 6 + eng * 4, 2 + eng * 7, '#fff', null); if (br > 0) { schein(c, fx, fy, 26, '#ffb52e', 1); for (let i = 0; i < 9; i++) { const f = (t * 5 + w(i)) % 1, a = w(i + floor(t * 5 + w(i)) * 9) * TAU; zug(c, [[fx + cos(a) * f * 10, fy + sin(a) * f * 10], [fx + cos(a) * f * 20, fy + sin(a) * f * 20]], i % 2 ? '#fff6b0' : '#ffb02e', 2.4); } } });
    } else { const e = t - X; u.stoss(X, 16, 14);
      for (let i = 0; i < 26; i++) { const a = w(i) * TAU, v = u.M * (.4 + w(i + 30) * .9), k = (1 - exp(-3.4 * e)) / 3.4 * 2.2; rauch(c, x0 + cos(a) * v * k, y0 + sin(a) * v * k - e * e * 50, u.M * (.05 + e * .075), .9 * (1 - e / 1.75), i % 2 ? '#4b4852' : '#6f6a72'); }
      c.save(); c.globalCompositeOperation = 'lighter'; const f = g01(0, .75, e); for (let i = 0; i < 20; i++) { const a = w(i + 5) * TAU, v = u.M * .62 * aus(g01(0, .4, e)) * w(i + 70); schein(c, x0 + cos(a) * v, y0 + sin(a) * v, u.M * .32 * aus(g01(0, .22, e)) * (1 - f * .5), ['#ffd257', '#ff8a1f', '#ff4a1a'][i % 3], .55 * (1 - f)); } c.restore();
      for (let i = 0; i < 34; i++) { const a = w(i + 11) * TAU, v = u.M * (1 + w(i + 44) * 1.9), po = z => { const k = (1 - exp(-2 * z)) / 2; return [x0 + cos(a) * v * k, y0 + sin(a) * v * k + 260 * z * z]; }; c.globalAlpha = 1 - g01(.7, 1.4, e); zug(c, [po(max(0, e - .05)), po(e)], i % 3 ? '#ffc23a' : '#fff3c0', 4 * (1 - e / 2)); c.globalAlpha = 1; }
      if (e < .6) { c.beginPath(); c.arc(x0, y0, aus(e / .6) * u.M * 1.05, 0, TAU); c.strokeStyle = `rgba(255,240,205,${.9 * (1 - e / .6)})`; c.lineWidth = 20 * (1 - e / .6); c.stroke(); } nacht(c, u, .95 * (1 - g01(0, .22, e)), '#fffbe8'); const b = 1 - g01(1, 1.4, e); if (b > 0) { c.globalAlpha = b; wort(c, 'BUMM!', x0, y0, u.M * .3 * feder(g01(.05, .55, e)), '#ffd23a', -.09); c.globalAlpha = 1; } }
  } },
  feuerwerk: { d: 6, z(c, t, u) { // Raketen steigen auf und zerplatzen in Kugeln, Ringe, Goldregen und ein Herz
    nacht(c, u, .82 * (g01(0, .35, t) - g01(5.4, 6, t)), '#050818'); c.save(); c.globalCompositeOperation = 'lighter';
    [[.1, .3, .3, 'kugel', '#ff5a7a', '#ffd0da'], [.55, .72, .22, 'ring', '#5ab8ff', '#e0f3ff'], [1.05, .45, .42, 'gold', '#ffc14a', '#fff0c0'], [1.6, .2, .2, 'kugel', '#7dff9a', '#e8ffe8'], [1.95, .8, .4, 'kugel', '#c98bff', '#f2e4ff'], [2.35, .5, .27, 'herz', '#ff4f8b', '#ffd9e6'], [2.9, .25, .4, 'ring', '#ffe45e', '#ffffff'], [3.05, .75, .2, 'gold', '#ffb347', '#fff3cf'], [3.25, .5, .16, 'kugel', '#5af0ff', '#ffffff']].forEach(([ab, fx, fy, art, f1, f2], n) => {
      const x = u.B * fx, y = u.H * fy, st = .75, q = (t - ab) / st, x1 = x + (w(n) - .5) * 90; if (q < 0) return;
      if (q < 1) { const po = z => [mix(x1, x, aus(z)) + sin(z * 30) * 1.5, mix(u.H + 10, y, aus(z))]; for (let i = 0; i < 9; i++) { const a = max(0, q - i * .022), b = max(0, q - (i + 1) * .022); zug(c, [po(a), po(b)], `rgba(255,${210 - i * 14},${130 - i * 12},${1 - i / 9})`, 4.5 - i * .4); } const [hx, hy] = po(q); schein(c, hx, hy, 16, '#ffe9b0', 1); return; }
      const e = t - ab - st, L = art === 'gold' ? 2.1 : 1.6; if (e > L) return; if (e < .3) schein(c, x, y, u.M * .8, f1, 1 - e / .3); schein(c, x, y, u.M * .6, f1, .32 * (1 - e / L)); const N = art === 'gold' ? 90 : art === 'ring' ? 64 : art === 'herz' ? 64 : 120, R = u.M * (art === 'gold' ? .54 : .5), k = art === 'gold' ? 2.2 : 3.2, g = u.M * (art === 'gold' ? .16 : .1);
      for (let i = 0; i < N; i++) { let vx, vy; if (art === 'herz') { const a = i / N * TAU; vx = 16 * sin(a) ** 3 / 17; vy = -(13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 17; } else if (art === 'ring') { const a = i / N * TAU; vx = cos(a); vy = sin(a) * (n % 4 ? .45 : 1); [vx, vy] = [vx * .92 - vy * .38, vx * .38 + vy * .92]; } else { const a = i * 2.39996, z = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - z * z) * (.85 + w(i) * .3); vx = cos(a) * r; vy = sin(a) * r; }
        const po = z => { const m = 1 - exp(-k * z); return [x + vx * R * m, y + vy * R * m + g * z * z]; }, a = (1 - e / L) ** .8 * (e > L * .55 ? .55 + .45 * sin(e * 50 + i * 2) : 1); c.globalAlpha = max(0, a); const [p, r] = [po(e), po(max(0, e - (art === 'gold' ? .34 : .17)))]; zug(c, [r, p], i % 4 ? f1 : f2, art === 'gold' ? 2.6 : 3.8); c.fillStyle = f2; c.beginPath(); c.arc(p[0], p[1], 2.8, 0, TAU); c.fill(); } c.globalAlpha = 1;
    }); c.restore();
  } },
  dino: { d: 5.4, z(c, t, u) { // stampft herein, brüllt dich an, stampft weiter
    const s = u.M / 250, S = 120 * s, a = -130 * s, m = u.B / 2 - 12 * s, t1 = 1.9, t2 = 3.35, n = Math.round((m - a) / S * 2) / 2, start_ = m - n * S, v = n * S / t1, x = t < t1 ? start_ + v * t : t < t2 ? m : m + v * 1.05 * (t - t2), p = (x - m) / S + .25 + 8, y = u.H * .64, bru = t < t2 ? g01(t1 + .15, t1 + .4, t) - g01(t2 - .25, t2 - .02, t) : 0;
    const tritte = []; for (let i = 0; i < 24; i++) { const xx = m + (i / 2 - .25 - 5) * S, tt = xx <= m ? (xx - start_) / v : t2 + (xx - m) / v / 1.05; if (tt > 0 && xx < u.B + 60 * s) tritte.push([tt, xx + 30 * s]); }
    for (const [tt, xx] of tritte) { const e = t - tt; if (e < 0) continue; u.stoss(tt, 8, 4); if (e < .6) for (const k of [-1, 1]) rauch(c, xx + k * (12 + e * 50) * s, y - (2 + e * 12) * s, (6 + e * 13) * s, .7 * (1 - e / .6), '#d8c7a4'); }
    oval(c, x + 4 * s, y + 2 * s, 74 * s, 7 * s, '#00000044', null); if (bru > .5) u.stoss(t1 + .3, 11, 14);
    bei(c, x + (bru > .8 ? sin(t * 80) * 1.6 : 0), y, s, 0, () => dino(c, p, max(bru, .12 + .1 * sin(t * 6)), bru));
    if (bru > 0) { const hx = x + 118 * s, hy = y - 158 * s; for (let i = 0; i < 4; i++) { const q = (t * 2.4 + i / 4) % 1; c.beginPath(); c.arc(hx - 40 * s, hy + 14 * s, (46 + q * 80) * s, -.85, .35); c.strokeStyle = `rgba(255,255,255,${bru * (1 - q)})`; c.lineWidth = 5 * s; c.lineCap = 'round'; c.stroke(); } wort(c, 'ROAAAR!', u.B / 2 + sin(t * 60) * 2, y - 232 * s, 50 * s * bru, '#ff6a3a', -.06); }
  } },
  ufo: { d: 5.6, z(c, t, u) { // schwebt ein, holt sich die Kuh und verschwindet
    const s = u.M / 260, x0 = u.B / 2, y0 = u.H * .3, bod = u.H * .76, an = g01(0, .4, t) - g01(5.1, 5.6, t), q = g01(.3, 1.6, t), we = g01(4.5, 5.2, t), x = mix(-110 * s, x0, aus(q)) + sin(t * 2.6) * 7 * s + we ** 3 * u.B * .9, y = mix(u.H * .12, y0, weich(q)) + sin(t * 3.4) * 6 * s - we ** 2 * u.H * .45, neig = (1 - q) * .28 * cos(q * 7) + sin(t * 2) * .03 - (t > 4.2 ? g01(4.2, 4.5, t) * .22 - we * .1 : 0), st = g01(1.75, 2.1, t) - g01(4, 4.25, t), h = g01(2.2, 4.05, t), hoch = weich(h) ** 1.25;
    nacht(c, u, .5 * an, '#0a1030'); for (let i = 0; i < 26; i++) stern(c, w(i) * u.B, w(i + 40) * u.H * .6, 3.5 * (.6 + .4 * sin(t * 4 + i)), '#fff', .8 * an);
    c.save(); c.globalAlpha = an; const v = c.createLinearGradient(0, bod - 26 * s, 0, bod + 40 * s); v.addColorStop(0, '#4c9a4a'); v.addColorStop(1, '#2b6a35'); c.fillStyle = v; c.beginPath(); c.ellipse(x0, bod + 24 * s, 165 * s, 27 * s, 0, 0, TAU); c.fill(); for (let i = 0; i < 16; i++) { const gx = x0 + (i - 7.5) * 18 * s, gy = bod + (6 + (i * 7 % 5) * 5) * s; zug(c, [[gx, gy], [gx + (3 + sin(t * (st > 0 ? 16 : 3) + i) * (st > 0 ? 4 : 1.5)) * s, gy - 11 * s]], '#7ccb62', 2.4 * s); } c.restore();
    if (st > 0) { const b = c.createLinearGradient(0, y, 0, bod + 20 * s); b.addColorStop(0, 'rgba(190,255,200,.85)'); b.addColorStop(1, 'rgba(150,255,190,.22)'); c.save(); c.globalAlpha = st * (.8 + .12 * sin(t * 30)); c.fillStyle = b; c.beginPath(); c.moveTo(x - 24 * s, y + 12 * s); c.lineTo(x + 24 * s, y + 12 * s); c.lineTo(x0 + 86 * s * st, bod + 22 * s); c.ellipse(x0, bod + 22 * s, 86 * s * st, 14 * s, 0, 0, PI); c.fill(); for (let i = 0; i < 5; i++) { const z = 1 - (t * .8 + i / 5) % 1; c.beginPath(); c.ellipse(mix(x, x0, z), mix(y + 12 * s, bod + 20 * s, z), mix(24, 84, z) * s, mix(4, 13, z) * s, 0, 0, TAU); c.strokeStyle = '#eafff0aa'; c.lineWidth = 2.5; c.stroke(); } c.restore(); }
    if (h < 1) { c.save(); c.globalAlpha = an; const ks = s * mix(.85, .16, h ** 2.2); bei(c, mix(x0, x, hoch), mix(bod + 14 * s, y + 24 * s, hoch), ks, h > 0 ? sin(h * 9) * .45 + h * 1.6 : 0, () => kuh(c, t, h > 0)); c.restore(); const m = feder(g01(2.35, 2.8, t)) * (1 - g01(3.3, 3.6, t)); if (m > 0) wort(c, 'Muuuh!', x0 + 78 * s, mix(bod, y, hoch) - 74 * s, 32 * s * m, '#fff', .12); }
    c.save(); c.globalAlpha = 1; bei(c, x, y, s * (1 - we ** 2 * .75), neig, () => ufo(c, t)); c.restore(); if (we >= 1) stern(c, x0 + u.B * .42, y0 - u.H * .2, 40 * s * sin(g01(5.15, 5.6, t) * PI), '#fff');
  } },
};
