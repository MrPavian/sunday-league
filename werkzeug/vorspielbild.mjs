// Szene vor dem Anpfiff (render/prelude.js) im echten Spiel: Bilder zu festen Zeiten und wann der Ball rollt. node vorspielbild.mjs <Server> <out-Präfix> <venue> <seed> <an|aus> [Zeiten ms,…] [tippen nach ms] [Zoom]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, venue, seed, on, times = '300,1500,2700,3500,4500,5500', tap = '0', zoom = '1'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1000, height: 560 } });
p.on('pageerror', (e) => console.log('Fehler', e.message));
await p.route('**/player/motion.js*', async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace(/prelude: (true|false)/, `prelude: ${on === 'an'}`) }); });
await p.goto(`${base}/?venue=${venue}&notitle&debug&dauer=60&seed=${seed}`); await p.waitForFunction(() => globalThis.__sl?.match, null, { timeout: 60000 });
await p.evaluate(() => { const t0 = performance.now(); globalThis.__los = globalThis.__ball = null; const f = () => { const m = __sl.match; if (m.time > 0 && __los == null) __los = performance.now() - t0; if (m.setPiece?.taken || m.phase === 'play') __ball ??= performance.now() - t0; if (!__ball) requestAnimationFrame(f); }; f(); });
const t0 = Date.now(); if (+tap) setTimeout(() => p.mouse.click(500, 300).catch(() => {}), +tap);
if (!+tap) for (const [i, t] of times.split(',').entries()) { await p.waitForTimeout(Math.max(0, +t - (Date.now() - t0))); await p.screenshot({ path: `${out}_${i}.png`, clip: { x: 500 - 500 / zoom, y: 280 - 280 / zoom, width: 1000 / zoom, height: 560 / zoom } }); }
await p.waitForFunction(() => globalThis.__ball, null, { timeout: 30000 }).catch(() => {});
console.log(venue, on, +tap ? `getippt nach ${tap} ms` : '', await p.evaluate(() => `Simulation ab ${Math.round(__los)} ms, Ball rollt ab ${Math.round(__ball)} ms`)); await b.close();
