// souls.mjs <dir> <ziel> [grössen] [sprache]: Abschied in der Oberfläche: Entscheidung der Woche, Vereinsleben (Menschen am Platz), Museum (In Erinnerung). Prüft Breite und Knopfhöhe. Server mit LIFEPATHS.on = true.
const [dir, out, sizes = 'tiny,desk', lang = 'de'] = process.argv.slice(2);
const { launch, page, founding, click, hScroll, smallTargets } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch();
await Promise.all(sizes.split(',').map(async (size) => {
  const p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:lang': lang } });
  await p.click('.career button'); await p.waitForTimeout(500);
  await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test');
  await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1500);
  await founding(p);
  const info = await p.evaluate(async () => {
    const F = await import('/src/career/farewell.js'); const c = __sl.career;
    F.farewellWeek(c); c.week.event = null;
    const who = F.people(c).find((x) => x.kind === 'elder' && x.female) ?? F.people(c).find((x) => x.kind === 'elder');
    const e = F.farewell(c, who);
    return { text: e.text, options: e.options, chat: c.week.chat[1].text, elders: F.elders(c).map((x) => `${x.name} ${x.age} ${x.kind}`) };
  });
  console.log(size, JSON.stringify(info));
  const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `${out}/souls-${size}-${lang}-${n}.png`, fullPage: false }); const w = await p.evaluate(() => [...document.querySelectorAll('#club *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 4).map((e) => e.className || e.tagName)); console.log(size, n, 'scrollt', await hScroll(p), 'zu breit', w, 'kleine Knöpfe', (await smallTargets(p, '#club button')).slice(0, 4)); };
  await click(p, '[data-action="area"][data-value="team"]'); await p.waitForTimeout(300);
  await click(p, '[data-action="area"][data-value="home"]');
  console.log(size, 'tabs', await p.evaluate(() => [...document.querySelectorAll('#club [data-action]')].map((e) => `${e.dataset.action}:${e.dataset.value ?? ''}`).slice(0, 30).join(' ')));
  await shot('heute');
  await click(p, '[data-action="area"][data-value="club"]'); await p.waitForTimeout(400);
  console.log(size, 'club-tabs', await p.evaluate(() => [...document.querySelectorAll('#club [data-action="tab"]')].map((e) => e.dataset.value).join(' ')));
  for (const [tab, sel] of [['leben', '[data-testid="souls"]'], ['museum', '[data-testid="in-memory"]']]) {
    await click(p, '#club [data-action="tab"][data-value="leben"]'); // das Museum steht im selben Reiter await p.waitForTimeout(400);
    const el = await p.$(sel); console.log(size, tab, sel, !!el, el ? await el.innerText() : '');
    if (el) await el.scrollIntoViewIfNeeded();
    await shot(tab);
  }
  console.log(size, 'Museumskarten über den Rahmen:', await p.evaluate(() => { const m = document.querySelector('.museum'); const r = m.parentElement.getBoundingClientRect().right; return [...m.querySelectorAll('section')].filter((e) => e.getBoundingClientRect().right > r + 1).length; }));
  await click(p, '[data-action="area"][data-value="phone"]'); await p.waitForTimeout(400);
  const ev = p.locator('#club').getByText(/gestorben, mit|has died, aged/).last(); if (await ev.count()) await ev.scrollIntoViewIfNeeded(); await shot('handy');
  console.log(size, 'Fehler', p.errors.length, p.errors.slice(0, 2));
  await p.context().close();
}));
await b.close();
