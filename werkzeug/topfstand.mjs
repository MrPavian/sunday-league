// topfstand.mjs <Repo> <Ausgabe> <eu1|eu3>: Spielstand mitten in der Ligaphase, Töpfe nach Klubkoeffizient
import { writeFileSync } from 'node:fs';
const [, , R, out, kind] = process.argv, at = (p) => import(`${R}/src/career/${p}`);
const C = await at('career.js'), E = await at('europa.js'), { moveTo } = await at('clubchange.js'), P = await at('pyramid.js'), K = await at('eurocoef.js'); K.COEF.on = true;
const c = C.createCareer({ seed: 7, leagueSize: 20, trainerName: 'Test' }); moveTo(c, P.ensureLeagues(c)[12][2].id, 12); c.season = 3; c.euroQual = { season: 3, kind, domestic: { eu1: [], eu2: [], eu3: [] } };
c.euroCoef = { 1: { [C.humanClub(c).id]: 17.25 }, 2: { [C.humanClub(c).id]: 21 } };
const cup = E.startEuro(c); while (cup.slots[cup.cursor].stage === 'q' || cup.slots[cup.cursor].md < 3) { const s = cup.slots[cup.cursor]; c.round = s.week; E.playSlot(c, cup, cup.cursor); }
for (const r of c.fixtures.slice(0, c.round)) for (const f of r) f.result ??= { home: 1, away: 0 };
writeFileSync(out, JSON.stringify(c)); console.log(kind, 'Runde', c.round, cup.cursor, cup.out, cup.field[0].pot + 1, cup.field[0].coef, cup.log.slice(0, 3));
