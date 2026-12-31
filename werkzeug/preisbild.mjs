// termine86.mjs <dir> <ziel> <grösse> <sprache>: Termine des Präsidenten (ROADMAP 86) fotografieren (E2E_BASE = Dev-Server).
const [dir, out, size, lang] = process.argv.slice(2);
const { launch, page, click, smallTargets, newCareer } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(); { const nc = b.newContext.bind(b); b.newContext = (o) => nc({ ...o, deviceScaleFactor: 2 }); } const p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:lang': lang } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
await p.route(/career\/desk\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace(/(council|safety|plan|experts): false/g, '$1: true') }); });
await p.reload(); await p.waitForTimeout(1500);
await p.click('.career button'); await p.waitForTimeout(400); await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test');
await p.locator('#creator [data-action="startMode"][data-value="president"]').first().click();
await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1200);
const { founding } = await import(`file://${dir}/scripts/e2e/lib.mjs`); await founding(p).catch((e) => console.log('Gründung', e.message.slice(0, 120)));
await p.waitForTimeout(500);
for (const sel of ['interview', 'talk', 'hire', 'sign', 'confirm', 'done']) { const x = p.locator(`[data-action="${sel}"]:visible`).first(); if (await x.count()) { await x.click(); await p.waitForTimeout(300); } }
await p.evaluate(() => document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click()); await p.waitForTimeout(200);
if (size === 'port') await p.setViewportSize({ width: 360, height: 3000 });
const go = async (sel, k = 0) => { const el = p.locator(`#club ${sel}`).nth(k); if (!(await el.count())) return console.log('fehlt', sel, k); await el.click(); await p.waitForTimeout(250); };
const shot = async (n, sel) => { const el = p.locator(sel).first(); if (!(await el.count())) return console.log('fehlt', sel); await el.screenshot({ path: `${out}/${n}.png` }); };
const wide = async (n) => console.log(n, 'Überbreite', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'kleine Ziele', JSON.stringify(await smallTargets(p)).slice(0, 200));
await go('[data-action="area"][data-value="club"]'); await go('[data-action="tab"][data-value="me"]');
await go('[data-action="deskAgenda"][data-value="plan:jugend"]'); await go('[data-action="deskAgenda"][data-value="years:5"]');
await shot('1-versammlung', '[data-testid="assembly"]'); await go('[data-testid="assembly-vote"]');
await go('[data-action="deskExpert"][data-value="bau"]'); await go('[data-action="deskExpert"][data-value="recht"]');
// Woche mit allen Runden stellen, dann neu zeichnen
await p.evaluate(() => { const c = globalThis.__sl.career; const s = (c.councils ??= { trust: {}, every: {}, next: {}, open: {}, log: {}, due: [], search: null, guard: null }); c.cash = 1500; c.clubs.find((x) => x.human).venue = 'rasenplatz'; (c.platz ??= {}).cond = 0.7; c.desk.spent = 0; c.desk.items = ['maeher', 'trikots', 'parken'].map((id) => ({ id, ctx: {}, choice: null, text: null })); s.due = ['stab', 'scouts', 'stadt']; s.guard = { season: c.season, round: c.round, pick: null, text: null }; for (const e of Object.values(c.experts)) e.used -= 10;  });
await go('[data-action="area"][data-value="home"]'); await go('[data-action="area"][data-value="club"]'); await go('[data-action="tab"][data-value="me"]');
await p.evaluate(() => { const li = [...document.querySelectorAll(".matter li, .matter b, .matter span, .matter p")].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 || e.getBoundingClientRect().right > innerWidth - 8).map((e) => e.tagName + "." + e.className + " " + Math.round(e.getBoundingClientRect().right) + " " + e.textContent.slice(0, 60)); return li; }).then((l) => console.log("ragt heraus:", l.join(" | ") || "nichts"));
await go('[data-action="deskAdvice"]'); await go('[data-action="deskTeam"]');
await shot('2-schreibtisch', '[data-testid="desk"]'); await shot('3-runden', '[data-testid="councils"]'); await shot('4-plan', '[data-testid="plan"]'); await shot('5-team', '[data-testid="experts"]');
await wide('Du');
await go('[data-action="deskLend"]:not([disabled])'); await go('[data-action="deskCouncil"]:not([disabled])', 1); await go('[data-action="deskSearch"][data-value="pos:gk"]'); await go('[data-action="deskSearch"][data-value="go"]');
await shot('6-danach', '[data-testid="councils"]'); await shot('7-uebernommen', '[data-testid="desk"]');
await go('[data-action="area"][data-value="home"]'); await p.waitForTimeout(200);
console.log('Hinweis:', (await p.locator('#club').innerText()).match(/[^\n]*(Runden? wart|meetings? (is|are) waiting)[^\n]*/)?.[0]);
console.log('Zustand', await p.evaluate(() => JSON.stringify({ co: __sl.career.councils, plan: __sl.career.plan, ex: __sl.career.experts })).then((t) => t.slice(0, 700)));
console.log('Seitenfehler', errs.length, errs.join(' | ')); await b.close();
