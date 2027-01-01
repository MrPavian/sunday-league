// taptest.mjs <Repo> <Server> <port|land>: Präsident, Abpfiff, Kreisblatt, „Weiter“ antippen – was liegt darüber, wie lang dauert ein Bild?
const [dir, base, size] = process.argv.slice(2); process.env.E2E_BASE = base;
const { launch, page, click } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(), p = await page(b, size, { query: '?notitle&debug&dauer=60' });
await p.click('.career button'); await p.waitForTimeout(500); await p.click('#creator [data-action="startMode"][data-value="president"]');
await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test'); await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1500);
await click(p, '[data-action="foundClub"]'); await p.waitForTimeout(800); await click(p, '.hire [data-action="talk"]'); await click(p, '.hire [data-action="sign"]'); await p.waitForTimeout(800);
if (await p.$('[data-tut="no"]')) await click(p, '[data-tut="no"]');
await click(p, '[data-action="onCoach"]'); await p.waitForTimeout(2500);
const ms = () => p.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(); const f = () => (++n < 12 ? requestAnimationFrame(f) : r(Math.round((performance.now() - t) / 12))); requestAnimationFrame(f); }));
console.log('Spiel ms/Bild', await ms());
await p.evaluate(() => { const { match: m, regie: r } = __sl; while (m.time < m.duration * 0.95 && m.phase !== 'ended') r.next().events.length = 0; });
await p.waitForFunction(() => document.body.classList.contains('talking') || !document.getElementById('end').hidden, null, { timeout: 60000 });
if (await p.evaluate(() => document.body.classList.contains('talking'))) console.log('Interview ms/Bild', await ms());
await p.waitForFunction(() => !document.getElementById('end').hidden, null, { timeout: 60000 });
console.log('Kreisblatt ms/Bild', await ms());
if (await p.$('#end [data-scenes]')) { await click(p, '#end [data-scenes]'); await p.waitForTimeout(1000); await click(p, '#replay button'); await p.waitForTimeout(500); }
console.log(JSON.stringify(await p.evaluate(() => { const e = document.querySelector('#shoutbar [data-tap="restart"]'), r = e.getBoundingClientRect(), o = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { body: document.body.className, oben: o?.outerHTML.slice(0, 120), r: [r.x, r.y, r.width, r.height].map(Math.round), replay: !document.getElementById('replay').hidden, end: !document.getElementById('end').hidden }; })));
console.log('danach ms/Bild', await ms());
const t = Date.now(); await p.locator('#shoutbar [data-tap="restart"]').tap({ timeout: 5000 }).then(() => console.log('getippt nach', Date.now() - t, 'ms'), (e) => console.log(e.message.slice(0, 900)));
await b.close();
