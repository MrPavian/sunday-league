// Welches Objekt malt die hellen Punkte unten in der Halle? Objekte einzeln ausblenden, bis die Punkte weg sind
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto('http://localhost:4420/?venue=halle&notitle&debug&seed=4&quality=PC_HIGH'); await p.waitForFunction(() => globalThis.__sl?.match, null, { timeout: 60000 }); await p.waitForTimeout(3000);
console.log(JSON.stringify(await p.evaluate(() => { const S = __sl, P = S.pixel, r = S.renderer, w = P.width, h = P.height, buf = new Uint8Array(w * Math.floor(h * 0.2) * 4);
  const count = () => { P.render(S.scene, S.rig.camera); r.readRenderTargetPixels(P.postTarget, 0, 0, w, Math.floor(h * 0.2), buf); const bg = [buf[40], buf[41], buf[42]]; let n = 0; const at = []; for (let i = 0; i < buf.length; i += 4) if (Math.abs(buf[i] - bg[0]) > 60) { n++; if (at.length < 4) at.push([(i / 4) % w, Math.floor(i / 4 / w)]); } return [n, at]; };
  const all = count(), found = []; const objs = []; S.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine) && o.visible) objs.push(o); });
  for (const o of objs) { o.visible = false; const c = count(); o.visible = true; if (c[0] < all[0]) { const path = []; for (let q = o; q; q = q.parent) path.push(q.name || q.type); found.push([c[0], path.join('<'), o.isInstancedMesh ? o.count : '', o.material.type, o.material.color?.getHexString(), o.geometry.attributes.position.count, JSON.stringify(o.userData).slice(0, 80)]); } }
  return { all, found, n: objs.length }; }))); await b.close();
