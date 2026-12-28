// Bilder vom Rand im echten Spiel. node randbild.mjs <Dev-Server> <out.png> <venue> <an|aus> "<Szene>,…" [Kamera x z zoom]
// Szenen: schal (Anpfiff), tor (Team 0 trifft), tor3 (3 s danach), welle, trainer (Reihe von 4 Bildern)
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, venue, on, scenes, cx = '0', cz = '-30', zoom = '1'] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1100, height: 620 } }), errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.route('**/player/motion.js*', async (r) => { const q = await r.fetch(); await r.fulfill({ response: q, body: (await q.text()).replace(/edge: (true|false)/, `edge: ${on === 'an'}`) }); });
await p.goto(`${base}/?venue=${venue}&notitle&debug&dauer=300&seed=2`); await p.waitForFunction(() => globalThis.__sl?.match && globalThis.__sl?.crowd, null, { timeout: 60000 });
await p.addStyleTag({ content: '#shoutbar,#hud{visibility:hidden!important}' });
await p.evaluate(([x, z, zoom]) => { const { rig, match, crowd } = __sl; const place = rig.place.bind(rig); rig.place = () => place(x, z, 1); const s = rig.setZoom.bind(rig); s(zoom, 99); rig.setZoom = () => s(zoom, 99); match.crowd = 50000; crowd.setMatch(match); }, [+cx, +cz, +zoom]);
let n = 0; const shot = async () => p.screenshot({ path: `${out}_${n++}.png` });
for (const s of scenes.split(',')) {
  if (s === 'schal') await p.waitForTimeout(1500), await shot();
  if (s === 'tor') await p.evaluate(() => { const m = __sl.match; __sl.crowd.handleEvents({ ...m, players: m.players, events: [{ type: 'goal', team: 0 }] }); }), await p.waitForTimeout(1300), await shot();
  if (s === 'tor3') await p.waitForTimeout(2600), await shot();
  if (s === 'welle') { await p.waitForTimeout(6500); await p.evaluate(() => { const m = __sl.match; Object.assign(m, { half: 2, score: [3, 0], time: m.duration * 0.86 }); }); for (let i = 0; i < 200; i++) { await p.waitForTimeout(200); const st = await p.evaluate(([x]) => { const c = __sl.crowd; return Array.from({ length: c.shown }, (_, i) => i).filter((i) => c.type[i] === 14 && c.until[i] > c.time && c.slots[i].z < 0 && Math.abs(c.slots[i].x - x) < 14).length; }, [+cx]); if (st > 4) { await shot(); break; } } }
  if (s === 'trainer') for (let i = 0; i < 4; i++) await shot(), await p.waitForTimeout(3500);
}
if (scenes.includes('welle')) console.log('Welle lief:', await p.evaluate(() => __sl.crowd.waved), 'Minute', await p.evaluate(() => (__sl.match.time / __sl.match.duration) * 90)); console.log(venue, on, 'Bilder', n, 'Fehler:', errs.join(' | ') || 'keine', JSON.stringify(await p.evaluate(() => ({ leute: __sl.crowd.shown, bank: __sl.crowd.crew, tris: __sl.renderer?.info.render.triangles, rufe: __sl.renderer?.info.render.calls })))); await b.close();
