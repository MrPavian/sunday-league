// Woraus die Dreiecke eines Spielorts bestehen: node dreiecke.mjs <Server> <venue&…>
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const v of process.argv.slice(3)) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  await p.addInitScript(() => { localStorage.setItem('sunday-league:lang', 'de'); localStorage.setItem('sunday-league:fx', '0'); });
  await p.goto(`${process.argv[2]}/?venue=${v}&notitle&trainer&debug&dauer=60&seed=4&quality=ANDROID_MEDIUM&tiger=1`); await p.waitForTimeout(3000);
  const r = await p.evaluate(async () => {
    __sl.crowd.setShown(__sl.crowd.n); await new Promise((f) => setTimeout(f, 500));
    const i = await new Promise((f) => requestAnimationFrame(() => f({ ...__sl.renderer.info.render }))), scene = __sl.scene ?? __sl.crowd.group?.parent ?? __sl.pixel?.scene, rows = [];
    scene?.traverseVisible((o) => { if (!o.geometry) return; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); let q = o, path = []; while (q && q !== scene) { path.unshift(q.name || q.type); q = q.parent; } rows.push([Math.round(n), path.join('/'), o.isInstancedMesh ? o.count : 1, o.castShadow]); });
    return { tris: i.triangles, calls: i.calls, keys: Object.keys(__sl).join(' '), rows: rows.sort((a, c) => c[0] - a[0]).slice(0, 28), sum: rows.reduce((s, x) => s + x[0], 0) };
  });
  console.log(v, r.tris, 'Dreiecke', r.calls, 'Aufrufe, Summe sichtbar', r.sum); for (const x of r.rows) console.log(' ', x.join(' ')); if (!r.rows.length) console.log(r.keys);
  await p.close();
}
await b.close();
