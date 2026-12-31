// stille.mjs <dir> <ziel> [orte] [grösse]: Schweigeminute (?stille) je Platz: Bild während der Stille, nah am Mittelkreis, und nach dem Anpfiff. Prüft Abstand der Figuren und dass die Simulation steht.
const [dir, out, orte = 'sportplatz,grossfeld,hinterhof,rasenplatz', size = 'land'] = process.argv.slice(2);
const { launch, page } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch();
await Promise.all(orte.split(',').map(async (venue) => {
  const p = await page(b, size, { query: `?venue=${venue}&notitle&debug&seed=8&stille=Renate%20Krüger` });
  await p.waitForFunction(() => globalThis.__sl?.match);
  const start = p.locator('[data-action="play"], [data-testid="menu-play"]').first();
  if (await start.count()) await start.click().catch(() => {});
  await p.waitForFunction(() => __sl.match.tribute, null, { timeout: 20000 }).catch(() => console.log(venue, 'kein tribute'));
  await p.waitForTimeout(3500);
  const info = await p.evaluate(() => {
    const m = __sl.match, v = __sl.view, pos = m.players.map((x) => v.models.get(x.id).group.position);
    let min = 99; pos.forEach((a, i) => pos.forEach((c, j) => { if (j > i) min = Math.min(min, Math.hypot(a.x - c.x, a.z - c.z)); }));
    return { zeit: m.time, stille: v.silence, min: +min.toFixed(2), text: document.querySelector('#silence')?.textContent, breit: document.querySelector('#silence')?.scrollWidth <= innerWidth };
  });
  await p.screenshot({ path: `${out}/stille-${venue}-${size}.png` });
  await p.evaluate(() => { const { rig } = __sl; rig.follow = rig.frame = (a, c, dt) => { rig.setZoom(0.35, 99); rig.stepZoom(typeof dt === 'number' ? dt : 0.016); rig.place(0, 0, 1); }; });
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/stille-${venue}-${size}-nah.png` });
  await p.waitForFunction(() => !__sl.view.silence, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/stille-${venue}-${size}-danach.png` });
  console.log(venue, JSON.stringify(info), 'danach Zeit', await p.evaluate(() => +__sl.match.time.toFixed(2)), 'Fehler', p.errors.length, p.errors.slice(0, 2));
  await p.context().close();
}));
await b.close();
