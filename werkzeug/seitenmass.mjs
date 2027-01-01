// Misst die Seite „Du“ (Präsident) auf dem Handy: Höhe, Karten, Knöpfe, Wörter. node seitenmass.mjs <URL> <Spielstand.json> <Bildpräfix>
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [, , url, file, shot] = process.argv; const raw = readFileSync(file, 'utf8');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await ctx.addInitScript((r) => { if (!localStorage.getItem('sunday-league:career')) localStorage.setItem('sunday-league:career', r); localStorage.setItem('sunday-league:fx', '0'); }, raw);
const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url + '/?lang=de&notitle'); await p.locator('[data-c="continue"]').first().waitFor(); await p.waitForTimeout(600); await p.evaluate(() => { document.querySelector('#whatsnew-sheet')?.remove(); document.querySelectorAll('.ui-scrim,.scrim').forEach((e) => e.remove()); document.querySelector('[data-c="continue"]').click(); });
const click = async (a, v) => { await p.evaluate(([a, v]) => document.querySelector(`[data-action="${a}"][data-value="${v}"]`)?.click(), [a, v]); await p.waitForTimeout(300); };
await p.waitForTimeout(1500);
const measure = () => p.evaluate(() => {
  const sc = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY)).sort((a, b) => b.scrollHeight - a.scrollHeight)[0] ?? document.scrollingElement;
  const vis = (e) => e.offsetParent !== null; const txt = sc.innerText ?? '';
  return { hoehe: sc.scrollHeight, schirme: +(sc.scrollHeight / innerHeight).toFixed(1), karten: [...sc.querySelectorAll('section')].filter(vis).map((s) => [s.querySelector('h3,h4')?.innerText?.split('\n')[0] ?? s.dataset.testid ?? '?', s.offsetHeight]), knoepfe: [...sc.querySelectorAll('button')].filter(vis).length, woerter: txt.split(/\s+/).length };
});
const show = async (name) => { const m = await measure(); console.log(name, m.hoehe + 'px', m.schirme + ' Bildschirme', m.knoepfe + ' Knöpfe', m.woerter + ' Wörter', m.karten.length + ' Karten'); console.log('   ', m.karten.map(([t, h]) => `${t} ${h}`).join(' | ')); await p.screenshot({ path: `${shot}-${name}.png` }); };
await show('start');
for (const [area, tab] of [['club', 'me'], ['club', 'cash'], ['club', 'leben'], ['club', 'anlage']]) { await click('area', area); await click('tab', tab); await show(tab); }
console.log('Fehler', errs.length, errs.slice(0, 2)); await b.close();
