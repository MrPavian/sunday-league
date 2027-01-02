globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2]; const imp = (x) => import(`file://${d}/src/career/${x}.js`);
const [C, CC, P, B, F] = await Promise.all(['career', 'clubchange', 'pyramid', 'balance', 'facilities'].map(imp)); B.BALANCE.on = true;
const c = C.createCareer({ seed: 9, leagueSize: 20, coach: { first: 'E', last: 'T', age: 52, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'president' } });
console.log(CC.moveTo(c, P.ensureLeagues(c)[10][1].id, 10, 'vote'), 'Kasse', c.cash, 'Grundausstattung', Object.keys(F.facilities(c).built).length, 'Amtszeit', JSON.stringify(c.tenure), JSON.stringify(B.facts(c)).slice(0, 200));
