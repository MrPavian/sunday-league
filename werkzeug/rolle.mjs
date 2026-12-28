import { launch, page, click, founding, declineTutorial, SIZES } from './r78/scripts/e2e/lib.mjs';
const [, , size, lang = 'de'] = process.argv; const O = new URL('./b78/', import.meta.url).pathname;
const b = await launch(); const p = await page(b, size, { query: `?notitle&debug&lang=${lang}` });
const n = `${size}-${lang}`, shot = (x) => p.screenshot({ path: `${O}${n}-${x}.png` });
const scroll = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('.club-panel')].some((e) => e.scrollWidth > e.clientWidth + 1));
await p.click('.career button'); await p.waitForTimeout(600);
await p.click('#creator [data-value="president"]'); await p.waitForTimeout(300); await shot('1-wahl');
const r = { karten: (await p.$$('#creator [data-action="startMode"]')).length, typ: !!(await p.$('#creator button.style[data-action="style"]')), quer: await scroll() };
await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test'); await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1200);
await click(p, '[data-action="foundClub"]'); await p.waitForTimeout(900); await shot('2-bewerber');
r.bewerber = (await p.$$('.hire [data-action="talk"]')).length; r.titel = await p.evaluate(() => document.querySelector('.hire h2')?.textContent); r.text = await p.evaluate(() => document.querySelector('.hire .lead')?.textContent); r.quer2 = await scroll();
if (process.argv[4] === 'ab') { await click(p, '.hire [data-action="cancel"]'); await p.waitForTimeout(700); await declineTutorial(p); await p.waitForTimeout(300); await shot('3-vakant'); r.hinweis = await p.evaluate(() => [...document.querySelectorAll('[data-action="hireCoach"]')].map((e) => e.parentElement.textContent.slice(0, 90))); await click(p, '[data-action="hireCoach"]'); await p.waitForTimeout(500); r.titelSpaeter = await p.evaluate(() => document.querySelector('.hire h2')?.textContent); }
await click(p, '.hire [data-action="talk"]'); await p.waitForTimeout(200); await click(p, '.hire [data-action="sign"]'); await p.waitForTimeout(900); await shot('4-heute');
r.tut = await p.evaluate(() => document.querySelector('.tutorial:not([hidden]) .tut-bubble')?.textContent.slice(0, 160)); await declineTutorial(p); await p.waitForTimeout(400); await shot('5-heute');
r.knoepfe = await p.evaluate(() => [...document.querySelectorAll('.hub-match button')].map((e) => e.textContent.trim()));
r.stand = await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('sunday-league:career')); return { office: c.coach.office, hired: c.hired?.name, eras: c.legacy?.eras?.length ?? 0, news: c.pendingNews }; });
r.fehler = p.errors; console.log(JSON.stringify(r, null, 1)); await b.close();
