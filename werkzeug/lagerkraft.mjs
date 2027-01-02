// Kraft am Spielende mit und ohne Lager (erstes Ligaspiel, volle Simulation): lagerkraft.mjs <Kopie> <Liga> <von> <bis>
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const [, , dir, level, from, to] = process.argv, imp = (x) => import(`file://${dir}/src/career/${x}.js`);
const [C, M, P, K] = await Promise.all(['career', 'clubchange', 'pyramid', 'camps'].map(imp));
for (let seed = +from; seed <= +to; seed++) { const row = [];
  for (const arm of [null, 'kondition', 'spielidee']) {
    const c = C.createCareer({ seed, leagueSize: 20, coach: { first: 'U', last: 'B', age: 50, relation: 'single', profession: 'Elektriker', style: 'libero', children: [], mode: 'coach' } });
    M.moveTo(c, P.ensureLeagues(c)[+level][5].id, +level); c.cash = 5e6; c.tripShare = 1; if (arm) K.holdCamp(c, 'berge', arm);
    const f = C.humanFixture(c), p = C.prepareMatch(c, f, {}), me = new Set(C.humanClub(c).squad), start = new Set(p.match.players.filter((x) => me.has(x.poolIndex) && x.role !== 'gk').map((x) => x.poolIndex));
    C.simulateSync(p); const end = p.match.players.filter((x) => start.has(x.poolIndex) && x.onPitch !== false);
    row.push(end.reduce((a, x) => a + x.stamina, 0) / end.length);
  }
  console.log(JSON.stringify(row)); }
