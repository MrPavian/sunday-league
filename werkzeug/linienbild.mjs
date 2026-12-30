// Linien aus der Nähe: Ausschnitt Strafraum/Mittelkreis mit Filter nearest/linear. node linienbild.mjs <Server> <out-Präfix> <venue> [quality]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, v, q = 'PC_HIGH'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('pageerror', (e) => console.log('Fehler', e.message));
await p.goto(`${base}/?venue=${v}&notitle&debug&seed=3&zeit=tag&wetter=sonne&quality=${q}`); await p.waitForFunction(() => globalThis.__sl?.match, null, { timeout: 60000 });
await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important }' });
console.log(await p.evaluate(() => Object.keys(__sl).join(',')));
for (const [k, filt] of [['nearest', 1003], ['linear', 1006]]) for (const [n, fx] of [['mitte', 0], ['tor', -0.8]]) {
  const info = await p.evaluate(([f, fx]) => { const { rig, match: m } = __sl; rig.__f ??= rig.follow; rig.follow = (x, z, dt, bo) => { rig.snap = true; rig.__f.call(rig, fx * m.pitch.halfLength, 0, dt, bo); }; const L = []; const sc = __sl.scene ?? __sl.view?.scene ?? __sl.view?.root; sc?.traverse((o) => { const t = o.material?.map; if (t?.image?.width > 900) { t.minFilter = f; t.needsUpdate = true; L.push(`${t.image.width}x${t.image.height}`); } }); return L.join(' '); }, [filt, fx]);
  await p.waitForTimeout(700); await p.screenshot({ path: `${out}_${k}_${n}.png` }); console.log(k, n, info); }
await b.close();
