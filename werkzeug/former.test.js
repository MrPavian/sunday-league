import { it } from 'vitest';
import { createCareer, finishRound, humanClub, nextSeason, playerOf, releasePlayer, seasonOver } from '../src/career/career.js';
import { heldPeople } from '../src/career/renewal.js';
const playSeason = (c) => { while (!seasonOver(c)) { for (const f of c.fixtures[c.round]) f.result ??= { home: 1, away: 1 }; finishRound(c); } };
it('spur', () => {
  for (const seed of [12, 21, 22, 23]) {
    const c = createCareer({ seed }); for (let i = 0; i < 3; i++) { playSeason(c); nextSeason(c); }
    const [a] = humanClub(c).squad; const r = releasePlayer(c, a);
    const z = [`seed ${seed} a=${a} ${playerOf(c, a).name} ${playerOf(c, a).age} coach=${c.coach?.idx} rueck=${JSON.stringify(r)?.slice(0, 60)} former=${JSON.stringify(c.formers?.[a])}`];
    for (let i = 0; i < 8; i++) { playSeason(c); nextSeason(c); z.push(`${c.season}: former=${!!c.formers?.[a]} past=${c.formersPast?.length ?? 0} imKader=${humanClub(c).squad.includes(a)} jugend=${c.youth.prospects.includes(a)} alumni=${c.alumni.some((x) => x.idx === a)} gehalten=${heldPeople(c).has(a)} ${playerOf(c, a).name} ${playerOf(c, a).age}`); }
    console.log(z.join('\n'));
  }
}, 120000);
