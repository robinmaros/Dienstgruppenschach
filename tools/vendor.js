// Bündelt Fremdbibliotheken, Figuren und Schriften nach public/vendor (npm run build:vendor)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('public/vendor/fonts', { recursive: true });
const opt = { bundle: true, minify: true, format: 'esm', legalComments: 'none' };
await build({ ...opt, outfile: 'public/vendor/firebase.js', stdin: { resolveDir: '.', contents: `
export { initializeApp } from 'firebase/app';
export { getAuth, signInAnonymously, connectAuthEmulator } from 'firebase/auth';
export { getDatabase, ref, get, update, onValue, onDisconnect, serverTimestamp, connectDatabaseEmulator } from 'firebase/database';` } });
await build({ ...opt, outfile: 'public/vendor/chess.js', stdin: { resolveDir: '.', contents: `export { Chess } from 'chess.js';` } });

// Nur das, was das Zauberschach braucht; die Lizenz (MIT) steht am Ende der Datei
await build({ ...opt, legalComments: 'eof', outfile: 'public/vendor/three.js', stdin: { resolveDir: '.', contents: `
export { ACESFilmicToneMapping, AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute, Fog, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, MirroredRepeatWrapping, PCFShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry, PointLight, Points, Quaternion, Raycaster, RepeatWrapping, RingGeometry, SRGBColorSpace, Scene, ShaderMaterial, Shape, Spherical, Sprite, SpriteMaterial, Vector2, Vector3, WebGLRenderer } from 'three';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';` } });

const svg = readFileSync('tools/figuren.svg', 'utf8');
const symbols = [...'wb'].flatMap(c => [...'kqrbnp'].map(p => {
  const start = svg.indexOf(`<g id="${c}${p}"`);
  let depth = 0, end = start;
  for (const m of svg.slice(start).matchAll(/<g[ >]|<\/g>/g)) {
    depth += m[0] === '</g>' ? -1 : 1;
    if (!depth) { end = start + m.index + 4; break; }
  }
  const g = svg.slice(start, end).replace(/ id="[^"]*"/g, '').replace(/\s+/g, ' ');
  return `<symbol id="${c}${p}" viewBox="0 0 40 40">${g}</symbol>`;
})).join('');
writeFileSync('public/vendor/figuren.js', `// Figuren: Cburnett u. a., Wikimedia Commons, CC BY-SA 3.0, angepasst von shaack (cm-chessboard)\nexport default ${JSON.stringify(symbols)};\n`);

for (const [pkg, w] of [['barlow', 400], ['barlow', 600], ['barlow-condensed', 600], ['barlow-condensed', 700], ['cinzel', 700], ['medievalsharp', 400], ['orbitron', 700], ['mochiy-pop-one', 400], ['bangers', 400], ['kiwi-maru', 500]])
  copyFileSync(`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`, `public/vendor/fonts/${pkg}-${w}.woff2`);
