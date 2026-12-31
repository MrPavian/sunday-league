// Einstellungen → Ton: Voreinstellung und Hinweise zum Stadionsprecher, Text nicht abgeschnitten. node einstell82.mjs <Server> <Ausgabeordner>
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, dir] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(['de', 'en'].map(async (lang) => {
  const p = await (await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1 })).newPage(), err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.addInitScript((l) => { localStorage.setItem('sunday-league:lang', l); localStorage.setItem('sunday-league:fx', '0'); }, lang);
  await p.goto(`${base}/?lang=${lang}`); await p.waitForTimeout(2500);
  const click = (re) => p.evaluate((re) => { const r = new RegExp(re, 'i'), e = [...document.querySelectorAll('button')].find((x) => x.offsetParent && (r.test(x.textContent) || r.test(x.getAttribute('aria-label') ?? '') || r.test(x.title))); e?.click(); return !!e; }, re);
  const a = [await click('Einstellungen|Settings')]; await p.waitForTimeout(500); a.push(await click('Ton & Vib|Sound & vib')); await p.waitForTimeout(400);
  console.log(lang, a, JSON.stringify(await p.evaluate(() => { const on = [...document.querySelectorAll('[data-action="announcer"]')].map((x) => x.textContent + (x.classList.contains('active') ? '*' : '')); const h = [...document.querySelectorAll('.hint')].map((x) => x.textContent).filter((t) => /60 (Zusch|spect)|KI-erz.*Sprecher|Sprecher ist|announcer is/.test(t)); document.querySelector('[data-action="announcer"]')?.scrollIntoView({ block: 'center' }); return { on, h }; })), err.join() || 'keine Fehler');
  await p.screenshot({ path: `${dir}/ton_${lang}.png` });
}));
await b.close();
