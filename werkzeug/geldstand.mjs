// Stand für die Browserprüfung der Geldteile: node geldstand.mjs <Repo> <Ausgabe.json>
import { writeFileSync } from 'node:fs';
const [, , d, out] = process.argv; const imp = (x) => import(`file://${d}/src/career/${x}.js`);
const [C, P, CC, PY, D, B] = await Promise.all(['career', 'president', 'clubchange', 'pyramid', 'debt', 'board'].map(imp));
P.COACH_WAGE.top = 12; D.CASH_RULE.cap = 6; B.BOARD_BONUS.scale = true;
const c = C.createCareer({ seed: 78, leagueSize: 20, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [], mode: 'president' } });
CC.moveTo(c, PY.ensureLeagues(c)[10][3].id, 10);
c.cash = -2000000; D.balanceTill(c, true); console.log('Rest', c.cash, c.week.chat.at(-1)?.text, c.debt);
writeFileSync(out, JSON.stringify(c));
