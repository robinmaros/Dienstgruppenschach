// Steinerne Krieger für das Zauberschach. Jede Statue entsteht aus einem Abstandsfeld,
// daraus kommen auch die Bruchstücke: echte Körper mit rauen Bruchflächen.
import * as THREE from '../../vendor/three.js';
import { netz } from './netz.js';

const { hypot, max, min, abs, cos, sin, sqrt, atan2, PI } = Math, H = .14; // Höhe des Sockels
// ---- Bausteine: Kasten zum Eingrenzen und Abstandsfunktion
const kap = (a, b, r, s = r, k = .02) => { const R = max(r, s), e = [0, 1, 2].map(i => b[i] - a[i]), l = e[0] ** 2 + e[1] ** 2 + e[2] ** 2 || 1; return { k, b: [...a.map((v, i) => min(v, b[i]) - R), ...a.map((v, i) => max(v, b[i]) + R)], d: (x, y, z) => { const t = max(0, min(1, ((x - a[0]) * e[0] + (y - a[1]) * e[1] + (z - a[2]) * e[2]) / l)); return hypot(x - a[0] - t * e[0], y - a[1] - t * e[1], z - a[2] - t * e[2]) - r - (s - r) * t; } }; };
const ell = (c, r, k = .02) => ({ k, b: [...c.map((v, i) => v - r[i]), ...c.map((v, i) => v + r[i])], d: (x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], e = (z - c[2]) / r[2], p = hypot(a, b, e), q = hypot(a / r[0], b / r[1], e / r[2]); return q < 1e-6 ? -min(...r) : p * (p - 1) / q; } });
const quader = (c, h, rund = .008, k = .004, dreh = 0) => { const C = cos(dreh), S = sin(dreh), X = abs(h[0] * C) + abs(h[1] * S), Y = abs(h[0] * S) + abs(h[1] * C); return { k, b: [c[0] - X, c[1] - Y, c[2] - h[2], c[0] + X, c[1] + Y, c[2] + h[2]], d: (x, y, z) => { x -= c[0]; y -= c[1]; const u = x * C + y * S, v = -x * S + y * C, a = abs(u) - h[0] + rund, b = abs(v) - h[1] + rund, e = abs(z - c[2]) - h[2] + rund; return hypot(max(a, 0), max(b, 0), max(e, 0)) + min(max(a, b, e), 0) - rund; } }; };
// Kegelstumpf, auf Wunsch mit Gewandfalten, achteckig oder flach gedrückt
const kegel = (y0, y1, r0, r1, { x: X = 0, z: Z = 0, falten = 0, n = 11, platt = 1, eck = 0, k = .015 } = {}) => { const R = max(r0, r1) + falten; return { k, b: [X - R, y0, Z - R / platt, X + R, y1, Z + R / platt], d: (x, y, z) => { x -= X; z = (z - Z) * platt; const t = max(0, min(1, (y - y0) / (y1 - y0))); let r = r0 + (r1 - r0) * t; if (falten) r += falten * (1 - t * .8) * sin(atan2(z, x) * n + y * 3); const l = eck ? max(abs(x), abs(z), (abs(x) + abs(z)) * .7071) : hypot(x, z), a = (l - r) * .95, b = max(y0 - y, y - y1); return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0); } }; };
const weg = p => ({ ...p, weg: true });
const beide = f => [f(1), f(-1)];
const sockel = () => [kegel(0, .07, .345, .345, { eck: 1, k: .004 }), kegel(.06, H, .335, .29, { eck: 1, k: .004 })];
const gesicht = (y, s = 1) => [ell([0, y, 0], [.082 * s, .1 * s, .076 * s]), ell([.078 * s, y - .008, 0], [.022, .03, .016], .012), ell([.062 * s, y + .032 * s, 0], [.03, .014, .06], .01), ...beide(z => weg(ell([.082 * s, y + .008, z * .034 * s], [.02, .014, .019], .006))), weg(ell([.088 * s, y - .052 * s, 0], [.018, .007, .028], .004))];
const klinge = (x, y0, y1, z, b = .03) => [quader([x, (y0 + y1) / 2, z], [b, (y1 - y0) / 2, .017], .012), quader([x, y1, z], [b * .72, b * .72, .017], .01, .004, PI / 4), quader([x, y0, z], [.026, .02, .085], .012), kap([x, y0 - .1, z], [x, y0, z], .02), ell([x, y0 - .115, z], [.03, .03, .03])];

