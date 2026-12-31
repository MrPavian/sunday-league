// Master-Test Teil 5: Wie stark sind Gerüchte und Transfermarkt-Spieler je Liga? node geruechte.mjs <Stand.json…>
import fs from 'node:fs';
const R = process.env.REPO, W = +(process.env.WOCHEN ?? 40);
const K = await import(`${R}/src/career/career.js`);
const q = (l, p) => l.length ? Math.round(l.sort((a, b) => a - b)[Math.floor(p * (l.length - 1))]) : '-';
for (const f of process.argv.slice(2)) {
  const src = fs.readFileSync(f, 'utf8'); const g = [], m = [];
  let c;
  for (let w = 0; w < W; w++) {
    c = JSON.parse(src); c = c.career ?? c; c.seed = 1000 + w * 7919; c.week.rumors = [];
    K.startWeek(c);
    for (const r of c.week.rumors) g.push(K.playerOf(c, r.idx).rating);
    for (const o of c.transfers?.market ?? c.transfers?.offers ?? []) { const i = o.idx ?? o; if (typeof i === 'number') m.push(K.playerOf(c, i).rating); }
  }
  const liga = c.clubs.filter((x) => !x.human).flatMap((x) => x.squad.map((i) => K.playerOf(c, i).rating));
  const ich = c.clubs.find((x) => x.human).squad.map((i) => K.playerOf(c, i).rating);
  console.log(f.split('/').pop(), 'Liga-Spieler', q(liga, 0.1), q(liga, 0.5), q(liga, 0.9), '| eigener Kader', q(ich, 0.1), q(ich, 0.5), q(ich, 0.9), '| Gerüchte', q(g, 0.1), q(g, 0.5), q(g, 0.9), `(${g.length})`, '| Markt', q(m, 0.1), q(m, 0.5), q(m, 0.9), `(${m.length})`, Object.keys(c.transfers ?? {}).join(','));
}
