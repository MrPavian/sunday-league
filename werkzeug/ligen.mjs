// ligen.mjs <dir>: alle Ligen mit Name, Vereinen (mit eigenem), Spieltagen und Format.
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2]; const C = await import(`file://${d}/src/career/career.js`), P = await import(`file://${d}/src/career/pyramid.js`), M = await import(`file://${d}/src/career/clubchange.js`);
const K = await import(`file://${d}/src/career/clubs.js`).catch(() => ({})); const LG = K.LEAGUES ?? C.LEAGUES;
for (let l = 1; l <= 12; l++) {
  const c = C.createCareer({ seed: 5 }); let ok = true;
  if (l > 1) ok = M.moveTo(c, P.ensureLeagues(c)[l][0].id, l);
  const g = LG?.[l]; const home = C.humanClub(c);
  console.log(l, '|', c.league, '|', g?.name ?? '', '| Vereine', c.clubs.length, '| Spieltage', c.fixtures.length, '| Spiele je Tag', c.fixtures[0]?.length ?? c.fixtures[0]?.games?.length, '| Format', g?.format ?? 5, '| Platz', home.venue, '| gewechselt', ok, '| Mitglieder', P.membersOf(c, l).length);
}
