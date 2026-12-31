// bild.mjs <ziel.png> <an 0|1> <Seed> [n]: erste n Szenen eines Spiels, in denen der Ball ≤ 25 m vor dem Tor ist und ≥ 3 Mitspieler im Strafraum sind (≥ 20 s Abstand), Kamera schräg hinter dem Tor
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright'); const [ziel, an, seed = '900', n = '4'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), err = []; p.on('pageerror', (e) => err.push(e.message));
await p.goto('http://localhost:4208/?notitle'); await p.evaluate(() => { localStorage.setItem('sunday-league:fx', '0'); }); await p.goto(`http://localhost:4208/?venue=grossfeld&notitle&debug&dauer=480&seed=${seed}`); await p.waitForFunction(() => globalThis.__sl?.match && globalThis.__sl?.regie, null, { timeout: 60000 });
const url = await p.evaluate(async ({ n, an }) => {
  window.requestAnimationFrame = () => 0; const { MAN_MARK } = await import('/src/sim/manmark.js'), { attackDir } = await import('/src/sim/players.js'); MAN_MARK.on = an;
  const { view, scene, THREE, pixel } = __sl, src = pixel.renderer.domElement, W = 900, H = Math.round(900 * src.height / src.width), out = document.createElement('canvas'); out.width = W * 2; out.height = H * Math.ceil(n / 2); const g = out.getContext('2d'); g.imageSmoothingEnabled = false;
  const cam = new THREE.PerspectiveCamera(36, src.width / src.height, 0.1, 400), m = __sl.match; let k = 0, tick = 0, last = -99;
  while (k < n && m.phase !== 'ended' && tick++ < 40000) {
    __sl.regie.next(); view.handleEvents(m); m.events.length = 0; if (tick % 3 === 0) view.sync(m, 0.05);
    if (m.phase !== 'play' || m.lastTouchTeam == null || m.time - last < 20 || tick % 6) continue; const t = m.lastTouchTeam, s = attackDir(m, t), hl = m.pitch.halfLength, bx = hl - m.ball.pos.x * s; if (bx > 25 || bx < 6) continue;
    if (m.players.filter((q) => q.team === t && q.role !== 'gk' && q.id !== m.ball.lastTouch && hl - q.pos.x * s < 16.5 && Math.abs(q.pos.z) < 20).length < 3) continue; last = m.time;
    view.sync(m, 0.016); cam.position.set(s * (hl + 8), 17, 0); cam.lookAt(s * (hl - 13), 0, 0); pixel.renderer.setRenderTarget(null); pixel.renderer.render(scene, cam); g.drawImage(src, (k % 2) * W, Math.floor(k / 2) * H, W, H); k++;
  }
  globalThis.__info = { k, tick, zeit: m.time, phase: m.phase, hl: m.pitch.halfLength, seed: m.seed };
  return out.toDataURL('image/png');
}, { n: +n, an: an === '1' });
(await import('node:fs')).writeFileSync(ziel, Buffer.from(url.split(',')[1], 'base64')); console.log(await p.evaluate(() => globalThis.__info), 'Fehler', err.length, err.slice(0, 2)); await b.close();
