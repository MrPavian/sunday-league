// seitenbild.mjs <Dev-Server> <Ordner> <venue> <stage|-> "<name:x:Seite(-1|1):vx:vy:vz>,…" [cx cz zoom]: Ball ins Seitenaus schießen, Bildfolge bis zur Bande und zurück (ein Bogen je Schuss).
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, venue, stage, shots, cx, cz, zoom = '1.5'] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 760, height: 430 } }), errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.route('**/render/outfly.js*', async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('OUTSIDE = { on: false', 'OUTSIDE = { on: true') }); });
await p.goto(`${base}/?venue=${venue}&notitle&debug&dauer=300&seed=4${stage !== '-' ? `&stage=${stage}` : ''}&quality=PC_HIGH`); await p.waitForFunction(() => globalThis.__sl?.match && globalThis.__sl?.crowd, null, { timeout: 60000 });
await p.addStyleTag({ content: '#shoutbar,#hud{visibility:hidden!important}' });
await p.evaluate(([x, z, k]) => { const { rig } = __sl, hl = __sl.match.pitch.halfLength, place = rig.place.bind(rig), s = rig.setZoom.bind(rig); globalThis.cam = [x ?? hl - 1, z ?? 0, k]; rig.place = () => place(cam[0], cam[1], 1); rig.setZoom = () => s(cam[2], 99); }, [cx && +cx, cz && +cz, +zoom]);
await p.waitForTimeout(2500);
for (const v of shots.split(',')) {
  const [name, ...n] = v.split(':'), r = await p.evaluate(([y, z, vx, vy, vz]) => new Promise((res) => {
    const m = __sl.match, src = __sl.renderer.domElement, W = 760, H = 430, c = document.createElement('canvas'), g = c.getContext('2d'), at = [0, 0.15, 0.3, 0.5, 0.75, 1, 1.3, 1.7, 2.3], seen = []; (c.width = W * 3), (c.height = H * 3);
    if (m.phase !== 'play') { m.phase = 'play'; m.setPiece = null; }
    m.ball.holder = null; m.lastTouchTeam = m.players.find((q) => q.role === 'gk' && q.pos.x < 0).team; Object.assign(m.ball.pos, { x: y, y: 0.3, z: z * (m.pitch.halfWidth - 0.3) }); Object.assign(m.ball.vel, { x: vx, y: vy, z: vz * z }); let k = 0, L = null, tick = 0;
    const f = () => { L ??= m.setPiece?.lineup; if (L && (L.t >= at[k] || L.done || tick++ > 400)) { g.drawImage(src, (k % 3) * W, Math.floor(k / 3) * H, W, H); g.fillStyle = '#fff'; g.font = '20px monospace'; g.fillText(`${L.t.toFixed(2)} s`, (k % 3) * W + 10, Math.floor(k / 3) * H + 24); seen.push(L.t.toFixed(2)); k++; } k < 9 ? requestAnimationFrame(f) : res({ url: c.toDataURL(), seen, type: m.setPiece?.type }); };
    requestAnimationFrame(f);
  }), n.map(Number));
  writeFileSync(`${out}/${name}.png`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(name, r.type, r.seen.join(' '), 'Fehler', errors.length, errors.slice(0, 2).join(' | '));
  await p.waitForTimeout(4000);
}
await b.close();
