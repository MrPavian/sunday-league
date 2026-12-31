// Taktiktafel mit eingeschalteten Teilen von ROADMAP 75, im Verein und im Spiel. E2E_BASE=<Server> node tafel75.mjs <Repo-Kopie mit Schaltern an> <Ausgabeordner>
const [repo, dir] = process.argv.slice(2), lib = await import(repo + '/scripts/e2e/lib.mjs'), b = await lib.launch(), store = { 'sunday-league:coachlevel': 'profi' };
const wide = (p) => p.evaluate(() => [...document.querySelectorAll('button, .hint')].filter((e) => e.offsetParent && (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1)).map((e) => e.textContent.trim().slice(0, 40)));
const NAMES = ['Über die Bande', 'Draufhalten', 'Mann gegen Mann', 'Torwart spielt mit', 'Flügelspiel', 'Nach außen lenken'];
const seen = (p) => p.evaluate((ns) => { const s = [...document.querySelectorAll('button')].filter((x) => x.offsetParent); return ns.map((n) => { const e = s.find((x) => x.textContent.trim().replace(/[▲▼ ]+$/, '') === n); return `${n}: ${e ? (e.disabled ? 'gesperrt' : 'da') : '–'}`; }).join(', '); }, NAMES);
const club = async (size) => {
  const p = await lib.page(b, size, { store }), err = []; p.on('pageerror', (e) => err.push(e.message)); await lib.newCareer(p);
  await lib.click(p, '[data-action="area"][data-value="team"]'); await p.evaluate(() => document.querySelector('[data-action="tab"][data-value="tactic"]')?.click() ?? document.querySelector('[data-action="tab"][data-value="lineup"]')?.click()); await p.waitForTimeout(600);
  console.log('Verein', size, await seen(p), '| zu breit:', JSON.stringify(await wide(p)), err.join() || 'keine Fehler');
  await p.evaluate(() => document.querySelector('[data-action="tacticStyle"]')?.scrollIntoView({ block: 'start' })); await p.waitForTimeout(200); await p.screenshot({ path: `${dir}/verein_${size}.png` });
  await p.evaluate(() => document.querySelector('.plan-row')?.scrollIntoView({ block: 'start' })); await p.waitForTimeout(200); await p.screenshot({ path: `${dir}/plan_${size}.png` });
};
const match = async (venue, size) => {
  const p = await lib.page(b, size, { store, query: `?venue=${venue}&notitle&debug&trainer&seed=4&quality=ANDROID_LOW` }), err = []; p.on('pageerror', (e) => err.push(e.message)); await p.waitForTimeout(3000);
  await p.click('[data-tap="plan"]', { timeout: 8000 }).catch((e) => console.log(venue, 'Knopf fehlt', e.message.slice(0, 80))); await p.waitForTimeout(900);
  console.log('Spiel', venue, size, await seen(p), '| zu breit:', JSON.stringify(await wide(p)), err.join() || 'keine Fehler'); await p.screenshot({ path: `${dir}/spiel_${venue}_${size}.png` });
};
await Promise.all([club('port'), club('land'), match('hinterhof', 'land'), match('halle', 'port'), match('rasenplatz', 'land')]);
await b.close();
