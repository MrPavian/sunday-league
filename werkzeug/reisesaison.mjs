// Lager über die ersten zehn Spieltage, eigene Spiele voll simuliert, fremde im Schnellmodell: reisesaison.mjs <Kopie> <Liga> <von> <bis> <Ausgabe>
import { writeFileSync } from 'node:fs';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const [, , dir, level, from, to, out] = process.argv, imp = (x) => import(`file://${dir}/src/career/${x}.js`);
const [C, M, P, Q, K] = await Promise.all(['career', 'clubchange', 'pyramid', 'quickmatch', 'camps'].map(imp));
const res = { ohne: [], lager: [] };
for (let seed = +from; seed <= +to; seed++) for (const arm of (process.env.ARME ?? 'ohne,lager').split(',')) {
  const c = C.createCareer({ seed, leagueSize: 20, coach: { first: 'U', last: 'B', age: 50, relation: 'single', profession: 'Elektriker', style: 'libero', children: [], mode: 'coach' } });
  M.moveTo(c, P.ensureLeagues(c)[+level][5].id, +level); c.cash = 5e6; c.tripShare = 1; if (arm === 'lager' && !K.holdCamp(c, 'berge', 'kondition')) throw new Error('kein Lager');
  const me = C.humanClub(c).id;
  while (c.round < 10) { const r = c.round;
    for (const f of C.currentFixtures(c)) { const own = f.home === me || f.away === me, p = C.prepareMatch(c, f, {}); own ? C.simulateSync(p) : Q.playQuick(c, p); C.recordResult(c, f, p); if (own) { const h = f.home === me; res[arm].push([seed, r, h ? f.result.home : f.result.away, h ? f.result.away : f.result.home]); } }
    C.finishRound(c); }
  writeFileSync(out, JSON.stringify(res));
}
