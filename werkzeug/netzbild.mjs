// Ball ins Netz schießen und drei Bilder machen: node netzbild.mjs <Server> <out-Präfix> <venue> <quality> [zeit] [wetter]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, v, q, zeit = 'tag', w = 'sonne'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('pageerror', (e) => console.log('Fehler', e.message));
await p.goto(`${base}/?venue=${v}&notitle&debug&seed=3&zeit=${zeit}&wetter=${w}&quality=${q}`); await p.waitForFunction(() => globalThis.__sl?.match?.phase === 'play', null, { timeout: 60000 });
await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important }' });
await p.evaluate(() => { const { rig, match: m } = __sl, hl = m.pitch.halfLength, f = rig.follow; rig.follow = (x, z, dt, bo) => { rig.snap = true; f.call(rig, -hl, 0, dt, bo); }; const gk = m.players.find((k) => k.role === 'gk' && k.pos.x < 0); gk.pos.z = -m.pitch.goalHalfWidth; const o = m.ball; o.holder = null; Object.assign(o.pos, { x: -hl + 2.5, y: 0.6, z: m.pitch.goalHalfWidth * 0.45 }); Object.assign(o.vel, { x: -21, y: 2.5, z: 0 }); });
const L = []; for (let k = 0; k < 3; k++) { await p.waitForTimeout(k ? 350 : 60); L.push(await p.evaluate(() => `${__sl.match.phase} ${__sl.match.ball.pos.x.toFixed(2)}/${__sl.match.ball.pos.y.toFixed(2)}`)); await p.screenshot({ path: `${out}_${k}.png`, clip: { x: 60, y: 100, width: 400, height: 300 } }); }
console.log(v, q, L.join(' | ')); await b.close();
