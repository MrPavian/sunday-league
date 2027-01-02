// Erster Unterschied zweier Stände: node amtdiff.mjs <RepoA> <RepoB> <mode> <Seed> <Saisons>
const [, , A, B, mode, seed, n] = process.argv;
const run = async (d) => {
  const imp = (x) => import(`file://${d}/src/career/${x}.js`);
  const [C, P] = await Promise.all(['career', 'president'].map(imp));
  const c = C.createCareer({ seed: +seed, leagueSize: 20, coach: { first: 'Uwe', last: 'Brandt', age: 62, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [{ name: 'Lena', age: 21, sex: 'w' }, { name: 'Tom', age: 9, sex: 'm' }], mode } });
  const st = [];
  for (let s = 0; s < +n; s++) {
    if (P.vacant?.(c) || (c.coach.office === 'president' && !c.hired)) { c.cash = Math.max(c.cash, 9000); P.appointCoach(c, P.coachApplicants(c)[0]); }
    c.round = c.fixtures.length; C.nextSeason(c); st.push(JSON.parse(JSON.stringify(c)));
  }
  return st;
};
const [a, b] = [await run(A), await run(B)];
const skip = new Set(['awards', 'coachAwards', 'reviews', 'pastClubs']);
let shown = 0;
const walk = (x, y, p, s) => {
  if (shown > 14 || JSON.stringify(x) === JSON.stringify(y)) return;
  if (x && y && typeof x === 'object' && typeof y === 'object') { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) if (!(p === '' && skip.has(k))) walk(x[k], y[k], `${p}.${k}`, s); return; }
  shown++; console.log(s + 1, p, JSON.stringify(x)?.slice(0, 110), '→', JSON.stringify(y)?.slice(0, 110));
};
for (let s = 0; s < +n && shown < 12; s++) walk(a[s], b[s], '', s);
