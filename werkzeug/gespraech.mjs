// gespraech.mjs <dir> <ziel> <grösse> <sprache>: Sponsorengespräch in der Kasse durchklicken und fotografieren (E2E_BASE = Dev-Server).
const [dir, out, size, lang] = process.argv.slice(2);
const { launch, page, founding, click, smallTargets } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(); const p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:lang': lang } });
// Schalter an: beim Ausliefern der Regeln umgeschrieben (sonst lädt Vite nach Änderungen eine zweite Fassung mit ?t=…)
await p.route(/career\/sponsor(talk|meet)\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('on: false', 'on: true') }); }); await p.reload(); await p.waitForTimeout(1500);
await p.click('.career button'); await p.waitForTimeout(400); await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test'); await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1200); await founding(p);
await p.evaluate(async () => { const c = __sl.career; c.history = [{ season: 0, pos: 2, table: Array(10).fill(0) }]; c.mood = 0.4; });
await click(p, '[data-action="area"][data-value="club"]').catch(() => {}); await p.waitForTimeout(200);
const t = p.locator('#club [data-action="tab"][data-value="cash"]'); if (await t.count()) await t.first().click(); await p.waitForTimeout(400);
const shot = async (n) => { const el = p.locator('[data-testid="sponsor-talk"], .rumors').first(); if (await el.count()) await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(150); await p.screenshot({ path: `${out}/${size}-${lang}-${n}.png`, fullPage: false }); };
await shot('0-liste');
const go = async (sel, k = 0) => { const el = p.locator(`#club ${sel}`).nth(k); if (!(await el.count())) return console.log('fehlt', sel); await el.click(); await p.waitForTimeout(120); };
await go('[data-action="talkOpen"]'); await shot('1-start');
await go('[data-action="talkArg"]', 0); await go('[data-action="talkArg"]', 0); await shot('2-argumente');
for (let i = 0; i < 4; i++) await go('[data-action="deal"][data-value="weekly:1"]'); await go('.deal-favour'); await shot('3-vorschlag');
await go('[data-testid="talk-propose"]'); await shot('4-antwort');
console.log(size, lang, 'Überbreite', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'kleine Ziele', JSON.stringify(await smallTargets(p, '[data-testid="sponsor-talk"] button')).slice(0, 300));
console.log((await p.locator('[data-testid="sponsor-talk"]').innerText().catch(() => 'kein Gespräch')).replace(/\n+/g, ' | ').slice(0, 1400));
await go('[data-testid="talk-sign"]'); await shot('5-vertrag');
await p.evaluate(() => document.querySelector('[data-testid="sponsor-meet"]')?.scrollIntoView({ block: 'center' })); await p.waitForTimeout(150); await p.screenshot({ path: `${out}/${size}-${lang}-6-termine.png` });
for (let k = 0; k < 3; k++) { await go('[data-action="meetHunt"]', k); console.log(await p.evaluate(() => `${__sl.career.sponsorNote} | Angebote ${__sl.career.offers.length}`)); }
await shot('7-gesucht'); await go('[data-action="meetVisit"]');
// Mitten in der Saison: ein selbst gefundenes Angebot unterschreiben
await p.evaluate(() => { const c = __sl.career; c.round = 3; c.offers.forEach((o) => { o.hunted = true; o.until = 4; }); }); await click(p, '#club [data-action="tab"][data-value="kit"]').catch(() => {}); await p.waitForTimeout(150); await click(p, '#club [data-action="tab"][data-value="cash"]'); await p.waitForTimeout(200); await shot('8-saison');
await go('[data-action="talkQuick"]'); await go('[data-action="meetInvite"]'); console.log('Saison', await p.evaluate(() => __sl.career.sponsorNote));
console.log('Sponsoren', await p.evaluate(() => JSON.stringify(__sl.career.sponsors.map((s) => [s.name, s.weekly, s.term, s.bonus, s.wish, s.exclusive, s.rel, s.talk]))), 'Fehler', p.errors.length, p.errors[0] ?? ''); await b.close();
