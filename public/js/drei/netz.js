// Oberflächennetz: macht aus einem Abstandsfeld (innen negativ) einen geschlossenen Körper.
const ECK = [0, 1, 2, 3, 4, 5, 6, 7].map(n => [n & 1, n >> 1 & 1, n >> 2]), KANTE = [];
for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) KANTE.push([a, a | b]);
export function netz(wert, nx, ny, nz, q, X0, Y0, Z0) {
  const nr = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [], nxy = nx * ny, w = new Float32Array(8), off = ECK.map(([a, b, c]) => a + nx * b + nxy * c);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + nx * j + nxy * k; let m = 0; for (let e = 0; e < 8; e++) if ((w[e] = wert[o + off[e]]) < 0) m++;
    if (!m || m === 8) continue; let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of KANTE) if ((w[a] < 0) !== (w[b] < 0)) { const t = w[a] / (w[a] - w[b]), A = ECK[a], B = ECK[b]; x += A[0] + (B[0] - A[0]) * t; y += A[1] + (B[1] - A[1]) * t; z += A[2] + (B[2] - A[2]) * t; n++; }
    nr[o] = pos.length / 3; pos.push(X0 + (i + x / n) * q, Y0 + (j + y / n) * q, Z0 + (k + z / n) * q);
  }
  const vier = (a, b, c, d, um) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; um ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + nx * j + nxy * k, in0 = wert[o] < 0;
    if (in0 !== wert[o + 1] < 0) vier(nr[o - nx - nxy], nr[o - nxy], nr[o - nx], nr[o], !in0);
    if (in0 !== wert[o + nx] < 0) vier(nr[o - 1 - nxy], nr[o - nxy], nr[o - 1], nr[o], in0);
    if (in0 !== wert[o + nxy] < 0) vier(nr[o - 1 - nx], nr[o - nx], nr[o - 1], nr[o], !in0);
  }
  return { pos, idx };
}
