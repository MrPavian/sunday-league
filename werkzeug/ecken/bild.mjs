// bild.mjs <ziel.png> <an 0|1> <Seed> [n]: Ecken in 3D beim Tritt und 1,2 s danach, Kamera schräg über dem Strafraum
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright'); const [ziel, an, seed = '900', n = '2'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), err = []; p.on('pageerror', (e) => err.push(e.message));
await p.goto('http://localhost:4207/?notitle'); await p.evaluate(() => { localStorage.setItem('sunday-league:fx', '0'); }); await p.goto(`http://localhost:4207/?venue=grossfeld&notitle&debug&dauer=480&seed=${seed}`); await p.waitForFunction(() => globalThis.__sl?.match, null, { timeout: 60000 });
const url = await p.evaluate(async ({ n, an }) => {
  window.requestAnimationFrame = () => 0; const { CORNER_SET } = await import('/src/sim/cornerset.js'), { attackDir } = await import('/src/sim/players.js'); CORNER_SET.on = an;
  const { view, scene, THREE, pixel } = __sl, src = pixel.renderer.domElement, W = 900, H = Math.round(900 * src.height / src.width), out = document.createElement('canvas'); out.width = W * 2; out.height = H * n; const g = out.getContext('2d'); g.imageSmoothingEnabled = false;
  const cam = new THREE.PerspectiveCamera(34, src.width / src.height, 0.1, 400), m = __sl.match; let k = 0, tick = 0;
  const shot = (s, side, i) => { view.sync(m, 0.016); cam.position.set(s * 30, 10, side * -20); cam.lookAt(s * 47, 0.5, side * 1); pixel.renderer.setRenderTarget(null); pixel.renderer.render(scene, cam); g.drawImage(src, (i % 2) * W, k * H, W, H); };
  while (k < n && m.phase !== 'ended' && tick++ < 60000) {
    __sl.regie.next(); const sp = m.setPiece, hit = sp?.type === 'corner' && m.events.find((e) => e.type === 'pass' && e.playerId === sp.takerId && e.crossKind); view.handleEvents(m); m.events.length = 0; if (tick % 3 === 0) view.sync(m, 0.05); if (!hit) continue;
    const s = attackDir(m, sp.team), side = Math.sign(m.ball.pos.z) || 1; shot(s, side, 0); for (let q = 0; q < 72; q++) { __sl.regie.next(); view.handleEvents(m); m.events.length = 0; if (q % 3 === 2) view.sync(m, 0.05); } shot(s, side, 1); k++;
  }
  return out.toDataURL('image/png');
}, { n: +n, an: an === '1' });
(await import('node:fs')).writeFileSync(ziel, Buffer.from(url.split(',')[1], 'base64')); console.log('Fehler', err.length, err.slice(0, 2)); await b.close();
