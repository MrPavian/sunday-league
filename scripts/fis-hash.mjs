// Prüfsumme der Simulation (FIS 2.0, docs/FIS-2.0-43-ARCHITEKTUR-2.md I): alle Plätze × Seeds 11, 12 – Ergebnis, Ereignisfolge, Endpositionen.
// node scripts/fis-hash.mjs [repo] > a.txt; nach einer Änderung mit Schalter aus: diff a.txt b.txt muss leer sein (bitgleich).
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('..', import.meta.url).pathname);
const { createMatch, stepMatch } = await import(R+'/src/sim/match.js');
const { PITCHES } = await import(R+'/src/sim/pitch.js');
const out = [];
for (const id of Object.keys(PITCHES)) for (const seed of [11, 12]) {
  const m = createMatch({ seed, pitch: PITCHES[id], human: false });
  let h = 0x811c9dc5, steps = 0;
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1/60); steps++;
    for (const e of m.events) { const s = `${e.type}|${e.playerId ?? ''}|${steps}`; for (let k = 0; k < s.length; k++) h = Math.imul(h ^ s.charCodeAt(k), 0x01000193) >>> 0; }
    m.events.length = 0; }
  const pos = m.players.map(p => p.pos.x.toFixed(6)+','+p.pos.z.toFixed(6)).join(';');
  out.push(`${id} ${seed} ${m.score.join(':')} ${h} ${pos.length}:${[...pos].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619)>>>0,2166136261)}`);
}
console.log(out.join('\n'));
