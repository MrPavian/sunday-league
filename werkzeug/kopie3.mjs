// kopie3.mjs <dir>: Speicher je Spielkopie am Spielende (MB), Mittel aus 20 Kopien. Aufruf mit node --expose-gc
const d = process.argv[2];
const { createMatch, stepMatch } = await import(`${d}/src/sim/match.js`);
const { PITCHES } = await import(`${d}/src/sim/pitch.js`);
const { copyMatch } = await import(`${d}/src/sim/replay.js`);
const { enableManager } = await import(`${d}/src/sim/coach.js`);
for (const p of ['parkplatz', 'grossfeld']) {
  const m = enableManager(createMatch({ seed: 5, pitch: PITCHES[p], incidents: true }));
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; }
  copyMatch(m); gc(); const a = process.memoryUsage().heapUsed; const c = Array.from({ length: 20 }, () => copyMatch(m)); gc();
  console.log(p, ((process.memoryUsage().heapUsed - a) / c.length / 1e6).toFixed(2), 'MB je Kopie');
}
