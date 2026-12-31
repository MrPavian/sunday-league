// Laufendes Spiel: Taktik-Blatt mit Einzelaufgabe und Ecken; feste Schützen aus der Karriere kommen im Spiel an.
const [repo, dir] = process.argv.slice(2);
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const K = await import(repo + '/src/career/career.js'), { moveTo } = await import(repo + '/src/career/clubchange.js'), { ensureLeagues } = await import(repo + '/src/career/pyramid.js');
const c = K.createCareer({ seed: 5 }); moveTo(c, ensureLeagues(c)[3][3].id, 3); if (!c.week) K.startWeek(c);
const { lineup } = K.currentLineup(c); K.setTaker(c, 'corner', lineup[3]); K.setTaker(c, 'penalty', lineup[5]); K.setClubPlan(c, 'watch', 'star');
const { match: m } = K.prepareMatch(c, K.humanFixture(c));
const t = m.squads?.findIndex?.((s) => s?.human) ?? -1, me = m.takers.findIndex(Boolean);
console.log('Mannschaft', me, 'Schützen', JSON.stringify(m.takers[me]), 'auf dem Platz', m.players.filter((p) => p.team === me && [lineup[3], lineup[5]].includes(p.poolIndex)).map((p) => p.name).join(', '), 'Befehle', JSON.stringify(m.orders?.[me]));
const lib = await import(repo + '/scripts/e2e/lib.mjs'), b = await lib.launch();
const run = async (size) => {
  const p = await lib.page(b, size, { query: '?venue=rasenplatz&notitle&debug&trainer&quality=ANDROID_LOW&dauer=120&seed=4', store: { 'sunday-league:coachlevel': 'profi' } }), err = [];
  p.on('pageerror', (e) => err.push(e.message)); p.setDefaultTimeout(60000);
  await p.waitForSelector('[data-tap="plan"]', { state: 'visible' }); await p.waitForTimeout(1500); await p.click('[data-tap="plan"]'); await p.waitForTimeout(800);
  const has = () => p.evaluate(() => [...document.querySelectorAll('.plan-group')].filter((e) => /Einzelaufgabe|Ecken/.test(e.querySelector('h4').textContent)).map((e) => e.querySelector('h4').textContent + ': ' + [...e.querySelectorAll('button')].map((x) => (x.getAttribute('aria-pressed') === 'true' ? '*' : '') + x.textContent).join(' | ')));
  console.log(size, await has());
  await p.evaluate(() => document.querySelector('[data-action="order"][data-group="corner"][data-value="far"]')?.click()); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('[data-action="order"][data-group="corner"]')?.scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
  console.log(size, await has(), err.length ? 'FEHLER ' + err.join(' | ') : 'keine Seitenfehler'); await p.screenshot({ path: `${dir}/spiel_${size}.png` }); await p.close();
};
await Promise.all([run('port'), run('land')]); await b.close();
