// Verläuft eine Karriere wie vorher? node amtgleich.mjs <Repo> <coachOnly|player|president> <Seed> [Saisons]: Prüfsumme je Saison, ohne die bewusst geänderten Stellen
import { createHash } from 'node:crypto';
const [, , d, mode, seed, n = '24'] = process.argv;
const imp = (x) => import(`file://${d}/src/career/${x}.js`);
const [C, P, L] = await Promise.all(['career', 'president', 'legacy'].map(imp));
let c = C.createCareer({ seed: +seed, leagueSize: 20, coach: { first: 'Uwe', last: 'Brandt', age: 62, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [{ name: 'Lena', age: 21, sex: 'w' }, { name: 'Tom', age: 9, sex: 'm' }], mode } });
const out = [];
for (let s = 0; s < +n; s++) {
  if (P.vacant?.(c) || (c.coach.office === 'president' && !c.hired)) { c.cash = Math.max(c.cash, 9000); P.appointCoach(c, P.coachApplicants(c)[0]); }
  c.round = c.fixtures.length;
  C.nextSeason(c);
  const x = JSON.parse(JSON.stringify(c));
  for (const k of ['awards', 'coachAwards', 'reviews', 'pastClubs', 'platz']) delete x[k];
  delete x.coach.clubSince; delete x.week?.chat; if (x.legacy) for (const e of x.legacy.eras) { delete e.from; delete e.office; }
  out.push(createHash('md5').update(JSON.stringify(x)).digest('hex').slice(0, 8));
}
console.log(mode, seed, out.join(' '), 'Ären', c.legacy.eras.map((e) => `${e.name}:${e.how}`).join(','), 'Präsident', c.coach.office ?? '-');
