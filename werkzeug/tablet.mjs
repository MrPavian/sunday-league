// tablet.mjs <dir> <ziel>: Bilder auf Handy- und Tablet-Größen (CSS-Pixel): Menü, Vereinsheim, Spiel. Touch an.
const [dir, out] = process.argv.slice(2);
const lib = await import(`file://${dir}/scripts/e2e/lib.mjs`);
Object.assign(lib.SIZES, { tabquer: { width: 1280, height: 800, touch: true }, tabhoch: { width: 800, height: 1280, touch: true }, klein: { width: 960, height: 600, touch: true } });
const b = await lib.launch();
for (const size of ['port', 'land', 'tabquer', 'tabhoch', 'klein']) {
  const p = await lib.page(b, size, { query: '?notitle' });
  await p.screenshot({ path: `${out}/${size}-1-menue.png` });
  try { await lib.newCareer(p); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/${size}-2-heute.png` });
    for (const [i, t] of [[3, 'Team'], [4, 'Saison']]) { await p.evaluate((x) => [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === x)?.click(), t); await p.waitForTimeout(900); await p.screenshot({ path: `${out}/${size}-${i}-${t}.png` }); } } catch (e) { console.log(size, 'Karriere', e.message.slice(0, 120)); }
  await p.context().close();
  const q = await lib.page(b, size, { query: '?venue=grossfeld&notitle&debug&dauer=300&seed=8' });
  await q.evaluate(() => { const { match: m, regie: r } = __sl; while (m.time < 12) r.next().events.length = 0; });
  await q.waitForTimeout(4000); await q.screenshot({ path: `${out}/${size}-5-spiel.png` });
  console.log(size, 'Fehler', p.errors.length + q.errors.length, await q.evaluate(() => { const c = document.querySelector('canvas'); return [c.width, c.height, c.clientWidth, c.clientHeight].join(' '); }));
  await q.context().close();
}
await b.close();
