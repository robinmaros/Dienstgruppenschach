import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, normalize } from 'node:path';
const P = new URL('../public/', import.meta.url).pathname, lies = f => readFileSync(join(P, f), 'utf8');
// Alle fest eingebundenen Module ab f
const graph = (f, da = new Set([f])) => { for (const [, a] of lies(f).matchAll(/^(?:import|export)\b[^;]*?['"](\.[^'"]+)['"]/gm)) { const p = normalize(join(dirname(f), a)); if (!da.has(p)) { da.add(p); graph(p, da); } } return da; };
test('Alles für den Start wird vorgeladen und liegt danach auf dem Gerät', () => {
  const sw = lies('sw.js'), caches = {}, SHELL = new Function('self', 'caches', 'location', sw.split('// Kommt beim Ausliefern')[0] + '; return SHELL;')({}, caches, {}), vor = [...lies('index.html').matchAll(/modulepreload" href="([^"]+)"/g)].map(x => x[1]);
  const noetig = [...graph('js/app.js'), ...graph('js/store.js')].filter(f => f !== 'config.js');
  for (const f of noetig) { assert.ok(vor.includes(f), f + ' fehlt in index.html'); assert.ok(SHELL.includes(f), f + ' fehlt in sw.js'); }
  for (const f of vor) assert.ok(f === 'config.js' || noetig.includes(f), f + ' wird unnötig vorgeladen'); assert.equal(new Set(vor).size, vor.length);
  for (const f of SHELL) assert.ok(f === './' || existsSync(join(P, f)), f + ' gibt es nicht');
});
