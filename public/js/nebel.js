// Ziehender Nebel über den Feldern, die man nicht sieht. Zwei Wolkenschichten treiben übereinander, der Rand läuft weich aus.
// Er zeigt nur, was ohnehin verdeckt ist: Verdeckte Figuren stehen gar nicht erst in der Stellung.
const N = 256, FEIN = 64, K = FEIN / 8; // Kantenlänge der Wolken, Auflösung der Maske (K Punkte je Feld)
let wolken = null, kante = null;
// Kachelbares Rauschen aus mehreren Oktaven, 0 bis 1
function rauschen() {
  const r = new Float32Array(N * N); let summe = 0;
  for (let z = 4, a = 1; z <= 64; z *= 2, a *= .52) {
    const g = Float32Array.from({ length: z * z }, Math.random), s = z / N; summe += a;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x * s, v = y * s, i = u | 0, j = v | 0, w = t => t * t * (3 - 2 * t), f = w(u - i), h = w(v - j), q = (p, o) => g[(o % z) * z + p % z];
      r[y * N + x] += a * ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h);
    }
  }
  let min = 9, max = 0; for (const w of r) { const v = w / summe; if (v < min) min = v; if (v > max) max = v; }
  return r.map(w => (w / summe - min) / (max - min));
}
function schicht(farbe) {
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), d = x.createImageData(N, N);
  rauschen().forEach((v, i) => farbe(v).forEach((w, k) => { d.data[i * 4 + k] = w; })); x.putImageData(d, 0, 0); return c;
}
const weich = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mach = () => wolken ??= [
  schicht(v => [104 + 78 * v, 119 + 72 * v, 131 + 66 * v, 255]), // dichter Grund, blaugrau
  schicht(v => [226, 232, 236, 235 * weich(.42, .82, v)]), // helle Schwaden davor
  schicht(v => [70, 84, 97, 150 * weich(.55, .9, v)]), // dunklere Tiefe
];

export function nebel(brett, ruhig) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), m = document.createElement('canvas'), mx = m.getContext('2d');
  c.className = 'dunst'; c.width = c.height = N; c.setAttribute('aria-hidden', 'true'); m.width = m.height = FEIN;
  let soll = null, ist = null, laeuft = 0, zuletzt = 0; const start = Math.random() * 1e5;
  const lege = (w, t, vx, vy, gross) => { const s = N * gross, a = ((t * vx) % s + s) % s, b = ((t * vy) % s + s) % s; for (let i = -a; i < N; i += s) for (let j = -b; j < N; j += s) x.drawImage(w, i, j, s, s); };
  function male(t) {
    // Verdeckte Felder sind dicht. In freie Felder ragt der Nebel nur ein Stück hinein, mit einem Rand, der sich langsam verformt
    const d = mx.createImageData(FEIN, FEIN), r = kante ??= rauschen(), vx = t * .004 | 0, vy = t * .0025 | 0;
    for (let y = 0; y < FEIN; y++) for (let q = 0; q < FEIN; q++) {
      const fx = q / K | 0, fy = y / K | 0; let v = ist[fy * 8 + fx];
      if (v < .99) {
        const px = (q + .5) / K, py = (y + .5) / K, w = .14 + .38 * r[(y * 5 + vy) % N * N + (q * 5 + vx) % N];
        for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
          const nx = fx + i, ny = fy + j; if ((!i && !j) || nx < 0 || ny < 0 || nx > 7 || ny > 7) continue; const a = ist[ny * 8 + nx]; if (a < .01) continue;
          const l = Math.hypot(Math.max(nx - px, 0, px - nx - 1), Math.max(ny - py, 0, py - ny - 1)); if (l < w) v = Math.max(v, a * .85 * (1 - l / w));
        }
      }
      d.data[(y * FEIN + q) * 4 + 3] = 255 * v;
    }
    mx.putImageData(d, 0, 0);
    const [grund, hell, dunkel] = mach(); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, N, N);
    lege(grund, t, .0035, .0012, 1.5); lege(dunkel, t, -.0045, .002, 1.25); lege(hell, t, .008, -.0024, 1.15); lege(hell, t + 4e4, -.0055, -.0035, 1.9);
    x.globalCompositeOperation = 'destination-in'; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, N, N);
  }
  function takt(t) {
    laeuft = 0; if (!c.isConnected || !soll) return;
    if (t - zuletzt >= 45) { zuletzt = t; for (let i = 0; i < 64; i++) ist[i] += (soll[i] - ist[i]) * .16; male(t + start); }
    laeuft = requestAnimationFrame(takt);
  }
  // zu: 64 Werte in der Reihenfolge der Felder auf dem Brett, 1 = verdeckt; null = kein Nebel
  return zu => {
    if (!zu) { soll = ist = null; c.remove(); return; }
    soll = zu; if (!c.isConnected) { ist = [...zu]; brett.append(c); }
    if (ruhig()) { cancelAnimationFrame(laeuft); laeuft = 0; ist = [...zu]; male(start); } else if (!laeuft) laeuft = requestAnimationFrame(takt);
  };
}
