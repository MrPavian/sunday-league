// bild.mjs <ziel.png> [Platz] [Seed] [Szenen]: Zusammenstöße in 3D, je Szene 8 Bilder im Abstand von 0,1 s, nah am Getroffenen
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright'); const [ziel, platz = 'grossfeld', seed = '8', n = '3', art = ''] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 900, height: 620 } })).newPage(), err = []; p.on('pageerror', (e) => err.push(e.message));
await p.goto('http://localhost:4207/?notitle'); await p.evaluate(() => { localStorage.setItem('sunday-league:fx', '0'); }); await p.goto(`http://localhost:4207/?venue=${platz}&notitle&debug&dauer=300&seed=${seed}`); await p.waitForFunction(() => globalThis.__sl?.match && __sl.view, null, { timeout: 60000 }); await p.waitForTimeout(500);
const url = await p.evaluate(async ({ n, art }) => {
  window.requestAnimationFrame = () => 0; const { CONTACT } = await import('/src/sim/contact.js'), { bumpPlan } = await import('/src/render/reactions.js'); CONTACT.on = true;
  const { view, scene, THREE, pixel } = __sl, W = 300, H = 300, out = document.createElement('canvas'); out.width = W * 8; out.height = (H + 16) * n; const g = out.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, out.width, out.height); g.font = '13px sans-serif';
  const cam = new THREE.PerspectiveCamera(32, pixel.renderer.domElement.width / pixel.renderer.domElement.height, 0.1, 400), m = __sl.match, step = () => { __sl.regie.next(); }; let szene = 0, tick = 0;
  while (szene < n && m.phase !== 'ended' && tick++ < 60000) {
    step(); const e = m.events.find((x) => x.type === 'bump' && x.force > 2 && m.players.find((q) => q.id === x.playerId)?.state === 'normal'); view.handleEvents(m); m.events.length = 0; if (tick % 3 === 0) view.sync(m, 0.05); if (!e) continue;
    const P = m.players.find((q) => q.id === e.playerId), sh = view.shown.get(P.id), plan = bumpPlan(e, sh?.yaw ?? 0); if (!plan || (art && plan.vicAct !== art)) continue;
    const a = Math.atan2(P.facing.x, P.facing.z) + 2.2;
    for (let k = 0; k < 8; k++) { if (k) for (let s = 0; s < 6; s++) { step(); view.handleEvents(m); m.events.length = 0; } view.sync(m, k ? 0.1 : 0.016); const { x, z } = P.pos; cam.position.set(x + Math.sin(a) * 5.2, 2.1, z + Math.cos(a) * 5.2); cam.lookAt(x, 0.95, z); cam.updateMatrixWorld(); pixel.render(scene, cam, { moving: true }); const c = pixel.renderer.domElement, q = Math.min(c.width, c.height); g.drawImage(c, (c.width - q) / 2, (c.height - q) / 2, q, q, k * W, szene * (H + 16) + 16, W, H); const pr = (dx, y, dz) => { const v = new THREE.Vector3(x + dx, y, z + dz).project(cam); return [k * W + W / 2 + (v.x * c.width / 2) * (W / q), szene * (H + 16) + 16 + H / 2 - (v.y * c.height / 2) * (H / q)]; }; g.strokeStyle = '#ff0'; g.lineWidth = 3; g.beginPath(); g.moveTo(...pr(0, 0.05, 0)); g.lineTo(...pr(e.nx, 0.05, e.nz)); g.stroke(); g.fillStyle = '#ff0'; const t = pr(e.nx, 0.05, e.nz); g.fillRect(t[0] - 4, t[1] - 4, 8, 8); }
    g.fillStyle = '#fff'; g.fillText(`${plan.vicAct}, Stoß ${e.force.toFixed(1)} m/s, Stärke ${plan.k.toFixed(2)}, t=${m.time.toFixed(0)} s`, 4, szene * (H + 16) + 12); szene++;
  }
  return out.toDataURL('image/png');
}, { n: +n, art });
(await import('node:fs')).writeFileSync(ziel, Buffer.from(url.split(',')[1], 'base64')); console.log('Fehler', err.length, err.slice(0, 2)); await b.close();
