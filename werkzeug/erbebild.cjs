// Jahresrechnung, Sanierung, Ämter und Vermächtnis im Browser: node erbebild.cjs <Basis> <Stand.json> <Ordner> <Name>
const { chromium } = require('playwright'); const fs = require('fs'); const [, , base, file, dir, name] = process.argv; fs.mkdirSync(dir, { recursive: true });
const WANT = ['books', 'renovation', 'assembly', 'cabinet', 'era-book', 'past-clubs'];
(async () => { const b = await chromium.launch();
  await Promise.all([['de', 390, 844], ['en', 360, 740], ['de', 1280, 800]].map(async ([lang, w, h]) => {
    const errors = []; const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: w < 800, isMobile: w < 800 }); p.on('response', (r) => r.status() >= 400 && errors.push(r.status() + ' ' + r.url().slice(-90))); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/status of 403/.test(m.text()) && errors.push(m.text()));
    await p.addInitScript((s) => { if (!localStorage.getItem('sunday-league:career')) localStorage.setItem('sunday-league:career', s); }, fs.readFileSync(file, 'utf8'));
    await p.goto(`${base}/?lang=${lang}&notitle`, { waitUntil: 'load' }); await p.locator('[data-c="continue"]').first().waitFor({ state: 'attached' }); await p.waitForTimeout(700);
    await p.evaluate(() => { document.querySelectorAll('#whatsnew-sheet, .ui-scrim').forEach((e) => e.remove()); document.querySelector('[data-c="continue"]')?.click(); }); await p.waitForTimeout(1800);
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; document.querySelectorAll('canvas').forEach((c) => c.width > 300 && (c.style.display = 'none')); });
    const log = [`== ${lang} ${w}x${h}`], seen = new Set(); const click = (sel) => p.evaluate((s) => { const e = document.querySelector(s); e?.click(); return !!e; }, sel);
    const look = async (where) => { await p.waitForTimeout(250);
      await p.evaluate(() => document.querySelectorAll('[data-testid="era-book"], [data-testid="past-clubs"] details, details:has([data-testid="era-book"]), details:has([data-testid="past-clubs"])').forEach((d) => (d.open = true)));
      for (const id of WANT) { const e = p.locator(`[data-testid="${id}"]`).first(); if (seen.has(id) || !(await e.count()) || !(await e.isVisible())) continue; seen.add(id);
        const over = await e.evaluate((x) => [...x.querySelectorAll('*')].filter((y) => y.getBoundingClientRect().right > innerWidth + 1).length);
        const box = id === 'era-book' ? e.locator('xpath=..') : e; log.push(`${where} ${id}: ragt heraus ${over} | ${(await box.innerText()).replace(/\n+/g, ' / ').slice(0, w === 360 ? 420 : 900)}`); await box.screenshot({ path: `${dir}/${name}-${lang}-${w}-${id}.png`, timeout: 8000 }).catch((x) => log.push('kein Bild ' + id + ' ' + x.message.slice(0, 80))); } };
    const areas = await p.evaluate(() => [...new Set([...document.querySelectorAll('[data-action="area"]')].map((e) => e.dataset.value))]);
    for (const a of areas) { await click(`[data-action="area"][data-value="${a}"]`); await look(a); const tabs = await p.evaluate(() => [...new Set([...document.querySelectorAll('[data-action="tab"]')].map((e) => e.dataset.value))]);
      for (const t of tabs) { await click(`[data-action="tab"][data-value="${t}"]`); await look(`${a}/${t}`); if (t === 'leben' && await click('[data-action="chronicle"]')) { await p.waitForTimeout(300); await look('chronik'); } if (t === 'me') for (const m of ['long', 'self']) { await click(`[data-action="mePage"][data-value="${m}"]`); await look(`${a}/me/${m}`); } } }
    log.push('fehlt: ' + WANT.filter((x) => !seen.has(x)).join(', ')); console.log(log.join('\n') + `\nFehler ${errors.length} ${errors.slice(0, 2).join(' | ')}`); await p.close(); }));
  await b.close(); })();
