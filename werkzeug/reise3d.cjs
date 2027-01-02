// Reisespiel in 3D: node reise3d.cjs <Basis> <Stand.json> <Bild>
const { chromium } = require('playwright'); const fs = require('fs'); const [, , base, file, out] = process.argv;
(async () => { const b = await chromium.launch(); const errors = []; const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  await p.addInitScript((s) => { if (!localStorage.getItem('sunday-league:career')) localStorage.setItem('sunday-league:career', s); }, fs.readFileSync(file, 'utf8'));
  await p.goto(`${base}/?lang=de&notitle&dauer=40&quality=niedrig`, { waitUntil: 'load' }); await p.locator('[data-c="continue"]').first().waitFor({ state: 'attached' }); await p.waitForTimeout(700);
  await p.evaluate(() => { document.querySelectorAll('#whatsnew-sheet, .ui-scrim').forEach((e) => e.remove()); document.querySelector('[data-c="continue"]')?.click(); }); await p.waitForTimeout(1800);
  const click = (s) => p.evaluate((x) => { const e = document.querySelector(x); e?.click(); return !!e; }, s);
  await p.evaluate(() => document.querySelectorAll('.ui-scrim').forEach((e) => e.remove()));
  console.log('gebucht', await click('[data-action="lagerTour"][data-value="7"]')); await p.waitForTimeout(300);
  console.log('Anpfiff', await click('[data-testid="tour"] [data-action="onFriendly"]')); await p.waitForTimeout(9000); await p.screenshot({ path: out });
  console.log('Fehler', errors.length, errors.slice(0, 3).join(' | ')); await b.close(); })();
