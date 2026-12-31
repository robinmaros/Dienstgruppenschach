// Zauberschach: Halle, Statuen, Kamera, Züge und Matt in 3D. Kennt keine Schachregeln, die kommen von außen.
import * as THREE from '../../vendor/three.js';
import { bauStatuen, steinMaterial, ZERO } from './stein.js';
import { welt, umriss } from './physik.js';
import { ton } from './klang.js';

const lage = f => new THREE.Vector3(f.charCodeAt(0) - 100.5, 0, 4.5 - +f[1]);
const wuerfel = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const leinwand = (b, h = b) => { const c = document.createElement('canvas'); c.width = b; c.height = h; return [c, c.getContext('2d')]; };
// Alte Steinplatte: körnig, fleckig, mit Rissen und abgestoßenen Kanten
function platteStein(c, x, y, g, grund, dunkel, zf) {
  c.save(); c.beginPath(); c.rect(x, y, g, g); c.clip(); c.fillStyle = grund; c.fillRect(x, y, g, g);
  for (let i = 0; i < 16; i++) { const a = x + zf() * g, b = y + zf() * g, r = g * (.12 + zf() * .35), v = c.createRadialGradient(a, b, 0, a, b, r), f = zf() < .5 ? dunkel : '#d8cfbf'; v.addColorStop(0, f + '30'); v.addColorStop(1, f + '00'); c.fillStyle = v; c.fillRect(x, y, g, g); }
  for (let i = 0; i < g * 6; i++) { c.fillStyle = zf() < .55 ? '#0000002c' : '#ffffff1c'; const s = 1 + zf() * 2; c.fillRect(x + zf() * g, y + zf() * g, s, s); }
  c.lineCap = 'round'; for (let i = 0; i < 1 + zf() * 2; i++) { let a = x + zf() * g, b = y + zf() * g, w = zf() * 6; for (let j = 0; j < 16; j++) { const p = a + Math.cos(w) * g * .045, q = b + Math.sin(w) * g * .045; c.strokeStyle = '#0d0b0fb0'; c.lineWidth = g * .008 * (1 - j / 18); c.beginPath(); c.moveTo(a, b); c.lineTo(p, q); c.stroke(); c.strokeStyle = '#ffffff20'; c.lineWidth = 1; c.beginPath(); c.moveTo(a + 1.5, b + 1.5); c.lineTo(p + 1.5, q + 1.5); c.stroke(); a = p; b = q; w += (zf() - .5) * 1.3; } }
  c.strokeStyle = '#08070ad8'; c.lineWidth = g * .022; c.strokeRect(x, y, g, g); c.strokeStyle = '#ffffff24'; c.lineWidth = 2; c.strokeRect(x + g * .02, y + g * .02, g * .96, g * .96);
  for (let i = 0; i < 5; i++) { const s = zf() * 4 | 0, p = zf() * g, r = g * (.015 + zf() * .03); c.fillStyle = '#0b0a0dcc'; c.beginPath(); c.ellipse(s < 2 ? x + p : x + (s - 2) * g, s < 2 ? y + s * g : y + p, r * (1 + zf()), r, zf() * 3, 0, 7); c.fill(); }
  c.restore();
}
const HELL = ['#a99e8b', '#5b5348'], DUNKEL = ['#4d4a50', '#1d1b20'], WEISS = ['#ddd6c8', '#b5a890'], SCHWARZ = ['#6a6470', '#6d6675'], RAHMEN = ['#4a464a', '#1d1b20'], NACHT = '#0c0d14';

