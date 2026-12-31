// Taktik-Blatt im Spiel am Handy: node blatt61.mjs <Server> <Ordner> <name:b:h>
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, size] = process.argv.slice(2);
const [name, w, h] = size.split(':');
const { NEWEST_ID } = await import('/tmp/claude-0/s/856900208832/scratchpad/regie/reste/src/data/changelog.js');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DSF ?? 1), hasTouch: true, isMobile: true, locale: 'de-DE' });
await ctx.addInitScript((id) => { localStorage.setItem('sunday-league:lang', 'de'); localStorage.setItem('sunday-league:fx', '0'); localStorage.setItem('sunday-league:seenChangelog', id); localStorage.setItem('sunday-league:coachlevel', 'profi'); }, NEWEST_ID);
const p = await ctx.newPage();
p.setDefaultTimeout(30000);
await p.goto(`${base}/?venue=grossfeld&notitle&trainer&debug&dauer=60&seed=3&quality=ANDROID_LOW`);
await p.waitForSelector('[data-tap="plan"]', { state: 'visible' });
await p.waitForTimeout(1500);
await p.click('[data-tap="plan"]');
await p.waitForTimeout(900);
await p.screenshot({ path: `${out}/${name}-blatt.png` });
console.log(name, await p.evaluate(() => { const r = document.querySelector('.plan-panel'); const s = [r, ...r.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)); return s.map((e) => `${e.className}: ${(e.scrollHeight / e.clientHeight).toFixed(1)} Bildschirme`).join(' | ') + ` · ${[...r.querySelectorAll('button')].filter((e) => e.offsetWidth).length} Knöpfe`; }));
await b.close();
