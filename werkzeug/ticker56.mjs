// Bilder der neuen Fragen im Liveticker: node ticker56.mjs <Dev-Server> <Ordner>. Wetter Hitze und viele Verletzungen nur im Browser ersetzt.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out] = process.argv.slice(2);
const root = '/tmp/claude-0/s/856900208832/scratchpad/messen/tick56/scripts/e2e/lib.mjs';
const lib = await import(root);
const { NEWEST_ID: NEWEST } = await import(root.replace('scripts/e2e/lib.mjs', 'src/data/changelog.js'));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const seen = new Set();
const errors = [];
async function run(name, vp, seedTry) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, locale: 'de-DE' });
  await ctx.addInitScript((id) => { localStorage.setItem('sunday-league:lang', 'de'); localStorage.setItem('sunday-league:fx', '0'); localStorage.setItem('sunday-league:seenChangelog', id); }, NEWEST);
  const p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await p.route('**/src/career/weather.js*', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace(/let temp = Math/, "id = 'hitze'; let temp = Math") });
  });
  await p.route('**/src/sim/knocks.js*', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace(/export const injuryScale = [^;]+;/, 'export const injuryScale = () => 14;') });
  });
  await p.goto(base);
  await p.waitForTimeout(2000);
  await p.screenshot({ path: `${out}/start.png` });
  await lib.newCareer(p);
  await p.waitForSelector('[data-action="onSimulate"]', { state: 'attached', timeout: 20000 });
  for (let g = 0; g < 4 && seen.size < 3; g++) {
    await p.evaluate(() => document.querySelector('[data-action="onSimulate"]')?.click());
    for (let i = 0; i < 400; i++) {
      await p.waitForTimeout(150);
      const st = await p.evaluate(() => {
        const t = document.querySelector('#ticker');
        if (!t || t.hidden) return null;
        const sp = t.querySelector('[data-action="speed"]');
        if (sp && /1×/.test(sp.textContent)) sp.click();
        const dec = t.querySelector('.decision')?.getBoundingClientRect();
        return { sicht: dec ? `${Math.round(dec.top)}–${Math.round(dec.bottom)} von ${innerHeight}` : '', q: t.querySelector('.decision')?.innerText ?? '', done: !!t.querySelector('[data-action="done"]') };
      });
      if (!st) break;
      const kind = /Trinkpause|lässt trinken/.test(st.q) ? 'trinkpause' : /kann nicht weiter|muss raus\. Wen/.test(st.q) ? 'verletzt' : /Zeit von der Uhr/.test(st.q) ? 'zeitspiel' : null;
      if (kind && !seen.has(kind)) {
        seen.add(kind);
        await p.screenshot({ path: `${out}/${name}-${kind}.png` });
        console.log(name, kind, st.sicht, '|', st.q.replace(/\n+/g, ' / ').slice(0, 400));
      }
      await p.evaluate(() => document.querySelector('#ticker .decision button, #ticker [data-action="done"]')?.click());
      if (st.done) { await p.waitForTimeout(800); break; }
    }
    for (let i = 0; i < 25 && !(await p.$('[data-action="onSimulate"]')); i++) {
      await p.evaluate(() => (document.querySelector('.career [data-c="continue"]') ?? document.querySelector('.report [data-action="continue"], .career .primary'))?.click());
      await p.waitForTimeout(500);
    }
  }
  await ctx.close();
}
const [n, w, h] = (process.argv[4] ?? 'quer:844:390').split(':');
await run(n, { width: +w, height: +h });
console.log('gesehen:', [...seen].join(', '), '| Seitenfehler:', errors.length, errors.slice(0, 2));
await b.close();
