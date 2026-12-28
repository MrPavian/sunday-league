globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2]; const C = await import(`file://${d}/src/career/career.js`), M = await import(`file://${d}/src/career/clubchange.js`), P = await import(`file://${d}/src/career/pyramid.js`);
for (const seed of [41, 42, 43]) { const c = C.createCareer({ seed }); const me = C.humanClub(c).id;
  while (!C.seasonOver(c)) { for (const f of c.fixtures[c.round]) f.result ??= f.home === me ? { home: 3, away: 0 } : f.away === me ? { home: 0, away: 3 } : { home: 1, away: 1 }; C.finishRound(c); if (c.week?.breakWeek) C.finishRound(c); }
  C.nextSeason(c); const t = P.ensureLeagues(c)[c.level - 1][0]; let t0 = performance.now(); M.moveTo(c, t.id, c.level - 1); const a = performance.now() - t0;
  while (!C.seasonOver(c)) { for (const f of c.fixtures[c.round]) f.result ??= { home: 1, away: 1 }; C.finishRound(c); if (c.week?.breakWeek) C.finishRound(c); }
  const pos = C.table(c).findIndex((r) => r.club.human) + 1; t0 = performance.now(); C.nextSeason(c); console.log(seed, 'Wechsel', Math.round(a), 'ms, Platz', pos, 'von', C.table(c).length, 'Relegation', c.relegation?.season, 'Saisonwechsel', Math.round(performance.now() - t0), 'ms'); }
