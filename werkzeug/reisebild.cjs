// Trainingslager und Werbereise im Browser (ROADMAP 92): node reisebild.cjs <Basis> <Ordner Stände> <Ordner Bilder>
const { chromium } = require('playwright'); const fs = require('fs'); const [, , base, from, dir] = process.argv; fs.mkdirSync(dir, { recursive: true });
const JOBS = [['erste', 'de', 390, 844], ['erste', 'en', 360, 740], ['erste', 'de', 1280, 800], ['oberliga', 'de', 390, 844], ['unten', 'en', 360, 740], ['winter', 'de', 390, 844], ['winter', 'en', 1280, 800], ['ende11', 'de', 390, 844], ['ende7', 'de', 390, 844]];
(async () => { const b = await chromium.launch();
  const run = async ([name, lang, w, h]) => {
    const errors = []; const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: w < 800, isMobile: w < 800 }); p.on('pageerror', (e) => errors.push(e.message.slice(0, 150)));
    await p.addInitScript((s) => { if (!localStorage.getItem('sunday-league:career')) localStorage.setItem('sunday-league:career', s); }, fs.readFileSync(`${from}/${name}.json`, 'utf8'));
    await p.goto(`${base}/?lang=${lang}&notitle`, { waitUntil: 'load' }); await p.locator('[data-c="continue"]').first().waitFor({ state: 'attached' }); await p.waitForTimeout(700);
    await p.evaluate(() => { document.querySelectorAll('#whatsnew-sheet, .ui-scrim').forEach((e) => e.remove()); document.querySelector('[data-c="continue"]')?.click(); }); await p.waitForTimeout(1800);
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; document.querySelectorAll('canvas').forEach((c) => c.width > 300 && (c.style.display = 'none')); document.querySelectorAll('.ui-scrim').forEach((e) => e.remove()); });
    const log = [`== ${name} ${lang} ${w}x${h}`]; let n = 0;
    const open = () => p.evaluate(() => document.querySelectorAll('details.camps').forEach((d) => (d.open = true)));
    const shot = async (sel, tag) => { await p.waitForTimeout(200); await open(); const e = p.locator(sel).first(); if (!(await e.count())) { log.push(`${tag}: fehlt ${sel}`); return; }
      const over = await e.evaluate((x) => [...x.querySelectorAll('*')].filter((y) => y.getBoundingClientRect().right > innerWidth + 1).length); log.push(`${tag}: ragt heraus ${over} | ${(await e.innerText()).replace(/\n+/g, ' / ').slice(0, 700)}`); await e.screenshot({ path: `${dir}/${name}-${lang}-${w}-${++n}${tag}.png` }); };
    const click = (s) => p.evaluate((x) => { const e = document.querySelector(x); e?.click(); return !!e; }, s);
    if (name.startsWith('ende')) { log.push('Fahrt: ' + await p.locator('.trip').count()); log.push((await p.locator('.fixture-card').first().innerText()).replace(/\n+/g, ' / ').slice(0, 260)); }
    else if (name === 'winter') { await shot('.break-card', 'vorher'); await click('[data-action="lagerGo"]'); await shot('.break-card', 'nachher'); }
    else { if (name === 'erste') { await shot('[data-testid="tour"]', 'reise'); await open(); await click('[data-action="lagerRegion"][data-value="usa"]'); await shot('[data-testid="tour"]', 'usa'); await click('[data-action="lagerTour"][data-value="7"]'); await shot('[data-testid="tour"]', 'gebucht'); }
      await shot('[data-testid="camp"]', 'lager'); await click('[data-action="lagerFocus"][data-value="team"]'); await shot('[data-testid="camp"]', 'team'); await click('[data-action="lagerGo"]:not([disabled])'); await shot('[data-testid="camp"]', 'danach'); }
    log.push(`Fehler ${errors.length} ${errors.slice(0, 2).join(' | ')}`); console.log(log.join('\n')); await p.close(); };
  for (let i = 0; i < JOBS.length; i += 3) await Promise.all(JOBS.slice(i, i + 3).map((j) => run(j).catch((e) => console.log(j.join(' '), 'FEHLER', e.message.slice(0, 200)))));
  await b.close(); })();
