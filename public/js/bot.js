// Rechnet im Hintergrund, damit die Oberfläche flüssig bleibt
import { denke, analysiere } from './engine.js';
onmessage = e => {
  const { id, moves, stufe, analyse } = e.data;
  if (!analyse) return postMessage({ id, zug: denke(moves, stufe) });
  for (const x of analysiere(moves)) postMessage({ id, ...x });
};
