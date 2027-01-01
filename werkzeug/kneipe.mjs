// Kneipe alt/neu: dieselbe Sekunde mit zwei Fassungen von Modulen. node kneipe.mjs <Server> <Ordner> <Varianten.json>; läuft im Worktree $N/regie/reste
import { createRequire } from 'node:module'; import { mkdirSync, readFileSync } from 'node:fs'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { createCareer } = await import(process.cwd() + '/src/career/career.js');
const [base, out, vf] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), save = JSON.stringify(createCareer({ seed: 5 })); mkdirSync(out, { recursive: true });
await Promise.all(Object.entries(JSON.parse(readFileSync(vf, 'utf8'))).map(async ([name, rep]) => {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 } });
  await c.addInitScript(() => { let q = [], now = 0, id = 0; window.requestAnimationFrame = (f) => (q.push([++id, f]), id); window.cancelAnimationFrame = (i) => (q = q.filter((x) => x[0] !== i)); window.__real = performance.now.bind(performance); performance.now = () => now; window.__tick = (dt) => { now += dt; const l = q; q = []; for (const [, f] of l) f(now); }; let s = 7; Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647); try { localStorage.setItem('sunday-league:lang', 'de'); } catch {} });
  await c.addInitScript((s) => { localStorage.setItem('sunday-league:career', s); }, save);
  const p = await c.newPage(); p.on('pageerror', (e) => console.log(name, 'Fehler', e.message));
  for (const file of new Set(rep.map((r) => r[0]))) await p.route(new RegExp(`${file.replace('.', '\\.')}(\\?|$)`), async (r) => { const res = await r.fetch(); let x = await res.text(); for (const [f, a, n] of rep) if (f === file) { if (!x.includes(a)) console.log(name, 'fehlt', a); x = x.replaceAll(a, n); } await r.fulfill({ response: res, body: x }); });
  await p.goto(base + '/?notitle&debug&quality=ANDROID_MEDIUM'); await p.waitForFunction(() => globalThis.__sl, null, { timeout: 60000 });
  const tick = (n) => p.evaluate((n) => { for (let i = 0; i < n; i++) __tick(16.7); }, n);
  await tick(5); await p.evaluate(() => document.querySelector('.career [data-c="continue"]').click()); await tick(30); await p.waitForTimeout(800); await tick(5);
  await p.evaluate(() => document.querySelector('[data-action="area"][data-value="pub"]').click()); await tick(60); await p.waitForTimeout(500); await tick(10);
  console.log(name, JSON.stringify(await p.evaluate(() => [!!document.querySelector('[data-pub-stage]'), __sl.renderer.info.render.calls, __sl.renderer.info.render.triangles]))); await p.evaluate(() => { __tick(0.001); });
  await p.addStyleTag({ content: 'dialog, .modal, .sheet, [role="dialog"], .overlay { display: none !important }' }); console.log(name, await p.evaluate(() => document.elementsFromPoint(640, 420).slice(0, 6).map((e) => e.tagName + '.' + e.className).join(' < ')));
  await p.screenshot({ path: `${out}/kneipe-${name}.png` }); await c.close(); })); await b.close();
