// Bildfolge einer Auswechslung am echten Platz (Kulisse, Spielkamera näher): node wechselbild.mjs <Server> <Ausgabe.png> <venue> [Anzahl Wechsel] [Bilder]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, venue, subs = '1', n = '6'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 500 }, deviceScaleFactor: 1 });
p.on('pageerror', (e) => console.log('Fehler', e.message));
await p.goto(`${base}/?venue=${venue}&notitle&trainer&debug&dauer=200&seed=4`);
await p.waitForFunction(() => window.__sl?.view, null, { timeout: 60000 });
await p.waitForTimeout(1500);
const url = await p.evaluate(async ([subs, n]) => {
  const { substitute } = await import('/src/sim/squad.js'), { stepMatch } = await import('/src/sim/match.js');
  const sl = window.__sl, m = sl.match, v = sl.view, R = sl.renderer, W = 460, H = 330;
  const THREE = sl.THREE;
  window.requestAnimationFrame = () => 0; await new Promise((r) => setTimeout(r, 300)); // Spielschleife anhalten
  for (let i = 0; i < 240; i++) (stepMatch(m, undefined, 1 / 60), v.handleEvents(m), (m.events.length = 0), v.sync(m, 1 / 60));
  for (let i = 0; i < subs; i++) { const q = m.players.filter((x) => x.team === i % 2 && x.role !== 'gk' && !x.neu)[0], ein = m.bench[i % 2].find((x) => x.position !== 'gk') ?? m.bench[i % 2][0]; if (ein) (substitute(m, q, ein), (ein.neu = true)); }
  v.handleEvents(m); m.events.length = 0;
  const c = document.createElement('canvas'); c.width = W * n; c.height = H; const g = c.getContext('2d');
  const cam = new THREE.PerspectiveCamera(38, W / H, 0.1, 300), hw = m.pitch.halfWidth; cam.position.set(6.5, 5.2, hw + 6.5); cam.lookAt(1.6, 0.6, hw - 0.3);
  R.setPixelRatio(1); R.setSize(W, H, false); R.setRenderTarget(null);
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < 28; i++) v.sync(m, 1 / 60); // Simulation steht, nur die Darstellung läuft
    R.setViewport(0, 0, W, H); R.setScissorTest(false); R.render(sl.scene, cam); g.drawImage(R.domElement, 0, 0, W, H, W * k, 0, W, H);
  }
  return c.toDataURL('image/png');
}, [Number(subs), Number(n)]);
(await import('node:fs')).writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close();
