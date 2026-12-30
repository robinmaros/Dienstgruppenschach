// Erzeugt die Materialtexturen in public/bilder (braucht Playwright)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const F = (f, okt, seed, matrix, typ = 'fractalNoise') => `<filter id="f" x="0" y="0" width="100%" height="100%"><feTurbulence type="${typ}" baseFrequency="${f}" numOctaves="${okt}" seed="${seed}" stitchTiles="stitch"/><feColorMatrix values="${matrix}"/></filter>`;
const grau = (k, v) => `${k} 0 0 0 ${v}  ${k} 0 0 0 ${v}  ${k} 0 0 0 ${v}  0 0 0 0 1`;
const ader = (f, seed) => `<filter id="f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="6" seed="${seed}"/><feColorMatrix values="${grau(1, 0)}"/><feComponentTransfer>${['R', 'G', 'B'].map(c => `<feFunc${c} type="table" tableValues="1 1 .97 .95 .93 .9 .86 .8 .72 .38 .72 .84 .9 .94 .96 .98 1 1 1 1"/>`).join('')}</feComponentTransfer></filter>`;
const T = {
  holz: ['#b98a55', F('.004 .11', 5, 4, grau(1.9, -.35)), 'multiply', .8],
  marmor: ['#f4f2ee', ader('.0035 .006', 12), 'multiply', .75],
  metall: ['#b9c0c6', F('.002 .9', 3, 7, grau(1.4, -.1)), 'multiply', .75],
  stein: ['#a9a49a', F('.012', 8, 9, grau(1.5, -.05)), 'multiply', .75],
  pergament: ['#e6cf9f', F('.012', 6, 21, grau(1.3, .1)), 'multiply', .55],
};
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 800, height: 800 } });
for (const [n, [farbe, filter, mix, o]] of Object.entries(T)) {
  await p.setContent(`<body style="margin:0;background:${farbe}"><svg width="800" height="800" style="display:block;mix-blend-mode:${mix};opacity:${o}">${filter}<rect width="800" height="800" filter="url(#f)"/></svg>`);
  await p.screenshot({ path: `public/bilder/${n}.jpg`, type: 'jpeg', quality: 70 });
}
await b.close();
