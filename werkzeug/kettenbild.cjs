// Ketten über Jahre im Browser: node kettenbild.cjs <Basis> <Standordner> <Bildordner>
const { chromium } = require('playwright'); const fs = require('fs'); const [, , base, st, dir] = process.argv; fs.mkdirSync(dir, { recursive: true });
(async () => { const b = await chromium.launch();
  await Promise.all([['de', 390, 844], ['en', 360, 740], ['de', 1280, 800]].map(async ([lang, w, h]) => { const log = [`== ${lang} ${w}`]; const errors = [];
    for (const name of (process.argv[5] ? [process.argv[5]] : ['kette-tisch', 'kette-flur'])) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, isMobile: w < 800 }); const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(name + ' ' + e.message));
      await p.addInitScript((s) => { if (!localStorage.getItem('sunday-league:career')) localStorage.setItem('sunday-league:career', s); }, fs.readFileSync(`${st}/${name}.json`, 'utf8'));
      await p.goto(`${base}/?lang=${lang}&notitle`, { waitUntil: 'load' }); await p.locator('[data-c="continue"]').first().waitFor({ state: 'attached' }); await p.waitForTimeout(700);
      await p.evaluate(() => { document.querySelectorAll('#whatsnew-sheet, .ui-scrim').forEach((e) => e.remove()); document.querySelector('[data-c="continue"]')?.click(); }); await p.waitForTimeout(1500);
      await p.evaluate(() => { document.querySelectorAll('#whatsnew-sheet, .ui-scrim').forEach((e) => e.remove()); window.requestAnimationFrame = () => 0; document.querySelectorAll('canvas').forEach((c) => c.width > 300 && (c.style.display = 'none')); });
      const click = (sel) => p.evaluate((s) => { const e = document.querySelector(s); e?.click(); return !!e; }, sel);
      const shot = async (n, sel) => { const e = p.locator(sel).first(); if (await e.count()) await e.screenshot({ path: `${dir}/${name}-${n}-${lang}-${w}.png`, timeout: 8000 }).catch((x) => log.push(`${n} ${x.message.slice(0, 80)}`)); else log.push(`${name}: ${n} fehlt`); };
      const wide = (sel) => p.evaluate((s) => [...document.querySelectorAll(`${s} *`)].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length, sel);
      if (name === 'kette-flur') {
        await click('[data-action="hireCoach"]'); await p.waitForTimeout(600);
        const text = await p.evaluate(() => document.getElementById('hire')?.hidden === false && document.getElementById('hire').innerText.slice(0, 500).replace(/\n+/g, ' | '));
        log.push('Flur: ' + text, 'zu breit ' + await wide('#hire')); await shot('liste', '#hire .club-panel');
        await click('#hire [data-action="talk"][data-value="0"]'); await p.waitForTimeout(300); await shot('gespraech', '#hire .club-panel');
      } else {
        await click('[data-action="area"][data-value="club"]'); await p.waitForTimeout(250); await click('[data-action="tab"][data-value="me"]'); await p.waitForTimeout(300); await click('[data-action="mePage"][data-value="week"]'); await p.waitForTimeout(300);
        log.push('Lage: ' + await p.evaluate(() => document.querySelector('[data-testid="situation"]')?.innerText.replace(/\n+/g, ' | ').slice(0, 300)));
        await shot('vor', '[data-testid="desk"]'); log.push('zu breit ' + await wide('[data-testid="desk"]'));
        await p.evaluate(() => document.querySelector('[data-testid="desk"] .matter [data-action="deskPick"]:not([disabled])')?.click()); await p.waitForTimeout(400);
        await shot('nach', '[data-testid="desk"]'); log.push('danach: ' + await p.evaluate(() => document.querySelector('[data-testid="desk"]')?.innerText.replace(/\n+/g, ' | ').slice(0, 900)));
      }
      await ctx.close();
    } console.log(log.join('\n') + `\nFehler ${errors.length} ${errors.slice(0, 2).join(' | ')}`); }));
  await b.close(); })();
