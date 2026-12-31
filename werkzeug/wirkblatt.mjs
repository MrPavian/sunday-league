import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out] = process.argv.slice(2), b = await chromium.launch(), errs = [];
for (const [size, w, h] of [['land', 800, 360], ['port', 360, 780]]) for (const venue of ['hinterhof', 'rasenplatz', 'sportplatz', 'grossfeld']) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true }), p = await c.newPage();
  p.on('pageerror', (e) => errs.push(`${venue} ${size} ${e.message}`));
  await p.addInitScript(() => localStorage.setItem('sunday-league:coachlevel', 'profi'));
  await p.goto(`${base}/?venue=${venue}&notitle&debug&trainer&seed=4&quality=ANDROID_LOW`); await p.waitForFunction(() => window.__sl?.match?.phase === 'play', null, { timeout: 60000 });
  await p.click('[data-tap="plan"]'); await p.waitForTimeout(600);
  const list = await p.$$eval('[data-group="shape"]', (x) => x.map((e) => `${e.textContent.trim()}${/gemessen/.test(e.title) ? ` [${e.title.split('gemessen: ')[1]}]` : ''}`));
  const t = p.locator('[data-group="tempo"][data-value="ruhig"]'); let row = '';
  if (await t.count()) { await t.first().scrollIntoViewIfNeeded(); await t.first().click(); await p.waitForTimeout(400); row = await p.$$eval('.tp-effect', (x) => x.map((e) => e.innerText.replace(/\s+/g, ' ') + ' | ' + e.title).join(' / ')); }
  console.log(size, venue, '\n   Form:', list.join(' · '), '\n   Tempo raus:', row); await p.screenshot({ path: `${out}/wirk_${venue}_${size}.png` }); await c.close();
}
console.log('Fehler', errs); await b.close();
