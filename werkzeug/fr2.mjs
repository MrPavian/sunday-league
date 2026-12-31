const R = process.argv[2]; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { createCareer, nextSeason } = await import(R + '/src/career/career.js'); const F = await import(R + '/src/career/friendlies.js'); F.FRIENDLY.on = true;
const { stepDown } = await import(R + '/src/career/legacy.js'), { appointCoach, coachApplicants } = await import(R + '/src/career/president.js');
let n = 0; for (let seed = 41; seed < 61; seed++) {
  const c = createCareer({ seed, coach: { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'coachOnly' } });
  c.round = c.fixtures.length; c.week = null; stepDown(c); appointCoach(c, coachApplicants(c)[1]); c.cash = 400; nextSeason(c);
  const g = F.friendlyDue(c) ? F.friendlyGames(c) : [], bad = g.filter((x) => !F.friendlyClub(c, x)); if (bad.length) { n++; console.log(seed, c.season, c.level, c.friendlies.key, JSON.stringify(bad), JSON.stringify(c.friendlies.guests.map((x) => x.id)), '|', c.clubs.map((x) => x.id).join(',')); }
}
console.log('betroffen', n, 'von 20');
