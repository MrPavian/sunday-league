// kopie.mjs <dir>: Rechenzeit einer Spielkopie (copyMatch) über ein ganzes Spiel, je Platz; dazu die Zeit eines Schritts.
const d = process.argv[2];
const { createMatch, stepMatch } = await import(`${d}/src/sim/match.js`);
const { PITCHES } = await import(`${d}/src/sim/pitch.js`);
const { copyMatch } = await import(`${d}/src/sim/replay.js`);
const { enableManager } = await import(`${d}/src/sim/coach.js`);
for (const p of ['parkplatz', 'grossfeld']) {
  const m = enableManager(createMatch({ seed: 5, pitch: PITCHES[p], incidents: true }));
  const t = [], s = [];
  for (let i = 1; m.phase !== 'ended'; i++) {
    let a = performance.now(); stepMatch(m, undefined, 1 / 60); s.push(performance.now() - a); m.events.length = 0;
    if (i % 600 === 0) { a = performance.now(); copyMatch(m); t.push(performance.now() - a); }
  }
  const q = (v, x) => [...v].sort((a, b) => a - b)[Math.floor(v.length * x)].toFixed(2);
  console.log(p, 'Kopien', t.length, 'ms Median', q(t, 0.5), '90%', q(t, 0.9), 'max', q(t, 0.999), 'erste Hälfte', q(t.slice(0, t.length >> 1), 0.5), 'zweite', q(t.slice(t.length >> 1), 0.5), '| Schritt Median', q(s, 0.5), '99%', q(s, 0.99));
}
