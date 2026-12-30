// Zeichnet die App-Symbole aus der Springer-Figur (braucht Playwright)
import { createRequire } from 'node:module';
import figuren from '../public/vendor/figuren.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(), p = await b.newPage();
for (const s of [180, 192, 512]) {
  await p.setViewportSize({ width: s, height: s });
  await p.setContent(`<body style="margin:0;background:#1b4d39"><svg width="0" height="0" style="position:absolute">${figuren}</svg><svg viewBox="0 0 40 40" style="position:absolute;inset:9%;width:82%"><use href="#wn"/></svg>`);
  await p.screenshot({ path: `public/icon-${s}.png` });
}
await b.close();
