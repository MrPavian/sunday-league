// Master-Test Teil 5: Wie viele Spieler sagen je Woche ab – je Liga? node absagen.mjs <Stand.json…>  (REPO = eingefrorene Fassung, Wochen = WOCHEN)
import fs from 'node:fs';
const R = process.env.REPO, W = +(process.env.WOCHEN ?? 60);
const K = await import(`${R}/src/career/career.js`);
for (const f of process.argv.slice(2)) {
  const src = fs.readFileSync(f, 'utf8');
  let n = 0, no = 0, job = 0, zuwenig = 0; const size = JSON.parse(src).format;
  for (let w = 0; w < W; w++) {
    let c = JSON.parse(src); c = c.career ?? c; c.seed = 1000 + w * 7919;
    const h = c.clubs.find((x) => x.human);
    for (const i of h.squad) { const r = c.players[i]; if (r) { r.injuryWeeks = 0; r.awayWeeks = 0; r.ban = null; } }
    K.startWeek(c);
    const a = Object.values(c.week.availability);
    n += a.length; no += a.filter((x) => x === 'no').length; if (a.filter((x) => x !== 'no').length < 11) zuwenig++;
  }
  console.log(f.split('/').pop(), 'Kader', n / W, 'Absagen', (no / W).toFixed(1), `${(100 * no / n).toFixed(0)} %`, 'Wochen mit weniger als 11:', zuwenig, 'von', W);
}
