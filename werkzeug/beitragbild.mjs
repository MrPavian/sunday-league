// ausbaubild.mjs <Repo> <Ziel> <port|desk> <de|en> [Liga=3]: Ausbauten mit Zuschüssen, Platz und Vereinsleben fotografieren (ROADMAP 87, Schalter an).
const [repo, out, size, lang, level = '3'] = process.argv.slice(2);
const { launch, page, founding } = await import(`file://${repo}/scripts/e2e/lib.mjs`);
const b = await launch(); { const nc = b.newContext.bind(b); b.newContext = (o) => nc({ ...o, deviceScaleFactor: 2 }); }
const p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:lang': lang } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
await p.route(/career\/etat\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('ETAT = { on: false }', 'ETAT = { on: true }') }); });
await p.reload(); await p.waitForTimeout(1500);
await p.click('.career button'); await p.waitForTimeout(400); await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test');
await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1200); await founding(p).catch((e) => console.log('Gründung', e.message.slice(0, 120))); await p.waitForTimeout(500);
await p.evaluate(() => document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click());
await p.evaluate((lv) => { const c = globalThis.__sl.career; c.level = +lv; c.cash = 7300; c.clubs.find((x) => x.human).venue = 'rasenplatz'; c.platz = { cond: 1, chalk: 1, week: 0, done: {}, last: {}, helpers: 0, avg: { sum: 0, n: 0 }, sperren: 0, lastSperre: -9, vertrag: { typ: 'pacht', von: 1, bis: 5, mul: 1 }, angebot: null }; }, level);
if (size === 'port') await p.setViewportSize({ width: 360, height: 2400 });
const go = async (sel) => { const el = p.locator(`#club ${sel}`).first(); if (!(await el.count())) return console.log('fehlt', sel); await el.click(); await p.waitForTimeout(300); };
await go('[data-action="area"][data-value="home"]'); await go('[data-action="area"][data-value="club"]');
for (const tab of ['ground', 'verein', 'club', 'platz', 'facilities']) { const el = p.locator(`#club [data-action="tab"][data-value="${tab}"]`).first(); if (await el.count()) { await el.click(); await p.waitForTimeout(300); if (await p.locator('.facilities .facility').count()) break; } }
console.log('Reiter', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('#club [data-action="tab"]')].map((e) => e.dataset.value))));
await p.evaluate(() => document.querySelectorAll('.fac-group').forEach((d) => (d.open = true))); await p.waitForTimeout(200);
console.log('Überbreite', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'abgeschnitten', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.facility b, .facility small, .facility button')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.textContent.slice(0, 40)).slice(0, 5))));
for (const t of ['leben', 'cash']) { await go(`[data-action="tab"][data-value="${t}"]`); await p.screenshot({ path: `${out}/${size}-${lang}-${t}.png`, fullPage: size === 'desk' }); console.log(t, 'Überbreite', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), await p.evaluate(() => [...document.querySelectorAll('#club *')].filter((e) => !e.children.length && /Mitglied|member/.test(e.textContent)).map((e) => e.textContent.trim().slice(0, 160)).slice(0, 4).join(' | '))); }
console.log('Fehler', errs.length);
await b.close();
