// Spielstand für die Browserprüfung der Amtsübergabe: node amtstand.mjs <Repo> <Ausgabe.json>
import { writeFileSync } from 'node:fs';
const [, , d, out] = process.argv;
const imp = (x) => import(`file://${d}/src/career/${x}.js`);
const [C, P, L, A, F, M, FP, CC] = await Promise.all(['career', 'president', 'legacy', 'assembly', 'facilities', 'mood', 'futureplan', 'clubchange'].map((x) => (x === 'mood' ? {} : imp(x))));
const PY = await imp('pyramid');
let c = C.createCareer({ seed: 77, leagueSize: 20, coach: { first: 'Uwe', last: 'Brandt', age: 66, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [{ name: 'Lena', age: 31, sex: 'w' }], mode: 'president' } });
(await imp('sagas')).chronicle(c, 'Der Hund vom Platzwart hat den entscheidenden Elfmeter gehalten.');
CC.moveTo(c, PY.ensureLeagues(c)[5][3].id, 5);
c.cash = 20000;
P.appointCoach(c, P.coachApplicants(c)[0]);
A.assembly(c).offices = { vize: { name: 'Karin Vogt', kind: 'kennt', since: 1, until: 3 }, jugend: { name: 'Ömer Aslan', kind: 'herz', since: 1, until: 3 } };
FP.startPlan(c, 'dorf', 5);
F.facilities(c).building = { id: 'duschen', weeks: 3, mode: 'handwerker' };
c.round = c.fixtures.length; // Saison vorbei
writeFileSync(out, JSON.stringify(c));
console.log(c.season, c.round, c.hired?.name, L.coachAge(c), c.pastClubs.length);
