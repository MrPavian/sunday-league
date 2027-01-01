// topfbild.mjs <Server> <Ordner> <kind:name:breite:höhe:sprache>…: Saison → Pokal mit Lostöpfen, zu und aufgeklappt
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, ...list] = process.argv.slice(2); const S = '/tmp/claude-0/s/856900208832/scratchpad/', { NEWEST_ID } = await import(S + 'regie/reste/src/data/changelog.js');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const spec of list) { const [kind, name, w, h, lang] = spec.split(':');
  const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), p = await ctx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message)); p.setDefaultTimeout(15000);
  await p.route(/career\/eurocoef\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('on: false', 'on: true') }); });
  await p.goto(base + '/?notitle'); await p.evaluate(([id, save, l]) => { localStorage.clear(); localStorage.setItem('sunday-league:lang', l); localStorage.setItem('sunday-league:fx', '0'); localStorage.setItem('sunday-league:seenChangelog', id); localStorage.setItem('sunday-league:career', save); }, [NEWEST_ID, readFileSync(`${S}topf_${kind}.json`, 'utf8'), lang]);
  await p.goto(`${base}/?notitle&debug&lang=${lang}`); await p.waitForTimeout(1500); await p.evaluate(() => (document.querySelector('.career [data-c="continue"]') ?? document.querySelector('.career button')).click()); await p.waitForTimeout(1800);
  await p.evaluate(() => document.querySelector('[data-tut="no"]')?.click());
  await p.evaluate(() => document.querySelector('[data-action="area"][data-value="season"]')?.click()); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('[data-action="tab"][data-value="cup"]')?.click()); await p.waitForTimeout(500);
  const el = await p.$('[data-testid="euro-pots"]'); if (!el) { console.log(spec, 'keine Töpfe gefunden', err); await p.screenshot({ path: `${out}/${kind}-${name}-fehlt.png` }); await ctx.close(); continue; }
  await p.evaluate(() => document.querySelector('[data-testid="euro-pots"]').closest('section, .cup, div').scrollIntoView()); await p.screenshot({ path: `${out}/${kind}-${name}-${lang}-0.png` });
  await p.evaluate(() => { const d = document.querySelector('[data-testid="euro-pots"]'); d.open = true; d.scrollIntoView(); }); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/${kind}-${name}-${lang}-1.png` });
  console.log(spec, JSON.stringify(await p.evaluate(() => { const d = document.querySelector('[data-testid="euro-pots"]'); return { breite: [d.scrollWidth, d.clientWidth, document.documentElement.scrollWidth, innerWidth], punkte: [...d.querySelectorAll('li')].length, eigen: d.querySelector('li.mine')?.textContent, abgeschnitten: [...d.querySelectorAll('li')].filter((e) => e.scrollWidth > e.clientWidth + 1).length }; })), 'Fehler', err.length, err[0] ?? ''); await ctx.close(); }
await b.close();
