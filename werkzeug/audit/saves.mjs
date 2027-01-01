// Echten Karriere-Stand mit etwas Verlauf erzeugen (für Browserprüfungen) – schnelles Ergebnis ohne Spiele
import { writeFileSync } from 'node:fs';
const R = process.argv[2]; globalThis.localStorage = undefined; const C = await import(R + '/src/career/career.js');
const c = C.createCareer({ seed: 5, coach: { first: 'Kim', last: 'Muster', mode: 'player', profession: 'lehrer', age: 30, position: 'mid', look: null } }); c.founding = false;
const t0 = performance.now(); C.startWeek(c); const weeks = 6; for (let i = 0; i < weeks && !C.seasonOver(c); i++) { for (const f of C.currentFixtures(c)) { const p = C.prepareMatch(c, f, { duration: 60 }); C.simulateSync(p); C.recordResult(c, f, p); } C.finishRound(c); }
console.log('6 Wochen', (performance.now() - t0).toFixed(0), 'ms', (JSON.stringify(c).length / 1024).toFixed(0), 'KB'); writeFileSync(process.argv[3], JSON.stringify(c));
