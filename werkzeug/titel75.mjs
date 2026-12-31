// Liegt im Titelbild etwas über den Knöpfen? node titel75.mjs <Server> <Ausgabeordner>
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, dir] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all([['de', 844, 390], ['en', 844, 390], ['en', 740, 360]].map(async ([lang, width, height]) => {
  const p = await (await b.newContext({ viewport: { width, height } })).newPage();
  await p.addInitScript((l) => { localStorage.setItem('sunday-league:lang', l); localStorage.setItem('sunday-league:fx', '0'); }, lang);
  await p.goto(`${base}/?lang=${lang}`); await p.waitForTimeout(6000);
  console.log(lang, width, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('#title button')].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return [e.textContent.trim().slice(0, 22), Math.round(r.y), Math.round(r.height), t && (e === t || e.contains(t)) ? 'frei' : `verdeckt: ${t?.className || t?.tagName}`]; }))));
  await p.screenshot({ path: `${dir}/titel_${lang}_${width}.png` });
}));
await b.close();
