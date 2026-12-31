// zeit.mjs <Verzeichnis> <Platz> <Spiele>: Rechenzeit je Simulationsschritt (µs: Mittel, 99 %, längster) und Speicherzuwachs – Teil 7. Nur auf ruhigem Rechner aussagekräftig.
const [dir, platz, n] = process.argv.slice(2); const I = (p) => import(`file://${dir}/src/${p}`);
await I('career/career.js'); const { createMatch, stepMatch, matchDuration } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'); const pitch = PITCHES[platz], t = [];
for (let s = 0; s <= +n; s++) { // Spiel 0 = Aufwärmen, zählt nicht
  const m = createMatch({ seed: 1090000 + s, pitch, human: false, duration: matchDuration(pitch) });
  while (m.phase !== 'ended') { const a = process.hrtime.bigint(); stepMatch(m, undefined, 1 / 60); const b = Number(process.hrtime.bigint() - a) / 1000; m.events.length = 0; if (s) t.push(b); }
}
t.sort((a, b) => a - b); const q = (p) => t[Math.floor(p * (t.length - 1))];
console.log(JSON.stringify({ dir: dir.split('/').pop(), platz, schritte: t.length, mittel: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1), median: +q(0.5).toFixed(1), p99: +q(0.99).toFixed(1), max: +t.at(-1).toFixed(0), heapMB: +(process.memoryUsage().heapUsed / 1048576).toFixed(1) }));
