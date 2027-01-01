// tvkurz.mjs <Server> <Ordner> <Spielstand> <name:breite:höhe:sprache>…: nur die Runde vor dem Anpfiff: Begrüßung, Experte
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, save, ...list] = process.argv.slice(2), S = '/tmp/claude-0/s/856900208832/scratchpad/', { NEWEST_ID } = await import(S + 'regie/reste/src/data/changelog.js');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), tag = save.split('/').pop().replace('.json', '');
for (const spec of list) { const [name, w, h, lang] = spec.split(':');
  const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), p = await ctx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message)); p.setDefaultTimeout(60000);
  await p.route(/render\/interview\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('on: false', 'on: true') }); });
  await p.goto(base + '/?notitle'); await p.evaluate(([id, sv, l]) => { localStorage.clear(); localStorage.setItem('sunday-league:lang', l); localStorage.setItem('sunday-league:fx', '0'); localStorage.setItem('sunday-league:seenChangelog', id); localStorage.setItem('sunday-league:career', sv); }, [NEWEST_ID, readFileSync(save, 'utf8'), lang]);
  await p.goto(`${base}/?notitle&debug&dauer=60&lang=${lang}`); await p.waitForFunction(() => globalThis.__sl && document.querySelector('.career button')); await p.waitForTimeout(600);
  await p.evaluate(() => (document.querySelector('.career [data-c="continue"]') ?? document.querySelector('.career button')).click()); await p.waitForTimeout(1200); await p.evaluate(() => document.querySelector('[data-tut="no"]')?.click());
  for (let i = 0; i < 4; i++) { await p.evaluate(() => (document.querySelector('[data-action="onCoach"]') ?? document.querySelector('.hub-actions button'))?.click()); await p.waitForTimeout(700); if (await p.evaluate(() => document.getElementById('club').hidden)) break; }
  await p.waitForFunction(() => __sl.match && document.getElementById('club').hidden); await p.waitForTimeout(1600); await p.screenshot({ path: `${out}/${tag}-${name}-${lang}-a.png` }); await p.click('#replay'); await p.waitForTimeout(1100); await p.screenshot({ path: `${out}/${tag}-${name}-${lang}-b.png` });
  console.log(spec, 'Runde', await p.evaluate(() => document.body.classList.contains('talking')), 'Platz', await p.evaluate(() => [__sl.match.pitch.id, JSON.stringify(__sl.view.interview?.talk.table)]), 'Draw Calls', await p.evaluate(() => __sl.renderer?.info?.render?.calls), 'Fehler', err.length, err[0] ?? ''); await ctx.close(); }
await b.close();
