// gastspiel.mjs <dir> <ziel> <sprache>: Sponsor als Gast, ganzes Heimspiel im Ticker, danach Meldung und Beziehung (E2E_BASE = Dev-Server, Schalter wie im Code).
const [dir, out, lang] = process.argv.slice(2);
const { launch, page, founding } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(), p = await page(b, 'port', { query: '?notitle&debug&dauer=16', store: { 'sunday-league:lang': lang } }), errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
await p.click('.career button'); await p.waitForTimeout(400); await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test');
await p.locator('#creator [data-action="startMode"][data-value="president"]').first().click({ force: true });
await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1000); await founding(p).catch(() => {}); await p.waitForTimeout(400);
for (const sel of ['talk', 'sign']) { const x = p.locator(`[data-action="${sel}"]:visible`).first(); if (await x.count()) { await x.click(); await p.waitForTimeout(400); } }
await p.evaluate(() => document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click());
const rel = () => p.evaluate(() => JSON.stringify(__sl.career.sponsors.map((s) => [s.id, s.rel])));
await p.evaluate(() => { const c = __sl.career, me = c.clubs.find((k) => k.human).id, f = c.fixtures[0].find((x) => x.home === me || x.away === me); if (f.away === me) [f.home, f.away] = [f.away, f.home]; if (!c.sponsors.length) c.sponsors.push({ id: 'sultan', name: 'Döner Sultan', rel: 45, slot: 'bande', perRound: 15, until: 30, rounds: 30 }); });
await p.locator('#club [data-action="area"][data-value="home"]').first().click(); await p.waitForTimeout(300);
const seat = p.locator('#club [data-action="deskSeat"][data-value="sponsor"]').first(); console.log(lang, 'Knopf', (await seat.innerText()).replace(/\n/g, ' | ')); await seat.scrollIntoViewIfNeeded(); await seat.click(); await p.waitForTimeout(300);
await p.screenshot({ path: `${out}/wahl_${lang}.png` }); console.log('vorher', await rel());
await p.locator('.hub-actions [data-action="onSimulate"]').first().click(); await p.waitForTimeout(500); await p.locator('#ticker [data-action="speed"]').click().catch(() => {});
const S = '#ticker [data-action="stand"]'; await p.waitForSelector(S, { timeout: 40000 }).catch(() => console.log('keine Pause')); await p.locator(S).first().click().catch(() => {});
await p.waitForSelector('#ticker [data-action="done"]', { timeout: 40000 }).catch(() => console.log('kein Ende')); await p.locator('#ticker [data-action="done"]').click().catch(() => {}); await p.waitForTimeout(1500);
console.log('nachher', await rel(), 'Stand', await p.evaluate(() => JSON.stringify(__sl.career.desk.stand)));
console.log('Meldung', await p.evaluate(() => { const t = JSON.stringify(__sl.career.news ?? __sl.career.log ?? []); const i = t.search(/Yilmaz|Sultan/); return i < 0 ? 'keine' : t.slice(Math.max(0, i - 120), i + 200); }));
await p.screenshot({ path: `${out}/danach_${lang}.png` }); console.log('Fehler', errs.length, errs.join(' ; ')); await b.close();
