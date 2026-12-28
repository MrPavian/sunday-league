// wechselliga.mjs <dir>: Vereine und Spielplan nach einem Vereinswechsel, danach nach dem nächsten Saisonwechsel; kleine und große Staffel.
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2]; const C = await import(`file://${d}/src/career/career.js`), P = await import(`file://${d}/src/career/pyramid.js`), M = await import(`file://${d}/src/career/clubchange.js`);
const show = (c, t) => { const ids = new Set(c.clubs.map((k) => k.id)); const bad = c.fixtures.flat().filter((f) => !ids.has(f.home) || !ids.has(f.away)); const me = C.humanClub(c).id; const free = c.fixtures.filter((r) => !r.some((f) => (f.home === me || f.away === me) && ids.has(f.home) && ids.has(f.away))).length; const L = P.ensureLeagues(c); console.log(t, 'Stufe', c.level, 'Vereine', c.clubs.length, 'Spieltage', c.fixtures.length, 'Spiele ohne Verein', bad.length, 'eigene spielfreie Tage', free, '| Ligen', Object.values(L).map((v) => v.length).join('')); };
for (const leagueSize of [6, 8]) for (const to of [2, 8]) {
  const c = C.createCareer({ seed: 5, leagueSize }); show(c, `Staffel ${leagueSize} Start`);
  M.moveTo(c, P.ensureLeagues(c)[to][1].id, to); show(c, '  nach Wechsel  ');
  const rng = { n: 1 };
  while (!C.seasonOver(c)) { for (const f of c.fixtures[c.round]) f.result = { home: (rng.n = (rng.n * 7 + 3) % 5), away: rng.n % 2 }; c.round++; }
  try { C.nextSeason(c); show(c, '  Saison danach '); } catch (e) { console.log('  nextSeason', e.message); }
}
