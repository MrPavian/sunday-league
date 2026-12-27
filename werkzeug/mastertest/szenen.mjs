// szenen.mjs <Ausgabe> <Platz:Zeit:Wetter:Größe,…>: 3D-Szene im laufenden Spiel ansehen (je ein Bild nach rund 6 s) – Fehler, NaN, Zeichenaufrufe und Dreiecke mit ausgeben.
import { mkdirSync, appendFileSync } from 'node:fs';
const [aus, liste] = process.argv.slice(2), { launch, page } = await import(`file://${process.env.REPO}/scripts/e2e/lib.mjs`); mkdirSync(aus, { recursive: true });
const b = await launch();
for (const a of liste.split(',')) {
  const [platz, zeit, wetter, size] = a.split(':'), t0 = Date.now();
  const p = await page(b, size ?? 'land', { query: `?notitle&debug&seed=7&venue=${platz}&zeit=${zeit}${wetter && wetter !== '-' ? `&wetter=${wetter}` : ''}` });
  await p.evaluate((v) => __sl.showVenue(v), platz); await p.waitForTimeout(500);
  await p.waitForFunction(() => __sl.match?.time > 6, null, { timeout: 90000 }).catch(() => p.errors.push('Spiel läuft nicht an'));
  const i = await p.evaluate(() => { let nan = 0, n = 0; __sl.scene.traverse((o) => { n++; if (![o.position.x, o.position.y, o.position.z].every(Number.isFinite)) nan++; }); const r = __sl.renderer.info.render; return { nan, n, calls: r.calls, tri: r.triangles, phase: __sl.match?.phase }; });
  await p.screenshot({ path: `${aus}/${a.replace(/:/g, '-')}.png` });
  appendFileSync(`${aus}/szenen.txt`, JSON.stringify({ a, ...i, s: Math.round((Date.now() - t0) / 1000), fehler: p.errors }) + '\n'); await p.context().close();
}
await b.close();
