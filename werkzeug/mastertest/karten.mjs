// karten.mjs <Stand.json> <Ausgabe>: Kaderkarten messen (S1) und Bild machen, alle Größen. Server: E2E_BASE.
import { readFileSync, mkdirSync } from 'node:fs';
const [stand, aus] = process.argv.slice(2), { launch, page, click, settle, SIZES } = await import(`file://${process.env.REPO}/scripts/e2e/lib.mjs`);
mkdirSync(aus, { recursive: true }); const b = await launch();
await Promise.all(Object.keys(SIZES).map(async (size) => {
  const p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:career': readFileSync(stand, 'utf8'), 'sunday-league:lang': 'de' } });
  await click(p, '.career [data-c="continue"]'); await p.waitForTimeout(1500);
  await click(p, '[data-action="area"][data-value="team"]'); await p.waitForTimeout(400); await settle(p);
  console.log(size, JSON.stringify(await p.evaluate(() => {
    const k = [...document.querySelectorAll('.squad-deck .m-card')], n = k.map((c) => c.querySelector('.m-card-name'));
    const f = k.map((c) => { const f = c.querySelector('.m-face.front'), a = c.querySelector('.m-card-art'), s = c.querySelector('.m-card-shirt'); return { ueber: f.scrollHeight - f.clientHeight, art: a.clientHeight, shirt: s?.offsetHeight, sub: c.querySelector('.m-card-sub')?.offsetHeight }; });
    return { karten: k.length, karte: `${k[0].offsetWidth}x${k[0].offsetHeight}`, nameAb: n.filter((e) => e.scrollHeight > e.clientHeight + 1).length, nameKurz: n.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent), ueber: Math.max(...f.map((x) => x.ueber)), art: Math.min(...f.map((x) => x.art)), shirt: Math.max(...f.map((x) => x.shirt ?? 0)), sub: Math.max(...f.map((x) => x.sub ?? 0)) };
  })));
  await p.locator('.squad-deck').first().screenshot({ path: `${aus}/karten-${size}.png` }); await p.context().close();
}));
await b.close();
