// Eingespielte Spielidee im Browser: E2E_BASE=<Server> node idee66.mjs <Repo-Kopie mit Schalter an> <Ausgabeordner>
const [repo, dir] = process.argv.slice(2), lib = await import(repo + '/scripts/e2e/lib.mjs'), b = await lib.launch();
const run = async (size) => {
  const p = await lib.page(b, size, { query: '?notitle&debug&quality=ANDROID_LOW', store: { 'sunday-league:coachlevel': 'profi' } }), err = [];
  p.on('pageerror', (e) => err.push(e.message));
  await lib.newCareer(p); await lib.click(p, '[data-action="area"][data-value="team"]');
  const tab = (v) => p.evaluate((x) => document.querySelector(`[data-action="tab"][data-value="${x}"]`)?.click(), v);
  const idea = () => p.evaluate(() => [...document.querySelectorAll('p, .hint, small')].filter((e) => e.offsetParent && /ingespielt/.test(e.textContent)).map((e) => e.textContent.replace(/\s+/g, ' ').trim()).slice(0, 2));
  await p.evaluate(() => document.querySelector('[data-action="tab"][data-value="tactic"]')?.click() ?? document.querySelector('[data-action="tab"][data-value="lineup"]')?.click()); await p.waitForTimeout(300); console.log(size, 'eingestellt:', await idea());
  await p.evaluate(() => document.querySelector('[data-action="tacticStyle"][data-value="konter"]')?.click()); await p.waitForTimeout(300); console.log(size, 'nach Wechsel auf Konter:', await idea());
  await p.evaluate(() => document.querySelector('[data-action="tacticStyle"]')?.scrollIntoView({ block: 'start' })); await p.waitForTimeout(200); await p.screenshot({ path: `${dir}/idee_${size}.png` });
  await tab('training'); await p.waitForTimeout(300);
  console.log(size, 'Training:', await p.evaluate(() => { const e = [...document.querySelectorAll('button')].find((x) => /Spielidee/.test(x.textContent)); e?.scrollIntoView({ block: 'center' }); e?.click(); return e?.textContent.replace(/\s+/g, ' ').trim() ?? 'Schwerpunkt fehlt'; }));
  await p.waitForTimeout(300); await p.screenshot({ path: `${dir}/training_${size}.png` });
  console.log(size, 'zu breit:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), err.length ? 'FEHLER ' + err.join(' | ') : 'keine Seitenfehler'); await p.close();
};
await Promise.all([run('port'), run('land')]); await b.close();
