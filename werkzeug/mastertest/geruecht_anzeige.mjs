// Master-Test Teil 5: stimmt die angezeigte Spanne eines Gerüchts mit der echten Stärke überein?
import fs from 'node:fs';
const R = process.env.REPO, W = +(process.env.WOCHEN ?? 40);
const K = await import(`${R}/src/career/career.js`);
for (const f of process.argv.slice(2)) {
  const src = fs.readFileSync(f, 'utf8'); let n = 0, drin = 0, ab = 0; const bsp = [];
  for (let w = 0; w < W; w++) {
    const c = ((x) => x.career ?? x)(JSON.parse(src)); c.seed = 1000 + w * 7919; c.week.rumors = [];
    K.startWeek(c);
    for (const r of c.week.rumors) { const echt = K.playerOf(c, r.idx).rating; n++; if (echt >= r.range[0] && echt <= r.range[1]) drin++; ab += echt - (r.range[0] + r.range[1]) / 2; if (bsp.length < 3) bsp.push(`${r.range.join('–')} echt ${echt}`); }
  }
  console.log(f.split('/').pop(), n, 'Gerüchte, echte Stärke in der Spanne', Math.round(100 * drin / n) + ' %', 'Abweichung im Mittel', (ab / n).toFixed(1), '|', bsp.join(' · '));
}
