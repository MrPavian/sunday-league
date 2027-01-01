// tvstand.mjs <Repo> <Ausgabe> <Liga> <Spieltag>: Spielstand vor dem nächsten Ligaspiel; Ergebnisse und Torschützen der Spieltage davor ausgewürfelt
import { writeFileSync } from 'node:fs';
const [, , R, out, level, round] = process.argv, at = (p) => import(`${R}/src/career/${p}`);
const C = await at('career.js'), { moveTo } = await at('clubchange.js'), P = await at('pyramid.js'), { previewFacts } = await at('preview.js');
const c = C.createCareer({ seed: 7, leagueSize: 20, trainerName: 'Test' }); moveTo(c, P.ensureLeagues(c)[+level][2].id, +level);
let s = 11; const die = (n) => ((s = (s * 16807) % 2147483647), s % n);
for (const r of c.fixtures.slice(0, +round)) for (const f of r) f.result ??= { home: die(4), away: die(3) };
c.round = +round; for (const club of c.clubs) for (const i of club.squad) if (c.players[i] && +round) c.players[i].goals = die(4) ? 0 : die(Math.max(1, +round >> 1));
writeFileSync(out, JSON.stringify(c)); const f = C.humanFixture(c);
console.log('Liga', level, 'Spieltag', round, c.fixtures.length, 'daheim', f.home === C.humanClub(c).id, JSON.stringify(previewFacts(c, { fixture: f, prepared: {} })));
