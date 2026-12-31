// symbole.mjs <dir> <ziel> <grösse> <sprache> [0|1]: Menüs mit Pixel-Symbolen (ds.js PIXEL) fotografieren, Überbreite und abgeschnittene Reiter melden.
const [dir, out, size, lang, on = '1'] = process.argv.slice(2);
const { launch, page, founding } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(); const p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:lang': lang } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
if (on === '1') await p.route(/ui\/ds\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('PIXEL = { on: false }', 'PIXEL = { on: true }') }); });
await p.reload(); await p.waitForTimeout(1200);
await p.click('.career button'); await p.waitForTimeout(300); await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test');
await p.click('#creator [data-action="done"]'); await p.waitForTimeout(900); await founding(p).catch((e) => console.log('Gründung', e.message.slice(0, 100)));
await p.evaluate(() => { document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click(); const c = __sl.career, me = c.clubs.find((x) => x.human); c.players[me.squad[2]].injuryWeeks = 2; c.players[me.squad[3]].fitness = 0.6; });
await p.waitForTimeout(200);
const wide = () => p.evaluate(() => ({ breit: document.documentElement.scrollWidth - innerWidth, rutscht: [...document.querySelectorAll('.club-main [role="tablist"]')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => `${x.scrollWidth} statt ${x.clientWidth}`), reiter: [...document.querySelectorAll('.club-main [role="tablist"] button')].filter((x) => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1).map((x) => x.textContent.trim()), symbole: document.querySelectorAll('.sign').length }));
for (const [area, tabs] of [['home', []], ['team', ['squad', 'transfers', 'lineup', 'training']], ['season', ['table', 'fixtures', 'cup']], ['club', ['cash', 'leben', 'kit', 'me']]]) {
  await p.locator(`#club [data-action="area"][data-value="${area}"]`).first().click(); await p.waitForTimeout(250);
  for (const t of tabs.length ? tabs : [area]) {
    if (tabs.length) { await p.locator(`#club [role="tablist"] [data-value="${t}"]`).first().click(); await p.waitForTimeout(250); }
    await p.screenshot({ path: `${out}/${size}-${lang}-${t}.png` }); console.log(t, JSON.stringify(await wide()));
  }
}
console.log('Fehler', JSON.stringify(errs)); await b.close();
