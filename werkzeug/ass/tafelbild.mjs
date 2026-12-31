// tafelbild.mjs <ziel.png> <Seed>: vierter Offizieller in 3D: Ruhe, je Wechsel, Nachspielzeit; dazu das normale Spielbild mit Uhr
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright'); const [ziel, seed = '901'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), err = []; p.on('pageerror', (e) => err.push(e.message)); p.on('console', (e) => e.type() === 'error' && err.push(e.text()));
const patch = (f, a, c) => p.route(`**/sim/${f}*`, async (r) => { const q = await r.fetch(), t = await q.text(); if (!t.includes(a)) err.push('fehlt: ' + a); await r.fulfill({ response: q, body: t.replace(a, c) }); });
await p.goto('http://localhost:4207/?notitle'); await p.evaluate(() => { localStorage.setItem('sunday-league:fx', '0'); });
await p.route('**/sim/officials.js*', async (r) => { const q = await r.fetch(); await r.fulfill({ response: q, body: (await q.text()).replaceAll('{ on: false', '{ on: true') }); }); await patch('match.js', 'officials: { assistants', 'officials: { fourth: true, assistants');
await p.goto(`http://localhost:4207/?venue=grossfeld&notitle&debug&dauer=480&seed=${seed}`); await p.waitForFunction(() => globalThis.__sl?.match && globalThis.__sl?.view, null, { timeout: 60000 });
const url = await p.evaluate(async () => {
  window.requestAnimationFrame = () => 0; const { view, scene, THREE, pixel } = __sl, src = pixel.renderer.domElement, W = 640, H = Math.round(640 * src.height / src.width), out = document.createElement('canvas'); out.width = W * 4; out.height = H * 2; const g = out.getContext('2d'); g.imageSmoothingEnabled = false; g.font = '20px sans-serif';
  const cam = new THREE.PerspectiveCamera(26, src.width / src.height, 0.1, 400), m = __sl.match; let k = 0, tick = 0, last = null;
  const shot = (t) => { const a = view.fourth.model.group.position; cam.position.set(a.x + 4, 3.2, a.z + 9); cam.lookAt(a.x, 1.4, a.z); pixel.renderer.setRenderTarget(null); pixel.renderer.render(scene, cam); const X = (k % 4) * W, Y = Math.floor(k / 4) * H; g.drawImage(src, X, Y, W, H); g.fillStyle = '#fff'; g.fillText(t, X + 8, Y + 22); k++; };
  let hold = 0; while (k < 8 && m.phase !== 'ended' && tick++ < 80000) { __sl.regie.next(); view.handleEvents(m); m.events.length = 0; view.sync(m, 1 / 60); if (tick === 200) shot('Ruhe'); const s = view.fourth.shown; if (s !== last) (last = s), (hold = 0); if (s && ++hold === 60) shot(s.map((x) => x[0]).join(' / ') + `  ${(m.time / m.duration).toFixed(2)}`); }
  return out.toDataURL('image/png');
});
(await import('node:fs')).writeFileSync(ziel, Buffer.from(url.split(',')[1], 'base64')); console.log('Fehler', err.length, err.slice(0, 3)); await b.close();
