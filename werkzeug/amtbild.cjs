// Amtsübergabe im Browser (Handyformat, beide Sprachen): node amtbild.cjs <Basisadresse> <Stand.json> <Bildordner>
const { chromium } = require('playwright'); const fs = require('fs');
const [, , base, stand, dir] = process.argv;
(async () => {
  const b = await chromium.launch(); const raw = fs.readFileSync(stand, 'utf8');
  await Promise.all(['de', 'en'].map(async (lang) => {
    const errors = []; const p = await b.newPage({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 1 });
    p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await p.addInitScript((s) => { if (!localStorage.getItem('sunday-league:career')) localStorage.setItem('sunday-league:career', s); }, raw);
    await p.goto(`${base}/?lang=${lang}&notitle`, { waitUntil: 'load' });
    if (!process.env.STANDARD) await p.evaluate(async () => { (await import('/src/career/succession.js')).SUCCESSION.office = true; });
    await p.waitForTimeout(2500);
    await p.evaluate(() => { document.querySelector('#whatsnew-sheet')?.remove(); document.querySelector('[data-c="continue"]')?.click(); });
    await p.waitForTimeout(1500);
    const click = (sel) => p.evaluate((s) => { const e = document.querySelector(s); e?.click(); return !!e; }, sel);
    const shot = async (n, sel = '.legacy') => { await p.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: 'center' }), sel); await p.waitForTimeout(300); await p.screenshot({ path: `${dir}/${lang}-${n}.png` }); };
    const log = [];
    await p.evaluate(() => document.querySelectorAll('.tutorial, #tutorial').forEach((e) => e.remove()));
    if (await p.$('[data-action="stepDown"]')) { log.push('abtreten', await click('[data-action="stepDown"]'), await click('[data-action="stepDown"]')); }
    else log.push('Frage', await p.evaluate(() => document.querySelector('.legacy')?.innerText.slice(0, 200)), await p.evaluate(() => { const e = [...document.querySelectorAll('[data-action="legacy"]')].at(-1); e?.click(); return !!e; }));
    await p.waitForTimeout(400); await shot('1-frage'); log.push(await p.evaluate(() => document.querySelector('[data-testid="handover"]')?.innerText));
    log.push(await click('[data-action="handover"][data-value="team"]')); await p.waitForTimeout(200); log.push('Mannschaft:', await p.evaluate(() => document.querySelector('.legacy')?.innerText.slice(0, 160)));
    await click('[data-action="handover"][data-value=""]'); await p.waitForTimeout(200); await click('[data-action="handover"][data-value="office"]'); await p.waitForTimeout(300); await shot('2-namen');
    log.push(await p.evaluate(() => document.querySelector('[data-testid="handover-office"]')?.innerText));
    const neu = await p.evaluate(() => { const e = document.querySelector('.successor.new'); e?.click(); return !!e; }); await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${lang}-3-anlegen.png` }); log.push('anlegen', neu, await p.evaluate(() => [...document.querySelectorAll('.creator h2, .creator .lead')].map((e) => e.innerText).join(' | ')));
    await click('.creator [data-action="cancel"]'); await p.waitForTimeout(500);
    log.push('nach Abbruch', !!(await p.$('[data-testid="handover-office"]')));
    await click('[data-action="successor"][data-value="0"]'); await p.waitForTimeout(700); await shot('4-danach', '.reply');
    await click('[data-action="onCupSkip"]'); await p.waitForTimeout(500); await click('[data-action="onNewSeason"]'); await p.waitForTimeout(2500);
    const s = await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('sunday-league:career')); return { season: c.season, office: c.coach.office, name: c.coach.first, hired: c.hired?.name, eras: c.legacy.eras.length, offices: Object.keys(c.assembly.offices), chat: c.week.chat.filter((m) => /Spitze|Übergabemappe|head of the club|handover/.test(m.text)).map((m) => m.text) }; });
    log.push(JSON.stringify(s)); await p.screenshot({ path: `${dir}/${lang}-5-neue-saison.png` });
    await click('[data-action="area"][data-value="club"]'); await p.waitForTimeout(400); await click('[data-action="tab"][data-value="me"]'); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('[data-testid="past-clubs"] details')?.setAttribute('open', '')); await shot('6-du', '[data-testid="past-clubs"]');
    log.push('frühere Vereine', await p.evaluate(() => document.querySelector('[data-testid="past-clubs"]')?.innerText.slice(0, 300)));
    console.log(`== ${lang}\n${log.join('\n')}\nFehler ${errors.length} ${errors.slice(0, 3).join(' | ')}`); await p.close();
  })); await b.close();
})();
