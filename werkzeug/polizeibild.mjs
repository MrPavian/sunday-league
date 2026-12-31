// polizeibild.mjs <Dev-Server> <out.png> <venue> [vorfall] [Zeiten s,…] [zoom]: Vorfall in 3D, Bilder zu festen Zeiten nach dem Beginn, dazu Tempo und Weg der Besucher.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, venue, type = 'polizei', times = '0.6,2,4,6,8,10', zoom = '1.6'] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 560 } }), errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto(`${base}/?venue=${venue}&notitle&debug&dauer=120&seed=3&quality=ANDROID_MEDIUM`); await p.waitForFunction(() => globalThis.__sl?.match && globalThis.__sl?.view, null, { timeout: 60000 });
await p.addStyleTag({ content: '#shoutbar,#hud,.tutorial{visibility:hidden!important}' }); await p.evaluate(() => document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click());
await p.evaluate(([type, zoom]) => { const { rig, match } = __sl, place = rig.place.bind(rig), s = rig.setZoom.bind(rig); match.incidentPlan = { type, at: 0 }; globalThis.cam = [0, 0]; rig.place = () => { const v = match.visitors?.[0]; if (v) cam = [v.pos.x - 0.6, v.pos.z + 1]; place(cam[0], cam[1], 1); }; rig.setZoom = () => s(+zoom, 99); }, [type, zoom]);
await p.waitForFunction((t) => __sl.match.incident?.type === t, type, { timeout: 90000 }); const t0 = await p.evaluate(() => __sl.match.incident.t);
let i = 0, was = 0; for (const t of times.split(',').map(Number)) {
  await p.waitForFunction((t) => !__sl.match.incident || __sl.match.incident.t >= t, t, { timeout: 60000, polling: 16 }); if (await p.evaluate(() => !__sl.match.incident)) await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}_${i++}.png` });
  console.log(t, JSON.stringify(await p.evaluate(() => (__sl.match.visitors ?? []).map((v) => [v.id, +v.pos.x.toFixed(1), +v.pos.z.toFixed(1), +Math.hypot(v.vel?.x ?? 0, v.vel?.z ?? 0).toFixed(1), v.gesture ?? '-']))));
}
console.log('Fehler', errors.length, errors[0] ?? ''); await b.close();
