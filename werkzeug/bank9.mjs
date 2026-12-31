// Neun Ersatzspieler in der Aufstellung: E2E_BASE=<Server> node bank9.mjs <Repo mit Schalter an> <Ausgabeordner>
const [repo, dir] = process.argv.slice(2); globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { createCareer, startWeek } = await import(repo + '/src/career/career.js'), { moveTo } = await import(repo + '/src/career/clubchange.js'), { ensureLeagues } = await import(repo + '/src/career/pyramid.js');
const lib = await import(repo + '/scripts/e2e/lib.mjs'), b = await lib.launch(), c = createCareer({ seed: 5 }); moveTo(c, ensureLeagues(c)[12][3].id, 12); if (!c.week) startWeek(c); if (process.env.ALLE) for (const i of c.clubs.find((k) => k.human).squad) (c.week.availability[i] = "yes"), (c.players[i].injuryWeeks = 0);
await Promise.all([['port', ''], ['tiny', '&lang=en'], ['land', '']].map(async ([size, q]) => {
  const p = await lib.page(b, size, { query: '?notitle&debug&quality=ANDROID_LOW' + q, store: { 'sunday-league:coachlevel': 'profi', 'sunday-league:career': JSON.stringify(c) } }), err = []; p.on('pageerror', (e) => err.push(e.message)); await p.waitForTimeout(2500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find((e) => e.offsetParent && /fortsetzen|Continue/i.test(e.innerText))?.click()); await p.waitForTimeout(1200);
  await lib.click(p, '[data-action="area"][data-value="team"]'); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('[data-action="tab"][data-value="lineup"]')?.click()); await p.waitForTimeout(500);
  console.log(size, await p.evaluate(() => { const l = [...document.querySelectorAll('.lp-benchrow .lp-bench')]; document.querySelector('.lp-benchcol')?.scrollIntoView({ block: 'end' }); const n = l.filter((e) => !e.classList.contains('unnamed')).length; return `Bank ${l.length}, dabei ${n}, zu breit: ${l.some((e) => e.getBoundingClientRect().right > innerWidth + 1)} | ${document.querySelector('.lp-benchcol .t-2')?.innerText}`; }), err.join() || 'keine Seitenfehler');
  await p.waitForTimeout(200); await p.screenshot({ path: `${dir}/bank_${size}.png` });
}));
await b.close();
