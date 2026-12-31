import { pathToFileURL } from 'node:url';
const repo = process.argv[2], at = (p) => import(pathToFileURL(`${repo}/src/${p}`).href);
const { createCareer, finishRound, humanClub, nextSeason, seasonOver, startWeek } = await at('career/career.js');
const { LIFEPATHS } = await at('career/farewell.js'); const { autoResolve } = await at('career/events.js'); LIFEPATHS.on = true;
const sizes = {}, dues = [], events = {}; let S = 0;
for (let k = 0; k < 6; k++) { const c = createCareer({ seed: 50 + k * 77 });
  for (let y = 0; y < 8; y++) { let last = null; const n = humanClub(c).squad.length; sizes[n] = (sizes[n] ?? 0) + 1;
    while (!seasonOver(c)) { const h = c.health; if (h?.due && h.due !== last) { last = h.due; dues.push({ k, y, ...h.due }); } if (last && !h.due) { dues.push(`-> weg in Runde ${c.round}, Ereignis ${c.week.event?.id ?? '-'}, letzte ${h.last}`); last = null; } for (const f of c.fixtures[c.round]) f.result ??= { home: 1, away: 1 }; finishRound(c); if (c.week?.breakWeek) startWeek(c); }
    S++; nextSeason(c); } }
console.log(S, JSON.stringify(sizes)); for (const d of dues) console.log(typeof d === 'string' ? d : JSON.stringify(d));
