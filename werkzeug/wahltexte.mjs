// Alle Texte der Wahl auf Englisch ausgeben: node wahltexte.mjs <Repo mit Schaltern an> <Stand.json>
import { readFileSync } from 'node:fs';
globalThis.localStorage = { getItem: (k) => (/lang/.test(k) ? 'en' : null), setItem() {}, removeItem() {} };
globalThis.location = { search: '?lang=en', href: 'http://x/?lang=en' };
const [, , d, file] = process.argv; const imp = (x) => import(`file://${d}/src/career/${x}.js`);
const [C, E, B, D, A, S, ST] = await Promise.all(['career', 'election', 'pressure', 'desk', 'assembly', 'situation', 'standing'].map(imp));
const raw = readFileSync(file, 'utf8');
const load = () => { const c = C.migrateCareer(JSON.parse(raw)); c.coach.presidentSince = 1; c.coach.clubSince = 1; c.assembly.held = 0; c.election = { next: c.season }; D.desk(c).spent = 0; return c; };
const c = load(); c.election.broken = [{ season: 3, camp: 'eltern', text: E.PLEDGES.eltern.label }]; c.election.lost = [{ season: 3, name: 'Jens Brückner', apps: 88 }];
c.assembly.gone = [{ name: 'Ute Brandl', age: 50, wants: 'geld', manner: 'direkt', why: 'ruecktritt', season: 3 }]; ST.standing(c).sacked = [3, 3]; c.sponsorBans = [{ id: 'krume', until: 6 }]; B.board(c).trust = 20;
for (const g of E.grievances(c)) { const w = g.who(); console.log(`${g.why}: ${w.name}, ${w.role} | ${g.says} | ${g.text}`); }
E.startWeek(c); console.log(c.week.chat.at(-1).text, '|', c.pendingNews.at(-1)); console.log(S.situation(c)[0].text);
for (const o of E.campaign(c)) console.log(o.label, '–', o.note);
for (const id of ['talk', 'ally', 'pledge:fans']) for (const m of ['direkt', 'diplomatisch']) { const k = load(); k.election = structuredClone(c.election); k.election.rival.manner = m; console.log(id, E.campaignStep(k, id)); }
for (const m of ['direkt', 'beleidigt', 'still', 'diplomatisch']) for (const hand of [true, false]) { const k = load(); k.election.after = { rival: { ...c.election.rival, manner: m }, until: 9 }; console.log(m, hand, E.settleRival(k, hand)); }
B.board(c).trust = 3; console.log(E.holdElection(c).lines, c.week.chat[1].text, c.chronicle?.at(-1)?.text ?? '');
const h = load(); console.log(E.holdElection(h).lines);
