// Wahl im Browser: node wahlbild.cjs <Basis> <Standordner> <Bildordner>
const { chromium } = require('playwright'); const fs = require('fs'); const [, , base, st, dir] = process.argv; fs.mkdirSync(dir, { recursive: true });
(async () => { const b = await chromium.launch();
  await Promise.all([['de', 390, 844], ['en', 360, 740], ['de', 1280, 800]].map(async ([lang, w, h]) => { const log = [`== ${lang} ${w}`]; const errors = [];
    for (const name of ['wahl-kampf', 'wahl-sieg', 'wahl-weg']) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, isMobile: w < 800 }); const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(name + ' ' + e.message));
      await p.addInitScript((s) => { if (!localStorage.getItem('sunday-league:career')) localStorage.setItem('sunday-league:career', s); }, fs.readFileSync(`${st}/${name}.json`, 'utf8'));
      await p.goto(`${base}/?lang=${lang}&notitle`, { waitUntil: 'load' }); await p.locator('[data-c="continue"]').first().waitFor({ state: 'attached' }); await p.waitForTimeout(700);
      await p.evaluate(() => { document.querySelectorAll('#whatsnew-sheet, .ui-scrim').forEach((e) => e.remove()); document.querySelector('[data-c="continue"]')?.click(); }); await p.waitForTimeout(1500);
      await p.evaluate(() => { document.querySelectorAll('#whatsnew-sheet, .ui-scrim').forEach((e) => e.remove()); window.requestAnimationFrame = () => 0; document.querySelectorAll('canvas').forEach((c) => c.width > 300 && (c.style.display = 'none')); }); await p.setViewportSize({ width: w, height: 3600 });
      const click = (sel) => p.evaluate((s) => { const e = document.querySelector(s); e?.click(); return !!e; }, sel);
      const shot = async (n, sel) => { const e = p.locator(sel).first(); if (await e.count() && await e.isVisible()) await e.screenshot({ path: `${dir}/${name}-${n}-${lang}-${w}.png` }).catch(() => p.waitForTimeout(500).then(() => p.locator(sel).first().screenshot({ path: `${dir}/${name}-${n}-${lang}-${w}.png`, timeout: 8000 }))).catch((x) => log.push(`${name}: ${n} ${x.message.slice(0, 80)}`)); else log.push(`${name}: ${n} fehlt`); };
      if (name === 'wahl-weg') { await shot('start', '[data-testid="fired"]'); await ctx.close(); continue; }
      await click('[data-action="area"][data-value="club"]'); await p.waitForTimeout(250); await click('[data-action="tab"][data-value="me"]'); await p.waitForTimeout(300); await shot('lage', '[data-page="week"] [data-testid="situation"]');
      if (!await p.locator('[data-page="long"]').count()) { log.push(`${name}: Seite „Du“ nicht erreicht: ` + errors.join(' | ') + (await p.evaluate(() => document.body.innerText.slice(0, 300)))); await ctx.close(); continue; }
      log.push(`${name} Reiter: ` + await p.evaluate(() => [...document.querySelectorAll('.me-tabs button')].map((x) => x.innerText.replace(/\s+/g, ' ')).join(' | ')));
      await click('[data-action="mePage"][data-value="long"]'); await p.waitForTimeout(300); await shot('karte', '[data-page="long"] [data-testid="election"]');
      log.push(await p.evaluate(() => { const box = document.querySelector('[data-page="long"]'); return `zu breit ${[...box.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length}, kleine Knöpfe ${[...box.querySelectorAll('button')].filter((e) => e.offsetHeight && e.offsetHeight < 44).length}`; }));
      if (name === 'wahl-kampf') { await shot('versammlung', '[data-page="long"] [data-testid="assembly"]'); await click('[data-action="deskCampaign"][data-value="talk"]'); await p.waitForTimeout(300); await shot('danach', '[data-page="long"] [data-testid="election"]');
        await click('[data-action="deskVote"]'); await p.waitForTimeout(400); log.push('nach der Wahl: ' + await p.evaluate(() => document.querySelector('[data-testid="fired"]')?.innerText.slice(0, 160).replace(/\n+/g, ' / ') ?? document.querySelector('[data-testid="election"]')?.innerText.slice(0, 120).replace(/\n+/g, ' / '))); }
      else { await click('[data-action="deskRival"][data-value="hand"]'); await p.waitForTimeout(300); await shot('hand', '[data-page="long"] [data-testid="election"]'); }
      await ctx.close();
    } console.log(log.join('\n') + `\nFehler ${errors.length} ${errors.slice(0, 2).join(' | ')}`); }));
  await b.close(); })();