const ART = {
  // Bauer: Fußsoldat mit Rundschild und Schwert
  p: { koerper: [...sockel(), ...beide(z => kap([0, .2, z * .075], [0, .42, z * .06], .05, .062)), ...beide(z => ell([.04, H + .025, z * .08], [.085, .04, .05])), kegel(.35, .52, .165, .115, { falten: .014, n: 9 }), ell([0, .57, 0], [.115, .13, .145], .03), ...beide(z => ell([0, .665, z * .145], [.075, .055, .068], .015)), kap([0, .66, 0], [0, .74, 0], .05), ell([0, .8, 0], [.1, .115, .1]), kegel(.775, .8, .118, .108, { k: .006 }), quader([-.015, .915, 0], [.1, .035, .019], .015, .01), weg(quader([.105, .8, 0], [.04, .013, .068], .004)), quader([.1, .78, 0], [.016, .05, .014], .008), kap([0, .64, -.16], [.13, .52, -.14], .045, .04), ell([.17, .5, -.12], [.034, .165, .15], .006), ell([.2, .5, -.12], [.03, .04, .04], .008), weg(ell([.21, .5, -.12], [.022, .13, .118], .004)), ell([.185, .5, -.12], [.03, .115, .1], .004), ell([.215, .5, -.12], [.022, .035, .035], .006)],
    arm: [kap([0, .65, .165], [.07, .51, .21], .05, .043), kap([.07, .51, .21], [.19, .53, .19], .042, .038), ell([.2, .53, .19], [.045, .045, .045]), ...klinge(.2, .59, .93, .19)], um: [0, .65, .165], holt: .55, trifft: -1.35, hoehe: .6 },
  // Turm: wandelnder Wehrturm mit Hammer
  r: { koerper: [...sockel(), kegel(H - .01, .28, .285, .25, { eck: 1 }), kegel(.26, .8, .235, .215, { k: .01 }), ...[.4, .54, .68].map(y => weg(kegel(y, y + .03, .3, .3, { k: .006 }))), kegel(.36, .75, .214, .204, { k: .006 }), kegel(.78, .86, .225, .29, { k: .008 }), kegel(.86, 1.08, .29, .29, { k: .004 }), weg(kegel(.93, 1.15, .21, .21, { k: .004 })), ...[0, 1, 2, 3].map(i => { const q = quader([0, 1.07, 0], [.4, .075, .045], .004, .003), w = i * PI / 4 + PI / 8, C = cos(w), S = sin(w); return { ...q, weg: true, b: [-.4, .99, -.4, .4, 1.15, .4], d: (x, y, z) => q.d(x * C + z * S, y, -x * S + z * C) }; }), weg(quader([.22, .29, 0], [.07, .1, .07], .03)), quader([.2, .29, 0], [.02, .1, .011], .004), quader([.2, .29, .036], [.018, .1, .009], .004), quader([.2, .29, -.036], [.018, .1, .009], .004), ...beide(z => weg(quader([.235, .63, z * .075], [.05, .018, .036], .006, .004, 0))), quader([.225, .672, 0], [.035, .018, .13], .01, .008), ell([0, .68, -.24], [.08, .07, .07]), kap([0, .67, -.265], [.06, .5, -.27], .05, .055), ell([.07, .46, -.265], [.07, .065, .062])],
    arm: [ell([0, .68, .25], [.08, .07, .07]), kap([0, .67, .265], [.1, .53, .27], .05, .05), ell([.17, .53, .265], [.06, .055, .055]), kap([.18, .4, .265], [.18, 1.0, .265], .024), quader([.18, 1.0, .265], [.135, .07, .07], .015), quader([.18, 1.0, .265], [.15, .05, .05], .01)], um: [0, .66, .26], holt: .6, trifft: -1.4, hoehe: .7 },
  // Springer: steigendes Schlachtross
  n: { koerper: sockel(), arm: [ell([-.02, .53, 0], [.24, .125, .115], .04), ell([.14, .57, 0], [.11, .14, .11], .04), ell([-.18, .55, 0], [.115, .13, .118], .04), ...beide(z => kap([-.2, .5, z * .07], [-.15, .34, z * .078], .07, .038)), ...beide(z => kap([-.15, .34, z * .078], [-.19, .18, z * .078], .035, .028)), ...beide(z => kegel(H, .2, .05, .04, { x: -.18, z: z * .078 })), kap([.15, .5, .07], [.17, .32, .075], .055, .034), kap([.17, .32, .075], [.16, .18, .075], .032, .027), kegel(H, .2, .048, .038, { x: .17, z: .075 }), kap([.16, .5, -.07], [.27, .42, -.075], .053, .036), kap([.27, .42, -.075], [.23, .29, -.075], .032, .027), ell([.235, .27, -.075], [.042, .038, .036]), kap([.09, .62, 0], [.15, .88, 0], .135, .088, .05), ell([.17, .94, 0], [.1, .088, .066], .03), kap([.18, .94, 0], [.31, .8, 0], .068, .046, .03), ell([.315, .79, 0], [.042, .046, .044]), weg(quader([.33, .762, 0], [.034, .008, .05], .003, .003, -.8)), ...beide(z => weg(ell([.342, .815, z * .03], [.013, .013, .013], .004))), ...beide(z => ell([.225, .945, z * .06], [.022, .017, .014], .004)), ...beide(z => kap([.14, 1.0, z * .035], [.135, 1.09, z * .045], .024, .009)), ...[0, 1, 2, 3, 4, 5, 6].map(i => kap([.1 - i * .017, 1.02 - i * .06, 0], [.04 - i * .02, .97 - i * .06, (i % 2 - .5) * .03], .036, .022, .02)), kap([.16, 1.02, 0], [.2, 1.045, 0], .03, .02), kegel(.47, .66, .13, .13, { x: -.03, platt: .98, k: .006, falten: .006, n: 8 }), quader([-.04, .665, 0], [.1, .025, .085], .02, .02), kap([-.29, .6, 0], [-.31, .34, 0], .045, .022), quader([.24, .885, 0], [.012, .07, .064], .006, .006, -.8)], um: [-.18, H, 0], holt: .62, trifft: 0, hoehe: .4 },
  // Läufer: Bischof mit gespaltener Mitra und Krummstab
  b: { koerper: [...sockel(), kegel(H - .01, .62, .25, .13, { falten: .02, n: 12 }), ell([0, .72, 0], [.125, .16, .15], .04), kegel(.52, .84, .2, .1, { falten: .01, n: 9 }), quader([.155, .48, 0], [.05, .28, .042], .015, .02, .2), ...beide(z => ell([0, .83, z * .13], [.08, .06, .07], .03)), ...gesicht(.95), kegel(1.0, 1.045, .1, .105, { k: .006 }), ell([0, 1.13, 0], [.095, .2, .13], .01), weg(quader([0, 1.25, 0], [.02, .13, .2], .004, .003)), quader([.095, 1.13, 0], [.014, .1, .014], .006), quader([.095, 1.14, 0], [.014, .014, .05], .006), kap([0, .8, -.15], [.12, .68, -.17], .055, .045), kap([.12, .68, -.17], [.2, .74, -.08], .043, .035), ell([.215, .76, -.07], [.035, .045, .03])],
    arm: [kap([0, .8, .15], [.08, .66, .21], .058, .05), kap([.08, .66, .21], [.18, .7, .21], .05, .036), ell([.2, .7, .21], [.042, .042, .042]), kap([.2, H + .02, .21], [.2, 1.12, .21], .021), ...Array.from({ length: 9 }, (_, i) => { const a = PI - i * .62, r = .085 - i * .0045, w = PI - (i + 1) * .62, s = r - .0045; return kap([.2 + .085 + cos(a) * r, 1.13 + sin(a) * r, .21], [.2 + .085 + cos(w) * s, 1.13 + sin(w) * s, .21], .021, .02, .006); }), ell([.2, 1.08, .21], [.034, .022, .034])], um: [0, .8, .15], holt: .5, trifft: -1.3, hoehe: .8 },
  // Dame: Kriegerkönigin mit Zackenkrone und Langschwert
  q: { koerper: [...sockel(), kegel(H - .01, .66, .275, .095, { falten: .024, n: 13 }), ell([0, .8, 0], [.095, .15, .125], .04), kegel(.63, .67, .112, .112, { k: .006 }), ...beide(z => ell([.05, .83, z * .052], [.062, .055, .055], .02)), ...beide(z => ell([0, .92, z * .13], [.07, .05, .06], .02)), kap([0, .9, 0], [0, 1.02, 0], .044), ...gesicht(1.07, .92), ell([-.045, 1.05, 0], [.085, .14, .1], .02), kap([-.08, 1.0, 0], [-.13, .68, 0], .075, .04), kegel(1.115, 1.16, .1, .108, { k: .005 }), ...Array.from({ length: 8 }, (_, i) => { const a = i * PI / 4, l = i % 2 ? .06 : .12; return kap([cos(a) * .1, 1.15, sin(a) * .1], [cos(a) * .122, 1.16 + l, sin(a) * .122], .03, .011, .006); }), ...Array.from({ length: 4 }, (_, i) => ell([cos(i * PI / 2) * .123, 1.29, sin(i * PI / 2) * .123], [.021, .021, .021])), kap([0, .9, -.14], [.06, .74, -.2], .048, .042), kap([.06, .74, -.2], [.16, .66, -.14], .04, .034), ell([.175, .65, -.13], [.036, .036, .036])],
    arm: [kap([0, .9, .14], [.07, .75, .2], .05, .042), kap([.07, .75, .2], [.18, .78, .2], .041, .035), ell([.2, .78, .2], [.04, .04, .04]), ...klinge(.2, .84, 1.27, .2, .032)], um: [0, .9, .14], holt: .6, trifft: -1.35, hoehe: .8 },
  // König: hoher Herrscher, beide Hände auf dem Schwert
  k: { koerper: [...sockel(), kegel(H - .01, .72, .27, .15, { falten: .022, n: 11 }), kegel(H - .01, 1.0, .29, .15, { x: -.03, falten: .012, n: 7 }), weg(kegel(H + .03, .94, .2, .17, { x: .22, k: .01 })), kegel(H - .01, .75, .2, .14, { x: .025, falten: .014, n: 10 }), ell([.01, .88, 0], [.13, .17, .165], .04), kegel(.7, .74, .162, .158, { k: .005 }), ...beide(z => ell([0, 1.01, z * .16], [.09, .06, .075], .02)), ...gesicht(1.16, 1.04), kap([.06, 1.1, 0], [.115, .9, 0], .065, .022, .02), ell([-.045, 1.14, 0], [.085, .13, .1], .02), kegel(1.205, 1.27, .112, .122, { k: .005 }), ...Array.from({ length: 6 }, (_, i) => { const a = i * PI / 3; return kegel(1.26, 1.35, .036, .018, { x: cos(a) * .105, z: sin(a) * .105, k: .008 }); }), ell([0, 1.27, 0], [.098, .1, .098]), quader([0, 1.45, 0], [.018, .1, .02], .006, .012), quader([0, 1.465, 0], [.018, .022, .065], .006)],
    arm: [...beide(z => kap([0, 1.0, z * .17], [.1, .82, z * .18], .058, .05)), ...beide(z => kap([.1, .82, z * .18], [.255, .77, z * .03], .048, .036)), ell([.26, .77, 0], [.045, .05, .06]), kap([.26, .7, 0], [.26, .87, 0], .021), ell([.26, .885, 0], [.034, .034, .034]), quader([.26, .68, 0], [.026, .021, .11], .01), quader([.26, .43, 0], [.018, .25, .034], .012)], um: [0, .98, 0], holt: 2.7, trifft: 1.15, hoehe: .9 },
};

