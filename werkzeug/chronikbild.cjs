// Chronik mit Vereinsgedächtnis: node chronikbild.cjs <Basis> <Spielstand.json> <Ordner> <Reiter>
const { chromium } = require('playwright'); const fs = require('fs'); const [, , base, save, dir, tab] = process.argv;
(async () => { const b = await chromium.launch();
  await Promise.all([['de', 390, 844], ['en', 360, 740], ['de', 1280, 800]].map(async ([lang, w, h]) => {
    const errors = []; const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: w < 900, isMobile: w < 900 }); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await p.addInitScript((s) => { if (!localStorage.getItem('sunday-league:career')) localStorage.setItem('sunday-league:career', s); }, fs.readFileSync(save, 'utf8'));
    await p.goto(`${base}/?lang=${lang}&notitle`, { waitUntil: 'load' }); await p.locator('[data-c="continue"]').first().waitFor({ state: 'attached' }); await p.waitForTimeout(700);
    await p.evaluate(() => { document.querySelectorAll('#whatsnew-sheet, .ui-scrim').forEach((e) => e.remove()); document.querySelector('[data-c="continue"]')?.click(); }); await p.waitForTimeout(1500);
    const click = async (sel) => { const r = await p.evaluate((s) => { document.querySelectorAll('.tutorial, #tutorial').forEach((e) => e.remove()); const e = document.querySelector(s); e?.click(); return !!e; }, sel); await p.waitForTimeout(300); return r; };
    const log = [`== ${lang} ${w}x${h}`]; await click('[data-action="area"][data-value="club"]'); await click(`[data-action="tab"][data-value="${tab}"]`);
    log.push(`Chronik auf: ${await click('[data-action="chronicle"]')}`);
    const look = async (name) => { log.push(await p.evaluate((n) => { const a = document.querySelector('[data-testid="annals"]'); if (!a) return `${n}: FEHLT`; a.scrollIntoView();
        const wide = [...a.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length; return `${n}: ${a.querySelectorAll('.annals ul li').length} Zeilen, ${a.querySelectorAll('.linkish').length} Namen, ${(a.scrollHeight / innerHeight).toFixed(1)} Schirme${wide ? ` ZU BREIT ${wide}` : ''}, Kopf „${a.querySelector('h4').innerText}“`; }, name)); await p.screenshot({ path: `${dir}/chronik-${lang}-${w}-${name}.png` }); };
    await look('wichtig'); await click('[data-action="chronicleAll"][data-value="all"]'); await look('alles');
    log.push(`Name: ${await click('[data-testid="annals"] .linkish')}`); await look('mensch'); log.push(`zurück: ${await click('[data-action="chroniclePerson"][data-value=""]')}`); await look('zurueck');
    console.log(log.join('\n') + `\nFehler ${errors.length} ${errors.slice(0, 2).join(' | ')}`); await p.close(); }));
  await b.close(); })();
