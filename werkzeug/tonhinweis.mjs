import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [n, w, h] of [['land', 844, 390], ['port', 360, 780]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.addInitScript(() => localStorage.setItem('sunday-league:lang', 'de'));
  await p.goto(process.argv[2]); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('.settings-link').click()); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-action="nbPage"][data-value="ton"]').click()); await p.waitForTimeout(400);
  const h1 = p.getByText('KI-erzeugte Stimmen'); console.log(n, 'Hinweis da:', await h1.count()); await h1.first().scrollIntoViewIfNeeded(); await p.screenshot({ path: `${process.argv[3]}/ton_${n}.png` }); await p.close();
}
await b.close();
