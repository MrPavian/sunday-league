// Alle Texte der Ketten über Jahre, Deutsch oder Englisch, mit eingesetzten Namen: node kettentexte.mjs <Repo> <de|en> [Station]
globalThis.localStorage = { getItem: (k) => (k === 'sunday-league:lang' ? process.argv[3] : null), setItem() {}, removeItem() {} };
const d = process.argv[2];
const imp = (x) => import(`file://${d}/src/career/${x}.js`);
const [C, M, P, D, DM, PR] = [await imp('career'), await imp('clubchange'), await imp('pyramid'), await imp('desk'), await imp('deskmatters'), await imp('president')];
const { createRng } = await import(`file://${d}/src/core/rng.js`);
Object.assign(D.DESK, { chains: true });
const c = C.createCareer({ seed: 9, leagueSize: 20, coach: { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'president' } });
if (!c.hired) PR.appointCoach(c, PR.coachApplicants(c)[0]);
c.cash = 1e7; c.round = 4;
let chars = 0;
for (const [id, m] of Object.entries(DM.MATTERS)) {
  if (m.part !== 'chains' || (process.argv[4] && id !== process.argv[4])) continue;
  const ctx = { ...m.needs(c, createRng(7)), who: 'o1' };
  const out = [`## ${id}: ${m.title}`, m.text(c, ctx)];
  m.options.forEach((o) => { const e = o.run.odds ?? [{ run: o.run }]; out.push(`- ${o.label}${o.cost ? ` [${DM.price(c, o.cost)}]` : ''}`); for (const x of e) out.push(`    ${x.run(c, { ...ctx }, createRng(1))}`); });
  out.push(`- (liegen) ${m.ignore(c, { ...ctx })}`);
  chars += out.join('').length;
  console.log(out.join('\n') + '\n');
}
console.log('Zeichen', chars);
