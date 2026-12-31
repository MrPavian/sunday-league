// stab.mjs <dir> <ziel> <grösse> <sprache>: Vereinsheim mit Betreuerstab (Ehrenamt und Trainerteam) und das eigene Spiel mit besetzter Bank.
const [dir, out, size = 'port', lang = 'de'] = process.argv.slice(2); const I = (p) => import(`file://${dir}/${p}`);
const C = await I('src/career/career.js'), S = await I('src/career/staff.js'), T = await I('src/career/coachteam.js');
const { launch, page, click, hScroll, declineTutorial } = await I('scripts/e2e/lib.mjs');
const c = C.createCareer({ seed: 5, coach: { first: 'Toni', last: 'Test', age: 45, style: 'spielmacher', relation: 'single', children: [], profession: 'Angestellter', mode: 'coachOnly' } });
const deps = { playerOf: C.playerOf, squad: C.humanClub(c).squad }; c.cash = 90000; c.level = +(process.env.LIGA ?? 3); delete c.founding; c.tipsSeen = {}; c.tutorial = { done: true };
S.appointStaff(c, 'masseur', { idx: S.squadCandidates(c, 'masseur', deps)[0].idx }, deps); S.appointStaff(c, 'zeugwart', 'outside', deps); S.appointStaff(c, 'cotrainer', 'outside', deps);
if (c.level >= 9) { T.hireTeam(c, 'arzt', 1); T.hireTeam(c, 'physio', 0); }
if (!c.week) C.startWeek(c);
const b = await launch(); const p = await page(b, size, { query: `?notitle&debug`, store: { 'sunday-league:career': JSON.stringify(c), 'sunday-league:lang': lang } });
await p.click('.career button'); await p.waitForTimeout(1200); await declineTutorial(p).catch(() => {});
await click(p, '[data-action="area"][data-value="team"]'); await p.waitForTimeout(300); await click(p, '[data-action="tab"][data-value="training"]'); await p.waitForTimeout(300);
const kasten = async (sel, name) => { const l = p.locator(sel).first(); if (!(await l.count())) return console.log('fehlt', sel); await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/stab-${size}-${lang}-${name}.png` }); };
await kasten('[data-testid="coach-team"]', 'team');
await click(p, '[data-action="youthTab"][data-value="club"]'); await p.waitForTimeout(300); await kasten('li[data-role="masseur"]', 'ehrenamt'); await kasten('li[data-role="zeugwart"]', 'ehrenamt2');
console.log(size, lang, 'quer', await hScroll(p), 'Fehler', p.errors.length, p.errors.slice(0, 3));
await b.close();
