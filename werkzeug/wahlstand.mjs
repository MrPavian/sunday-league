// Spielstände für die Bilder der Wahl: node wahlstand.mjs <Repo mit Schaltern an> <Stand.json> <Ordner>
import { readFileSync, writeFileSync } from 'node:fs';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const [, , d, file, out] = process.argv; const imp = (x) => import(`file://${d}/src/career/${x}.js`);
const [C, E, B, D, A] = await Promise.all(['career', 'election', 'pressure', 'desk', 'assembly'].map(imp));
const make = (trust) => { const c = C.migrateCareer(JSON.parse(readFileSync(file, 'utf8'))); c.coach.presidentSince = 1; c.coach.clubSince = 1;
  if (c.round !== 0) throw new Error('kein Saisonstart'); c.assembly.held = 0; c.election = { next: c.season, broken: [{ season: c.season, camp: 'eltern', text: 'Ein eigenes Talent schafft den Sprung in die Erste' }], lost: [{ season: c.season, name: 'Jens Brückner', apps: 88 }] };
  c.standing ??= undefined; B.board(c).trust = trust; if (c.week) { c.week.chat ??= []; } E.startWeek(c); D.desk(c).spent = 0; return c; };
const save = (n, c) => writeFileSync(`${out}/${n}.json`, JSON.stringify(c));
const a = make(66); console.log(a.election.rival, a.level, Math.round(E.forecast(a))); save('wahl-kampf', a);
const b = make(97); E.campaignStep(b, 'pledge:eltern'); D.desk(b).spent = 0; A.holdAssembly(b, { vize: 'kennt', kasse: 'sparsam', jugend: 'herz' }); console.log(b.election.result); D.desk(b).spent = 0; save('wahl-sieg', b);
const e = make(3); A.holdAssembly(e, {}); console.log(e.election.result, e.board.fired); save('wahl-weg', e);
