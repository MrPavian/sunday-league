// Figuren am Rand nah, vorher und nachher, gleiche Pose: node randnah.mjs <Ordner> <ServerVorher> <ServerNachher>
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [out, ...srv] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const shots = await Promise.all(srv.map(async (s) => {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }), all = [];
  await p.addInitScript(() => { localStorage.setItem('sunday-league:lang', 'de'); localStorage.setItem('sunday-league:fx', '0'); });
  for (const v of ['grossfeld&stage=grossarena', 'sportplatz']) {
    await p.goto(`${s}/?venue=${v}&notitle&trainer&debug&dauer=60&seed=4&quality=ANDROID_HIGH`); await p.waitForTimeout(2500);
    all.push(...await p.evaluate(async () => {
      const { crowd: c, THREE, renderer: r, scene } = __sl; window.requestAnimationFrame = () => 0; await new Promise((f) => setTimeout(f, 300));
      c.time = 1000; c.until.fill(0); c.yaw.fill(0); for (let i = 0; i < c.n; i++) c.pose(i); c.commit();
      const pick = [c.slots.findIndex((x, i) => i < c.crew && x.sitting && x.look), c.slots.findIndex((x, i) => i < c.crew && !x.sitting && x.look), c.slots.findIndex((x, i) => i >= c.crew && i < c.shown && x.sitting), c.slots.findIndex((x, i) => i >= c.crew && i < c.shown && !x.sitting)].filter((i) => i >= 0), res = [];
      for (const i of pick) for (const [a, h] of [[0.5, 1.5], [2.6, 1.6], [1.4, 0.9]]) {
        const q = c.slots[i], cam = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 400), t = q.facing + a;
        cam.position.set(q.x + Math.sin(t) * 3.4, q.y + h, q.z + Math.cos(t) * 3.4); cam.lookAt(q.x, q.y + 0.95, q.z);
        r.setRenderTarget(null); r.setSize(640, 360, false); r.render(scene, cam); res.push([`${i}${q.sitting ? ' sitzt' : ' steht'} ${a}`, r.domElement.toDataURL('image/png')]);
      }
      return res;
    }));
  }
  return all;
}));
await b.close();
shots.forEach((l, k) => l.forEach(([, u], i) => writeFileSync(`${out}/nah_${String(i).padStart(2, '0')}_${k}.png`, Buffer.from(u.split(',')[1], 'base64'))));
console.log(shots[0].map((x) => x[0]).join(' | '));
