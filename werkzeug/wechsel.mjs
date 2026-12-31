// wechsel.mjs <dir> <ziel> [groessen] [orte]: Auswechselfenster je Größe und Platz; prüft Überlappung der Marken, Querscrollen, Ziehen, Fehler.
const [dir, out, sizes = 'land,port,tiny,desk', orte = 'sportplatz,grossfeld,park'] = process.argv.slice(2);
const { launch, page, hScroll } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch();
for (const size of sizes.split(',')) await Promise.all(orte.split(',').map(async (venue) => {
  const p = await page(b, size, { query: `?venue=${venue}&notitle&trainer&debug&dauer=240&seed=3${process.env.EXTRA ?? ''}` });
  await p.waitForTimeout(1500);
  await p.click('[data-tap="sub"]');
  await p.waitForTimeout(700);
  const info = await p.evaluate(() => {
    const t = [...document.querySelectorAll('.sub-token')], r = t.map((e) => [e.querySelector('.lp-shirt').getBoundingClientRect(), e.querySelector('.lp-name').getBoundingClientRect()].reduce((a, q) => ({ l: Math.min(a.l, q.left), r: Math.max(a.r, q.right), t: Math.min(a.t, q.top), b: Math.max(a.b, q.bottom) }), { l: 1e9, r: 0, t: 1e9, b: 0 }));
    const f = document.querySelector('.sub-pitch').getBoundingClientRect(); let hit = 0, aus = 0;
    r.forEach((a, i) => { if (a.l < f.left - 1 || a.r > f.right + 1 || a.t < f.top - 1 || a.b > f.bottom + 1) aus++; r.forEach((c, j) => { if (j > i && a.l < c.r - 2 && c.l < a.r - 2 && a.t < c.b - 2 && c.t < a.b - 2) hit++; }); });
    const z = t.map((e) => e.getBoundingClientRect()); return { marken: t.length, feld: [Math.round(f.width), Math.round(f.height)], kleinste: [Math.round(Math.min(...z.map((q) => q.width))), Math.round(Math.min(...z.map((q) => q.height)))], hit, aus };
  });
  await p.screenshot({ path: `${out}/wechsel-${venue}-${size}.png` });
  console.log(size, venue, JSON.stringify(info), 'quer', await hScroll(p), 'Fehler', p.errors.length, p.errors.slice(0, 2));
  await p.context().close();
}));
await b.close();