// ---- Feld füllen: jeder Baustein rechnet nur in seinem eigenen Kasten
function feld(teile, q) {
  const b = [9, 9, 9, -9, -9, -9]; for (const t of teile) if (!t.weg) for (let i = 0; i < 3; i++) { b[i] = min(b[i], t.b[i]); b[i + 3] = max(b[i + 3], t.b[i + 3]); }
  const o = [0, 1, 2].map(i => b[i] - 3 * q), n = [0, 1, 2].map(i => Math.ceil((b[i + 3] - b[i]) / q) + 7), w = new Float32Array(n[0] * n[1] * n[2]).fill(.25);
  for (const t of teile) {
    const r = t.k + 3.5 * q, v = [0, 1, 2].map(i => max(0, Math.floor((t.b[i] - r - o[i]) / q))), e = [0, 1, 2].map(i => min(n[i] - 1, Math.ceil((t.b[i + 3] + r - o[i]) / q)));
    for (let k = v[2]; k <= e[2]; k++) for (let j = v[1]; j <= e[1]; j++) { let a = v[0] + n[0] * (j + n[1] * k); for (let i = v[0]; i <= e[0]; i++, a++) { const d = t.d(o[0] + i * q, o[1] + j * q, o[2] + k * q), c = w[a]; if (t.weg) { const h = max(0, t.k - abs(c + d)) / t.k; w[a] = max(c, -d) + h * h * t.k * .25; } else { const h = max(0, t.k - abs(c - d)) / t.k; w[a] = min(c, d) - h * h * t.k * .25; } } }
  }
  return { w, n, o, q };
}
const lies = (f, x, y, z) => { const i = Math.round((x - f.o[0]) / f.q), j = Math.round((y - f.o[1]) / f.q), k = Math.round((z - f.o[2]) / f.q); return i < 0 || j < 0 || k < 0 || i >= f.n[0] || j >= f.n[1] || k >= f.n[2] ? .2 : f.w[i + f.n[0] * (j + f.n[1] * k)]; };
const geo = ({ pos, idx }, farbe) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal, c = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) { const v = farbe(pos[i], pos[i + 1], pos[i + 2], n.getX(i / 3), n.getY(i / 3), n.getZ(i / 3)); c[i] = c[i + 1] = c[i + 2] = v; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
// Genauer Abstand an einem Punkt, für scharfe Kanten und saubere Lichtkanten
const genau = (teile, x, y, z) => { let w = .25; for (const t of teile) { const b = t.b, r = t.k + .06; if (x < b[0] - r || y < b[1] - r || z < b[2] - r || x > b[3] + r || y > b[4] + r || z > b[5] + r) continue; const d = t.d(x, y, z), h = max(0, t.k - abs(t.weg ? w + d : w - d)) / t.k, e = h * h * t.k * .25; w = t.weg ? max(w, -d) + e : min(w, d) - e; } return w; };
function flaeche(teile, voll, fein) {
  const f = feld(teile, fein), m = netz(f.w, ...f.n, f.q, ...f.o), p = m.pos, N = new Float32Array(p.length), e = .005;
  for (let i = 0; i < p.length; i += 3) for (let runde = 0; runde < 2; runde++) { const x = p[i], y = p[i + 1], z = p[i + 2], d = genau(teile, x, y, z); let a = genau(teile, x + e, y, z) - d, b = genau(teile, x, y + e, z) - d, c = genau(teile, x, y, z + e) - d; const l = hypot(a, b, c) || 1; a /= l; b /= l; c /= l; if (!runde) { const s = max(-.009, min(.009, d)); p[i] -= a * s; p[i + 1] -= b * s; p[i + 2] -= c * s; } else { N[i] = a; N[i + 1] = b; N[i + 2] = c; } }
  const g = geo(m, () => 1), farbe = g.attributes.color; g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  // Ritzen dunkel, abgegriffene Kanten hell
  for (let i = 0; i < p.length; i += 3) { let s = 0; for (const d of [.03, .065, .12]) s += max(0, min(1, lies(voll, p[i] + N[i] * d, p[i + 1] + N[i + 1] * d, p[i + 2] + N[i + 2] * d) / d)); const kante = max(0, min(1, (lies(f, p[i] - N[i] * .037, p[i + 1] - N[i + 1] * .037, p[i + 2] - N[i + 2] * .037) + .034) / .02)), v = .16 + .84 * (s / 3) ** 1.35 + kante * .22; farbe.setXYZ(i / 3, v, v, v); }
  return g;
}

const wuerfel = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const rausch = (x, y, z) => sin(x * 41 + sin(z * 33)) * .5 + sin(y * 47 + sin(x * 37) * 1.3) * .5 + sin(z * 53 + y * 29) * .4;
// Bruchstücke: Statue wird entlang rauer Flächen in feste Brocken geteilt
function brocken(teile, zahl, zf) {
  const f = feld(teile, .031), { w, n, o, q } = f, innen = []; for (let i = 0; i < w.length; i++) if (w[i] < -.012) innen.push(i);
  const ort = i => { const a = i % n[0], b = Math.floor(i / n[0]) % n[1], c = Math.floor(i / n[0] / n[1]); return [o[0] + a * q, o[1] + b * q, o[2] + c * q]; }, saat = [];
  while (saat.length < zahl) { let best, weit = -1; for (let t = 0; t < 7; t++) { const p = ort(innen[Math.floor(zf() * innen.length)]), d = min(9, ...saat.map(s => hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]))) * (.6 + zf() * .4); if (d > weit) { weit = d; best = p; } } saat.push(best); }
  return saat.map((s, si) => {
    const v = new Float32Array(w.length).fill(.2), grenze = (x, y, z) => { let g = -9; const a = (x - s[0]) ** 2 + (y - s[1]) ** 2 + (z - s[2]) ** 2; for (let j = 0; j < saat.length; j++) { if (j === si) continue; const t = saat[j], l = hypot(t[0] - s[0], t[1] - s[1], t[2] - s[2]); g = max(g, (a - (x - t[0]) ** 2 - (y - t[1]) ** 2 - (z - t[2]) ** 2) / (2 * l)); } return g; };
    for (let i = 0; i < w.length; i++) { if (w[i] > .06) continue; const [x, y, z] = ort(i), g = grenze(x, y, z); if (g < .08) v[i] = max(w[i], g + rausch(x, y, z) * .009); }
    const m = netz(v, ...n, q, ...o); if (m.pos.length < 24) return null;
    const c = [0, 0, 0]; for (let i = 0; i < m.pos.length; i++) c[i % 3] += m.pos[i] / (m.pos.length / 3);
    const g = geo(m, (x, y, z) => lies(f, x, y, z) < -.022 ? 1.35 : .8); g.translate(-c[0], -c[1], -c[2]);
    const p = g.attributes.position, pkt = []; let r = 0; // äußerste Punkte tragen die Kollision
    for (let i = 0; i < 14; i++) { const a = i * 2.39996, y = 1 - (i + .5) / 7, h = sqrt(max(0, 1 - y * y)); let best = -9, e; for (let j = 0; j < p.count; j++) { const d = p.getX(j) * cos(a) * h + p.getY(j) * y + p.getZ(j) * sin(a) * h; if (d > best) { best = d; e = j; } } pkt.push(new THREE.Vector3().fromBufferAttribute(p, e)); r += pkt[i].length() / 14; }
    return { g, mitte: new THREE.Vector3(...c), pkt, r };
  }).filter(Boolean);
}
export const ZERO = new THREE.Vector3();
// Baut alle Statuen nacheinander und meldet den Fortschritt, damit die Seite nicht stehen bleibt
export async function bauStatuen(melde = () => {}) {
  const F = {}, zf = wuerfel(90210), pause = () => new Promise(r => setTimeout(r)); let i = 0;
  for (const k of 'pnbrqk') { const a = ART[k], alle = [...a.koerper, ...a.arm]; melde(i / 12); await pause(); const voll = feld(alle, .031), f = F[k] = { koerper: flaeche(a.koerper, voll, k === 'p' ? .0215 : .0185), arm: flaeche(a.arm, voll, .0185).translate(...a.um.map(v => -v)), um: new THREE.Vector3(...a.um), holt: a.holt, trifft: a.trifft, hoehe: a.hoehe }; f.hoch = max(voll.o[1] + (voll.n[1] - 4) * voll.q); melde(++i / 12); await pause(); f.brocken = brocken(alle, k === 'p' ? 13 : 19, zf); i++; }
  melde(1); return F;
}
// Verwitterter Stein: Körnung und Flecken rechnet die Grafikkarte, sie wandern mit den Bruchstücken mit
export function steinMaterial(farbe, fleck, E, hell) {
  const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: .86, metalness: 0, vertexColors: true, envMap: E, envMapIntensity: hell });
  m.onBeforeCompile = s => {
    s.uniforms.fleck = { value: new THREE.Color(fleck) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vStein;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvStein = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vStein; uniform vec3 fleck; float korn;
float hh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float rs(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat gr = rs(vStein * 6. + 3.); korn = rs(vStein * 55.); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * fleck, smoothstep(.4, .95, gr) * .6); diffuseColor.rgb *= .86 + .28 * korn;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1), hg = korn * .0035; normal = normalize(abs(dt) * normal - sign(dt) * (dFdx(hg) * r1 + dFdy(hg) * r2)); }');
  };
  return m;
}
