// Was ein Anliegen im Schnitt kostet (zufällige Antwort), je Liga die teuersten: node geschgeld.mjs <Repo> <Ligen>
import { pathToFileURL } from 'node:url';
const [repo, L = '3,5,8,9,10,11,12'] = process.argv.slice(2), at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const C = await at('career/career.js'), D = await at('career/desk.js'), P = await at('career/president.js'), { MATTERS, price } = await at('career/deskmatters.js');
D.DESK.stories = D.DESK.leagues = true;
for (const level of L.split(',').map(Number)) {
  const c = C.createCareer({ seed: 77, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [], mode: 'president' } });
  c.level = level; P.appointCoach(c, P.coachApplicants(c)[0]);
  const res = { alt: [], eigene: [], Geschichte: [] };
  for (const [id, m] of Object.entries(MATTERS)) {
    if (level < (m.from ?? 1) || level > (m.to ?? 12)) continue;
    let ctx; for (let t = 0; t < 30 && !ctx; t++) { c.round = t % 9; ctx = m.needs(c, { pick: (a) => a[t % a.length], int: (a) => a, chance: () => true, next: () => 0.5 }); } if (!ctx) continue;
    let sum = 0, n = 0;
    for (let roll = 0; roll < 10; roll++) for (let k = 0; k < m.options.length; k++) { c.round = roll; c.cash = 1e9; D.desk(c).items = [{ id, ctx, choice: null, text: null }]; D.desk(c).spent = 0; if (m.options[k].if && !m.options[k].if(c)) continue; D.settle(c, 0, k); sum += c.cash - 1e9; n++; }
    (m.part === 'leagues' ? res.eigene : m.part ? res.Geschichte : res.alt).push([id, sum / n / price(c, 1)]);
  }
  for (const [k, a] of Object.entries(res)) console.log(`Liga ${level} ${k.padEnd(10)} Mittel ${(a.reduce((x, y) => x + y[1], 0) / a.length).toFixed(2)} | `, a.sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 7).map(([i, v]) => `${i} ${v.toFixed(1)}`).join(', '));
}
