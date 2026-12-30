// Draw Calls und Dreiecke wie scripts/e2e/modes.mjs budget. node budget80.mjs <Dev-Server> <an|aus> <Qualität> <venue[&stage=…]>,…
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, on, quality, list] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const venue of list.split(',')) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  await p.route('**/render/rim.js*', async (r) => { const q = await r.fetch(); await r.fulfill({ response: q, body: (await q.text()).replace(/RIM = \{ on: (true|false) \}/, `RIM = { on: ${on === 'an'} }`) }); });
  await p.goto(`${base}/?venue=${venue}&notitle&trainer&debug&dauer=60&seed=4&quality=${quality}&tiger=1`); await p.waitForFunction(() => globalThis.__sl?.crowd, null, { timeout: 60000 }); await p.waitForTimeout(3000);
  if (/stadion|tribuene|stage/.test(venue)) await p.evaluate(() => __sl.crowd.setShown(__sl.crowd.n)), await p.waitForTimeout(500);
  const r = await p.evaluate(() => new Promise((res) => requestAnimationFrame(() => res([__sl.renderer.info.render.calls, __sl.renderer.info.render.triangles, __sl.crowd.rim?.length]))));
  console.log(venue, on, quality, ...r); await p.close();
}
await b.close();
