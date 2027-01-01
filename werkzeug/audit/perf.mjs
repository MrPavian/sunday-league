// Rechenzeit und Speicherbedarf je Simulationsschritt (allein laufen lassen). node --expose-gc perf.mjs <repo>
const R = process.argv[2]; const { createMatch, stepMatch } = await import(R + '/src/sim/match.js'); const { PITCHES } = await import(R + '/src/sim/pitch.js');
const q = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
for (const id of ['hinterhof', 'parkplatz', 'halle', 'rasenplatz', 'sportplatz', 'grossfeld']) {
  const t = []; let steps = 0, heap = 0, last = 0; const big = [];
  for (const seed of [1, 2]) {
    const m = createMatch({ seed, pitch: PITCHES[id], human: false, duration: 120, incidents: true });
    for (let i = 0; i < 600; i++) { stepMatch(m, undefined, 1 / 60); m.events.length = 0; }
    gc(); last = process.memoryUsage().heapUsed;
    while (m.phase !== 'ended') { const a = performance.now(); stepMatch(m, undefined, 1 / 60); const d = performance.now() - a; if (m.phase === 'play' || d > 2) t.push(d); m.events.length = 0; steps++; if (steps % 20 === 0) { const h = process.memoryUsage().heapUsed; if (h > last) heap += h - last; last = h; } }
    gc(); big.push(JSON.stringify({ s: m.stats, log: m.log, an: m.analytics, a: m.match }).length / 1024);
  }
  t.sort((a, b) => a - b); const mean = t.reduce((a, b) => a + b, 0) / t.length;
  console.log(id.padEnd(11), 'ms/Schritt Mittel', mean.toFixed(3), 'Median', q(t, 0.5).toFixed(3), '95 %', q(t, 0.95).toFixed(3), '99 %', q(t, 0.99).toFixed(3), '99,9 %', q(t, 0.999).toFixed(2), 'max', q(t, 1).toFixed(1), '| Anlegen KB/Schritt', (heap / steps / 1024).toFixed(1));
}
