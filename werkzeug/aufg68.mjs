// Einzelaufgaben im Browser: E2E_BASE=<Server> node aufg68.mjs <Repo-Kopie mit Schalter an> <Ausgabeordner>
const [repo, dir] = process.argv.slice(2);
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { createCareer, startWeek, humanClub } = await import(repo + '/src/career/career.js'), { moveTo } = await import(repo + '/src/career/clubchange.js'), { ensureLeagues } = await import(repo + '/src/career/pyramid.js');
const c = createCareer({ seed: 5 }); moveTo(c, ensureLeagues(c)[3][3].id, 3); if (!c.week) startWeek(c);
const save = JSON.stringify(c), lib = await import(repo + '/scripts/e2e/lib.mjs'), b = await lib.launch();
const run = async (size) => {
  const p = await lib.page(b, size, { query: '?notitle&debug&trainer&quality=ANDROID_LOW', store: { 'sunday-league:coachlevel': 'profi', 'sunday-league:career': save } }), err = [], say = (...a) => console.log(size, ...a);
  p.on('pageerror', (e) => err.push(e.message));
  await p.waitForTimeout(1500); await p.screenshot({ path: `${dir}/start_${size}.png` }); say("Start:", await p.evaluate(() => [...document.querySelectorAll("button")].filter((x) => x.offsetParent).map((x) => x.textContent.trim().slice(0, 24)).slice(0, 14).join(" | ")));
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /^Karriere fortsetzen/.test(x.textContent.trim()))?.click()); await p.waitForTimeout(1500);
  for (let i = 0; i < 6; i++) await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Weiter|OK|Alles klar|Verstanden|Schließen)$/.test(x.textContent.trim()))?.click());
  await p.evaluate(() => document.querySelector('[data-action="area"][data-value="team"]')?.click()); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('[data-action="tab"][data-value="tactic"]')?.click() ?? document.querySelector('[data-action="tab"][data-value="lineup"]')?.click()); await p.waitForTimeout(400);
  const rows = () => p.evaluate(() => [...document.querySelectorAll('.plan-row')].filter((e) => /Einzelaufgabe|Ecken|Schützen/.test(e.querySelector('small')?.textContent)).map((e) => e.querySelector('small').textContent + ': ' + [...e.querySelectorAll('button')].map((x) => (x.classList.contains('active') ? '*' : '') + x.textContent).join(' | ') + [...e.querySelectorAll('select')].map((x) => `${x.dataset.taker}=${x.selectedOptions[0].textContent}`).join(' | ')));
  say('Zeilen:', await rows());
  await p.evaluate(() => document.querySelector('[data-action="planOrder"][data-group="watch"]')?.click()); await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('[data-action="planOrder"][data-group="corner"][data-value="near"]')?.click()); await p.waitForTimeout(200);
  for (const [k, i] of [['penalty', 3], ['freekick', 4], ['corner', 5]]) { await p.selectOption(`select[data-taker="${k}"]`, { index: i }); await p.waitForTimeout(150); }
  say('gesetzt:', await rows());
  await p.evaluate(() => document.querySelector('.takers')?.scrollIntoView({ block: 'center' })); await p.waitForTimeout(250); await p.screenshot({ path: `${dir}/aufg_${size}.png` });
  say('gespeichert:', await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('sunday-league:career')); const k = (s.career ?? s).clubs?.find?.((x) => x.human); return JSON.stringify(k?.tactic ?? 'kein Verein gefunden'); }));
  say('zu breit:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), err.length ? 'FEHLER ' + err.join(' | ') : 'keine Seitenfehler'); await p.close();
};
await Promise.all([run('port'), run('land')]); await b.close();
