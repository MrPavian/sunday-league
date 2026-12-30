// pause.mjs <dir> <ziel> <grösse> <sprache> <3d|ticker>: Halbzeit des Präsidenten auf der Tribüne (E2E_BASE = Dev-Server).
const [dir, out, size, lang, art] = process.argv.slice(2);
const { launch, page, founding } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(); const p = await page(b, size, { query: '?notitle&debug&dauer=16', store: { 'sunday-league:lang': lang } });
await p.route(/career\/(desk|sponsortalk|sponsormeet)\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('on: false', 'on: true') }); });
await p.reload(); await p.waitForTimeout(1500);
await p.click('.career button'); await p.waitForTimeout(400); await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test');
await p.locator('#creator [data-action="startMode"][data-value="president"]').click({ force: true });
await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1000); await founding(p).catch(() => {}); await p.waitForTimeout(400);
for (const sel of ['talk', 'sign']) { const x = p.locator(`[data-action="${sel}"]:visible`).first(); if (await x.count()) { await x.click(); await p.waitForTimeout(400); } }
await p.evaluate(() => document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click());
// Heimspiel erzwingen: Ansetzung drehen, falls es auswärts geht.
await p.evaluate(() => { const c = __sl.career; const me = c.clubs.find((k) => k.human).id; const f = c.fixtures[0].find((x) => x.home === me || x.away === me); if (f.away === me) [f.home, f.away] = [f.away, f.home]; });
await p.locator('#club [data-action="area"][data-value="home"]').first().click(); await p.waitForTimeout(200);
const seat = p.locator('#club [data-action="deskSeat"]').first(); console.log('Gäste', await seat.count()); if (await seat.count()) await seat.click();
await p.waitForTimeout(150);
console.log('Knöpfe', await p.evaluate(() => [...document.querySelectorAll('.hub-actions button')].map((x) => `${x.dataset.action}:${x.textContent.trim()}`).join(' | ')));
await p.locator(art === '3d' ? '.hub-actions button' : '.hub-actions [data-action="onSimulate"]').first().click(); await p.waitForTimeout(500);
if (art !== '3d') await p.locator('#ticker [data-action="speed"]').click().catch(() => {});
const sel = art === '3d' ? '.half-panel [data-action="stand"]' : '#ticker [data-action="stand"]';
await p.waitForSelector(sel, { timeout: 60000 }).catch(() => console.log('keine Pause gesehen'));
await p.waitForTimeout(500); await p.screenshot({ path: `${out}/pause-${art}-${size}-${lang}-1.png` });
console.log('Wahl', await p.evaluate((s) => [...document.querySelectorAll(s)].map((x) => x.textContent.trim()).join(' | '), sel));
await p.locator(sel).first().click().catch((e) => console.log(e.message.slice(0, 100))); await p.waitForTimeout(400); await p.screenshot({ path: `${out}/pause-${art}-${size}-${lang}-2.png` });
console.log('Stand', await p.evaluate(() => JSON.stringify(__sl.career.desk.stand)));
if (art === '3d') { await p.locator('.half-panel [data-action="go"]').click(); await p.waitForTimeout(800); console.log('Pause offen?', await p.evaluate(() => !!document.querySelector('.half-panel')?.offsetParent)); }
else { const clock = () => p.evaluate(() => document.querySelector('#ticker .clock')?.textContent); console.log('Uhr', await clock()); await p.waitForTimeout(3000); console.log('Uhr nach 3 s', await clock()); await p.waitForFunction(() => document.querySelector('#ticker [data-action="done"]'), null, { timeout: 25000 }).catch(() => console.log('kein Ende')); console.log('Zeilen', await p.evaluate(() => [...document.querySelectorAll('#ticker .lines li')].map((x) => x.textContent.trim()).slice(0, 40).join(' | ').slice(0, 900))); }
console.log('Fehler', p.errors.length, p.errors[0] ?? ''); await b.close();
