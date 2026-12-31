// Vorher/Nachher der Figuren: node randbild.mjs <Ordner> <ServerVorher> <ServerNachher>. Gleicher Startwert, gleiche Spielzeit, Kamera nah an die Leute.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [out, ...srv] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(srv.map(async (s, k) => {
  for (const [n, v] of [['arena', 'grossfeld&stage=grossarena'], ['park', 'park'], ['sport', 'sportplatz']]) {
    const p = await b.newPage({ viewport: { width: 844, height: 390 } }), err = []; p.on('pageerror', (e) => err.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('sunday-league:lang', 'de'); localStorage.setItem('sunday-league:fx', '0'); });
    await p.goto(`${s}/?venue=${v}&notitle&trainer&debug&dauer=60&seed=4&quality=ANDROID_HIGH`); await p.waitForTimeout(2500);
    const r = await p.evaluate(async () => {
      const c = __sl.crowd, g = c.near ?? c, i = c.slots.findIndex((x) => x.rim || x.person), slot = c.slots[Math.max(0, i)];
      return { n: c.crew, near: !!c.near, x: slot.x, z: slot.z, keys: Object.keys(__sl).join(' '), tri: g.body.geometry.attributes.position.count / 3 };
    });
    console.log(k ? 'nachher' : 'vorher', n, JSON.stringify(r).slice(0, 400), err.length); await p.screenshot({ path: `${out}/${n}_${k}.png` }); await p.close();
  }
}));
await b.close();
