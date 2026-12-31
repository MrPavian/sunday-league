// Mehrere Spielideen im Browser: E2E_BASE=<Server> node ideen3.mjs <Repo mit Schalter an> <Ausgabeordner>
const [repo, dir] = process.argv.slice(2); globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { createCareer, startWeek } = await import(repo + '/src/career/career.js'), { moveTo } = await import(repo + '/src/career/clubchange.js'), { ensureLeagues } = await import(repo + '/src/career/pyramid.js');
const lib = await import(repo + '/scripts/e2e/lib.mjs'), b = await lib.launch(), c = createCareer({ seed: 5 }); moveTo(c, ensureLeagues(c)[6][3].id, 6); if (!c.week) startWeek(c);
await Promise.all([['port', ''], ['tiny', '&lang=en'], ['land', '']].map(async ([size, q]) => {
  const p = await lib.page(b, size, { query: '?notitle&debug&dauer=60&quality=ANDROID_LOW' + q, store: { 'sunday-league:coachlevel': 'profi', 'sunday-league:career': JSON.stringify(c) } }), err = []; p.on('pageerror', (e) => err.push(e.message)); await p.waitForTimeout(2500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find((e) => e.offsetParent && /fortsetzen|Continue/i.test(e.innerText))?.click()); await p.waitForTimeout(1200);
  const see = () => p.evaluate(() => { const d = document.querySelector('[data-testid="ideas"]'); d?.scrollIntoView({ block: 'center' }); return d ? [...d.querySelectorAll('button')].map((e) => e.innerText.replace(/\s+/g, ' ') + (e.classList.contains('active') ? ' *' : '') + (e.disabled ? ' (fest)' : '')).join(' | ') : 'fehlt'; });
  await lib.click(p, '[data-action="area"][data-value="team"]'); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('[data-action="tab"][data-value="training"]')?.click()); await p.waitForTimeout(400); if (!(await p.$('[data-testid="ideas"]'))) console.log(size, 'Knöpfe:', await p.evaluate(() => [...document.querySelectorAll('[data-action="tab"]')].map((e) => e.dataset.value).join())); console.log(size, 'vorher:', await see());
  for (const s of ['konter', 'gegenpressing']) { await p.evaluate((v) => document.querySelector(`[data-action="tplanIdea"][data-value="${v}"]`).click(), s); await p.waitForTimeout(300); }
  console.log(size, 'nachher:', await see()); await p.waitForTimeout(200); await p.screenshot({ path: `${dir}/ideen_${size}.png` });
  console.log(size, 'zu breit:', await p.evaluate(() => [...document.querySelectorAll('[data-testid="ideas"] *')].some((e) => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1)), err.join() || 'keine Seitenfehler');
  if (size === 'land') { await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Zum Spieltag|Spieltag|Übersicht|Start/.test(x.innerText))?.click()); await p.evaluate(() => document.querySelector('[data-action="area"]')?.click()); await p.waitForTimeout(500);
    await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Anpfiff/.test(x.innerText))?.click()); await p.waitForTimeout(9000); await p.click('[data-tap="plan"]').catch(() => console.log('kein Taktikknopf')); await p.waitForTimeout(1000);
    await p.evaluate(() => { const e = document.querySelector('.plan-panel [data-action="level"]'); if (e && /Alle|all/i.test(e.innerText)) e.click(); }); await p.waitForTimeout(500);
    console.log('im Spiel:', await p.evaluate(() => { const l = [...document.querySelectorAll('.plan-panel [data-action="style"]')]; l[0]?.scrollIntoView({ block: 'center' }); return l.map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | '); })); await p.screenshot({ path: `${dir}/ideen_spiel.png` }); console.log(err.join() || 'Spiel ohne Seitenfehler'); }
}));
await b.close();
