// Rechnet im Hintergrund, damit die Oberfläche flüssig bleibt
import { denke } from './engine.js';
onmessage = e => postMessage({ id: e.data.id, zug: denke(e.data.moves, e.data.stufe) });
