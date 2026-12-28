// danach.mjs <dir> <ziel> <grösse> <sprache>: Entscheidungen aus afterwards.js in der Oberfläche (Handy): alle zeigen, beantworten, Breite und Fehler prüfen. Server mit LIFEPATHS.on = true.
const [dir, out, size = 'tiny', lang = 'de'] = process.argv.slice(2);
const { launch, page, founding, click } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch();
const p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:lang': lang } });
await p.click('.career button'); await p.waitForTimeout(400);
await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test');
await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1200);
await founding(p);
const ids = ['gerettet_dank', 'nachlass_geld', 'nachlass_stueck', 'offenes_ohr'];
let bad = 0; const long = [];
for (const id of ids) {
  await p.evaluate(async (id) => {
    const H = await import('/src/career/afterwards.js'); (await import('/src/career/farewell.js')).LIFEPATHS.on = true; const C = await import('/src/career/career.js'); const c = __sl.career;
    const s = C.humanClub(c).squad.filter((i) => i !== c.coach?.idx)[0]; c.health = { drawn: c.season };
    c.staff.platzwart = { idx: null, name: 'Karl-Heinz Westermann', since: 1 };
    c.alumni = [{ idx: 9999, name: 'Karl-Heinz Westermann', age: 34, apps: 40, goals: 3, season: 1, role: 'Ehrenmitglied' }];
    const ctx = { s, name: 'Karl-Heinz Westermann', role: 'platzwart', age: 61, sum: 540, elder: id === 'nachlass_stueck' ? 'platzwart' : null, names: ['Maximilian', 'Sebastian', 'Alexander', 'Christopher'] };
    if (id === 'tief_besuch') c.health.low = { idx: s, left: 4, season: c.season };
    c.farewell = { dead: [{ idx: null, name: ctx.name, age: 84, season: 1, club: C.humanClub(c).id, what: 'früherer Platzwart' }] }; const def = H.AFTER_EVENTS[id];
    c.week.event = { id, ctx, members: [], text: def.text(c, ctx), options: def.options.map((o) => (typeof o.label === 'function' ? o.label(c, ctx) : o.label)), choice: null, result: null, story: 'Vereinsleben' };
  }, id);
  await click(p, '[data-action="area"][data-value="home"]'); await p.waitForTimeout(150);
  await click(p, '[data-action="area"][data-value="phone"]'); await p.waitForTimeout(300);
  if (!(await p.locator('#club .event-card').count())) { await p.locator('#club .phone button, #club [data-action^="phone"]').first().click(); await p.waitForTimeout(300); }
  const btn = p.locator('#club [data-action="event"], #club [data-action="eventChoice"], #club [data-action="choose"]');
  const over = () => p.evaluate(() => ({ h: document.documentElement.scrollWidth - innerWidth, cut: [...document.querySelectorAll('#club button, #club p')].filter((e) => e.offsetParent && (e.getBoundingClientRect().right > innerWidth + 1 || (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible'))).map((e) => e.innerText.slice(0, 40)) }));
  const n = await btn.count(); if (n) await btn.first().scrollIntoViewIfNeeded();
  await p.waitForTimeout(150); await p.screenshot({ path: `${out}/danach-${size}-${lang}-${id}.png` });
  const o1 = await over(); if (n) await btn.first().click(); await p.waitForTimeout(350);
  await p.screenshot({ path: `${out}/danach-${size}-${lang}-${id}-antwort.png` });
  const o2 = await over(); const res = await p.evaluate(() => __sl.career.week.event?.result);
  if (o1.h > 0 || o2.h > 0 || o1.cut.length || o2.cut.length || !res) bad++;
  console.log(size, lang, id, 'Knöpfe', n, 'Überbreite', o1.h, o2.h, JSON.stringify([...o1.cut, ...o2.cut].slice(0, 3)), 'Antwort', !!res);
}
await click(p, '[data-action="area"][data-value="club"]').catch(() => {}); await p.waitForTimeout(200);
for (const tab of ['museum']) { const t = p.locator(`#club [data-value="${tab}"]`); if (await t.count()) { await t.first().click(); await p.waitForTimeout(300); const m = p.locator('[data-testid="in-memory"]'); console.log('Museum', await m.count(), (await m.count()) ? (await m.innerText()).replace(/\s+/g, ' ') : ''); if (await m.count()) { await m.scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/danach-${size}-${lang}-museum.png` }); } } else console.log('kein Reiter', tab); }
console.log(size, lang, 'auffällig', bad, 'Fehler', p.errors.length, p.errors.slice(0, 2));
if (!(await p.locator('#club').count())) console.log('kein #club');
await b.close();
