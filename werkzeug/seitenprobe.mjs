import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 844, height: 390 } }), err = [];
p.on('pageerror', (e) => err.push(e.message)); p.on('response', (r) => r.status() >= 400 && err.push(r.status() + ' ' + r.url()));
await p.addInitScript(() => localStorage.setItem('sunday-league:lang', 'de'));
await p.goto(process.argv[2]); await p.waitForTimeout(4000);
console.log(await p.title(), '|', (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 160), '| Fehler', JSON.stringify(err)); await b.close();
