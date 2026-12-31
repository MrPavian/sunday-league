// Kunstrasen in der Karriere im Browser: Spielstand mit Ausbau (Liga 3), Vorschau und Anpfiff. E2E_BASE=<Server> node kunstkarriere.mjs <Repo-Kopie mit Schalter an> <Ausgabeordner>
const [repo, dir] = process.argv.slice(2), lib = await import(repo + '/scripts/e2e/lib.mjs');
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { createCareer, startWeek, humanClub } = await import(repo + '/src/career/career.js'), { moveTo } = await import(repo + '/src/career/clubchange.js'), { ensureLeagues } = await import(repo + '/src/career/pyramid.js'), { saveCareer } = await import(repo + '/src/career/career.js');
const c = createCareer({ seed: 5 }); moveTo(c, ensureLeagues(c)[3][3].id, 3); c.facilities = { ...c.facilities, built: { ...c.facilities?.built, kunstrasen: true } };
const me = humanClub(c).id, f = c.fixtures[c.round].find((x) => x.home === me || x.away === me); if (f.home !== me) [f.home, f.away] = [f.away, f.home]; c.week = null; startWeek(c);
const b = await lib.launch(), p = await lib.page(b, 'land', { query: '?notitle&debug&dauer=30&quality=ANDROID_LOW', store: { 'sunday-league:coachlevel': 'profi', 'sunday-league:career': JSON.stringify(c) } }), err = []; p.on('pageerror', (e) => err.push(e.message));
await p.waitForTimeout(2500);
const go = await p.evaluate(() => { const x = [...document.querySelectorAll('button')].filter((e) => e.offsetParent).map((e) => e.innerText.trim()); return x.slice(0, 12); }); console.log('Knöpfe:', go.join(' | '));
await p.evaluate(() => [...document.querySelectorAll('button')].find((e) => e.offsetParent && /Weiterspielen|Fortsetzen|Karriere fortsetzen|Weiter/.test(e.innerText))?.click()); await p.waitForTimeout(2000);
console.log('Vorschau:', await p.evaluate(() => document.querySelector('[data-testid="ground-line"]')?.innerText));
const act = await p.evaluate(() => { const e = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Anpfiff|Zum Spiel|Kick/.test(x.innerText)); e?.click(); return e?.innerText; }); console.log('Anpfiff:', act); await p.waitForTimeout(7000);
console.log('Boden im Spiel:', await p.evaluate(() => `${__sl?.match?.pitch?.surface?.id} / ${__sl?.match?.pitch?.surface?.name}`)); await p.screenshot({ path: `${dir}/kunstkarriere.png` }); console.log(err.join() || 'keine Seitenfehler'); await b.close();
