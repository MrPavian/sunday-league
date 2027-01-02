// Wie eine Wahl ausgeht: Rückhalt × Anlässe × Wahlkampf, bei mittlerem Ruf und neutralem Verein (PM-06): node wahlprobe.mjs <Repo>
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2], imp = (x) => import(`file://${d}/src/career/${x}.js`);
const [C, P, M, B, D, E] = await Promise.all(['career', 'pyramid', 'clubchange', 'pressure', 'desk', 'election'].map(imp));
for (const k of ['cabinet', 'standing', 'election']) D.DESK[k] = true;
for (const level of [2, 6, 11]) {
  const c = C.createCareer({ seed: 5, leagueSize: 20, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'single', profession: 'Elektriker', style: 'libero', children: [], mode: 'president' } });
  const l = P.ensureLeagues(c)[level]; M.moveTo(c, l[5].id, level);
  c.season = 6; c.coach.presidentSince = 1; c.coach.clubSince = 1;
  const row = {};
  for (const t of [20, 35, 50, 65, 80, 100]) for (const more of [0, 1, 2]) {
    B.board(c).trust = t;
    c.election = { next: 6, rival: { name: 'X Y', wants: 'geld', manner: 'direkt', camp: 'geld', more: ['fans', 'eltern'].slice(0, more) } };
    const a = E.forecast(c); c.election.soft = true; const b = E.forecast(c); c.election.plus = { fans: 14 }; const g = E.forecast(c);
    (row[`Rückhalt ${t}`] ??= {})[`${more + 1} Anlässe`] = `${Math.round(a)} → ${Math.round(b)} → ${Math.round(g)}`;
  }
  console.log('Liga', level, '(ohne → Aussprache → dazu Versprechen)'); console.table(row);
}
