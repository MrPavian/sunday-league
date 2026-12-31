// bild65.mjs <dir> <ziel>: Bilder der besten Szenen (Großfeld hoch, Parkplatz quer); wartet auf Zustände statt auf feste Zeiten.
const [dir, out] = process.argv.slice(2);
const { launch, page, click, leaveHalftime } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch();
for (const [venue, size, seed, dauer] of [['grossfeld', 'port', 8, 300], ['parkplatz', 'land', 9, 200]]) {
  const p = await page(b, size, { query: `?venue=${venue}&notitle&debug&dauer=${dauer}&seed=${seed}` });
  await p.evaluate(() => { const { match: m, regie: r } = __sl; while (m.time < m.duration * 0.95 && m.phase !== 'ended') r.next().events.length = 0; });
  await leaveHalftime(p);
  await p.waitForFunction(() => !document.getElementById('end').hidden, null, { timeout: 300000 });
  await p.screenshot({ path: `${out}/${venue}-1-blatt.png` });
  await click(p, '#end [data-scenes]');
  await p.waitForTimeout(3000);
  for (let i = 0; i < 5; i++) { await p.screenshot({ path: `${out}/${venue}-2-szene${i}.png` }); await p.waitForTimeout(1500); }
  await p.mouse.click(120, 90); await p.waitForTimeout(6000); await p.screenshot({ path: `${out}/${venue}-3-zweite.png` });
  await click(p, '#replay button'); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/${venue}-4-zurueck.png` });
  console.log(venue, 'Fehler', p.errors.length, p.errors.slice(0, 2));
  await p.context().close();
}
await b.close();
