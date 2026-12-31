// Licht-Varianten ohne Dateiänderung: ersetzt im ausgelieferten lighting.js (oder DATEI=textures.js) eine Zeile. node lichtprobe.mjs <Server> <png> <venue> <zeit:wetter> <sx> <Datei mit JSON [[Name, alt, neu], …]>
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, v, zw, sx, file] = process.argv.slice(2), [zeit, w] = zw.split(':');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(JSON.parse(readFileSync(file, 'utf8')).map(async ([name, a, n], i) => { const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('pageerror', (e) => console.log('Fehler', e.message));
  await p.route(`**/src/render/${process.env.DATEI ?? 'lighting.js'}*`, async (r) => { const res = await r.fetch(), t = await res.text(); if (a && !t.includes(a)) console.log('nicht gefunden', name); await r.fulfill({ response: res, body: a ? t.replace(a, n) : t }); });
  await p.goto(`${base}/?venue=${v}&notitle&debug&seed=3&zeit=${zeit}&wetter=${w}&quality=PC_HIGH`); await p.waitForFunction(() => globalThis.__sl?.match, null, { timeout: 70000 }); await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important }' });
  await p.evaluate((sx) => { const { rig, match: m } = __sl, f = rig.follow; rig.follow = (x, z, dt, bo) => { rig.snap = true; f.call(rig, sx * m.pitch.halfLength, 0, dt, bo); }; }, +sx); await p.waitForTimeout(1200); await p.screenshot({ path: `${out}_${i}.png` }); }));
await b.close();
