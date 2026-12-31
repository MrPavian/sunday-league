// Alle Beträge am Schreibtisch des Präsidenten je Liga: node preise.mjs <Repo>
import { pathToFileURL } from 'node:url';
const [repo] = process.argv.slice(2); const at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const M = await at('career/deskmatters.js'), K = await at('career/councils.js'), S = await at('career/stand.js'), B = await at('career/clubbudget.js');
const L = [1, 2, 4, 6, 8, 9, 10, 11, 12];
const row = (t, k, from = 1, to = 12, real) => console.log(t.slice(0, 74).padEnd(75), L.map((l) => (l < from || l > to ? '–' : String(k(l)))).map((x) => x.padStart(8)).join(''));
console.log(''.padEnd(75), L.map((l) => `L${l}`.padStart(8)).join(''));
for (const [id, m] of Object.entries(M.MATTERS)) for (const o of m.options) if (o.cost) row(`${id}: ${m.title} → ${o.label}`, (l) => M.price({ level: l }, o.cost), m.from, m.to);
for (const [id, d] of Object.entries(K.CIRCLES)) for (const m of Object.values(d.motions)) if (m.cost) row(`${id}: ${m.label}`, (l) => M.price({ level: l }, m.cost));
for (const g of Object.values(K.GUARD)) if (g.cost) row(`guard: ${g.label}`, (l) => M.price({ level: l }, g.cost), 5);
for (const [id, h] of Object.entries(S.HALF)) if (h.cost) row(`pause ${id}`, (l) => M.price({ level: l }, h.cost));
