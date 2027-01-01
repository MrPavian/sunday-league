// sponsorgast.mjs <dir> <ziel> <grösse> <sprache>: Sponsor als Gast auf der Tribüne (E2E_BASE = Dev-Server): wählen, Bild, danach ein Heimspiel rechnen und die Meldung zeigen.
const [dir, out, size, lang] = process.argv.slice(2);
const { launch, page, founding, smallTargets } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(), p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:lang': lang } }), errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
await p.route(/career\/desk\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('sponsor: false', 'sponsor: true') }); });
await p.reload(); await p.waitForTimeout(1500);
await p.click('.career button'); await p.waitForTimeout(400); await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test');
await p.locator('#creator [data-action="startMode"][data-value="president"]').first().click({ force: true });
await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1000); await founding(p).catch(() => {}); await p.waitForTimeout(400);
for (const sel of ['talk', 'sign']) { const x = p.locator(`[data-action="${sel}"]:visible`).first(); if (await x.count()) { await x.click(); await p.waitForTimeout(400); } }
await p.evaluate(() => document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click());
await p.evaluate(() => { const c = __sl.career; const me = c.clubs.find((k) => k.human).id; const f = c.fixtures[0].find((x) => x.home === me || x.away === me); if (f.away === me) [f.home, f.away] = [f.away, f.home]; if (!c.sponsors.length) c.sponsors.push({ id: 'baecker', name: 'Bäckerei Krume', rel: 45, slot: 'bande', rounds: 20, perRound: 20, ends: 9 }); });
await p.locator('#club [data-action="area"][data-value="home"]').first().click(); await p.waitForTimeout(300);
const seat = p.locator('#club [data-action="deskSeat"][data-value="sponsor"]').first(); console.log(lang, size, 'Knopf', await seat.count(), (await seat.innerText().catch(() => '')).replace(/\n/g, ' | '));
await seat.scrollIntoViewIfNeeded(); await seat.click(); await p.waitForTimeout(300);
console.log('gewählt', await p.evaluate(() => JSON.stringify(__sl.career.desk.stand)), 'zu klein', smallTargets ? JSON.stringify(await smallTargets(p).catch(() => '')).slice(0, 200) : '');
await p.locator('#club [data-action="deskSeat"][data-value="sponsor"]').first().scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/gast_${size}_${lang}.png` });
console.log('Fehler', errs.length, errs.join(' ; ')); await b.close();
