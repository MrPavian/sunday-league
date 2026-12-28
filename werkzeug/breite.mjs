const [dir, size] = process.argv.slice(2); const I = (p) => import(`file://${dir}/${p}`);
const C = await I('src/career/career.js'); const { launch, page, click, declineTutorial } = await I('scripts/e2e/lib.mjs');
const c = C.createCareer({ seed: 5, coach: { first: 'Toni', last: 'Test', age: 45, style: 'spielmacher', relation: 'single', children: [], profession: 'Angestellter', mode: 'coachOnly' } });
c.cash = 90000; c.level = 3; delete c.founding; c.tutorial = { done: true }; if (!c.week) C.startWeek(c);
const b = await launch(); const p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:career': JSON.stringify(c) } });
await p.click('.career button'); await p.waitForTimeout(1200); await declineTutorial(p).catch(() => {});
await click(p, '[data-action="area"][data-value="team"]'); await p.waitForTimeout(200); await click(p, '[data-action="tab"][data-value="training"]'); await p.waitForTimeout(200); await click(p, '[data-action="youthTab"][data-value="club"]'); await p.waitForTimeout(300);
console.log(await p.evaluate(() => { const s = document.querySelector('.staff-pick'); const r = []; for (let e = s.querySelector('button:last-child'); e && e.id !== 'club'; e = e.parentElement) { const q = getComputedStyle(e), b = e.getBoundingClientRect(); r.push(`${e.tagName}.${e.className} ${q.display} ${Math.round(b.left)}–${Math.round(b.right)} ${q.whiteSpace} ${q.fontSize}`); } return r.join('\n'); }));
await b.close();
