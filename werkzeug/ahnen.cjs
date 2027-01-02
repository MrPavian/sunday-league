// Ahnenreihe und Anliegen des Ehrenvorsitzes im Browser: node ahnen.cjs <Basis> <Stand.json> <Bildordner>
const { chromium } = require('playwright'); const fs = require('fs'); const [, , base, stand, dir] = process.argv;
(async () => { const b = await chromium.launch(); const raw = fs.readFileSync(stand, 'utf8');
  await Promise.all(['de', 'en'].map(async (lang) => { const errors = []; const p = await b.newPage({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript((s) => { if (!localStorage.getItem('sunday-league:career')) localStorage.setItem('sunday-league:career', s); }, raw);
    await p.goto(`${base}/?lang=${lang}&notitle`, { waitUntil: 'load' });
    await p.evaluate(async () => { (await import('/src/career/succession.js')).SUCCESSION.office = true; });
    await p.waitForTimeout(2500); await p.evaluate(() => { document.querySelector('#whatsnew-sheet')?.remove(); document.querySelector('[data-c="continue"]')?.click(); }); await p.waitForTimeout(1500);
    const click = (s) => p.evaluate((x) => { const e = document.querySelector(x); e?.click(); return !!e; }, s);
    const seen = [];
    await click('[data-action="area"][data-value="club"]'); await p.waitForTimeout(300);
    const tabs = await p.evaluate(() => [...document.querySelectorAll('[data-action="tab"]')].map((e) => e.dataset.value));
    for (const t of tabs) { await click(`[data-action="tab"][data-value="${t}"]`); await p.waitForTimeout(250); await click('[data-action="chronicle"]'); await p.waitForTimeout(250);
      const r = await p.evaluate(() => { const h = [...document.querySelectorAll('h4')].find((e) => /Trainer und Präsidium|Managers and presidents/.test(e.innerText)); h?.scrollIntoView({ block: 'center' }); return h ? h.innerText + '\n' + h.nextElementSibling.innerText : null; });
      if (r) { seen.push(t, r); await p.screenshot({ path: `${dir}/ahnen-${lang}.png` }); break; } }
    console.log(`== ${lang} Reiter ${tabs}\n${seen.join('\n')}\nFehler ${errors.length} ${errors[0] ?? ''}`); })); await b.close(); })();
