// heimstille.mjs <dir> <ziel> [grösse]: Karriere, erstes Heimspiel mit Schweigeminute (career/farewell.js → match.tribute → 3D). Server mit LIFEPATHS.on = true.
const [dir, out, size = 'land'] = process.argv.slice(2);
const { launch, page, founding, click } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(); const p = await page(b, size, { query: '?notitle&debug' });
await p.click('.career button'); await p.waitForTimeout(500); await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test');
await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1500); await founding(p);
console.log(await p.evaluate(async () => {
  const F = await import('/src/career/farewell.js'), C = await import('/src/career/career.js'); const c = __sl.career;
  for (let i = 0; i < 4 && C.humanFixture(c).home !== C.humanClub(c).id; i++) { C.simulateSync?.(c); C.finishRound?.(c); }
  F.farewellWeek(c); c.week.event = null; const x = F.people(c).find((y) => y.kind === 'elder'); F.farewell(c, x);
  const E = await import('/src/career/events.js'); return [x.name, E.resolveEvent(c, 2), JSON.stringify(c.farewell.tribute), C.humanFixture(c).home === C.humanClub(c).id];
}));
await click(p, '[data-action="onCoach"]');
await p.waitForFunction(() => __sl.view?.silence, null, { timeout: 30000 });
await p.waitForTimeout(2500);
console.log(await p.evaluate(() => ({ text: document.querySelector('#silence').textContent, zeit: __sl.match.time, laufschrift: __sl.match.stories?.map((s) => s.text) })));
await p.screenshot({ path: `${out}/karriere-${size}.png` });
await p.evaluate(() => { const { rig } = __sl; rig.follow = (a, c, dt) => { rig.setZoom(0.28, 99); rig.stepZoom(0.05); rig.place(-2, 1, 1); }; });
await p.waitForTimeout(900); await p.screenshot({ path: `${out}/karriere-${size}-nah.png` });
await p.waitForFunction(() => __sl.match.time > 1, null, { timeout: 40000 });
console.log('läuft weiter, Fehler', p.errors.length, p.errors.slice(0, 3), 'Tribut vor Abpfiff', await p.evaluate(() => JSON.stringify(__sl.career.farewell.tribute)));
await b.close();
