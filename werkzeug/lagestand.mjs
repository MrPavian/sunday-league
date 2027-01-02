// Spielstände für die Browserprüfung von Lage und frischem Schreibtisch: node lagestand.mjs <Repo> <Ausgabeordner>
import { writeFileSync } from 'node:fs';
const [, , d, out] = process.argv; const imp = (x) => import(`file://${d}/src/career/${x}.js`);
const [C, P, A, F, FP, CC, PY, DK, PL, B] = await Promise.all(['career', 'president', 'assembly', 'facilities', 'futureplan', 'clubchange', 'pyramid', 'desk', 'platz', 'pressure'].map(imp));
DK.DESK.fresh = true; DK.DESK.situation = true;
const play = (c) => { for (const f of C.currentFixtures(c)) f.result = { home: 1, away: 1, goals: [] }; C.finishRound(c); };
const neu = (seed, level) => { const c = C.createCareer({ seed, leagueSize: 20, coach: { first: 'Uwe', last: 'Brandt', age: 56, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [{ name: 'Lena', age: 14, sex: 'w' }], mode: 'president' } }); if (level > 1) CC.moveTo(c, PY.ensureLeagues(c)[level][3].id, level); P.appointCoach(c, P.coachApplicants(c)[0]); return c; };
// 1: viel los (Landesliga, wackliger Rückhalt, Pacht läuft aus, Bau, Versprechen)   2: dritte Saison mit Gedächtnis   3: ruhig
const a = neu(77, 6); a.cash = 60000; for (let k = 0; k < 4; k++) { if (DK.desk(a).items.length && k % 2) DK.settle(a, 0, 1); play(a); } B.board(a).trust = 32; PL.platz(a).vertrag = { typ: 'pacht', von: 1, bis: a.season + 1, mul: 1 }; F.facilities(a).building = { id: 'duschen', weeks: 3, mode: 'handwerker' }; FP.startPlan(a, 'dorf', 5);
const b = neu(78, 9); b.cash = 90000; for (let s = 0; s < 2; s++) { while (!C.seasonOver(b)) { DK.desk(b).items.forEach((it, i) => i < 2 && DK.settle(b, i, (b.round + i) % 3)); play(b); } C.nextSeason(b); } while (!DK.desk(b).items.some((it) => it.past)) play(b);
writeFileSync(`${out}/voll.json`, JSON.stringify(a)); writeFileSync(`${out}/erinnerung.json`, JSON.stringify(b));
const S = await imp('situation'); for (const c of [a, b]) console.log(c.season, c.round, S.situation(c).map((l) => `${l.sign} ${l.text}`).join('\n'), '\n', DK.desk(c).items.map((it) => DK.again(c, it)));
