// Wirkung von Lager und Werbereise auf die Ergebnisse: reisemess.mjs <Kopie> <Liga> <von> <bis> <Ausgabe>  (Schnellmodell, erste 17 Spieltage)
import { writeFileSync } from 'node:fs';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const [, , dir, level, from, to, out] = process.argv, imp = (x) => import(`file://${dir}/src/career/${x}.js`);
const [C, M, P, Q, K, L] = await Promise.all(['career', 'clubchange', 'pyramid', 'quickmatch', 'camps', 'clublife'].map(imp));
const { createRng } = await import(`file://${dir}/src/core/rng.js`);
const ARMS = { nichts: () => {}, alt: (c) => { K.CAMPS.on = false; L.CLUBLIFE_EVENTS.trainingslager.options[0].effect(c, {}, createRng(c.seed)); K.CAMPS.on = true; }, ...Object.fromEntries(['kondition', 'spielidee', 'team'].map((f) => [f, (c) => K.holdCamp(c, +level >= 8 ? 'berge' : 'sportschule', f)])), ...(+level === 12 ? { reise7: (c) => K.goOnTour(c, 'asien', 7), reise12: (c) => K.goOnTour(c, 'asien', 12) } : {}) };
const res = {};
for (let seed = +from; seed <= +to; seed++) for (const [arm, run] of Object.entries(ARMS)) {
  const c = C.createCareer({ seed, leagueSize: 20, coach: { first: 'U', last: 'B', age: 50, relation: 'single', profession: 'Elektriker', style: 'libero', children: [], mode: 'coach' } });
  M.moveTo(c, P.ensureLeagues(c)[+level][5].id, +level); c.cash = 5e6; run(c); const me = C.humanClub(c).id;
  while (c.round < 17) { if (c.week?.breakWeek) { C.finishWinterBreak(c); continue; } const r = c.round; for (const f of C.currentFixtures(c)) { const p = C.prepareMatch(c, f, {}); Q.playQuick(c, p); C.recordResult(c, f, p); if (f.home === me || f.away === me) { const h = f.home === me, a = h ? f.result.home : f.result.away, b = h ? f.result.away : f.result.home; (res[arm] ??= []).push([r, a > b ? 3 : a === b ? 1 : 0, a, b]); } } C.finishRound(c); }
}
writeFileSync(out, JSON.stringify(res));
