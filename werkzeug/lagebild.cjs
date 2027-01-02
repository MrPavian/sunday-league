// Lage und frischer Schreibtisch im Browser: node lagebild.cjs <Basisadresse> <Ordner mit voll.json, erinnerung.json>
const { chromium } = require('playwright'); const fs = require('fs'); const [, , base, dir] = process.argv;
(async () => { const b = await chromium.launch();
  await Promise.all([['de', 'voll', 390, 844], ['en', 'voll', 390, 844], ['de', 'erinnerung', 390, 844], ['en', 'erinnerung', 844, 390]].map(async ([lang, stand, w, h]) => {
    const errors = []; const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/403/.test(m.text()) && errors.push(m.text()));
    await p.addInitScript((s) => { if (!localStorage.getItem('sunday-league:career')) localStorage.setItem('sunday-league:career', s); }, fs.readFileSync(`${dir}/${stand}.json`, 'utf8'));
    await p.goto(`${base}/?lang=${lang}&notitle`, { waitUntil: 'load' }); await p.waitForTimeout(2500);
    await p.evaluate(() => { document.querySelectorAll('#whatsnew-sheet, .ui-scrim').forEach((e) => e.remove()); document.querySelector('[data-c="continue"]')?.click(); }); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll('.tutorial, #tutorial').forEach((e) => e.remove()));
    const log = []; const click = (sel) => p.evaluate((s) => { const e = document.querySelector(s); e?.click(); return !!e; }, sel); const n = `${dir}/${lang}-${stand}`;
    await p.evaluate(() => document.querySelector('.lage')?.scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: `${n}-1-start.png` });
    log.push('Start:', await p.evaluate(() => [...document.querySelectorAll('.lage')].map((e) => e.innerText.replace(/\n/g, ' ')).join(' | ')));
    const toMe = async () => { await click('[data-action="area"][data-value="club"]'); await p.waitForTimeout(300); await click('[data-action="tab"][data-value="me"]'); await p.waitForTimeout(500); };
    await toMe(); await p.screenshot({ path: `${n}-2-buero.png` });
    const rows = await p.evaluate(() => [...document.querySelectorAll('[data-testid="situation"] .lage')].map((e) => ({ t: e.innerText.replace(/\n/g, ' '), part: e.dataset.part, tab: e.dataset.value, h: Math.round(e.getBoundingClientRect().height), over: e.scrollWidth > e.clientWidth })));
    for (let i = 0; i < rows.length; i++) { await toMe(); await p.evaluate((k) => document.querySelectorAll('[data-testid="situation"] .lage')[k].click(), i); await p.waitForTimeout(500);
      const top = await p.evaluate((part) => { const e = document.querySelector(`[data-part="${part}"]:not([data-action])`); return e ? [Math.round(e.getBoundingClientRect().top), (e.innerText ?? '').slice(0, 40).replace(/\n/g, ' ')] : null; }, rows[i].part);
      log.push(`${rows[i].t} [${rows[i].h}px${rows[i].over ? ' ZU BREIT' : ''}] -> ${rows[i].tab}/${rows[i].part}: ${JSON.stringify(top)}`); }
    await toMe(); await p.evaluate(() => (document.querySelector('[data-testid="again"]') ?? document.querySelector('[data-testid="desk"]'))?.scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: `${n}-3-tisch.png` });
    log.push('Erinnerung:', await p.evaluate(() => document.querySelector('[data-testid="again"]')?.innerText)); log.push('breiter als Schirm:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
    console.log(`== ${lang} ${stand}\n${log.join('\n')}\nFehler ${errors.length} ${errors.slice(0, 3).join(' | ')}`); await p.close();
  })); await b.close(); })();