export function brett3d({ ruhig = false } = {}) {
  const el = document.createElement('div'); el.className = 'drei3d';
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(2, devicePixelRatio)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true;
  el.append(R.domElement);
  const S = new THREE.Scene(), K = new THREE.PerspectiveCamera(32, 1, .5, 80), pm = new THREE.PMREMGenerator(R);
  S.background = new THREE.Color(NACHT); S.fog = new THREE.Fog(NACHT, 30, 52);
  const E = pm.fromScene(new THREE.RoomEnvironment(), .035).texture, HELLE = { stein: .2, metall: .72, tisch: .06 };
  const sonne = new THREE.DirectionalLight('#cfdcff', 3.3); sonne.position.set(-5.5, 9.5, 4.5); sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048); Object.assign(sonne.shadow.camera, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5, near: 2, far: 24 }); sonne.shadow.bias = -.0004; sonne.shadow.normalBias = .018; sonne.shadow.radius = 5; S.add(sonne);
  const kante = new THREE.DirectionalLight('#7fa0ff', 1.9); kante.position.set(6, 4, -7); S.add(kante);
  const C = new THREE.OrbitControls(K, R.domElement); Object.assign(C, { enablePan: false, enableDamping: true, dampingFactor: .08, minDistance: 6, maxDistance: 30, maxPolarAngle: 1.46, minPolarAngle: .001, rotateSpeed: .75 }); C.target.set(0, .1, 0);

  const feuer = [[-6.6, -7], [6.6, -7], [-6.6, 7], [6.6, 7]].map(([x, z], i) => { const g = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: '#3a363b', roughness: .9 }); const s = new THREE.Mesh(new THREE.CylinderGeometry(.34, .46, 1.7, 8).translate(0, .33, 0), st), k = new THREE.Mesh(new THREE.CylinderGeometry(.62, .3, .42, 8).translate(0, 1.35, 0), st), f = new THREE.Sprite(new THREE.SpriteMaterial({ map: glut(), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); f.position.y = 2.15; f.scale.set(1.7, 2.8, 1); g.add(s, k, f); g.position.set(x, 0, z); if (i === 0 || i === 3) { const l = new THREE.PointLight('#ff9a4a', 95, 26, 2); l.position.set(0, 3, 0); g.add(l); g.userData.l = l; } g.userData.f = f; S.add(g); return g; });
  function glut() { const [c, x] = leinwand(96, 160); x.globalCompositeOperation = 'lighter'; for (let z = 0; z < 4; z++) for (let i = 0; i < 32; i++) { const h = i / 45, a = 48 + Math.sin(h * 5 + z * 1.7) * 13 * h + (z - 1.5) * 9 * (1 - h), y = 132 - h * (118 - Math.abs(z - 1.5) * 34), r = (21 - 6 * Math.abs(z - 1.5)) * Math.sin(Math.min(1, (h + .16) * 1.15) * Math.PI) ** .7 + 2, v = x.createRadialGradient(a, y, 0, a, y, r); v.addColorStop(0, h < .4 ? '#ffb95030' : '#ff7a2426'); v.addColorStop(1, '#ff400000'); x.fillStyle = v; x.fillRect(0, 0, 96, 160); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  // Staub: weiche Wolken, die aufsteigen und verwehen
  const staub = (() => { const N = 220, p = new Float32Array(N * 3), a = new Float32Array(N * 2), l = Array.from({ length: N }, () => ({ t: 1, d: 1 })), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('art', new THREE.BufferAttribute(a, 2)); let i = 0, an = false; const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { hoehe: { value: 600 } }, vertexShader: 'attribute vec2 art; varying float a; uniform float hoehe; void main(){ a = art.y; vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = art.x * hoehe / -m.z; }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.55, .48, .45), a * smoothstep(1., .1, d)); }' }), m = new THREE.Points(g, mat); m.frustumCulled = false; S.add(m);
    return { mat, puste(x, y, z, n, kraft = 1, gross = .5) { for (let q = 0; q < n; q++) { const o = l[i++ % N], w = Math.random() * 6.3, s = Math.random() * kraft; Object.assign(o, { x: x + Math.cos(w) * .25 * Math.random(), y: y + Math.random() * .1, z: z + Math.sin(w) * .25 * Math.random(), vx: Math.cos(w) * s, vz: Math.sin(w) * s, vy: (.15 + Math.random() * .7) * kraft, t: 0, d: .7 + Math.random() * 1.1, g: gross * (.5 + Math.random()) }); } an = true; }, schritt(dt) { if (!an) return false; an = false; l.forEach((o, q) => { o.t += dt / o.d; if (o.t < 1) { an = true; const b = Math.exp(-dt * 2.4); o.vx *= b; o.vz *= b; o.vy *= b; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; p[q * 3] = o.x; p[q * 3 + 1] = o.y; p[q * 3 + 2] = o.z; a[q * 2] = o.g * (.5 + o.t); a[q * 2 + 1] = .42 * Math.min(1, o.t * 8) * (1 - o.t) ** 1.4; } else a[q * 2 + 1] = 0; }); g.attributes.position.needsUpdate = g.attributes.art.needsUpdate = true; return true; } }; })();
  // Tisch
  const tisch = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2).translate(0, -.52, 0), new THREE.MeshStandardMaterial({ color: '#7d7884', roughness: .9, metalness: 0, envMap: E, envMapIntensity: HELLE.tisch })); tisch.receiveShadow = true; S.add(tisch);
  // Rahmen mit abgeschrägten Kanten
  const form = (a, r) => { const s = new THREE.Shape(); s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a); s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a); return s; };
  const rahmenMat = new THREE.MeshStandardMaterial({ roughness: .85, envMap: E, envMapIntensity: HELLE.stein }), goldMat = new THREE.MeshStandardMaterial({ color: '#8a6a3a', roughness: .55, metalness: 1, envMap: E, envMapIntensity: HELLE.metall });
  const rahmen = new THREE.Mesh(new THREE.ExtrudeGeometry(form(4.62, .12), { depth: .36, bevelEnabled: true, bevelSize: .07, bevelThickness: .07, bevelSegments: 5 }).rotateX(-Math.PI / 2).translate(0, -.445, 0), rahmenMat); rahmen.castShadow = rahmen.receiveShadow = true; S.add(rahmen);
  { const a = rahmen.geometry.attributes.position, uv = rahmen.geometry.attributes.uv; for (let i = 0; i < a.count; i++) uv.setXY(i, a.getX(i) / 5 + a.getY(i) * .2, a.getZ(i) / 5 + a.getY(i) * .2); }
  for (const [x, z, b, h] of [[0, 4.05, 8.16, .06], [0, -4.05, 8.16, .06], [4.05, 0, .06, 8.16], [-4.05, 0, .06, 8.16]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(b, .03, h), goldMat); m.position.set(x, -.008, z); m.receiveShadow = true; S.add(m); }
  // Buchstaben und Zahlen auf dem Rahmen, zu beiden Seiten lesbar
  { const [c, x] = leinwand(2048), g = 2048 / 9.3; x.fillStyle = '#e8bd68'; x.font = `600 ${g * .27}px Barlow, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const setz = (t, u, v, w) => { x.save(); x.translate(1024 + u * g, 1024 + v * g); x.rotate(w); x.fillText(t, 0, 0); x.restore(); }; for (let i = 0; i < 8; i++) { const b = 'abcdefgh'[i]; setz(b, i - 3.5, 4.36, 0); setz(b, i - 3.5, -4.36, Math.PI); setz(8 - i, -4.36, i - 3.5, 0); setz(8 - i, 4.36, i - 3.5, Math.PI); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(9.3, 9.3).rotateX(-Math.PI / 2).translate(0, -.012, 0), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); S.add(m); }
  const feldMat = new THREE.MeshStandardMaterial({ roughness: .78, envMap: E, envMapIntensity: HELLE.stein }), platte = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), feldMat); platte.receiveShadow = true; S.add(platte);
  const flach = (f, a) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: f, transparent: true, opacity: a, depthWrite: false, toneMapped: false })); m.position.y = .004; m.visible = false; S.add(m); return m; };
  const letzt = [flach('#ffc84a', .2), flach('#ffc84a', .32)], wahl = flach('#6fe0a0', .55), schach = flach('#ff3a2a', .6), punkte = Array.from({ length: 28 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(.15, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4fd68c', transparent: true, opacity: .85, depthWrite: false, toneMapped: false })); m.position.y = .007; m.visible = false; S.add(m); return m; }), ringe = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.4, .48, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4fd68c', transparent: true, opacity: .95, depthWrite: false, toneMapped: false })); m.position.y = .008; m.visible = false; S.add(m); return m; });

  let M, STEIN; const UMR = {}, umr = art => UMR[art] ||= umriss([[STEIN[art].koerper, ZERO], [STEIN[art].arm, STEIN[art].um]]);
  const textur = (c, wdh) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (wdh) t.wrapS = t.wrapT = wdh; return t; };
  // Einmal alles meißeln: Statuen, Bodenplatten, Halle
  async function baue(melde) {
    STEIN = await bauStatuen(melde); const zf = wuerfel(4711), [c, x] = leinwand(2048), g = 256, [c2, x2] = leinwand(1024);
    for (let i = 0; i < 64; i++) { const a = i % 8, b = i >> 3; platteStein(x, a * g, b * g, g, ...((a + b) % 2 ? DUNKEL : HELL), zf); }
    for (let i = 0; i < 16; i++) platteStein(x2, (i % 4) * 256, (i >> 2) * 256, 256, ...RAHMEN, zf);
    feldMat.map = textur(c); rahmenMat.map = textur(c2, THREE.MirroredRepeatWrapping); const boden = tisch.material.map = textur(c2, THREE.RepeatWrapping); boden.repeat.set(9, 9);
    for (const m of [feldMat, rahmenMat, tisch.material]) m.needsUpdate = true; M = { w: steinMaterial(...WEISS, E, .16), b: steinMaterial(...SCHWARZ, E, .24) };
  }
  const auf = {}, weg = { w: [], b: [] };
  function neu(farbe, art) {
    const f = new THREE.Group(), netz = g => { const m = new THREE.Mesh(g, M[farbe]); m.castShadow = m.receiveShadow = true; m.userData.figur = f; return m; }; f.userData = { farbe, art };
    const t = STEIN[art], a = f.userData.arm = new THREE.Group(); a.position.copy(t.um); a.add(netz(t.arm)); f.add(netz(t.koerper), a);
    f.rotation.y = blick(farbe); S.add(f); return f;
  }
  const blick = farbe => farbe === 'w' ? Math.PI / 2 : -Math.PI / 2;

  // ---- Bewegungen: kleine Abläufe, die nacheinander oder zugleich laufen
  let zuletzt = ['schraeg', 'w'], laeufe = [], wach = 2, letzte = 0;
  const lauf = (dauer, tu, ab = 0) => new Promise(ok => { laeufe.push({ t: -ab, dauer, tu, ok }); weck(); });
  const weich = t => t * t * (3 - 2 * t), aus = t => 1 - (1 - t) ** 3;
  const PH = welt({ rand: 4.69, stoss: (f, k) => { if (f.userData.wippt) return; f.userData.wippt = true; const s = Math.min(.11, k * .035), z = f.rotation.z; lauf(.7, t => { f.rotation.z = z + Math.sin(t * Math.PI * 5) * s * (1 - t) ** 2; if (t === 1) { f.rotation.z = z; f.userData.wippt = false; } }); } });
  let ziehend = null; const alteLage = new Map();
  // Alles, woran Trümmer und fallende Figuren abprallen: stehende Figuren samt der ziehenden
  const feste = dt => [...new Set([...Object.values(auf), ziehend].filter(Boolean))].map(f => { const p = f.position, a = alteLage.get(f) || [p.x, p.z]; alteLage.set(f, [p.x, p.z]); const g = Math.max(dt, .004); return { f, x: p.x, y: p.y, z: p.z, s: f.scale.x, u: umr(f.userData.art), vx: Math.max(-4, Math.min(4, (p.x - a[0]) / g)), vz: Math.max(-4, Math.min(4, (p.z - a[1]) / g)) }; });
  const warte = s => lauf(s, () => {}), richt = (a, b) => Math.atan2(b.z - a.z, b.x - a.x);
  const drehe = (f, ziel, d) => { const y = f.rotation.y, w = Math.atan2(Math.sin(ziel - y), Math.cos(ziel - y)); return Math.abs(w) < .02 ? Promise.resolve() : lauf(d, t => { f.rotation.y = y + w * weich(t); if (t === 1) f.rotation.y = ziel; }); };
  // Wie hoch muss man heben, um über alle Figuren auf dem Weg zu kommen?
  const freiHoch = (a, b, ohne) => { let h = .22; const x = b.x - a.x, z = b.z - a.z, l = x * x + z * z || 1; for (const k in auf) { const g = auf[k]; if (ohne.includes(g)) continue; const p = g.position, t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / l)); if (Math.hypot(p.x - a.x - x * t, p.z - a.z - z * t) < .78) h = Math.max(h, umr(g.userData.art).hoch + .08); } return h; };
  // Freieste Richtung zum Fallen, möglichst nah an der gewünschten
  const platz = (feld, wunsch, lang) => { const p = lage(feld); let best = wunsch, note = 1e9; for (let i = 0; i < 24; i++) { const w = wunsch + i / 24 * Math.PI * 2, c = Math.cos(w), s = Math.sin(w); let n = (1 - Math.cos(w - wunsch)) * .35; for (const k in auf) { if (k === feld) continue; const q = lage(k), x = q.x - p.x, z = q.z - p.z, t = Math.max(0, Math.min(lang, x * c + z * s)), d = Math.hypot(x - t * c, z - t * s); if (d < .75) n += (.75 - d) * 3; } if (n < note - 1e-6) { note = n; best = w; } } return best; };
  const abstell = (farbe, i) => K.aspect < 1 ? new THREE.Vector3((farbe === 'w' ? 1 : -1) * (-3.85 + (i % 10) * .86), -.52, (farbe === 'w' ? -1 : 1) * (5.4 + (i / 10 | 0) * .8)) : new THREE.Vector3((farbe === 'w' ? -1 : 1) * (5.35 + (i >> 3) * .72), -.52, (farbe === 'w' ? -1 : 1) * (3.4 - (i % 8) * .86));

  // ---- Zauberschach: schleifen, ausholen, zerschlagen
  let bebt = 0; const risse = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: rissBild(), transparent: true, opacity: .85, depthWrite: false })); m.position.y = .003; m.visible = false; S.add(m); return m; }); let rissNr = 0;
  function rissBild() { const [c, x] = leinwand(256), z = Math.random; x.translate(128, 128); x.lineCap = 'round'; const v = x.createRadialGradient(0, 0, 4, 0, 0, 90); v.addColorStop(0, '#060507a0'); v.addColorStop(1, '#06050700'); x.fillStyle = v; x.fillRect(-128, -128, 256, 256); for (let i = 0; i < 9; i++) { let a = 0, b = 0, w = i / 9 * 6.28 + z() * .5; for (let j = 0; j < 9; j++) { const p = a + Math.cos(w) * 12, q = b + Math.sin(w) * 12; x.strokeStyle = '#060507'; x.lineWidth = 4.5 * (1 - j / 10); x.beginPath(); x.moveTo(a, b); x.lineTo(p, q); x.stroke(); a = p; b = q; w += (z() - .5) * 1.1; } } return new THREE.CanvasTexture(c); }
  const schleif = (f, b) => { const a = f.position.clone(), l = Math.hypot(b.x - a.x, b.z - a.z), d = .35 + l * .24; if (l < .01) return Promise.resolve(); ton.schleif(d); let s = 0; return lauf(d, t => { const u = weich(t); f.position.set(a.x + (b.x - a.x) * u, 0, a.z + (b.z - a.z) * u); if (t < 1) { f.position.y = Math.abs(Math.sin(t * d * 70)) * .006; if ((s += u) > .4 && t > .08) { s = 0; staub.puste(f.position.x - Math.cos(richt(a, b)) * .3, .03, f.position.z - Math.sin(richt(a, b)) * .3, 2, .35, .42); } } }); };
  const armZu = (f, z, d, weise = weich) => { const a = f.userData.arm, von = a.rotation.z; return lauf(d, t => { a.rotation.z = von + (z - von) * weise(t); }); };
  // Statue zerspringt in ihre Bruchstücke; bleibt = Trümmer bleiben liegen
  function zerbirst(f, w, kraft = 1, hoehe = .6, bleibt = false) {
    const T = STEIN[f.userData.art], p = f.position, z = Math.random, stuecke = []; S.remove(f); f.updateMatrixWorld();
    for (const b of T.brocken) { const m = new THREE.Mesh(b.g, M[f.userData.farbe]); m.castShadow = m.receiveShadow = true; S.add(m); const ort = b.mitte.clone().applyQuaternion(f.quaternion).add(p), k = PH.dazu({ p: ort, q: f.quaternion.clone(), pkt: b.pkt, m: b.r ** 3 * 200, zeig: k => { m.position.copy(k.p); m.quaternion.copy(k.q); } }), nah = Math.exp(-(((b.mitte.y - hoehe) / .45) ** 2)), s = kraft * (.35 + nah * 1.9) * (.7 + z() * .6), ax = ort.x - p.x, az = ort.z - p.z; k.v.set(Math.cos(w) * s + ax * 3.2 * kraft + (z() - .5) * .5, (.3 + z() * 1.3) * nah * kraft, Math.sin(w) * s + az * 3.2 * kraft + (z() - .5) * .5); k.w.set(z() - .5, z() - .5, z() - .5).multiplyScalar(9 * kraft * nah + 2); k.zeig(k); stuecke.push([m, k]); }
    trumm.push(...stuecke); staub.puste(p.x, hoehe, p.z, 34, 1.5, .8); staub.puste(p.x, .1, p.z, 22, 1.9, .9); bebt = Math.max(bebt, .1 * kraft); ton.bruch(); const r = risse[rissNr++ % risse.length]; r.position.x = p.x; r.position.z = p.z; r.rotation.y = z() * 6; r.visible = true;
    if (!bleibt) stuecke.forEach(([m, k], i) => lauf(.7, t => { m.scale.setScalar(1 - t * t); if (t === 1) { S.remove(m); PH.fort(k); } }, 2.1 + i * .05 + z() * .3));
  }
  const trumm = [];
  // Zerschlagene stehen als halb versunkene Ruinen am Rand
  const ruine = (f, i) => { f.position.copy(abstell(f.userData.farbe, i)); f.position.y -= .1; f.scale.setScalar(.78); f.rotation.set(((i * 7) % 5 - 2) * .07, blick(f.userData.farbe) + ((i * 3) % 4 - 1.5) * .3, ((i * 5) % 7 - 3) * .06); };
  function zurRuine(o) { const { farbe, art } = o.userData, f = neu(farbe, art), l = weg[farbe]; l.push(f); ruine(f, l.length - 1); const y = f.position.y; return lauf(1.2, t => { f.position.y = y - 1.4 * (1 - aus(t)); }, 1); }
  const kinoWeg = async () => { if (!nahe) return; const [p, z] = nahe, v = K.position.clone(), a = C.target.clone(); nahe = null; await lauf(1, t => { const u = weich(t); K.position.lerpVectors(v, p, u); C.target.lerpVectors(a, z, u); }); C.enabled = true; }; let nahe = null;
  const kinoHin = (p, w) => { if (ruhig) return; const v = K.position.clone(), a = C.target.clone(); nahe ||= [v.clone(), a.clone()]; C.enabled = false; let s = Math.atan2(v.z - p.z, v.x - p.x); const q = Math.atan2(Math.sin(w - s), Math.cos(w - s)); s = w - Math.sign(q || 1) * Math.max(.75, Math.min(1.5, Math.abs(q))); const e = K.aspect < 1 ? 8.6 : 6.6, ziel = new THREE.Vector3(p.x, .55, p.z), zu = new THREE.Vector3(p.x + Math.cos(s) * e, e * .52, p.z + Math.sin(s) * e); lauf(.95, t => { const u = weich(t); K.position.lerpVectors(v, zu, u); C.target.lerpVectors(a, ziel, u); }); };
  async function steinZug(f, { von, nach, ziel, opfer, turm, wird, kino }) {
    const a = lage(von), b = lage(nach), o = opfer && lage(ziel), T = STEIN[f.userData.art], heim = blick(f.userData.farbe), pferd = f.userData.art === 'n'; ziehend = f;
    if (kino && opfer) kinoHin(o, richt(a, o)); else if (nahe) await kinoWeg();
    const w = richt(a, b); let rest = [];
    if (turm) { // Rochade: der Turm versinkt im Boden und steigt am neuen Platz wieder auf
      const t = auf[turm[0]], z = lage(turm[1]); ton.schleif(1.2); staub.puste(t.position.x, .05, t.position.z, 12, .9, .6); delete auf[turm[0]];
      await lauf(.7, u => { t.position.y = -1.3 * weich(u); }); await drehe(f, -w, .25); await schleif(f, b); t.position.x = z.x; t.position.z = z.z; auf[turm[1]] = t; staub.puste(z.x, .05, z.z, 16, 1.1, .6); bebt = .03; await lauf(.7, u => { t.position.y = -1.3 * (1 - aus(u)); });
    } else if (pferd) { // Springer bäumt sich auf, setzt über alle hinweg und landet mit den Hufen auf dem Gegner
      const h = freiHoch(a, b, [f, opfer]) + .25, arm = f.userData.arm; await drehe(f, -w, .28); ton.hieb(); await armZu(f, T.holt, .32, aus); let zerschlagen = false; ton.schleif(.3);
      await lauf(.62, t => { const u = weich(Math.max(0, Math.min(1, (t - .16) / .62))); f.position.set(a.x + (b.x - a.x) * u, h * (t < .45 ? aus(t / .45) : 1 - Math.max(0, (t - .62) / .38) ** 2), a.z + (b.z - a.z) * u); arm.rotation.z = T.holt * (1 - weich(Math.max(0, (t - .55) / .45))); if (opfer && !zerschlagen && t > .62 && f.position.y < umr(opfer.userData.art).hoch) { zerschlagen = true; zerbirst(opfer, w, 1.15, umr(opfer.userData.art).hoch * .8); } if (t === 1) f.position.y = 0; });
      staub.puste(b.x, .04, b.z, 20, 1.5, .6); bebt = Math.max(bebt, opfer ? .12 : .045); ton.plumps(.8); if (opfer) { rest.push(zurRuine(opfer)); await warte(.45); }
    } else {
      const wo = opfer && ziel === nach ? b : o; await drehe(f, -w, .26);
      if (opfer) {
        const ws = richt(ziel === nach ? a : b, wo), weit = ziel === nach ? Math.max(0, a.distanceTo(b) - .97) : a.distanceTo(b); await schleif(f, new THREE.Vector3(a.x + Math.cos(w) * weit, 0, a.z + Math.sin(w) * weit)); if (ziel !== nach) await drehe(f, -ws, .3);
        lauf(.5, t => { opfer.rotation.z = Math.sin(t * 30) * .012; }); await armZu(f, T.holt, .42, aus); await warte(.1); ton.hieb(); let da = false; const y0 = f.rotation.z;
        await lauf(.17, t => { f.userData.arm.rotation.z = T.holt + (T.trifft - T.holt) * t * t; f.rotation.z = y0 - .1 * t; if (t > .82 && !da) { da = true; zerbirst(opfer, ws, 1, Math.min(T.hoehe, umr(opfer.userData.art).hoch * .75)); } });
        rest.push(zurRuine(opfer)); await warte(.38); rest.push(armZu(f, 0, .5)); await lauf(.25, t => { f.rotation.z = -.1 * (1 - weich(t)); }); f.rotation.z = 0; if (ziel === nach) await schleif(f, b);
      } else { await schleif(f, b); }
    }
    f.position.copy(b); f.rotation.z = 0; ziehend = null;
    if (wird) { ton.bruch(); zerbirst(f, Math.random() * 6, .75, .4); const g = auf[nach] = neu(f.userData.farbe, wird); g.position.copy(b); g.position.y = -1.6; await lauf(1, t => { g.position.y = -1.6 * (1 - aus(t)); }); staub.puste(b.x, .05, b.z, 18, 1.1, .6); } else await drehe(f, heim, .28);
    if (opfer) await warte(.35);
  }

  const markiere = (m, f) => { m.visible = !!f; if (f) { const p = lage(f); m.position.x = p.x; m.position.z = p.z; } };
  const api = {
    // Stellung ohne Bewegung aufbauen; figuren = { e4: 'wp', … }, geschlagen = ['bp', …]
    stelle(figuren, geschlagen = [], zug) {
      laeufe = []; PH.leer(); ziehend = null; alteLage.clear(); bebt = 0; trumm.splice(0).forEach(([m]) => S.remove(m)); risse.forEach(m => m.visible = false); if (nahe) { K.position.copy(nahe[0]); C.target.copy(nahe[1]); nahe = null; } C.enabled = true; for (const k in auf) { S.remove(auf[k]); delete auf[k]; } for (const l of Object.values(weg)) { l.forEach(f => S.remove(f)); l.length = 0; }
      for (const k in figuren) { const f = auf[k] = neu(...figuren[k]); f.position.copy(lage(k)); }
      for (const g of geschlagen) { const f = neu(...g), l = weg[g[0]]; l.push(f); ruine(f, l.length - 1); }
      markiere(letzt[0], zug?.von); markiere(letzt[1], zug?.nach); api.zeige(); R.shadowMap.needsUpdate = true; weck();
    },
    zeige(feld, ziele = [], koenig) { markiere(wahl, feld); let a = 0, b = 0; punkte.forEach(m => m.visible = false); ringe.forEach(m => m.visible = false); for (const z of ziele) markiere(auf[z] ? ringe[b++] : punkte[a++], z); markiere(schach, koenig); weck(); },
    // Zug spielen; beute = Feld der geschlagenen Figur, turm = [von, nach] bei der Rochade, wird = neue Figur
    async zug({ von, nach, beute, turm, wird, kino }) {
      const f = auf[von], opfer = beute && auf[beute]; markiere(letzt[0], von); markiere(letzt[1], nach); api.zeige(); delete auf[von]; if (beute) delete auf[beute]; auf[nach] = f;
      return steinZug(f, { von, nach, ziel: beute, opfer, turm, wird, kino });
    },
    wackle(feld) { const f = auf[feld]; if (!f) return; const a = f.userData.arm; staub.puste(f.position.x, .03, f.position.z, 5, .5, .35); ton.schleif(.2); return lauf(.5, t => { a.rotation.z = Math.sin(t * Math.PI) * (f.userData.art === 'k' ? .5 : .28); }); },
    // Matt: Kamera fährt heran, der König fällt
    async matt(feld) { const f = auf[feld], p = lage(feld), v = K.position.clone(), z = C.target.clone(), w = Math.atan2(v.z - p.z, v.x - p.x), nah = new THREE.Vector3(p.x * .6 + Math.cos(w + .5) * 6.6, 3.9, p.z * .6 + Math.sin(w + .5) * 6.6), ziel = new THREE.Vector3(p.x * .8, .3, p.z * .8); nahe = null; C.enabled = false; if (!ruhig) lauf(1.5, t => { const u = weich(t); K.position.lerpVectors(v, nah, u); C.target.lerpVectors(z, ziel, u); }); await lauf(1.1, t => { f.rotation.z = Math.sin(t * Math.PI * 14) * .025 * t; if (Math.random() < .25) staub.puste(p.x, .2 + Math.random(), p.z, 1, .3, .3); }, .8); f.rotation.z = 0;
      delete auf[feld]; zerbirst(f, platz(feld, w + 1.25, 1.9), .8, .9, true); await warte(2.4); C.enabled = true; },
    // Einmal meißeln, danach mit stelle() aufbauen
    async bereit(melde) { if (!M) await baue(melde); api.stelle({}); },
    // Blick: 'schraeg', 'oben' oder 'tief', von Weiß oder Schwarz aus
    blick(art, seite = 'w', sofort) { zuletzt = [art, seite];
      const eng = K.aspect < 1, [hoch, zoom] = { schraeg: eng ? [.74, 1] : [.88, .9], oben: [.012, eng ? .93 : 1.08], tief: eng ? [1.2, .95] : [1.3, .8] }[art], halb = Math.tan(K.fov * Math.PI / 360), n = Math.max(5.3 / (halb * K.aspect), (eng ? 6.6 : 5.6) / halb) * zoom, w1 = seite === 'w' ? 0 : Math.PI, s = new THREE.Spherical().setFromVector3(K.position.clone().sub(C.target)), z0 = C.target.clone(), z1 = new THREE.Vector3(0, art === 'tief' ? .5 : 0, 0), a = [s.radius, s.phi, s.theta]; let dw = w1 + (art === 'schraeg' ? (eng ? .06 : .3) : art === 'tief' ? .42 : 0) - a[2]; dw = Math.atan2(Math.sin(dw), Math.cos(dw));
      const tu = t => { const u = weich(t); C.target.lerpVectors(z0, z1, u); K.position.setFromSpherical(new THREE.Spherical(a[0] + (n - a[0]) * u, a[1] + (hoch - a[1]) * u, a[2] + dw * u)).add(C.target); };
      if (sofort || ruhig) { tu(1); weck(); return Promise.resolve(); } return lauf(1, tu);
    },
    // hin: in eine andere Ansicht umhängen; tempo 2 spielt doppelt so schnell; getippt(Figurfeld, Bodenfeld)
    // zurueck: Kamera nach einer Nahaufnahme wieder an ihren Platz
    el, tempo: 1, zurueck: () => kinoWeg(), getippt() {}, klang: ton, hin(wo) { wo.append(el); mass(); }, get beschaeftigt() { return laeufe.length > 0; }, dichte: d => R.setPixelRatio(d), innen: { K, C, R, S, feste },
  };

  // ---- Zeichnen nur, wenn sich etwas bewegt: schont den Akku
  let geplant = true; // steht schon ein nächstes Bild an?
  function weck(n = 2) { wach = Math.max(wach, n); if (!geplant && !api.film) { geplant = true; letzte = performance.now(); requestAnimationFrame(bild); } }
  function schritt(dt) { dt *= api.tempo; const e = K.position.distanceTo(C.target); S.fog.near = e + 5; S.fog.far = e + 19; const l = laeufe; laeufe = []; if (l.length) R.shadowMap.needsUpdate = true; const fertig = []; for (const q of l) { q.t += dt; if (q.t >= 0) q.tu(Math.min(1, q.t / q.dauer)); (q.t >= q.dauer ? fertig : laeufe).push(q); } fertig.forEach(q => q.ok());
    if (PH.wach) { PH.schritt(dt, feste(dt)); R.shadowMap.needsUpdate = true; wach = Math.max(wach, 3); } if (staub.schritt(dt)) wach = Math.max(wach, 3);
    zeit += dt; feuer.forEach((g, i) => { const q = 1 + Math.sin(zeit * 11 + i * 2) * .07 + Math.sin(zeit * 23 + i) * .05; g.userData.f.scale.set(1.7 * (2 - q), 2.8 * q, 1); if (g.userData.l) g.userData.l.intensity = 95 * (.55 + q * .45); });
    C.update(); staub.mat.uniforms.hoehe.value = R.domElement.height / (2 * Math.tan(K.fov * Math.PI / 360));
    if (bebt > .002 && !ruhig) { const x = (Math.random() - .5) * bebt, y = (Math.random() - .5) * bebt; K.position.x += x; K.position.y += y; R.render(S, K); K.position.x -= x; K.position.y -= y; bebt *= Math.exp(-dt * 6); wach = Math.max(wach, 3); } else R.render(S, K); }
  let zeit = 0;
  function bild(j) { geplant = false; if (api.film) return; const ms = j - letzte, dt = Math.max(0, Math.min(.05, ms / 1000)); letzte = j; tempo(ms); schritt(dt); if (laeufe.length) wach = 2; else wach--; if (wach > 0 && !geplant) { geplant = true; requestAnimationFrame(bild); } }
  // Ruckelt das Handy, wird das Bild etwas gröber gerechnet statt zu stocken
  let langsam = 0, feinheit = Math.min(2, devicePixelRatio);
  function tempo(ms) { langsam = ms > 30 && ms < 1000 ? langsam + 1 : Math.max(0, langsam - .5); if (langsam > 10 && feinheit > .9) { langsam = 0; feinheit = Math.max(.9, feinheit * .8); R.setPixelRatio(feinheit); } }
  api.takt = schritt; C.addEventListener('change', () => weck(3));
  let alt = 0; const mass = () => { const b = el.clientWidth, h = el.clientHeight; if (!b || !h) return; R.setSize(b, h); K.aspect = b / h; K.updateProjectionMatrix(); const e = K.aspect < 1; if (alt !== (e ? 1 : 2) + b) { alt = (e ? 1 : 2) + b; for (const l of Object.values(weg)) l.forEach((f, i) => ruine(f, i)); R.shadowMap.needsUpdate = true; api.blick(zuletzt[0], zuletzt[1], true); } weck(); }; new ResizeObserver(mass).observe(el);

  // ---- Antippen: kurzes Tippen wählt, Ziehen dreht
  const strahl = new THREE.Raycaster(); let ab = null, finger = 0;
  R.domElement.addEventListener('pointerdown', e => { finger++; ab = finger === 1 ? [e.clientX, e.clientY, performance.now()] : null; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { finger = Math.max(0, finger - 1); });
  R.domElement.addEventListener('pointerup', e => { if (!ab || Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) > 9 || performance.now() - ab[2] > 600) return; const r = R.domElement.getBoundingClientRect(); strahl.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), K); const f = strahl.intersectObjects(Object.values(auf), true)[0]?.object.userData.figur, p = strahl.intersectObject(platte)[0]?.point; api.getippt(f && Object.keys(auf).find(k => auf[k] === f), p && 'abcdefgh'[Math.min(7, Math.floor(p.x + 4))] + (8 - Math.min(7, Math.floor(p.z + 4)))); });
  mass(); requestAnimationFrame(j => { letzte = j; bild(j); });
  return api;
}
