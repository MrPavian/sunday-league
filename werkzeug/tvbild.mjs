// tvbild.mjs <Server> <Ordner> <Spielstand> <name:breite:höhe:sprache>…: Runde vor dem Anpfiff, Seitenwahl danach, Runde oder Interview nach dem Abpfiff, Zeitung
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, save, ...list] = process.argv.slice(2), S = '/tmp/claude-0/s/856900208832/scratchpad/', { NEWEST_ID } = await import(S + 'regie/reste/src/data/changelog.js');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), tag = save.split('/').pop().replace('.json', '');
await Promise.all(list.map(async (spec) => { const [name, w, h, lang] = spec.split(':'), log = [];
  const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), p = await ctx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message)); p.setDefaultTimeout(60000);
  await p.route(/render\/interview\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('on: false', 'on: true') }); });
  if (process.env.ZEITUNG) await p.route(/career\/mondaypaper\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('on: false', 'on: true') }); });
  await p.goto(base + '/?notitle'); await p.evaluate(([id, sv, l]) => { localStorage.clear(); localStorage.setItem('sunday-league:lang', l); localStorage.setItem('sunday-league:fx', '0'); localStorage.setItem('sunday-league:seenChangelog', id); localStorage.setItem('sunday-league:career', sv); }, [NEWEST_ID, readFileSync(save, 'utf8'), lang]);
  await p.goto(`${base}/?notitle&debug&dauer=60&lang=${lang}`); await p.waitForFunction(() => globalThis.__sl && document.querySelector('.career button')); await p.waitForTimeout(800);
  await p.evaluate(() => (document.querySelector('.career [data-c="continue"]') ?? document.querySelector('.career button')).click()); await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelector('[data-tut="no"]')?.click()); await p.waitForTimeout(300);
  const st = () => p.evaluate(() => { const t = __sl.view?.interview?.talk; return { talk: document.body.classList.contains('talking'), card: document.getElementById('replay').hidden ? null : document.querySelector('#replay b').textContent + ': ' + document.querySelector('#replay span').textContent, btn: document.querySelector('#replay button').textContent, phase: __sl.match?.phase, t: __sl.match?.time, table: t?.table ? [t.table.x, t.table.z, t.table.name] : null, leute: t?.people.length, prelude: !!__sl.view?.prelude, end: !document.getElementById('end').hidden, kopf: document.querySelector('#end .masthead')?.textContent }; });
  const shot = async (k) => { await p.waitForTimeout(900); await p.screenshot({ path: `${out}/${tag}-${name}-${lang}-${k}.png` }); };
  for (let i = 0; i < 4; i++) { await p.evaluate(() => (document.querySelector('[data-action="onCoach"]') ?? document.querySelector('.hub-actions button'))?.click()); await p.waitForTimeout(900); if (await p.evaluate(() => document.getElementById('club').hidden)) break; }
  await p.waitForFunction(() => __sl.match && document.getElementById('club').hidden); await p.waitForTimeout(600); log.push(['davor', await st()]); await shot('0');
  for (let i = 1; (await st()).talk && i < 9; i++) { await p.click('#replay'); await p.waitForTimeout(350); const s = await st(); log.push(['  weiter', s.card ?? '–']); if (i === 1 || i === 3) await shot(i); }
  await p.waitForTimeout(500); log.push(['danach', await st()]); await shot('5');
  await p.evaluate(() => { const { match: m, regie: r, view } = __sl; view.prelude = null; for (let i = 0; i < 2e5 && m.time < m.duration * 0.96 && m.phase !== 'ended'; i++) r.next().events.length = 0; });
  await p.evaluate(() => document.querySelector('#halfpanel button.primary, #halfpanel [data-action="go"], #halfpanel button:last-of-type')?.click());
  await p.waitForFunction(() => document.body.classList.contains('talking') || !document.getElementById('end').hidden, null, { timeout: 90000 }).catch(() => {}); log.push(['Abpfiff', await st()]); await shot('6');
  for (let i = 1; (await st()).talk && i < 10; i++) { await p.click('#replay'); await p.waitForTimeout(350); const s = await st(); log.push(['  weiter', s.card ?? '–']); if (i === 3) await shot('7'); }
  await p.waitForTimeout(500); log.push(['Zeitung', await st()]); await shot('8');
  console.log(`${tag} ${spec} Fehler ${err.length} ${err.slice(0, 2).join(' | ')}\n` + log.map(([a, s]) => `  ${a}: ${typeof s === 'string' ? s : JSON.stringify(s)}`).join('\n')); await ctx.close(); }));
await b.close();
