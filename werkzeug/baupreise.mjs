globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2]; const imp = (x) => import(`file://${d}/src/career/${x}.js`);
const [C, F, E, P, M] = await Promise.all(['career', 'facilities', 'etat', 'pyramid', 'clubchange'].map(imp));
const c = C.createCareer({ seed: 9, leagueSize: 20, coach: { first: 'E', last: 'T', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'president' } });
for (const L of [5, 8]) { c.level = L; let s = 0, r = 0; console.log('Liga', L); for (const [id, def] of Object.entries(F.FACILITIES)) { const b = E.buildParts(c, id); const k = F.buildCost(c, id); if ((def.minLevel ?? 1) <= L) { s += k; r += b?.full ?? b?.total ?? 0; console.log(' ', id.padEnd(16), 'Verein', k, JSON.stringify(b), 'Wochen', F.buildWeeks(c, id)); } } console.log('  Summe Verein', s, 'voll', r); }
