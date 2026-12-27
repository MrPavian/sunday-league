// Master-Test Teil 5: Wie stark ist der Bundespokal-Gegner im Vergleich zum eigenen Kader – je Liga des Nutzers?
// node pokalquote.mjs <Stand.json…>   (REPO = eingefrorene Fassung)
import fs from 'node:fs';
const R = process.env.REPO;
const career = await import(`${R}/src/career/career.js`);
const pokal = await import(`${R}/src/career/pokal.js`);
const { playerOf } = career;
for (const f of process.argv.slice(2)) {
  let c = JSON.parse(fs.readFileSync(f)); c = c.career ?? c;
  const st = (club) => { const l = club.squad.map((i) => playerOf(c, i).rating).sort((a, b) => b - a).slice(0, 11); return Math.round(l.reduce((s, x) => s + x, 0) / l.length); };
  const me = c.clubs.find((x) => x.human);
  const liga = c.clubs.filter((x) => !x.human).map(st);
  const g = (c.pokale?.bund?.guests ?? []).map((x) => `${x.name} (Stufe ${c.pokale.bund.levels[x.id]}, ${x.klass ?? ''}) ${st(x)}`);
  console.log(f.split('/').pop(), 'Stufe', c.level, 'ich', st(me), 'Liga', Math.min(...liga), '–', Math.max(...liga), '| Gast', g.join('; '), '| Spiele', (c.bundGames ?? []).map((x) => `${x.klass} ${x.gf}:${x.ga}`).join(', '));
}
