// Was steht im Vereinsgedächtnis? node gedaechtnismass.mjs <Repo> <Stand.json> …
import { readFileSync } from 'node:fs';
const [, , d, ...files] = process.argv;
const A = await import(`file://${d}/src/career/annals.js`);
for (const f of files) {
  const c = JSON.parse(readFileSync(f, 'utf8'));
  const all = A.recall(c, {});
  const n = (w) => all.filter((e) => A.weightOf(e) === w).length;
  const kinds = {};
  for (const e of all) kinds[e.k ?? '(ohne Art)'] = (kinds[e.k ?? '(ohne Art)'] ?? 0) + 1;
  const people = {};
  for (const e of all) for (const id of Object.keys(e.p ?? {})) (people[id] ??= []).push(e.season);
  const span = Object.entries(people).map(([id, s]) => [id, s.length, Math.max(...s) - Math.min(...s)]).sort((a, b) => b[1] - a[1]);
  console.log(`\n${f.split('/').pop()}: Saison ${c.season}, ${all.length} Zeilen, Gewicht 3/2/1: ${n(3)}/${n(2)}/${n(1)}, wichtig je Saison ${(n(3) / c.season).toFixed(1)}, ${(JSON.stringify(all.map(({ club, clubName, ...e }) => e)).length / 1024).toFixed(0)} KB`);
  console.log(' ', Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('  Menschen', span.length, 'meiste Zeilen', span.slice(0, 4).map(([id, k, s]) => `${A.nameOf(c, id)} ${k} Zeilen über ${s} Saisons`).join(' | '));
}
