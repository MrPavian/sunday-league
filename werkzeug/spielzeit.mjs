// spielzeit.mjs <dir>: Rechenzeit eines fremden Spiels je Liga (volle Simulation) in ms und Tore.
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2]; const C = await import(`file://${d}/src/career/career.js`), P = await import(`file://${d}/src/career/pyramid.js`), M = await import(`file://${d}/src/career/clubchange.js`);
for (const level of [1, 3, 4, 8, 12]) {
  const c = C.createCareer({ seed: 5, leagueSize: 8 }); if (level > 1) M.moveTo(c, P.ensureLeagues(c)[level][0].id, level);
  const fs = [...c.fixtures[0], ...c.fixtures[1]].filter((f) => !C.clubById(c, f.home).human && !C.clubById(c, f.away).human).slice(0, 5); const t = [], g = [];
  for (const f of fs) { const p = C.prepareMatch(c, f, {}); const t0 = performance.now(); C.simulateSync(p); t.push(Math.round(performance.now() - t0)); g.push(p.match.score.join(':')); }
  console.log('Stufe', level, 'ms je Spiel', t.join(' '), 'Ergebnisse', g.join(' '));
}
