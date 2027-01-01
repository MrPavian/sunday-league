// tvort.mjs <Server> <Ordner> <venue:stage:breite:höhe>…: Runde nach dem Abpfiff ohne Karriere (Tisch erzwungen), Platz, Nachbarn und Draw Calls
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, ...list] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const spec of list) { const [venue, stage, w, h] = spec.split(':');
  const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), p = await ctx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message)); p.setDefaultTimeout(60000);
  await p.addInitScript(() => localStorage.setItem('sunday-league:fx', '0'));
  await p.route(/render\/(interview|tvtable)\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('on: false', 'on: true').replace('share: 1 / 3', 'share: 2') }); });
  await p.goto(`${base}/?venue=${venue}&notitle&debug&trainer&dauer=60&seed=4${stage ? `&stage=${stage}` : ''}`); await p.waitForFunction(() => globalThis.__sl?.match); await p.waitForTimeout(500);
  await p.evaluate(() => { const { match: m, regie: r, view } = __sl; view.prelude = null; for (let i = 0; i < 2e5 && m.time < m.duration * 0.97 && m.phase !== 'ended'; i++) r.next().events.length = 0; });
  await p.evaluate(() => document.querySelector('#halfpanel button:last-of-type')?.click());
  await p.waitForFunction(() => document.body.classList.contains('talking') || !document.getElementById('end').hidden, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/ort-${venue}${stage ?? ''}-${w}.png` });
  console.log(spec, JSON.stringify(await p.evaluate(() => { const t = __sl.view.interview?.talk, s = __sl.view.crowd?.slots ?? []; return { tisch: t?.table && [t.table.x, t.table.z], gast: t?.guest, naechste: t?.table && s.map((o) => [+(o.x - t.table.x).toFixed(1), +(o.z - t.table.z).toFixed(1), o.rim ?? (o.coach ? 'trainer' : o.team != null ? 'bank' : 'fan')]).filter((o) => Math.hypot(o[0], o[1]) < 3).slice(0, 6), calls: __sl.renderer?.info?.render?.calls }; })), 'Fehler', err.length, err[0] ?? ''); await ctx.close(); }
await b.close();
