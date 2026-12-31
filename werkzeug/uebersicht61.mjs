// Alle Vereinsseiten vermessen und fotografieren: node uebersicht61.mjs <Dev-Server> <Ordner> <name:breite:höhe[:touch]>
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, size] = process.argv.slice(2);
const [name, w, h] = size.split(':');
const repo = '/tmp/claude-0/s/856900208832/scratchpad/regie/reste/';
const { NEWEST_ID: NEWEST } = await import(repo + 'src/data/changelog.js');
const SAVE = readFileSync(process.env.SAVE ?? repo + 'scripts/e2e/old-save.json', 'utf8');
const PAGES = [['home', null], ['team', 'squad'], ['team', 'transfers'], ['team', 'lineup'], ['team', 'training'], ['season', 'table'], ['season', 'fixtures'], ['season', 'cup'], ['club', 'cash'], ['club', 'leben'], ['club', 'kit'], ['club', 'me'], ['pub', null], ['phone', null]];
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DSF ?? 1), hasTouch: true, isMobile: true, locale: 'de-DE' });
const p = await ctx.newPage();
p.setDefaultTimeout(15000);
await p.goto(base);
await p.evaluate(([id, save]) => { localStorage.clear(); localStorage.setItem('sunday-league:lang', 'de'); localStorage.setItem('sunday-league:fx', '0'); localStorage.setItem('sunday-league:seenChangelog', id); localStorage.setItem('sunday-league:career', save); }, [NEWEST, SAVE]);
await p.goto(base);
await p.waitForTimeout(1500);
await p.evaluate(() => (document.querySelector('.career [data-c="continue"]') ?? document.querySelector('.career button')).click());
await p.waitForTimeout(1500);
for (const [area, tab] of PAGES.filter(([a, t]) => !process.env.NUR || process.env.NUR.split(',').includes(t ?? a))) {
  await p.evaluate(([a, t]) => { document.querySelector(`[data-action="area"][data-value="${a}"]`)?.click(); if (t) document.querySelector(`[data-action="tab"][data-value="${t}"]`)?.click(); }, [area, tab]);
  await p.waitForTimeout(350);
  const m = await p.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const root = document.querySelector('#club');
    // die Fläche, die gerollt wird
    const scr = [...root.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)).sort((x, y) => y.scrollHeight - x.scrollHeight)[0] ?? root;
    const box = scr.getBoundingClientRect();
    const sizes = {};
    const walk = document.createTreeWalker(scr, NodeFilter.SHOW_TEXT);
    let words = 0, small = 0, cut = 0;
    while (walk.nextNode()) {
      const t = walk.currentNode.textContent.trim(), e = walk.currentNode.parentElement;
      if (!t || !vis(e)) continue;
      const fs = parseFloat(getComputedStyle(e).fontSize);
      const n = t.split(/\s+/).length;
      words += n; sizes[fs] = (sizes[fs] ?? 0) + n; if (fs < 12) small += n;
    }
    const btn = [...scr.querySelectorAll('button, a, select, input')].filter(vis);
    for (const e of btn) if (e.scrollWidth > e.clientWidth + 2) cut++;
    return { bilder: +(scr.scrollHeight / Math.max(1, box.height)).toFixed(1), flaeche: Math.round((box.height / innerHeight) * 100), woerter: words, klein: small, schriften: Object.keys(sizes).length, knoepfe: btn.length, winzig: btn.filter((e) => { const r = e.getBoundingClientRect(); return r.height < 40 || r.width < 40; }).length, abgeschnitten: cut, quer: scr.scrollWidth > scr.clientWidth + 2 };
  });
  console.log([name, area, tab ?? '-', m.bilder, m.flaeche + '%', m.woerter, m.klein, m.schriften, m.knoepfe, m.winzig, m.abgeschnitten, m.quer ? 'QUER' : ''].join('\t'));
  await p.screenshot({ path: `${out}/${name}-${area}${tab ? '-' + tab : ''}.png` });
}
await b.close();
