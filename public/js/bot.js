// Rechnet im Hintergrund, damit die Oberfläche flüssig bleibt
import { denke, analysiere, pruefe } from './engine.js';
onmessage = e => {
  const { id, moves, stufe, fen, analyse, zug } = e.data;
  if (zug) return postMessage({ id, ...pruefe(moves, zug, fen) });
  if (!analyse) return postMessage({ id, zug: denke(moves, stufe, { fen }) });
  for (const x of analysiere(moves, 250, fen)) postMessage({ id, ...x });
};
