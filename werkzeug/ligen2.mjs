// ligen2.mjs <dir>: Ligagröße im echten Ablauf – Aufstieg über nextSeason und Vereinswechsel im Sommer; kleine und große Staffel.
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2]; const C = await import(`file://${d}/src/career/career.js`), P = await import(`file://${d}/src/career/pyramid.js`);
for (const opt of [{}, { leagueSize: 8 }, { size: 8 }, { big: true }]) {
  const c = C.createCareer({ seed: 5, ...opt }); console.log(JSON.stringify(opt), c.league, 'Vereine', c.clubs.length, 'Spieltage', c.fixtures.length);
}
const c = C.createCareer({ seed: 5 }); const L = P.ensureLeagues(c); console.log(Object.entries(L).map(([k, v]) => `${k}:${v.length}`).join(' '));
