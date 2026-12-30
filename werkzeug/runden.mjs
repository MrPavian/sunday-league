// Feste Runden ausprobieren: node runden.mjs <Repo> [Liga] – eine Saison mit allen Beschlüssen, druckt, was passiert
import { pathToFileURL } from 'node:url';
const [repo, level = '1', seed = '5'] = process.argv.slice(2);
const at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const C = await at('career/career.js'), D = await at('career/desk.js'), P = await at('career/president.js'), K = await at('career/councils.js');
const { price } = await at('career/deskmatters.js'); const { createRng } = await at('core/rng.js');
D.DESK.council = D.DESK.safety = true;
const c = C.createCareer({ seed: +seed, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [], mode: 'president' } });
c.level = +level; c.cash = 60 * price(c, 1); if (!c.hired) P.appointCoach(c, P.coachApplicants(c)[0]);
const r = createRng(+seed);
while (!C.seasonOver(c)) {
  const n = c.week.chat.length;
  for (const id of K.dueCouncils(c)) {
    if (r.chance(0.25)) continue;
    console.log(`-- Spieltag ${c.round} ${K.CIRCLES[id].name}`, K.CIRCLES[id].report(c).map((x) => x.join(': ')).join(' | '));
    const e = id === 'scouts' ? K.holdSearch(c, { pos: r.pick(['gk', 'def', 'mid', 'fwd']), effort: r.int(0, 1), by: r.pick(['coach', 'me']) }) : K.holdCouncil(c, id, r.pick(K.motionsOf(c, id)).id);
    console.log('   ', e?.motion, e?.lines.join(' / '), e?.effects.map((x) => x.text).join(', '), JSON.stringify(K.councils(c).open[id] ?? ''));
  }
  if (K.guardOf(c)) { const ok = K.holdGuard(c, r.pick(Object.keys(K.GUARD))); console.log(`-- Spieltag ${c.round} SICHERHEIT`, ok, K.guardOf(c).pick); }
  for (const f of C.currentFixtures(c)) f.result = r.chance(0.5) ? { home: 2, away: 1, goals: [] } : { home: 1, away: 1, goals: [] };
  C.finishRound(c);
  for (const m of c.week?.chat ?? []) if (/09:50/.test(m.time)) console.log('   Chat:', m.text);
}
console.log(JSON.stringify(c.councils).slice(0, 900));
