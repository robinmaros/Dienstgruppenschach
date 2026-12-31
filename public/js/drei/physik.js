// Kleine Starrkörper-Physik: Körper bestehen aus Außenpunkten und stoßen gegen Boden, Brettrand,
// stehende Figuren (als Drehkörper mit Umriss) und grob gegeneinander.
import * as THREE from '../../vendor/three.js';
const v = () => new THREE.Vector3(), r = v(), n = v(), u = v(), t = v(), j = v(), rn = v(), dq = new THREE.Quaternion();
// Umriss einer Figur: größter Radius je Höhenstufe
export function umriss(geos, stufen = 40) {
  let hoch = 0; for (const [g, o] of geos) { g.computeBoundingBox(); hoch = Math.max(hoch, g.boundingBox.max.y + o.y); }
  const R = new Float32Array(stufen); for (const [g, o] of geos) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = Math.min(stufen - 1, Math.max(0, Math.floor((p.getY(i) + o.y) / hoch * stufen))); R[s] = Math.max(R[s], Math.hypot(p.getX(i) + o.x, p.getZ(i) + o.z)); } }
  for (let i = 1; i < stufen; i++) if (!R[i]) R[i] = R[i - 1]; return { R, hoch };
}
export function welt({ rand = 4.69, tisch = -.52, stoss = () => {} } = {}) {
  const K = [];
  const kontakt = (k, tiefe, vx, vz, haft, prall) => { // Stoß am Punkt r in Richtung n
    u.crossVectors(k.w, r).add(k.v); u.x -= vx; u.z -= vz; const vn = u.dot(n); rn.crossVectors(r, n);
    k.schub.addScaledVector(n, Math.max(0, tiefe - .003)); k.beruehrt++; if (vn >= 0) return 0;
    const jn = -(1 + (vn < -.8 ? prall : 0)) * vn / (1 + rn.lengthSq() / k.I); j.copy(n).multiplyScalar(jn);
    t.copy(u).addScaledVector(n, -vn); const s = t.length(); if (s > 1e-4) { t.divideScalar(s); rn.crossVectors(r, t); j.addScaledVector(t, -Math.min(haft * jn, s / (1 + rn.lengthSq() / k.I))); }
    k.v.add(j); k.w.addScaledVector(rn.crossVectors(r, j), 1 / k.I); return jn;
  };
  function teil(dt, feste) {
    for (const k of K) {
      if (k.ruht) continue; k.v.y -= 13 * dt; k.p.addScaledVector(k.v, dt); const w = k.w.length(); if (w > 14) k.w.multiplyScalar(14 / w); if (w > 1e-5) { dq.setFromAxisAngle(t.copy(k.w).divideScalar(w), w * dt); k.q.premultiply(dq).normalize(); }
      k.schub.set(0, 0, 0); k.beruehrt = 0; const nah = feste.filter(c => c.f !== k.ohne && Math.hypot(c.x - k.p.x, c.z - k.p.z) < k.weit + .45);
      for (const p of k.pkt) {
        r.copy(p).applyQuaternion(k.q); const x = k.p.x + r.x, y = k.p.y + r.y, z = k.p.z + r.z, m = Math.max(Math.abs(x), Math.abs(z));
        if (m < rand) { if (y < 0) { if (y > -.16) { n.set(0, 1, 0); kontakt(k, -y, 0, 0, .55, k.prall); } else { Math.abs(x) > Math.abs(z) ? n.set(Math.sign(x), 0, 0) : n.set(0, 0, Math.sign(z)); kontakt(k, rand - m, 0, 0, .3, .2); } } } else if (y < tisch) { n.set(0, 1, 0); kontakt(k, tisch - y, 0, 0, .6, k.prall); }
        for (const c of nah) { const h = (y - c.y) / c.s; if (h < 0 || h > c.u.hoch) continue; const R = c.u.R[Math.min(c.u.R.length - 1, Math.floor(h / c.u.hoch * c.u.R.length))] * c.s, d = Math.hypot(x - c.x, z - c.z); if (d >= R) continue; const oben = (c.u.hoch - h) * c.s; if (oben < R - d) n.set(0, 1, 0); else n.set((x - c.x) / (d || 1), .12, (z - c.z) / (d || 1)).normalize(); const jn = kontakt(k, Math.min(oben, R - d), c.vx, c.vz, .35, .25); if (jn > .7) stoss(c.f, jn, n); }
      }
      if (k.beruehrt) { k.p.addScaledVector(k.schub, .35 / Math.max(1, k.beruehrt * .5)); const d = Math.exp(-dt * 2.2); k.v.multiplyScalar(d); k.w.multiplyScalar(Math.exp(-dt * 3)); k.stil = k.v.lengthSq() + k.w.lengthSq() * .03 < .012 ? k.stil + dt : 0; if (k.stil > .25) k.ruht = true; }
    }
    for (let a = 0; a < K.length; a++) for (let b = a + 1; b < K.length; b++) { const A = K[a], B = K[b]; if (A.ruht && B.ruht) continue; t.copy(B.p).sub(A.p); const d = t.length(), m = (A.kern + B.kern) * .8; if (d >= m || d < 1e-4) continue; t.divideScalar(d); const vn = u.copy(B.v).sub(A.v).dot(t), q = A.m / (A.m + B.m), s = (m - d) * .12; A.p.addScaledVector(t, -s * (1 - q)); B.p.addScaledVector(t, s * q); if (vn < 0) { A.v.addScaledVector(t, vn * 1.1 * (1 - q)); B.v.addScaledVector(t, -vn * 1.1 * q); if (vn < -.4) A.ruht = B.ruht = false; } }
  }
  return {
    dazu(o) { const weit = Math.max(...o.pkt.map(p => p.length())); const k = { v: v(), w: v(), schub: v(), m: 1, prall: .22, stil: 0, weit, kern: weit * .7, I: .4 * weit * weit, ...o }; K.push(k); return k; },
    fort(k) { const i = K.indexOf(k); if (i >= 0) K.splice(i, 1); }, leer() { K.length = 0; }, get wach() { return K.some(k => !k.ruht); }, K,
    schritt(dt, feste) { if (!K.some(k => !k.ruht)) return; const z = Math.max(1, Math.ceil(dt / .005)); for (let i = 0; i < z; i++) teil(dt / z, feste); for (const k of K) if (k.zeig) k.zeig(k); },
  };
}
