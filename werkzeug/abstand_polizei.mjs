const { createMatch, stepMatch } = await import(`${process.argv[2]}/src/sim/match.js`), { PITCHES } = await import(`${process.argv[2]}/src/sim/pitch.js`);
for (const v of ['hinterhof', 'parkplatz']) for (let seed = 1; seed <= 6; seed++) for (const human of [false]) {
  const m = createMatch({ seed, pitch: PITCHES[v], human, duration: 80, incidents: true }); m.incidentPlan = { type: 'polizei', at: 2 };
  for (let i = 0; i < 3600 && m.incident?.type !== 'polizei'; i++) stepMatch(m, undefined, 1 / 60);
  let min = 9, cc = 9, pl = 9, n = 0, end = 0;
  while (n++ < 1500 && (m.incident || m.visitors.length)) { stepMatch(m, undefined, 1 / 60); const t = m.visitors.find((q) => q.id === 'trainer'), c = m.visitors.filter((q) => q.id !== 'trainer'); const d = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
    if (t) for (const q of c) min = Math.min(min, d(t, q)); if (c[1]) cc = Math.min(cc, d(c[0], c[1])); for (const q of m.visitors) for (const p of m.players) if (m.incident) pl = Math.min(pl, d(p, q)); if (!m.incident) end += 1 / 60; }
  console.log(v, seed, 'Trainer–Beamter', min.toFixed(2), 'Beamter–Beamter', cc.toFixed(2), 'Spieler', pl.toFixed(2), 'Abgang', end.toFixed(1), 's');
}
