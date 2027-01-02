// Spielstände für die Bilder der Ketten über Jahre: node kettenstand.mjs <Repo mit Schaltern an> <Stand.json> <Ordner>
import { readFileSync, writeFileSync } from 'node:fs';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const [, , d, file, out] = process.argv; const imp = (x) => import(`file://${d}/src/career/${x}.js`);
const [C, D, M, U, P] = await Promise.all(['career', 'desk', 'deskmatters', 'due', 'president'].map(imp));
const { createRng } = await import(`file://${d}/src/core/rng.js`);
const load = () => { const c = C.migrateCareer(JSON.parse(readFileSync(file, 'utf8'))); c.cash = Math.max(c.cash, 90000); D.desk(c).spent = 0; c.due = []; return c; };
const ctx = (c, id) => ({ ...M.MATTERS[id].needs(c, createRng(5)), who: 'o1' });
const save = (n, c) => { writeFileSync(`${out}/${n}.json`, JSON.stringify(c)); console.log(n, 'Liga', c.level, 'Saison', c.season, 'Woche', c.round, D.desk(c).items.map((i) => i.id).join(',')); };
// 1: eine Kette beginnt, eine andere kommt nach Jahren zurück, eine dritte reift noch
const a = load(); const x = ctx(a, 'pruefer');
D.desk(a).items = [{ id: 'pruefer_fehler', ctx: { ...x, open: true }, choice: null, text: null, past: [a.season - 2, 0, 1, 'pruefer'] }, { id: 'kind', ctx: ctx(a, 'kind'), choice: null, text: null }];
U.after(a, 'wirt_pacht', 2, ctx(a, 'wirt')); save('kette-tisch', a);
// 2: der Entlassene steht im Flur
const b = load(); if (b.hired) { const r = b.round; b.round = 5; P.fireCoach(b); b.round = r; } P.comeback(b, { ...b.legacy.sacked, weeks: 5 }); console.log(JSON.stringify(b.legacy.sacked));
D.desk(b).items = []; save('kette-flur', b);
