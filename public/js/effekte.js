// Animationen: #leben belebt den Hintergrund jeder Welt, #fx zeigt Züge, Schläge und Matt passend zum Figurensatz.
// Ausgeschaltet bleibt ein Standbild stehen, damit nichts im Bild fehlt.
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
let modus = null, grund = 'keiner', satz = 'klassisch';
export const STUFEN = { voll: { name: 'Voll' }, brett: { name: 'Nur am Brett' }, aus: { name: 'Aus' } };
export const stufe = () => modus || (ruhig.matches ? 'aus' : 'voll');

const flaeche = z => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); c.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${z}`; document.body.append(c); return c; };
const LB = flaeche(-1), FX = flaeche(8), L = LB.getContext('2d'), F = FX.getContext('2d');
const zf = (a, b) => a + Math.random() * (b - a), viele = (n, f) => Array.from({ length: n }, (_, i) => f(i)), TAU = Math.PI * 2;
let W = 0, H = 0, k = 1, ox = 0, oy = 0, dpr = 1;

// Leuchtpunkte einmal vorzeichnen: billiger als shadowBlur
const schein = {};
function glut(c, x, y, r, f, a = 1) {
  let g = schein[f]; if (!g) { g = schein[f] = document.createElement('canvas'); g.width = g.height = 64; const q = g.getContext('2d'), v = q.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, f); v.addColorStop(.25, f); v.addColorStop(1, 'transparent'); q.fillStyle = v; q.fillRect(0, 0, 64, 64); }
  c.globalAlpha = Math.max(0, Math.min(1, a)); c.drawImage(g, x - r, y - r, 2 * r, 2 * r); c.globalAlpha = 1;
}
const P = d => new Path2D(d);
const FORM = {
  bluete: P('M0 0Q-9 -7 -5 -15L0 -12L5 -15Q9 -7 0 0Z'), blatt: P('M0 9Q-8 0 0 -11Q8 0 0 9Z'), herz: P('M0 9Q-12 0 -8 -7Q-3 -11 0 -5Q3 -11 8 -7Q12 0 0 9Z'), stern: P('M0 -10L2.4 -2.4L10 0L2.4 2.4L0 10L-2.4 2.4L-10 0L-2.4 -2.4Z'), splitter: P('M-3 -9L4 -5L2 8L-5 5Z'), span: P('M-1.6 -11L2 -8L1.2 11L-2 7Z'),
  besen: P('M-46 8L-20 3L-22 12Q-36 18 -48 15ZM-22 3L44 -6L44 -3L-22 7ZM-6 1Q-10 -18 4 -24Q0 -30 6 -34L12 -44L15 -33Q20 -28 14 -22Q22 -14 20 -7L8 -5L14 6L8 8L0 -1ZM2 -22Q-16 -20 -30 -8Q-16 -8 -6 -2Z'),
  eule: P('M-8 -6Q0 -14 8 -6Q9 6 0 12Q-9 6 -8 -6Z'), schiff: P('M44 0L-14 -10L-26 -30L-32 -5V5L-26 30L-14 10Z'), kreuzer: P('M260 6L-170 -46L-196 -46L-196 -74L-150 -78L-140 -96L-112 -96L-104 -74L-90 -34L-196 -40L-210 30L-150 44Z'),
  drache: P('M70 -6L52 -14L40 -8Q14 -12 -12 -4Q-50 4 -92 -8L-84 2L-96 10Q-50 14 -10 10Q20 12 42 2Z'), luft: P('M-120 0Q-110 -46 0 -48Q104 -46 122 0Q104 40 0 42Q-110 40 -120 0ZM-116 -8L-150 -34V34L-116 8Z'),
};
const setz = (c, x, y, d, g, gy = g) => { c.save(); c.translate(x, y); c.rotate(d); c.scale(g, gy); };
const form = (c, f, x, y, d, g, farbe, a = 1) => { setz(c, x, y, d, g); c.globalAlpha = Math.max(0, a); c.fillStyle = farbe; c.fill(FORM[f]); c.restore(); };
const linie = (c, x1, y1, x2, y2, f, w, a = 1) => { c.globalAlpha = Math.max(0, a); c.strokeStyle = f; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.globalAlpha = 1; };
const sichel = (c, x, y, d, r, t, fs) => { // Schwerthieb: Bogen, der aufreißt und verblasst
  setz(c, x, y, d, 1); const auf = Math.min(1, t * 2.6), weg = Math.max(0, (t - .35) / .65);
  fs.forEach((f, i) => { const q = r * (1 - i * .13), a0 = -1.5 + weg * 2.4, a1 = -1.5 + 3 * auf; if (a1 <= a0) return; c.globalAlpha = 1 - weg; c.fillStyle = f; c.beginPath(); c.arc(0, 0, q, a0, a1); c.arc(-q * .34, 0, q * .93, a1 * .86, a0 * .86, true); c.fill(); });
  c.restore(); c.globalAlpha = 1;
};
// Etwas, das alle `alle` Sekunden für `dauer` Sekunden zu sehen ist: Fortschritt 0..1 und die Nummer des Durchgangs
const takt = (t, alle, dauer, ab = 0) => { const q = t + ab, n = Math.floor(q / alle), p = (q - n * alle) / dauer; return p <= 1 ? [p, n] : null; };
const wuerfel = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };
const pendel = (t, v, p, a) => Math.sin(t * v + p) * a;
const spur = d => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); const l = e.getTotalLength(), q = viele(201, i => e.getPointAtLength(l * i / 200)); return p => q[Math.max(0, Math.min(200, Math.round(p * 200)))]; };

// ---------- Belebte Hintergründe, Koordinaten der Bilder (1600 x 1200) ----------
const treiben = (n, f) => viele(n, () => ({ x: zf(300, 1300), y: zf(-60, 1260), v: zf(26, 64), s: zf(.6, 1.7), p: zf(0, 9), d: zf(-1.4, 1.4), f: f[Math.floor(zf(0, f.length))] }));
const falle = (c, l, t, art, wind = 1) => { for (const q of l) { const y = (q.y + t * q.v) % 1320 - 60, x = (q.x + t * 16 * wind + pendel(t, .9, q.p, 46) + 1600) % 1600; setz(c, x, y, t * q.d + q.p, q.s, q.s * (.45 + .55 * Math.abs(Math.sin(t * 1.3 + q.p)))); c.fillStyle = q.f; c.fill(FORM[art]); c.restore(); } };
const steige = (n, x1, x2, y1, y2, f) => viele(n, () => ({ x: zf(x1, x2), y1, y2, v: zf(.05, .16), r: zf(3, 9), p: zf(0, 9), f: f[Math.floor(zf(0, f.length))] }));
const glimm = (c, l, t, breit = 50) => { for (const q of l) { const p = (t * q.v + q.p) % 1; glut(c, q.x + pendel(t, 1.1, q.p * 7, breit) * p, q.y1 + (q.y2 - q.y1) * p, q.r, q.f, Math.sin(p * Math.PI) * 1.1); } };
const WELT = {
  zauber() {
    const kerzen = viele(17, i => ({ x: 440 + i * 45 + zf(-16, 16), y: zf(330, 1000), g: zf(.7, 1.4), p: zf(0, 9) })), staub = steige(30, 460, 1140, 1100, 260, ['#ffe08a', '#c9a4ff', '#9fe0ff']), blink = viele(26, () => [zf(300, 1300), zf(20, 560), zf(0, 9)]);
    return (c, t) => {
      for (const [x, y, p] of blink) glut(c, x, y, 7, '#ffffff', .2 + .8 * Math.sin(t * 1.7 + p) ** 4);
      let q = takt(t, 6, 1); if (q) { const x = 520 + wuerfel(q[1]) * 420 + q[0] * 330, y = 70 + wuerfel(q[1] + 5) * 160 + q[0] * 130; linie(c, x - 110, y - 43, x, y, '#fff6d8', 4, 1 - q[0]); glut(c, x, y, 13, '#ffffff', 1 - q[0]); }
      q = takt(t, 15, 9, 6); if (q) { form(c, 'besen', 1240 - q[0] * 820 + 0, 250 + pendel(t, 1.2, 0, 26), Math.PI * 0 - .06, 1.15, '#0b0820'); for (let i = 1; i < 7; i++) glut(c, 1240 - q[0] * 820 + 46 + i * 20, 262 + pendel(t - i * .15, 1.2, 0, 26), 11 - i, '#ffd76a', .8 - i * .1); }
      q = takt(t, 13, 10, 1); if (q) { const x = 430 + q[0] * 760, y = 500 - Math.sin(q[0] * 3) * 90, s = Math.sin(t * 7) * 17; c.fillStyle = '#efe6d6'; c.beginPath(); c.moveTo(x, y - 4); c.quadraticCurveTo(x - 26, y - 20 - s, x - 50, y - s * 1.5); c.quadraticCurveTo(x - 24, y - 4, x, y + 6); c.quadraticCurveTo(x + 24, y - 4, x + 50, y - s * 1.5); c.quadraticCurveTo(x + 26, y - 20 - s, x, y - 4); c.fill(); form(c, 'eule', x, y, .1, 1.1, '#fffaf0'); c.fillStyle = '#d8a53a'; c.fillRect(x - 5, y - 5, 3, 3); c.fillRect(x + 2, y - 5, 3, 3); c.fillStyle = '#f5e8c8'; c.fillRect(x - 9, y + 14, 18, 11); c.fillStyle = '#b3182e'; c.fillRect(x - 2, y + 17, 4, 4); }
      q = takt(t, 24, 17, 9); if (q) { const x = 380 + q[0] * 1100, y = 968; for (let i = 0; i < 9; i++) { const a = (t * .5 + i / 9) % 1; glut(c, x - 14 - a * 210, y - 48 - a * 60, 14 + a * 34, '#cfc4e6', .42 * (1 - a)); } c.fillStyle = '#5e1624'; c.fillRect(x - 40, y - 24, 48, 24); c.fillRect(x - 58, y - 40, 24, 40); c.fillRect(x - 6, y - 42, 9, 20); for (let i = 1; i < 5; i++) { c.fillStyle = '#4a1420'; c.fillRect(x - 58 - i * 66, y - 34, 60, 34); c.fillStyle = '#ffd87a'; for (let j = 0; j < 4; j++) c.fillRect(x - 52 - i * 66 + j * 14, y - 27, 9, 11); } glut(c, x + 14, y - 14, 34, '#ffe9a8', .8); }
      for (const a of kerzen) { const y = a.y + pendel(t, .8, a.p, 13), h = .8 + .2 * Math.sin(t * 9 + a.p * 3) * Math.sin(t * 5.3 + a.p); glut(c, a.x, y - 8, 58 * a.g * h, '#ffb347', .5 * h); setz(c, a.x, y, 0, a.g); c.fillStyle = '#f7ecd0'; c.fillRect(-6, 6, 12, 44); c.fillStyle = '#d9c9a0'; c.fillRect(2, 6, 4, 44); c.scale(1, h); c.fillStyle = '#ffdf7e'; c.beginPath(); c.moveTo(pendel(t, 6, a.p, 2), -22); c.quadraticCurveTo(9, -4, 0, 6); c.quadraticCurveTo(-9, -4, pendel(t, 6, a.p, 2), -22); c.fill(); c.restore(); }
      glimm(c, staub, t);
    };
  },
  gefaehrten() {
    const funken = steige(44, 530, 580, 400, 60, ['#ffb04a', '#ff6a1c', '#ffe08a']), flug = viele(22, () => [zf(480, 1120), zf(960, 1170), zf(0, 9)]), weg = spur('M340 922Q480 895 620 930T1150 900T1330 905'), asche = steige(18, 470, 1130, 1200, 300, ['#ffb04a']);
    return (c, t) => {
      glut(c, 556, 375, 150 + pendel(t, 1.7, 0, 24), '#ff7a24', .5 + pendel(t, 2.3, 1, .18)); glimm(c, funken, t, 120);
      let q = takt(t, 7, 1.6, 2); if (q) for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (wuerfel(i + q[1] * 9) - .5) * 1.8, v = 150 + wuerfel(i * 3 + q[1]) * 170; glut(c, 556 + Math.cos(a) * v * q[0], 385 + Math.sin(a) * v * q[0] + 260 * q[0] * q[0], 12 * (1 - q[0] * .6), '#ff8a2e', 1 - q[0]); }
      const w = Math.sin(t * .35) * .75 + 1.9, g = c.createLinearGradient(1035, 410, 1035 + Math.cos(w) * 520, 410 + Math.sin(w) * 520); g.addColorStop(0, '#ff9a3c88'); g.addColorStop(1, '#ff9a3c00'); c.fillStyle = g; c.beginPath(); c.moveTo(1035, 410); c.lineTo(1035 + Math.cos(w - .09) * 620, 410 + Math.sin(w - .09) * 620); c.lineTo(1035 + Math.cos(w + .09) * 620, 410 + Math.sin(w + .09) * 620); c.fill(); glut(c, 1035, 410, 46 + pendel(t, 3, 0, 8), '#ff8a2e', .9);
      q = takt(t, 17, 13, 8); if (q) { const x = 1330 - q[0] * 1060, y = 250 + pendel(t, .7, 0, 46), s = Math.sin(t * 4.4) * 46; setz(c, x, y, Math.PI, 1.15); c.scale(1, -1); c.fillStyle = '#241a20'; c.fill(FORM.drache); c.beginPath(); c.moveTo(16, -4); c.quadraticCurveTo(0, -46 - s * .6, -52, -30 - s); c.lineTo(-40, -14 - s * .5); c.lineTo(-58, -8 - s * .4); c.lineTo(-34, 0); c.moveTo(24, -4); c.quadraticCurveTo(26, -40 - s * .5, -6, -52 - s * .9); c.lineTo(-10, -30 - s * .4); c.lineTo(-22, 0); c.fill(); c.restore(); if (q[0] > .42 && q[0] < .56) for (let i = 0; i < 12; i++) { const a = (t * 1.6 + i / 12) % 1; glut(c, x - 84 - a * 130, y + a * 34 + pendel(t, 9, i, 7), 10 + a * 24, a < .4 ? '#ffe08a' : '#ff7a24', 1 - a); } }
      for (let i = 0; i < 7; i++) { const a = (t * .22 + i / 7) % 1; glut(c, 917 + pendel(a * 5, 1, 0, 20) + a * 30, 838 - a * 170, 13 + a * 26, '#e8e2d6', .4 * (1 - a)); }
      for (let i = 0; i < 9; i++) { const p = ((t * .011 + .32) % 1.2) - i * .021; if (p < 0 || p > 1) continue; const { x, y } = weg(p), g = [1.35, .86, .86, 1.15, 1.1, .86, .92, 1.2, .86][i], h = Math.abs(Math.sin(t * 4 + i)) * 3; setz(c, x, y - h, 0, g); c.fillStyle = '#1b1a14'; c.beginPath(); c.moveTo(-9, 2); c.quadraticCurveTo(-7, -20, -3, -27); if (!i) { c.lineTo(-11, -29); c.lineTo(1, -46); c.lineTo(9, -29); } c.quadraticCurveTo(0, -34, 4, -27); c.quadraticCurveTo(8, -18, 9, 2); c.fill(); c.restore(); if (!i) { linie(c, x + 14, y + 2, x + 14, y - 46, '#1b1a14', 3); glut(c, x + 14, y - 50, 26 + pendel(t, 3, 0, 4), '#f4fbff', .95); } }
      for (const [x, y, p] of flug) glut(c, x + pendel(t, .5, p, 44), y + pendel(t, .8, p * 3, 22), 9, '#e6ff8a', Math.max(0, Math.sin(t * 1.5 + p * 2)));
      glimm(c, asche, t, 90);
    };
  },
  galaxis() {
    const st = viele(90, () => ({ x: zf(0, 1600), y: zf(0, 1000), z: zf(.3, 1.6), p: zf(0, 9) })), kipp = viele(9, i => zf(-30, 30));
    const jaeger = (c, x, y, d, g, hell, t) => { setz(c, x, y, d, g); glut(c, -40, 0, 22 + pendel(t, 30, 0, 4), hell ? '#59c0ff' : '#ff5a4a', .95); linie(c, -34, 0, -96, 0, hell ? '#9fdcff' : '#ff9a8a', 4, .5); c.fillStyle = hell ? '#c9d5e4' : '#3b404d'; c.fill(FORM.schiff); c.fillStyle = hell ? '#2b7fd6' : '#d3223a'; c.fillRect(-14, -3, 30, 6); c.restore(); };
    return (c, t) => {
      for (const s of st) { const x = (s.x - t * 9 * s.z + 16000) % 1600; glut(c, x, s.y, 4.6 * s.z, '#ffffff', .35 + .55 * Math.sin(t * 1.6 + s.p) ** 2); }
      let q = takt(t, 34, 26, 20); if (q) { const x = 160 + q[0] * 1300; setz(c, x, 640, .05, .92); glut(c, -205, -4, 60, '#7ec4ff', .8); c.fillStyle = '#5d6878'; c.fill(FORM.kreuzer); c.fillStyle = '#39414f'; c.beginPath(); c.moveTo(260, 6); c.lineTo(-210, 30); c.lineTo(-150, 44); c.fill(); c.fillStyle = '#ffe9a8'; for (let i = 0; i < 26; i++) c.fillRect(-170 + i * 14, -20 + i * 1 + (i % 3) * 6, 3, 2.4); c.restore(); }
      q = takt(t, 11, 6, 9); if (q) { // Verfolgungsjagd
        const n = q[1] % 2, r = n ? -1 : 1, ort = p => [800 - r * 620 + r * p * 1240, 520 + Math.sin(p * 7 + q[1]) * 130], [x, y] = ort(q[0]), [x2, y2] = ort(q[0] + .02), [a, b] = ort(q[0] - .17), [a2, b2] = ort(q[0] - .15), w = Math.atan2(b2 - b, a2 - a);
        jaeger(c, a, b, w, .9, false, t); if (q[0] < .72) jaeger(c, x, y, Math.atan2(y2 - y, x2 - x), .95, true, t);
        for (let i = 0; i < 4; i++) { const l = (t * 2.3 + i / 4) % 1, u = a + (x - a) * l * 1.2, v = b + (y - b) * l * 1.2 + (i % 2 ? 9 : -9); if (q[0] < .72) linie(c, u, v, u + (x - a) * .11, v + (y - b) * .11, '#ff4b3a', 5); }
        if (q[0] >= .72) { const e = (q[0] - .72) / .22, [ex, ey] = ort(.72); if (e < 1) { glut(c, ex, ey, 40 + e * 90, '#fff1c0', 1 - e); glut(c, ex, ey, 70 + e * 110, '#ff8a2e', .8 - e); for (let i = 0; i < 14; i++) linie(c, ex + Math.cos(i * .45) * e * 90, ey + Math.sin(i * .45) * e * 90, ex + Math.cos(i * .45) * e * 125, ey + Math.sin(i * .45) * e * 125, '#ffd08a', 4, 1 - e); } }
      }
      for (let i = 0; i < 3; i++) jaeger(c, [960, 800, 1130][i] + pendel(t, .4, i, 22), [790, 860, 860][i] + pendel(t, .7, i * 2, 14), -.28 + pendel(t, .5, i, .06), [1.15, .75, .75][i], true, t);
      q = takt(t, 9, .55, 4); if (q) for (let i = 0; i < 22; i++) { const w = i / 22 * TAU + kipp[i % 9], l = 90 + q[0] * 760; linie(c, 800 + Math.cos(w) * l * .5, 430 + Math.sin(w) * l * .5, 800 + Math.cos(w) * l, 430 + Math.sin(w) * l, '#bfe2ff', 2.6, .75 * (1 - q[0])); }
    };
  },
  anime() {
    const l = treiben(58, ['#ffb0cb', '#ffc3d8', '#ff94b8', '#ffffff']), h = viele(12, () => [zf(500, 1100), zf(0, 1), zf(0, 9)]);
    return (c, t) => { falle(c, l, t, 'bluete'); for (const [x, s, p] of h) { const a = (t * .07 + s) % 1; form(c, 'herz', x + pendel(t, .9, p, 30), 1160 - a * 800, pendel(t, 1, p, .3), 1 + s, '#ff7fa8', Math.sin(a * Math.PI) * .85); const b = (t * .6 + p) % 1; form(c, 'stern', x + 60, 200 + s * 700, t, 1.6 * Math.sin(b * Math.PI), '#ffffff', .95); } };
  },
  wald() {
    const wolken = viele(6, i => ({ x: i * 330, y: 110 + (i * 97) % 260, g: .8 + (i % 3) * .35, v: 6 + (i % 3) * 5 })), samen = viele(26, () => ({ x: zf(0, 1600), y: zf(300, 1150), v: zf(18, 44), p: zf(0, 9) })), blaetter = treiben(20, ['#7fb24a', '#a6cc5c', '#5f9440']), licht = viele(18, () => [zf(480, 1120), zf(820, 1150), zf(0, 9)]);
    const geister = [[560, 1040, 1], [640, 1090, 1.25], [975, 1050, 1.1], [1050, 1105, 1.4], [860, 1130, .9], [735, 1010, .7]], halme = viele(90, () => [zf(300, 1300), zf(1040, 1215), zf(18, 42), zf(0, 9), Math.random() > .5 ? '#5d9a3f' : '#8dc25a']);
    return (c, t) => {
      for (const w of wolken) { const x = (w.x + t * w.v) % 2000 - 200; setz(c, x, w.y, 0, w.g); c.fillStyle = '#ffffff'; c.globalAlpha = .93; c.beginPath(); for (const [a, b, r] of [[-90, 0, 42], [-40, -32, 54], [24, -44, 62], [84, -14, 46], [0, 4, 56]]) { c.moveTo(a + r, b); c.arc(a, b, r, 0, TAU); } c.fill(); c.fillStyle = '#cfe2ee'; c.globalAlpha = .5; c.beginPath(); c.ellipse(0, 34, 122, 16, 0, 0, TAU); c.fill(); c.restore(); }
      let q = takt(t, 36, 32, 22); if (q) { const x = 330 + q[0] * 960, y = 330 + pendel(t, .6, 0, 14); setz(c, x, y, pendel(t, .4, 1, .03), .62); c.fillStyle = '#d98a4a'; c.fill(FORM.luft); c.strokeStyle = '#a65f2c'; c.lineWidth = 4; for (const s of [-70, -20, 30, 76]) { c.beginPath(); c.ellipse(s, -3, 9, 43 - Math.abs(s) * .1, 0, 0, TAU); c.stroke(); } c.fillStyle = '#7a4a2a'; c.fillRect(-46, 48, 92, 20); c.fillStyle = '#ffe9a8'; for (let i = 0; i < 5; i++) c.fillRect(-38 + i * 17, 53, 9, 8); linie(c, -154, Math.sin(t * 20) * 26, -154, -Math.sin(t * 20) * 26, '#5b3a22', 5); c.restore(); }
      q = takt(t, 19, 15, 6); if (q) for (let i = 0; i < 7; i++) { const x = 380 + q[0] * 900 - Math.abs(i - 3) * 34, y = 250 + (i - 3) * 19 + pendel(t, .7, 0, 24), s = Math.sin(t * 6 + i) * 9; c.strokeStyle = '#3d5568'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x - 14, y - s); c.quadraticCurveTo(x - 5, y - 5, x, y); c.quadraticCurveTo(x + 5, y - 5, x + 14, y - s); c.stroke(); }
      const bo = Math.sin(t * .7) * .5 + .5; for (const [x, y, h, p, f] of halme) { const b = (Math.sin(t * 1.5 - x * .008 + p * .2) * .6 + bo) * h * .5; c.strokeStyle = f; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * .6, x + b, y - h); c.stroke(); }
      geister.forEach(([x, y, g], i) => { const a = Math.sin(t * .5 + i * 1.9), auf = Math.max(0, Math.min(1, a * 3 + 1.6)), n = Math.max(0, Math.sin(t * .5 + i * 1.9)) > .8 ? Math.sin(t * 24) * .16 : pendel(t, 1, i, .06); if (!auf) return; setz(c, x, y, 0, g, g * auf); c.fillStyle = '#fbfaf2'; c.strokeStyle = '#7d9a78'; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, 0); c.quadraticCurveTo(-11, -20, 0, -22); c.quadraticCurveTo(11, -20, 9, 0); c.fill(); c.stroke(); c.translate(0, -30); c.rotate(n); c.beginPath(); c.ellipse(0, 0, 15, 14, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#2c3a30'; for (const [u, v, r] of [[-5, -2, 2.7], [6, -3, 2.1], [1, 5, 1.8]]) { c.beginPath(); c.arc(u, v, r, 0, TAU); c.fill(); } setz(c, -1, -14, -.7, .6); c.fillStyle = '#6fae4a'; c.fill(FORM.blatt); c.restore(); setz(c, 5, -17, .8, .6); c.fill(FORM.blatt); c.restore(); c.restore(); });
      for (const s of samen) { const x = (s.x + t * s.v) % 1600, y = s.y + pendel(t, .6, s.p, 40); linie(c, x, y, x + 4, y + 13, '#fffef5', 1.6, .9); for (let i = 0; i < 5; i++) linie(c, x, y, x - 8 + i * 4, y - 8 + Math.abs(i - 2) * 2, '#ffffff', 1.5, .9); }
      falle(c, blaetter, t, 'blatt', 2); for (const [x, y, p] of licht) glut(c, x + pendel(t, .4, p, 40), y + pendel(t, .6, p, 30), 11, '#fff7b0', .75 * Math.max(0, Math.sin(t * 1.2 + p * 2)));
    };
  },
  klinge() {
    const l = treiben(46, ['#b08cff', '#d6b8ff', '#8a63e0', '#f3a6cf']), f = steige(46, 440, 1160, 1220, 120, ['#ff6a2a', '#ffb04a', '#ff3b4e']), raben = viele(5, i => [i * 46, (i * 37) % 90, i]);
    return (c, t) => {
      glut(c, 800, 400, 420 + pendel(t, .8, 0, 26), '#ff4d5e', .22);
      let q = takt(t, 14, 11, 9); if (q) for (const [a, b, i] of raben) { const x = 330 + q[0] * 1000 - a, y = 300 + b - q[0] * 120, s = Math.sin(t * 9 + i) * 15; c.fillStyle = '#0d0713'; c.beginPath(); c.moveTo(x + 17, y); c.quadraticCurveTo(x, y - 7, x - 26, y - s); c.lineTo(x - 6, y + 5); c.lineTo(x - 18, y + 9); c.quadraticCurveTo(x + 4, y + 8, x + 17, y); c.moveTo(x + 6, y - 2); c.lineTo(x - 2, y - 12 - s); c.lineTo(x - 7, y + 2); c.fill(); }
      q = takt(t, 10, .5, 3); if (q && (q[0] < .25 || q[0] > .5)) { c.fillStyle = '#dcd4ff'; c.globalAlpha = .3 * (1 - q[0]); c.fillRect(0, 0, 1600, 1200); c.globalAlpha = 1; let x = 560 + wuerfel(q[1]) * 480, y = 0; for (let i = 0; i < 9; i++) { const nx = x + (wuerfel(q[1] * 7 + i) - .5) * 100, ny = y + 72; linie(c, x, y, nx, ny, '#c8b8ff', 11, .4); linie(c, x, y, nx, ny, '#ffffff', 4); x = nx; y = ny; } }
      falle(c, l, t, 'bluete', 1.6); glimm(c, f, t, 80);
      // Zwei Klingen kreuzen sich: Wasser gegen Flamme
      q = takt(t, 5, 1.1, 1); if (q) { const n = q[1], x = 660 + wuerfel(n) * 280, y = 420 + wuerfel(n + 3) * 460, d = wuerfel(n + 8) * 1.4 - .7; sichel(c, x, y, d, 230, q[0], n % 2 ? ['#1f6fd6', '#59b8ff', '#e6f8ff'] : ['#d92a1c', '#ff8a2a', '#fff0b8']); if (q[0] > .22) sichel(c, x, y, d + 2.6, 190, (q[0] - .22) / .78, n % 2 ? ['#d92a1c', '#ff8a2a', '#fff0b8'] : ['#1f6fd6', '#59b8ff', '#e6f8ff']);
        for (let i = 0; i < 16; i++) { const w = wuerfel(i + n * 3) * TAU, v = q[0] * (120 + wuerfel(i * 5 + n) * 200); glut(c, x + Math.cos(w) * v, y + Math.sin(w) * v, 8 * (1 - q[0]) + 2, i % 2 ? '#8fd4ff' : '#ffb04a', 1 - q[0]); } }
    };
  },
};
let szene = null, szeneVon = '', teil = [], t0 = performance.now(), letzt = 0, laeuft = false, scheu = 0;
function masse() {
  dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
  k = Math.max(W / 1600, H / 1200); ox = (W - 1600 * k) / 2; oy = (H - 1200 * k) / 2;
  for (const c of [LB, FX]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  if (szene) maleSzene();
}
function maleSzene() { L.setTransform(dpr, 0, 0, dpr, 0, 0); L.clearRect(0, 0, W, H); if (szene) { L.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy); szene(L, stufe() === 'voll' ? (performance.now() - t0) / 1000 : 3.2); } }
function bild(jetzt) {
  const lebt = szene && stufe() === 'voll';
  if (!lebt && !teil.length) { laeuft = false; return; }
  requestAnimationFrame(bild);
  if (lebt && jetzt - scheu > 31) { scheu = jetzt; maleSzene(); }
  const dt = Math.min(.05, (jetzt - letzt) / 1000); letzt = jetzt;
  if (teil.length || FX.voll) { F.setTransform(dpr, 0, 0, dpr, 0, 0); F.clearRect(0, 0, W, H); FX.voll = teil.length > 0; teil = teil.filter(p => { p.t += dt; if (p.t < 0) return true; if (p.t >= p.d) return false; p.m(p.t / p.d, p, dt); return true; }); }
}
const los = () => { if (!laeuft) { laeuft = true; letzt = performance.now(); requestAnimationFrame(bild); } };
addEventListener('resize', masse); ruhig.addEventListener('change', () => stelle());
export function stelle(m, g, s) {
  if (m !== undefined) modus = STUFEN[m] ? m : null; if (g) grund = g; if (s) satz = s;
  if (szeneVon !== grund) { szeneVon = grund; szene = WELT[grund]?.() || null; }
  if (!W) masse(); maleSzene(); los();
}

// ---------- Effekte am Brett ----------
const neu = (d, m, ab = 0, x = {}) => teil.push({ t: -ab, d, m, ...x });
const ring = (x, y, r, f, ab = 0, d = .5, w = 6) => neu(d, t => { F.globalAlpha = 1 - t; F.strokeStyle = f; F.lineWidth = w * (1 - t) + .5; F.beginPath(); F.arc(x, y, r * (.25 + t * .75), 0, TAU); F.stroke(); F.globalAlpha = 1; }, ab);
// Teilchen: fliegen auseinander, bremsen, fallen
const wurf = (n, x, y, g, o) => { for (let i = 0; i < n; i++) { const w = zf(0, TAU), v = zf(.4, 1) * g * (o.v || 3), f = o.f[i % o.f.length]; neu(zf(.5, 1) * (o.d || .9), (t, p, dt) => { p.vx *= 1 - dt * 2.4; p.vy = p.vy * (1 - dt * 2.4) + g * (o.fall ?? 6) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.w += p.dw * dt; const a = t < .6 ? 1 : (1 - t) / .4; if (o.form) form(F, o.form, p.x, p.y, p.w, p.s * g / 46 * (o.s || 1), f, a); else if (o.strich) linie(F, p.x, p.y, p.x - p.vx * .05, p.y - p.vy * .05, f, g * .045, a); else glut(F, p.x, p.y, g * .13 * p.s * (o.s || 1), f, a); }, o.ab || 0, { x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - g * (o.hoch ?? 1), w: zf(0, 6), dw: zf(-8, 8), s: zf(.6, 1.4) }); } };
const strahl = (z, f, d = .2) => neu(d, t => { const a = Math.max(0, t - .3), x = q => z.vx + (z.x - z.vx) * q, y = q => z.vy + (z.y - z.vy) * q; linie(F, x(a), y(a), x(Math.min(1, t * 1.15)), y(Math.min(1, t * 1.15)), f, z.g * .16, .5); linie(F, x(a), y(a), x(Math.min(1, t * 1.15)), y(Math.min(1, t * 1.15)), '#ffffff', z.g * .06); });
const blitz = (z, f) => neu(.3, t => glut(F, z.x, z.y, z.g * (1 + t), f, 1 - t));
const SCHLAG = {
  klassisch: z => { const f = getComputedStyle(document.documentElement).getPropertyValue('--gr2').trim() || '#26694e'; ring(z.x, z.y, z.g * .95, f); wurf(14, z.x, z.y, z.g, { f: [f, '#e8c93c'], s: .8 }); },
  holz: z => { wurf(22, z.x, z.y, z.g, { form: 'span', f: z.weiss ? ['#4d1f0d', '#6b2f16', '#2a0f05'] : ['#e3b06a', '#c98d42', '#f3d6a0'], fall: 11 }); wurf(8, z.x, z.y, z.g, { f: ['#d9b98a'], s: 1.8, v: 1.4, d: .6, fall: 0 }); },
  marmor: z => { wurf(22, z.x, z.y, z.g, { form: 'splitter', f: z.weiss ? ['#22252b', '#3d424c', '#0f1114'] : ['#ffffff', '#dcd9d2', '#b9b6b0'], fall: 13 }); wurf(9, z.x, z.y, z.g, { f: ['#e4e0d8'], s: 2.2, v: 1.4, d: .7, fall: 0 }); },
  metall: z => { blitz(z, '#fff3c4'); wurf(34, z.x, z.y, z.g, { strich: true, f: ['#ffe27a', '#ffb02e', '#ffffff'], v: 6, fall: 11 }); ring(z.x, z.y, z.g, '#ffd35a', 0, .35, 4); },
  glas: z => { blitz(z, '#e6f8ff'); wurf(28, z.x, z.y, z.g, { form: 'splitter', f: z.weiss ? ['#2c62ea', '#7fa4ff', '#ffffff'] : ['#e8fbff', '#a9e2f7', '#ffffff'], v: 4, fall: 13 }); },
  zauber: z => { const f = z.weiss ? '#ffd35a' : '#b36bff'; strahl(z, f, .24); neu(.7, t => { for (let i = 0; i < 12; i++) { const w = i / 12 * TAU + t * 5, r = z.g * (.2 + t); form(F, 'stern', z.x + Math.cos(w) * r, z.y + Math.sin(w) * r, t * 6, z.g / 46 * 1.2 * (1 - t * .6), i % 2 ? f : '#ffffff', 1 - t); } }, .16); wurf(22, z.x, z.y, z.g, { f: [f, '#ffffff', '#ff8ad0'], ab: .16, fall: -2 }); blitz(z, f); },
  gefaehrten: z => { blitz(z, '#ff8a2e'); neu(.75, t => { F.save(); F.translate(z.x, z.y); F.rotate(t * 2); F.globalAlpha = 1 - t; F.strokeStyle = '#ffcf4a'; F.lineWidth = z.g * .1; F.beginPath(); F.arc(0, 0, z.g * (.35 + t * .7), 0, TAU); F.stroke(); F.strokeStyle = '#ff5a1c'; F.lineWidth = z.g * .035; F.setLineDash([z.g * .1, z.g * .07]); F.stroke(); F.restore(); }); wurf(30, z.x, z.y, z.g, { f: ['#ffb04a', '#ff5a1c', '#ffe08a'], fall: -5, d: 1.1 }); },
  galaxis: z => { const f = z.weiss ? '#3fa9ff' : '#ff3b30'; strahl(z, f); strahl({ ...z, vx: z.vx + z.g * .22, x: z.x + z.g * .1 }, f, .26); neu(.5, t => { glut(F, z.x, z.y, z.g * (.5 + t * .9), '#fff1c0', 1 - t); glut(F, z.x, z.y, z.g * (.7 + t * 1.2), '#ff8a2e', .8 - t); }, .17); ring(z.x, z.y, z.g * 1.5, f, .17, .5, 7); wurf(26, z.x, z.y, z.g, { strich: true, f: [f, '#ffd08a', '#ffffff'], v: 6, fall: 0, ab: .17 }); },
  anime: z => { ring(z.x, z.y, z.g, '#ff7fa8'); wurf(16, z.x, z.y, z.g, { form: 'bluete', f: ['#ffb0cb', '#ff7fa8', '#ffffff'], fall: 3, s: .9 }); wurf(8, z.x, z.y, z.g, { form: 'herz', f: ['#ff4f8b'], fall: -4, s: .9 }); },
  wald: z => { wurf(20, z.x, z.y, z.g, { form: 'blatt', f: ['#7fb24a', '#a6cc5c', '#4f8a3a', '#e8b84a'], fall: 3, d: 1.2 }); wurf(14, z.x, z.y, z.g, { f: ['#fff7b0', '#ffffff'], fall: -3, d: 1.1 }); ring(z.x, z.y, z.g, '#b8e07a', 0, .6, 4); },
  klinge: z => { const w = Math.atan2(z.y - z.vy, z.x - z.vx), a = ['#1f6fd6', '#59b8ff', '#e6f8ff'], b = ['#d92a1c', '#ff8a2a', '#fff0b8'], f = z.weiss ? a : b; neu(.55, t => sichel(F, z.x, z.y, w, z.g * 1.25, t, f)); neu(.5, t => sichel(F, z.x, z.y, w + 2.3, z.g * 1.05, t, f), .1); neu(.28, t => { for (let i = 0; i < 18; i++) { const q = i / 18 * TAU, r = z.g * (1.1 + wuerfel(i) * .4 + t * .5); linie(F, z.x + Math.cos(q) * r, z.y + Math.sin(q) * r, z.x + Math.cos(q) * r * 1.6, z.y + Math.sin(q) * r * 1.6, '#ffffff', 2.4, 1 - t); } }); wurf(24, z.x, z.y, z.g, { strich: true, f, v: 5, fall: z.weiss ? 9 : -3, ab: .08 }); },
};
const SPUR = { zauber: ['#ffd35a', '#c9a4ff'], gefaehrten: ['#ffb04a'], galaxis: ['#59c0ff'], anime: ['#ffb0cb'], wald: ['#c8ec8a', '#fff7b0'], klinge: ['#ff8a2a', '#59b8ff'], metall: ['#ffe27a'], glas: ['#e6f8ff'] };
// z: Mitte des Zielfelds x/y, Startfeld vx/vy, Feldgröße g, weiss = Weiß hat gezogen
export function zug(z) {
  if (stufe() === 'aus') return;
  const s = SPUR[satz]; if (s) for (let i = 0; i < 12; i++) { const q = i / 12, x = z.vx + (z.x - z.vx) * q + zf(-.14, .14) * z.g, y = z.vy + (z.y - z.vy) * q + zf(-.14, .2) * z.g; neu(.5, t => glut(F, x, y - t * z.g * .15, z.g * .13 * (1 - t), s[i % s.length], 1 - t), q * .24); }
  if (z.schlag) (SCHLAG[satz] || SCHLAG.klassisch)(z);
  if (z.koenig) { ring(z.koenig.x, z.koenig.y, z.g * 1.1, '#ff3b30', .2, .6, 7); ring(z.koenig.x, z.koenig.y, z.g * 1.5, '#ff3b30', .36, .6, 4); }
  los();
}
export function jubel(r) { // Partieende: Feuerwerk im Stil der Figuren
  if (stufe() === 'aus') return;
  for (let i = 0; i < 11; i++) setTimeout(() => { const x = r.left + zf(.12, .88) * r.width, y = r.top + zf(.12, .8) * r.height, g = r.width / 8 * zf(1, 1.7); (SCHLAG[satz] || SCHLAG.klassisch)({ x, y, vx: x + zf(-2, 2) * g, vy: r.bottom, g, weiss: i % 2 }); los(); }, 350 + i * 240);
}
