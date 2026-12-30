// Leute am Spielfeldrand (ROADMAP 80) im echten Spiel. node rand80.mjs <Dev-Server> <Ordner> <venue> <stage|-> <an|aus> "<name:x:z:zoom[:tat]>,…"
// tat: einwurf (Ball ins Seitenaus bei x z), verletzt (Spieler liegt), pause. Gibt Draw Calls, Dreiecke und Fehler aus.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, venue, stage, on, views] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 620 } }), errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await p.route('**/render/rim.js*', async (r) => { const q = await r.fetch(); await r.fulfill({ response: q, body: (await q.text()).replace(/RIM = \{ on: (true|false) \}/, `RIM = { on: ${on === 'an'} }`) }); });
await p.goto(`${base}/?venue=${venue}&notitle&debug&dauer=300&seed=4${stage !== '-' ? `&stage=${stage}` : ''}&quality=PC_HIGH`); await p.waitForFunction(() => globalThis.__sl?.match && globalThis.__sl?.crowd, null, { timeout: 60000 });
await p.addStyleTag({ content: '#shoutbar,#hud{visibility:hidden!important}' });
await p.evaluate(() => { const { rig } = __sl, place = rig.place.bind(rig), s = rig.setZoom.bind(rig); globalThis.cam = [0, 0, 1]; rig.place = () => place(cam[0], cam[1], 1); rig.setZoom = () => s(cam[2], 99); __sl.match.derby = true; __sl.crowd.setMatch(__sl.match); });
for (const v of views.split(',')) {
  const [name, x, z, zoom, tat, ax, az] = v.split(':');
  await p.evaluate((c) => (globalThis.cam = c), [+x, +z, +zoom]);
  if (tat === 'einwurf') await p.evaluate(([x, z]) => { const m = __sl.match; m.ball.holder = null; Object.assign(m.ball.pos, { x, y: 0.2, z }); Object.assign(m.ball.vel, { x: 0, y: 0, z: Math.sign(z) * 6 }); }, [+ax, +az]);
  if (tat === 'verletzt') await p.evaluate(([x, z]) => { const m = __sl.match, q = m.players.find((o) => o.role !== 'gk'); Object.assign(q.pos, { x, z }); Object.assign(q, { state: 'down', stateTimer: 60, mustLeave: true, knock: { kind: 'baender', out: true, time: m.time } }); }, [+ax, +az]);
  if (tat === 'pause') await p.evaluate(() => (__sl.match.phase = 'halftime'));
  for (let k = 0; k < (tat && tat !== 'pause' ? 3 : 1); k++) await p.waitForTimeout(tat ? 1500 : 900), await p.screenshot({ path: `${out}/${name}${tat && tat !== 'pause' ? k : ''}.png` });
}
const r = await p.evaluate(() => new Promise((res) => requestAnimationFrame(() => res([__sl.renderer.info.render.calls, __sl.renderer.info.render.triangles, __sl.crowd.rim?.length]))));
console.log(venue, stage, on, 'Draw Calls', r[0], 'Dreiecke', r[1], 'am Rand', r[2], 'Fehler', errors.length, errors.slice(0, 2).join(' | ')); await b.close();
