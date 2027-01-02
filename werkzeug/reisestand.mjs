// Spielstände für die Bilder zu ROADMAP 92: reisestand.mjs <Kopie> <Ordner>
import { mkdirSync, writeFileSync } from 'node:fs';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const [, , dir, out] = process.argv; mkdirSync(out, { recursive: true });
const imp = (x) => import(`file://${dir}/src/career/${x}.js`);
const [C, M, P, PR] = await Promise.all(['career', 'clubchange', 'pyramid', 'president'].map(imp));
const make = (level, mode, seed) => { const c = C.createCareer({ seed, leagueSize: 20, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'single', profession: 'Elektriker', style: 'libero', children: [], mode } }); if (level > 1) M.moveTo(c, P.ensureLeagues(c)[level][2].id, level); c.cash = Math.max(c.cash, 60000); if (mode === 'president') PR.appointCoach(c, PR.coachApplicants(c)[0]); return c; };
const save = (c, n) => writeFileSync(`${out}/${n}.json`, JSON.stringify(c));
save(make(12, 'president', 7), 'erste'); save(make(8, 'coach', 9), 'oberliga'); save(make(2, 'coach', 9), 'unten');
const w = make(7, 'coach', 11); while (w.round < C.winterRound(w)) { for (const f of w.fixtures[w.round]) f.result ??= { home: 1, away: 0 }; C.finishRound(w); } w.cash = 20000; save(w, 'winter');
for (const [lv, n] of [[11, 'ende11'], [7, 'ende7']]) { const e = make(lv, 'coach', 5); while (!C.seasonOver(e)) { for (const f of e.fixtures[e.round]) f.result ??= { home: 1, away: 1 }; if (e.week?.breakWeek) C.finishWinterBreak(e); else C.finishRound(e); } save(e, n); }
