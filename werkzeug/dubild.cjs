// Seite „Du“ in drei Unterseiten: Länge, Karten, Sprünge, Bilder. node dubild.cjs <Basis> <Ordner mit Spielständen> [Stände]
const { chromium } = require('playwright'); const fs = require('fs'); const [, , base, dir, list = 'voll,erinnerung'] = process.argv;
(async () => { const b = await chromium.launch(); const jobs = list.split(',').flatMap((s) => [['de', s, 390, 844], ['en', s, 360, 740], ['de', s, 844, 390]]);
  for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map(async ([lang, stand, w, h]) => {
    const errors = []; const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/403/.test(m.text()) && errors.push(m.text()));
    await p.addInitScript((s) => { if (!localStorage.getItem('sunday-league:career')) localStorage.setItem('sunday-league:career', s); }, fs.readFileSync(`${dir}/${stand}.json`, 'utf8'));
    await p.goto(`${base}/?lang=${lang}&notitle`, { waitUntil: 'load' }); await p.locator('[data-c="continue"]').first().waitFor({ state: 'attached' }); await p.waitForTimeout(700);
    await p.evaluate(() => { document.querySelectorAll('#whatsnew-sheet, .ui-scrim').forEach((e) => e.remove()); document.querySelector('[data-c="continue"]')?.click(); }); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll('.tutorial, #tutorial').forEach((e) => e.remove()));
    const click = (sel) => p.evaluate((s) => { const e = document.querySelector(s); e?.click(); return !!e; }, sel); const log = [`== ${lang} ${stand} ${w}x${h}`];
    await click('[data-action="area"][data-value="club"]'); await p.waitForTimeout(250); await click('[data-action="tab"][data-value="me"]'); await p.waitForTimeout(400);
    for (const page of ['week', 'long', 'self']) { await click(`[data-action="mePage"][data-value="${page}"]`); await p.waitForTimeout(250);
      log.push(await p.evaluate((id) => { const sc = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY)).sort((a, b) => b.scrollHeight - a.scrollHeight)[0] ?? document.scrollingElement; sc.scrollTop = 0;
        const box = document.querySelector(`[data-page="${id}"]`); const cards = [...box.children].map((e) => `${(e.querySelector('h4')?.innerText ?? e.className).split('\n')[0].slice(0, 26)} ${Math.round(e.getBoundingClientRect().height)}`);
        const wide = [...box.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length; const small = [...document.querySelectorAll('#club button, #club summary')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0 && Math.min(r.width, r.height) < 43.5; }).map((x) => x.innerText.slice(0, 20) + Math.round(x.getBoundingClientRect().height));
        return `${id}: ${(sc.scrollHeight / innerHeight).toFixed(1)} Schirme | ${cards.join(' | ')}${wide ? ` | ZU BREIT ${wide}` : ''}${small.length ? ` | klein: ${small.join(',')}` : ''}`; }, page));
      await p.screenshot({ path: `${dir}/du-${stand}-${lang}-${w}-${page}.png` }); }
    log.push(await p.evaluate(() => { const t = document.querySelector('.me-tabs'); return `Reiter ${t.scrollWidth}/${t.clientWidth}${t.scrollWidth > t.clientWidth + 1 ? ' REITER ABGESCHNITTEN' : ''}`; }));
    const n = await p.evaluate(() => document.querySelectorAll('[data-testid="situation"] .lage').length);
    for (let i = 0; i < n; i++) { await click('[data-action="tab"][data-value="me"]:not(.lage)'); await p.waitForTimeout(150); await p.evaluate((k) => document.querySelectorAll('[data-testid="situation"] .lage')[k].click(), i); await p.waitForTimeout(300);
      log.push(await p.evaluate((k) => { const page = document.querySelector('[data-page]:not([hidden])')?.dataset.page; return `Sprung ${k}: Seite ${page}, aktiver Reiter ${document.querySelector('[data-action="mePage"][aria-selected="true"]')?.innerText}`; }, i)); }
    console.log(log.join('\n') + `\nFehler ${errors.length} ${errors.slice(0, 2).join(' | ')}`); await p.close(); }));
  await b.close(); })();
