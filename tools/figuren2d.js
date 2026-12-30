// Füllt die klassischen Figuren flächig mit Material -> public/bilder/figuren (node tools/figuren2d.js, braucht Playwright)
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import symbole from '../public/vendor/figuren.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log(e.message));
await p.setContent('<body></body>');
await p.evaluate(symbole => {
  const N = 240; let s = 5; const z = (a = 0, b = 1) => (s = s * 16807 % 2147483647, a + s / 2147483647 * (b - a));
  const tuch = mal => { const c = document.createElement('canvas'); c.width = c.height = N; mal(c.getContext('2d', { willReadFrequently: true })); return c; };
  const holz = (a, d, hell) => g => { g.fillStyle = a; g.fillRect(0, 0, N, N); const mx = z(80, 160), my = z(110, 190);
    for (let i = 0; i < 34; i++) { const x = i * 8 + z(-3, 3), k = Math.exp(-(((x - mx) / 46) ** 2)) * 26 * Math.sign(x - mx || 1); g.strokeStyle = i % 4 ? d : hell; g.globalAlpha = z(.35, .85); g.lineWidth = z(1.2, 4.2); g.beginPath(); g.moveTo(x, -5); g.bezierCurveTo(x + z(-5, 5), my - 60, x + k, my - 30, x + k, my); g.bezierCurveTo(x + k, my + 30, x + z(-5, 5), my + 60, x + z(-6, 6), N + 5); g.stroke(); }
    g.globalAlpha = .8; g.strokeStyle = d; for (let i = 1; i < 4; i++) { g.lineWidth = 2.2; g.beginPath(); g.ellipse(mx, my, i * 4, i * 9, 0, 0, 7); g.stroke(); } };
  const marmor = (a, w, d) => g => { g.fillStyle = a; g.fillRect(0, 0, N, N); for (let i = 0; i < 16; i++) { const x = z(0, N), y = z(0, N), q = z(24, 70), v = g.createRadialGradient(x, y, 0, x, y, q); v.addColorStop(0, w); v.addColorStop(1, w + '00'); g.globalAlpha = .6; g.fillStyle = v; g.fillRect(0, 0, N, N); }
    for (let i = 0; i < 9; i++) { let x = z(-20, N), y = -10, r = z(.9, 2.1); const dick = z(1.6, 5); for (let k = 0; k < 34 && y < N + 10; k++) { r += z(-.42, .42); r = Math.max(.3, Math.min(2.7, r)); const nx = x + Math.cos(r) * 11, ny = y + Math.sin(r) * 11; g.strokeStyle = d; g.lineCap = 'round'; g.globalAlpha = .28; g.lineWidth = dick * 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); g.globalAlpha = .85; g.lineWidth = dick * z(.3, .9); g.stroke(); x = nx; y = ny; } } };
  const metall = f => g => { const v = g.createLinearGradient(20, 0, 200, 240); f.forEach((c, i) => v.addColorStop(i / (f.length - 1), c)); g.fillStyle = v; g.fillRect(0, 0, N, N); for (let i = 0; i < 260; i++) { g.globalAlpha = z(.04, .2); g.fillStyle = z() > .5 ? '#fff' : '#000'; g.fillRect(z(-60, N), z(0, N), z(60, 220), 1); } };
  const glas = (a, c, d) => g => { const v = g.createLinearGradient(0, 0, N, N); v.addColorStop(0, a); v.addColorStop(.5, c); v.addColorStop(1, d); g.fillStyle = v; g.fillRect(0, 0, N, N); g.fillStyle = '#fff'; for (const [x, b, o] of [[66, 30, .7], [108, 11, .55], [178, 20, .3]]) { g.globalAlpha = o; g.beginPath(); g.moveTo(x + 60, 0); g.lineTo(x + 60 + b, 0); g.lineTo(x - 60 + b, N); g.lineTo(x - 60, N); g.fill(); } };
  // m: Material, l: Linienfarbe, a: Deckkraft der Fläche
  const MAT = {
    holz: { w: { m: holz('#efc98d', '#b9793a', '#fbe3b8'), l: '#3a1a08' }, b: { m: holz('#4a2110', '#1d0a04', '#6e3a1e'), l: '#f3cf98' } },
    marmor: { w: { m: marmor('#ffffff', '#f1f0ed', '#8b8e98'), l: '#23262c' }, b: { m: marmor('#24272e', '#454b57', '#d9c79a'), l: '#efe2c0' } },
    metall: { w: { m: metall(['#fff3b8', '#f0b429', '#ffe58a', '#c9820f', '#ffd95e', '#b06d08']), l: '#4a2a02' }, b: { m: metall(['#93a4b6', '#3f4f61', '#8496a9', '#2a3745', '#66788b', '#1c2733']), l: '#eaf3fc' } },
    glas: { w: { m: glas('#ffffff', '#c9f1ff', '#8fdcf8'), l: '#0b4a6e', a: .84 }, b: { m: glas('#4b86ff', '#1743c4', '#0a1f78'), l: '#c6e6ff', a: .9 } },
  };
  window.male = async (mat, f, k) => {
    const inhalt = symbole.match(new RegExp(`<symbol id="${f}${k}"[^>]*>(.*?)</symbol>`))[1], i = new Image();
    i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" viewBox="0 0 40 40">${inhalt}</svg>`); await i.decode();
    const o = MAT[mat][f], A = tuch(g => g.drawImage(i, 0, 0, N, N)), T = tuch(o.m), ga = A.getContext('2d'), a = ga.getImageData(0, 0, N, N), t = T.getContext('2d').getImageData(0, 0, N, N).data, L = [1, 3, 5].map(q => parseInt(o.l.slice(q, q + 2), 16));
    for (let q = 0; q < a.data.length; q += 4) { const h = a.data[q] / 255, fl = f === 'w' ? h : 1 - h; for (let c = 0; c < 3; c++) a.data[q + c] = t[q + c] * fl + L[c] * (1 - fl); if (o.a) a.data[q + 3] *= o.a + (1 - o.a) * (1 - fl); }
    ga.putImageData(a, 0, 0);
    const c = tuch(g => { g.filter = f === 'w' ? `drop-shadow(0 0 .8px ${o.l})` : 'drop-shadow(0 0 1.5px #08060a) drop-shadow(0 0 1px #08060a)'; g.drawImage(A, 0, 0); });
    return c.toDataURL('image/webp', .9);
  };
}, symbole);
mkdirSync('public/bilder/figuren', { recursive: true }); let kb = 0;
for (const m of ['holz', 'marmor', 'metall', 'glas']) for (const f of 'wb') for (const k of 'kqrbnp') { const d = Buffer.from((await p.evaluate(a => window.male(...a), [m, f, k])).split(',')[1], 'base64'); kb += d.length / 1024; writeFileSync(`public/bilder/figuren/${m}-${f}${k}.webp`, d); }
console.log(Math.round(kb), 'KB'); await b.close();
