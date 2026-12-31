// Alle Zurufe als JSON für erzeugen.py: { de: [...], en: [...] }, Reihenfolge wie in render/calls.js.
import { LINES } from '../../src/render/calls.js';

const all = Object.values(LINES);
console.log(JSON.stringify({ de: all.flatMap(([de]) => de), en: all.flatMap(([, en]) => en) }));
