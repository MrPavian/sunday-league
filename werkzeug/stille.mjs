import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out] = process.argv.slice(2);
const b = await chromium.launch();
await Promise.all(['hinterhof', 'sportplatz', 'grossfeld'].map(async (v) => {
  const p = await b.newPage({ viewport: { width: 800, height: 360 } }); const err = [];
  p.on('pageerror', (e) => err.push(e.message));
  await p.goto(`${base}/?venue=${v}&notitle&debug&trainer&dauer=60&seed=4&stille=Erwin%20Probst&quality=ANDROID_LOW`);
  await p.waitForSelector('#silence:not([hidden])', { timeout: 60000 }); await p.waitForTimeout(3000);
  await p.screenshot({ path: `${out}/${v}.png` });
  await p.waitForFunction(() => document.querySelector('#silence')?.hidden, null, { timeout: 60000 }); await p.waitForTimeout(5000);
  await p.screenshot({ path: `${out}/${v}-danach.png` });
  console.log(v, 'Fehler', err);
}));
await b.close();
