// Master-Test Teil 5: Anteil „Rohdiamant“ unter den jungen Gästen (bis 21) des Probetrainings je Liga.
import fs from 'node:fs';
const R = process.env.REPO, W = +(process.env.WOCHEN ?? 40);
const K = await import(`${R}/src/career/career.js`), T = await import(`${R}/src/career/training.js`);
for (const f of process.argv.slice(2)) {
  const src = fs.readFileSync(f, 'utf8'); let jung = 0, dia = 0;
  for (let w = 0; w < W; w++) {
    const c = ((x) => x.career ?? x)(JSON.parse(src)); c.gens ??= {}; c.seed = 1000 + w * 7919; c.cash = 1e6; c.week.training = null;
    if (!T.startTraining(c)) continue;
    for (const t of c.week.training.trialists) { const p = K.playerOf(c, t.idx); if (p.age <= 21) { jung++; if (T.isRawDiamond(p, c.level)) dia++; } }
  }
  console.log(f.split('/').pop(), 'junge Gäste', jung, 'davon Rohdiamant', dia, jung ? Math.round(100 * dia / jung) + ' %' : '');
}
