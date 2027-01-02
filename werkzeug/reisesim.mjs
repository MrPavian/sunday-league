// Erstes Ligaspiel nach der Werbereise (TAGE=0,12) oder nach dem Lager in den Bergen (LAGER=kondition), volle Simulation: reisesim.mjs <Kopie> <von> <bis> <Ausgabe>
import { writeFileSync } from 'node:fs';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const [, , dir, from, to, out] = process.argv, imp = (x) => import(`file://${dir}/src/career/${x}.js`);
const [C, M, P, K] = await Promise.all(['career', 'clubchange', 'pyramid', 'camps'].map(imp));
const res = {};
for (let seed = +from; seed <= +to; seed++) for (const days of (process.env.TAGE ?? "0,12").split(",").map(Number)) {
  const c = C.createCareer({ seed, leagueSize: 20, coach: { first: 'U', last: 'B', age: 50, relation: 'single', profession: 'Elektriker', style: 'libero', children: [], mode: 'coach' } });
  M.moveTo(c, P.ensureLeagues(c)[12][5].id, 12); if (days) K.goOnTour(c, 'asien', days); if (process.env.LAGER) { c.cash = 5e6; K.holdCamp(c, 'berge', process.env.LAGER); }
  const f = C.humanFixture(c), p = C.prepareMatch(c, f, {}); C.simulateSync(p); const me = p.match.humanTeam ?? (f.home === C.humanClub(c).id || !p.humanIsAway ? 0 : 1), s = p.match.score;
  const h = f.home === C.humanClub(c).id, a = h !== !!p.swapped ? s[0] : s[1], b = s[0] + s[1] - a; (res[days] ??= []).push([seed, a, b, h ? 1 : 0]);
  writeFileSync(out, JSON.stringify(res));
}
