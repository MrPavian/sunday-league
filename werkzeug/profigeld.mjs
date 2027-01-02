// Geldgrößen je Profiliga: profigeld.mjs <Kopie>
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const imp = (x) => import(`file://${process.argv[2]}/src/career/${x}.js`);
const [C, CC, P] = await Promise.all(['career', 'clubchange', 'pyramid'].map(imp));
for (const level of [9, 10, 11, 12]) {
  const c = C.createCareer({ seed: 5, leagueSize: 20, coach: { first: 'E', last: 'T', age: 52, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'president' } });
  CC.moveTo(c, P.ensureLeagues(c)[level][Math.floor(P.ensureLeagues(c)[level].length / 2)].id, level);
  const sum = {}; let from = c.ledger?.length ?? 0;
  while (!C.seasonOver(c)) { const n = c.round; for (const f of C.roundFixtures?.(c, n) ?? []) void f; C.simulateRound ? C.simulateRound(c) : 0; if (c.round === n && c.week?.breakWeek) C.finishWinterBreak(c); else if (c.round === n) break; }
  console.log(level, c.round, 'Kasse', c.cash, 'Buch', c.ledger?.length, JSON.stringify((c.ledger ?? []).slice(-12).map((e) => [e.text?.slice(0, 40), e.amount])));
}
