// hell.mjs: echte Spieler im Spiel (nah) auf mehreren Plätzen, dazu die Farben der Haut im Bild
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(['rasenplatz', 'grossfeld_tribuene', 'stadion', 'park'].map(async (v) => { const p = await b.newPage({ viewport: { width: 900, height: 500 } }); await p.goto(`http://localhost:4207/?venue=${v}&notitle&debug&trainer&dauer=240&seed=5&quality=PC_HIGH`); await p.waitForFunction(() => globalThis.__sl?.view, null, { timeout: 60000 }); await p.waitForTimeout(6000); await p.screenshot({ path: `hell_${v}.png` });
  console.log(v, JSON.stringify(await p.evaluate(() => { const L = []; __sl.scene.traverse((o) => o.isLight && L.push([o.type, +o.intensity.toFixed(2), o.color.getHexString()])); const m = [...__sl.view.models.values()][3]; return { L, mat: m.mesh?.material.type, farbe: m.mesh?.material.color.getHexString(), emissive: m.mesh?.material.emissive?.getHexString() }; }))); }));
await b.close();
