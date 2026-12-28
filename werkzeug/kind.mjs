// kind.mjs <dir> <ziel> <grösse> <sprache>: Ereignisse mit eigenem Kind und das Vereinsschild in der Oberfläche (Handy): alle zeigen, beantworten, Breite und Fehler prüfen.
const [dir, out, size = 'tiny', lang = 'de'] = process.argv.slice(2);
const { launch, page, founding, click } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch();
const p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:lang': lang } });
await p.click('.career button'); await p.waitForTimeout(400);
await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test');
await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1200);
await founding(p);
const ids = (process.argv[6] ?? 'priv_kind_bank,priv_kind_spiel,priv_kind_schluss,rivalen_schild').split(',');
let bad = 0;
for (const id of ids) {
  const info = await p.evaluate(async (id) => {
    const P = await import('/src/career/privat.js'), V = await import('/src/career/investor.js'), R = await import('/src/career/rivals.js'), C = await import('/src/career/career.js'); const c = __sl.career;
    if (id === 'priv_patchwork') Object.assign(c.coach, { relation: 'beziehung', partnerSex: 'w', partnerName: 'Lena', relSeason: 1 });
    const def = { ...P.PRIVAT_EVENTS, ...V.RIVAL_EVENTS }[id];
    c.round = 5; c.coach.children = [{ name: 'Maximilian', age: 12, sex: 'm', ...(id === 'priv_kind_schluss' ? { joy: 0.3 } : {}) }];
    if (id === 'priv_wochenende') c.coach.children[0].weekend = true;
    const A = await import('/src/career/academy.js');     const f = C.humanFixture(c); const opp = f.home === C.humanClub(c).id ? f.away : f.home; if (id === 'rivalen_schild') R.addRivalry(c, opp, 8, 'Test.');
    let ctx; for (let i = 0; i < 40 && !ctx; i++) { if (i) id === 'priv_patchwork' ? c.seed++ : (c.round = i % 12); ctx = def.needs(c, { next: () => 0.5, chance: () => true, pick: (l) => l[0], int: (a) => a }); }
    if (!ctx) return 'ohne Anlass ' + JSON.stringify(A.ownKids?.(c));
    c.week.event = { id, ctx, members: [], text: def.text(c, ctx), options: def.options.map((o) => (typeof o.label === 'function' ? o.label(c, ctx) : o.label)), choice: null, result: null, story: 'Vereinsleben' };
    return c.week.event.text;
  }, id);
  console.log(info);
  await click(p, '[data-action="area"][data-value="home"]'); await p.waitForTimeout(150);
  await click(p, '[data-action="area"][data-value="phone"]'); await p.waitForTimeout(300);
  if (!(await p.locator('#club .event-card').count())) { await p.locator('#club .phone button, #club [data-action^="phone"]').first().click(); await p.waitForTimeout(300); }
  const btn = p.locator('#club [data-action="event"], #club [data-action="eventChoice"], #club [data-action="choose"]');
  const over = () => p.evaluate(() => ({ h: document.documentElement.scrollWidth - innerWidth, cut: [...document.querySelectorAll('#club button, #club p')].filter((e) => e.offsetParent && (e.getBoundingClientRect().right > innerWidth + 1 || (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible'))).map((e) => e.innerText.slice(0, 40)) }));
  const n = await btn.count(); if (n) await btn.first().scrollIntoViewIfNeeded();
  await p.waitForTimeout(150); await p.screenshot({ path: `${out}/kind-${size}-${lang}-${id}.png` });
  const o1 = await over(); if (n) await btn.first().click(); await p.waitForTimeout(350);
  await p.screenshot({ path: `${out}/kind-${size}-${lang}-${id}-antwort.png` });
  const o2 = await over(); const res = await p.evaluate(() => __sl.career.week.event?.result);
  if (o1.h > 0 || o2.h > 0 || o1.cut.length || o2.cut.length || !res) bad++;
  console.log(size, lang, id, 'Knöpfe', n, 'Überbreite', o1.h, o2.h, JSON.stringify([...o1.cut, ...o2.cut].slice(0, 3)), 'Antwort', !!res);
}
await click(p, '[data-action="area"][data-value="club"]').catch(() => {}); await p.waitForTimeout(300);
for (const t of await p.locator('#club [data-action="sub"], #club [data-action="tab"], #club [role="tab"]').all()) { if (await p.locator('#club .me-card').count()) break; await t.click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(200); }
const me = p.locator('#club .me-card'); if (await me.count()) { await me.first().scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/kind-${size}-${lang}-familie.png` }); console.log((await me.first().innerText()).replace(/\s+/g, ' ').slice(0, 260)); } else console.log('keine Familienkarte');
console.log(size, lang, 'auffällig', bad, 'Fehler', p.errors.length, p.errors.slice(0, 2));
if (!(await p.locator('#club').count())) console.log('kein #club');
await b.close();
