// Feste: Aktionen, die nur ein paar Tage im Jahr laufen und danach von selbst verschwinden. Was man in der Zeit bekommen hat, bleibt.
// von und bis als Monat-Tag, beide Tage eingeschlossen. waren: nur in dieser Zeit im Laden
import { tagVon } from './zeit.js';

export const FESTE = {
  neujahr: { name: 'Neujahr', gruss: 'Frohes neues Jahr', von: '01-01', bis: '01-08', bisText: '8. Januar', waren: ['bild-glueck', 'bild-klee', 'titel-vorsatz', 'titel-kater', 'rahmen-feuerwerk'] },
};
const passt = (f, tag) => tag.slice(5) >= f.von && tag.slice(5) <= f.bis;
export function fest(jetzt) {
  const tag = tagVon(jetzt), e = Object.entries(FESTE).find(([, f]) => passt(f, tag)); if (!e) return null;
  return { k: e[0], ...e[1], rest: Math.round((Date.parse(`${tag.slice(0, 4)}-${e[1].bis}`) - Date.parse(tag)) / 864e5) }; // rest: so viele Tage folgen noch
}
const WARE = Object.fromEntries(Object.entries(FESTE).flatMap(([k, f]) => f.waren.map(w => [w, k])));
export const festVon = w => FESTE[WARE[w]] || null;
export const imLaden = (w, jetzt) => !(w in WARE) || passt(FESTE[WARE[w]], tagVon(jetzt));

// ---------- Glückskeks: einer pro Tag während der Neujahrswoche ----------
// Gespeichert unter taler/keks/<Tag> = Zeitpunkt. Spruch und Taler hängen nur von Person und Tag ab
const mische = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
export const SPRUECHE = [
  'Dieses Jahr siehst du jede Gabel kommen. Fast jede.', 'Ein Bauer wird dich stolz machen. Lass ihn laufen.', 'Wer zuletzt zieht, zieht am besten. Außer bei Schachmatt.',
  'Deine Dame hat sich für dieses Jahr vorgenommen, länger zu bleiben.', 'Jemand unterschätzt dich gerade. Sag nichts und fordere heraus.', 'Heute ist ein guter Tag für einen Springer am Rand. Nein, doch nicht.',
  'Der Thron ist bequemer, als er aussieht.', 'Glück ist, wenn der andere den Turm vergisst.', 'Erst denken, dann ziehen. Erst Kaffee, dann denken.',
  'Du wirst bald „Ich hab’s doch gesehen“ sagen. Zu spät.', 'Ein ruhiger Dienst und ein schneller Sieg stehen dir bevor.', 'Rochiere früh, schlafe lang.',
  'Jemand plant, dir Taler zu schenken. Oder hofft, dass du es tust.', 'Dieses Jahr gibst du keine Partie mehr zu früh auf.', 'Der beste Vorsatz: eine Partie am Tag.',
  'Auch ein König geht nur einen Schritt nach dem anderen.', 'Dein nächstes Remis fühlt sich an wie ein Sieg.',
];
export const keksSpruch = (p, tag) => SPRUECHE[(mische(p) + Date.parse(tag) / 864e5 * 5) % SPRUECHE.length];
export const keksTaler = (p, tag) => { const z = mische(tag + p) % 100; return z >= 92 ? 30 : 4 + z % 9; }; // meistens 4 bis 12, selten 30
export const kekse = (t, p) => Object.entries(t?.keks || {}).filter(([tag, ts]) => typeof ts === 'number' && Number.isFinite(ts) && tagVon(ts) === tag && passt(FESTE.neujahr, tag)).map(([tag, ts]) => ({ tag, ts, n: keksTaler(p, tag), spruch: keksSpruch(p, tag) }));
