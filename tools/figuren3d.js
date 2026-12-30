// Rendert die Materialfiguren in 3D nach public/bilder/figuren (node tools/figuren3d.js, braucht Playwright)
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { writeFileSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const seite = `
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
const N = 512;
const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(N, N); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .82; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
const pm = new T.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), .03).texture;
let s = 5; const z = () => (s = s * 16807 % 2147483647) / 2147483647;
function tex(mal) { const c = document.createElement('canvas'); c.width = c.height = 1024; mal(c.getContext('2d')); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
const holz = (a, b, n) => tex(g => { g.fillStyle = a; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < n; i++) { const x = z() * 1024, w = 1 + z() * 9; g.strokeStyle = b; g.globalAlpha = .06 + z() * .3; g.lineWidth = w; g.beginPath(); g.moveTo(x, -10); const k = z() * 60 - 30; g.bezierCurveTo(x + k, 340, x - k, 680, x + k * .4, 1034); g.stroke(); } });
const marmor = (a, w, b, n) => tex(g => { g.fillStyle = a; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 40; i++) { const x = z() * 1024, y = z() * 1024, q = 80 + z() * 200, v = g.createRadialGradient(x, y, 0, x, y, q); v.addColorStop(0, w); v.addColorStop(1, 'transparent'); g.globalAlpha = .3; g.fillStyle = v; g.fillRect(x - q, y - q, 2 * q, 2 * q); }
  for (let i = 0; i < n; i++) { let x = z() * 1024, y = z() * 1024, d = z() * 6.3; g.strokeStyle = b; g.globalAlpha = .35 + z() * .6; g.lineWidth = .8 + z() * 5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 40; k++) { d += (z() - .5) * .9; x += Math.cos(d) * 22; y += Math.sin(d) * 22; g.lineTo(x, y); } g.stroke(); } });
const M = o => new T.MeshPhysicalMaterial({ envMap: env, side: T.DoubleSide, ...o });
// Glas: in der Mitte durchsichtig, zum Rand hin dichter und dunkler, Glanzlichter bleiben deckend
const G = (farbe, rand, dicht) => { const m = M({ color: farbe, roughness: .04, clearcoat: 1, envMapIntensity: .9, transparent: true, side: T.FrontSide }); m.onBeforeCompile = q => { q.uniforms.saum = { value: new T.Color(rand) }; q.fragmentShader = q.fragmentShader.replace('void main() {', 'uniform vec3 saum; void main() {').replace('#include <opaque_fragment>', '#include <opaque_fragment>\\n float fr = pow(1. - abs(dot(normal, normalize(vViewPosition))), 1.7); float gl = smoothstep(.75, 1.6, dot(totalSpecular + clearcoatSpecularDirect + clearcoatSpecularIndirect, vec3(.6))); gl_FragColor.rgb = mix(mix(diffuseColor.rgb * 1.15, saum, fr), vec3(1.), gl); gl_FragColor.a = clamp(' + dicht.toFixed(2) + ' + fr * .85 + gl, 0., .97);'); }; return m; };
const MAT = {
  holz: { w: M({ map: holz('#dd9c4c', '#6b340c', 110), roughness: .45, clearcoat: .6, clearcoatRoughness: .25, envMapIntensity: .5 }), b: M({ map: holz('#3f1709', '#0a0200', 130), roughness: .4, clearcoat: .8, clearcoatRoughness: .2, envMapIntensity: .6 }) },
  marmor: { w: M({ map: marmor('#f7f4ee', '#d5d2cc', '#4f4c55', 34), roughness: .2, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .5 }), b: M({ map: marmor('#1b1d22', '#363a44', '#d9d2c0', 14), roughness: .16, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.15 }) },
  metall: { w: M({ color: '#e79a12', metalness: 1, roughness: .17, envMapIntensity: 1.25 }), b: M({ color: '#46566a', metalness: 1, roughness: .2, envMapIntensity: 1.15 }) },
  glas: { w: G('#c4f0ff', '#f4fdff', .42), b: G('#1c55e0', '#04103f', .6) },
};
// Profile: Punkte (Radius, Höhe); 'k' = Kugelabschnitt (Mitte, Radius, von, bis in Vielfachen von pi, unten = 0)
const kurve = p => new T.SplineCurve(p.map(x => new T.Vector2(...x))).getPoints(p.length * 7);
const kugel = (y, q, a, b) => Array.from({ length: 22 }, (_, i) => { const w = Math.PI * (a + (b - a) * i / 21); return new T.Vector2(Math.max(.0001, Math.sin(w) * q), y - Math.cos(w) * q); });
const wulst = (y, q, h) => Array.from({ length: 11 }, (_, i) => { const w = Math.PI * i / 10; return new T.Vector2(q + Math.sin(w) * h, y - Math.cos(w) * h); });
const v = (x, y) => new T.Vector2(x, y);
const fuss = g => [v(0, 0), v(.56 * g, 0), v(.6 * g, .03), v(.6 * g, .1), ...wulst(.17, .5 * g, .065), v(.47 * g, .24), ...kurve([[.46 * g, .25], [.42 * g, .33], [.31 * g, .4]])];
const lathe = p => new T.LatheGeometry(p, 72);
const BAU = {
  p: () => [lathe([...fuss(.86), ...kurve([[.26, .37], [.17, .55], [.135, .74]]), ...wulst(.79, .17, .045), v(.12, .84), ...kugel(1.03, .225, .16, 1)])],
  r: () => { const o = [lathe([...fuss(.96), ...kurve([[.31, .4], [.25, .62], [.235, .93]]), ...wulst(.97, .25, .045), v(.27, 1.02), v(.37, 1.08), v(.385, 1.12), v(.385, 1.3), v(.27, 1.3), v(.27, 1.2), v(0, 1.2)])];
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, s = new T.Shape(); s.absarc(0, 0, .385, -.32, .32); s.absarc(0, 0, .27, .32, -.32, true); const g = new T.ExtrudeGeometry(s, { depth: .14, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.rotateY(a + .26); g.translate(0, 1.295, 0); o.push(g); } return o; },
  b: () => { const o = [lathe([...fuss(.94), ...kurve([[.29, .4], [.17, .66], [.13, 1]]), ...wulst(1.04, .19, .04), v(.14, 1.09), ...wulst(1.13, .13, .03), ...kurve([[.13, 1.17], [.235, 1.31], [.2, 1.5], [.06, 1.68]]), ...kugel(1.73, .06, .2, 1)])]; return o; },
  q: () => { const o = [lathe([...fuss(1), ...kurve([[.31, .4], [.18, .75], [.14, 1.16]]), ...wulst(1.2, .21, .045), v(.15, 1.26), ...wulst(1.3, .14, .03), ...kurve([[.15, 1.34], [.19, 1.5], [.32, 1.74]]), v(.29, 1.75), ...kurve([[.24, 1.72], [.15, 1.8], [.05, 1.84]]), ...kugel(1.91, .075, .2, 1)])];
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, g = new T.SphereGeometry(.062, 16, 12); g.translate(Math.cos(a) * .3, 1.76, Math.sin(a) * .3); o.push(g); } return o; },
  k: () => { const o = [lathe([...fuss(1.04), ...kurve([[.32, .4], [.19, .78], [.15, 1.22]]), ...wulst(1.26, .22, .045), v(.16, 1.32), ...wulst(1.36, .15, .03), ...kurve([[.16, 1.4], [.2, 1.58], [.3, 1.8]]), ...wulst(1.82, .28, .03), ...kurve([[.27, 1.85], [.17, 1.93], [0, 1.96]])])];
    const kr = (w, h, y) => { const s = new T.Shape(); s.moveTo(-w * .75, -h); s.lineTo(w * .75, -h); s.lineTo(w, h); s.lineTo(-w, h); const g = new T.ExtrudeGeometry(s, { depth: .05, bevelSize: .018, bevelThickness: .02, bevelSegments: 3 }); g.translate(0, y, -.025); return g; };
    const q = kr(.05, .15, 0); o.push(kr(.05, .16, 2.1)); const g = kr(.05, .13, 0); g.rotateZ(Math.PI / 2); g.translate(0, 2.13, 0); o.push(g); return o; },
  n: () => { const o = [lathe([...fuss(.98), ...kurve([[.35, .4], [.33, .44], [0, .47]])])], s = new T.Shape();
    s.moveTo(.3, .4); s.bezierCurveTo(.47, .75, .44, 1.2, .2, 1.45); s.bezierCurveTo(.13, 1.53, .06, 1.57, .02, 1.6); s.lineTo(-.03, 1.76); s.lineTo(-.12, 1.57); s.bezierCurveTo(-.26, 1.5, -.33, 1.38, -.37, 1.25); s.bezierCurveTo(-.45, 1.12, -.56, 1.04, -.58, .95); s.bezierCurveTo(-.59, .85, -.52, .8, -.44, .8); s.bezierCurveTo(-.36, .84, -.3, .93, -.19, .95); s.bezierCurveTo(-.08, .97, -.04, .93, -.06, .84); s.bezierCurveTo(-.12, .68, -.3, .6, -.29, .4); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: .06, bevelEnabled: true, bevelSize: .13, bevelOffset: -.085, bevelThickness: .17, bevelSegments: 14, curveSegments: 28 }); g.translate(0, 0, -.03); o.push(g);
    for (let i = 0; i < 6; i++) { const a = i / 5, m = new T.SphereGeometry(.095, 14, 10); m.scale(1.15, .75, 1.35); m.rotateZ(-.9 + a * .9); m.translate(.16 + Math.sin(a * 2.6 + .35) * .28, 1.5 - a * .85, 0); o.push(m); }
    return o; },
};
window.rendere = (mat, f, k) => {
  const sz = new T.Scene(), g = new T.Group(), m = MAT[mat][f];
  for (const x of BAU[k]()) { const a = x.attributes; if (k === 'n' && a.uv && x.type === 'ExtrudeGeometry') for (let i = 0; i < a.uv.count; i++) a.uv.setXY(i, a.position.getX(i) * .8, a.position.getY(i) * .6); const e = new T.Mesh(x, m); e.castShadow = e.receiveShadow = mat !== 'glas'; g.add(e); }
  const dunkel = new T.MeshStandardMaterial({ color: f === 'w' ? '#3a2410' : '#e9dcc0', roughness: .3, envMap: env });
  if (k === 'n') { for (const q of [1, -1]) { const a = new T.Mesh(new T.SphereGeometry(.042, 14, 12), dunkel); a.position.set(-.2, 1.33, .19 * q); g.add(a); const n = new T.Mesh(new T.SphereGeometry(.026, 10, 8), dunkel); n.position.set(-.5, .95, .17 * q); g.add(n); } g.rotation.y = .42; }
  if (k === 'b') { const a = new T.Mesh(new T.BoxGeometry(.3, .035, .3), dunkel); a.position.set(.12, 1.47, .13); a.rotation.z = .85; g.add(a); g.rotation.y = -.1; }
  if (mat === 'metall' && 'kq'.includes(k)) { const e = new T.Mesh(new T.SphereGeometry(.05, 16, 12), new T.MeshPhysicalMaterial({ color: f === 'w' ? '#d3122f' : '#19b5ff', roughness: .05, clearcoat: 1, envMap: env, emissive: f === 'w' ? '#5a0010' : '#003a5a' })); e.position.set(0, k === 'k' ? 1.62 : 1.56, k === 'k' ? .215 : .22); g.add(e); }
  sz.add(g);
  const l = new T.DirectionalLight('#fff4e0', 2.6); l.position.set(-2.4, 4, 3.4); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.radius = 5; l.shadow.bias = -.0006; l.shadow.normalBias = .02; Object.assign(l.shadow.camera, { left: -1.5, right: 1.5, top: 2.5, bottom: -1.5 }); sz.add(l);
  const c2 = new T.DirectionalLight('#a9c8ff', 1.5); c2.position.set(3, 2, -2); sz.add(c2); if (mat !== 'glas') sz.add(new T.AmbientLight('#ffffff', .35));
  const q = { p: 1.42, n: 1.2, r: 1.24, b: 1.14, q: 1.04, k: 1 }[k]; g.scale.set(q * 1.12, q * .84, q * 1.12); // gedrungen, damit die Figur ihr Feld füllt
  const h = 1.1, cam = new T.OrthographicCamera(-h, h, h, -h, .1, 20), w = .3; cam.position.set(0, 0.86 + Math.sin(w) * 8, Math.cos(w) * 8); cam.lookAt(0, .86, 0);
  if (mat === 'glas') { m.side = T.BackSide; m.needsUpdate = true; r.autoClear = true; r.render(sz, cam); r.autoClear = false; r.clearDepth(); m.side = T.FrontSide; m.needsUpdate = true; r.render(sz, cam); r.autoClear = true; }
  else r.render(sz, cam);
  const c = document.createElement('canvas'); c.width = c.height = 208; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  // weicher Schatten am Boden und feine Kontur, damit sich die Figur von jedem Feld abhebt
  x.save(); x.translate(108, 184); x.scale(1, .3); const v = x.createRadialGradient(0, 0, 24, 0, 0, 84); v.addColorStop(0, 'rgba(0,0,0,.55)'); v.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = v; x.fillRect(-108, -90, 208, 180); x.restore();
  const saum = 'drop-shadow(0 0 1.5px ' + { holz: '#2a1003', marmor: '#14161b', metall: '#1c1204', glas: '#062a4a' }[mat] + ')'; x.filter = f === 'w' ? saum + ' ' + saum : 'drop-shadow(0 0 1.4px #ffffffb0) ' + 'drop-shadow(0 0 1px #000)'; x.drawImage(r.domElement, 0, 0, 208, 208);
  return c.toDataURL('image/webp', .86);
};
window.fertig = true;`;
const js = (await build({ bundle: true, write: false, format: 'iife', stdin: { contents: seite, resolveDir: '.' } })).outputFiles[0].text;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
p.on('pageerror', e => console.log(e.message)); await p.setContent('<body></body>'); await p.addScriptTag({ content: js });
mkdirSync('public/bilder/figuren', { recursive: true }); let kb = 0;
for (const m of process.argv[2]?.split(',') || ['holz', 'marmor', 'metall', 'glas']) for (const f of 'wb') for (const k of 'kqrbnp') { const d = Buffer.from((await p.evaluate(a => window.rendere(...a), [m, f, k])).split(',')[1], 'base64'); kb += d.length / 1024; writeFileSync(`public/bilder/figuren/${m}-${f}${k}.webp`, d); }
console.log(Math.round(kb), 'KB'); await b.close();
