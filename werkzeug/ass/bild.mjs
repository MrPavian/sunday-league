// bild.mjs <ziel.png> <Platz> <Seed> <n>: Assistenten in 3D. Bilder: kurz nach jeder gehobenen Fahne, dazwischen aus dem Lauf
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright'); const [ziel, platz = 'grossfeld', seed = '900', n = '8'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), err = []; p.on('pageerror', (e) => err.push(e.message));
await p.goto('http://localhost:4207/?notitle'); await p.evaluate(() => { localStorage.setItem('sunday-league:fx', '0'); });
await p.route('**/sim/officials.js*', async (r) => { const q = await r.fetch(); await r.fulfill({ response: q, body: (await q.text()).replace('on: false, tight', 'on: true, tight') }); });
await p.goto(`http://localhost:4207/?venue=${platz}&notitle&debug&dauer=480&seed=${seed}`); await p.waitForFunction(() => globalThis.__sl?.match && globalThis.__sl?.view, null, { timeout: 60000 });
const url = await p.evaluate(async ({ n }) => {
  window.requestAnimationFrame = () => 0; const { view, scene, THREE, pixel } = __sl, src = pixel.renderer.domElement, W = 640, H = Math.round(640 * src.height / src.width), out = document.createElement('canvas'); out.width = W * 4; out.height = H * Math.ceil(n / 4); const g = out.getContext('2d'); g.imageSmoothingEnabled = false; g.font = '20px sans-serif';
  const cam = new THREE.PerspectiveCamera(26, src.width / src.height, 0.1, 400), m = __sl.match; let k = 0, tick = 0, flag = null, at = 1e9, last = 0, normal = 0;
  const shot = (i, t) => { const a = view.assistants[i].st, s = Math.sign(a.z); cam.position.set(a.x + 2, 5.5, a.z + s * 13); cam.lookAt(a.x, 1, a.z - s * 3); if (s < 0 || 1) { cam.position.set(a.x + 7, 5, a.z - s * 9); cam.lookAt(a.x, 1.1, a.z); } pixel.renderer.setRenderTarget(null); pixel.renderer.render(scene, cam); const X = (k % 4) * W, Y = Math.floor(k / 4) * H; g.drawImage(src, X, Y, W, H); g.fillStyle = '#fff'; g.fillText(`${t}  ${Math.abs(a.v).toFixed(1)} m/s`, X + 8, Y + 22); k++; };
  while (k < n && m.phase !== 'ended' && tick++ < 80000) { __sl.regie.next(); const ev = m.events.filter((e) => e.type === 'offside' || e.type === 'foul').map((e) => e.type)[0]; view.handleEvents(m); m.events.length = 0; view.sync(m, 1 / 60);
    if (m.flag && m.flag !== flag) { flag = m.flag; at = m.time; m.__e = ev; at = tick + 50; } if (tick === at) shot(flag.i, 'Fahne: ' + m.__e); else if (m.phase === 'play' && tick - last > 500 && normal < 2) { last = tick; normal++; shot(m.ball.pos.x > 0 ? 0 : 1, 'im Lauf'); } }
  return out.toDataURL('image/png');
}, { n: +n });
(await import('node:fs')).writeFileSync(ziel, Buffer.from(url.split(',')[1], 'base64')); console.log('Fehler', err.length, err.slice(0, 2)); await b.close();
