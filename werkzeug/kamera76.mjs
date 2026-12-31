// Abstand der Kamera (ROADMAP 76). E2E_BASE=<Server> node kamera76.mjs <Repo> <Ordner> <größe,…> <platz,…>: je Einstellung sichtbare Breite (m), Figurhöhe (Pixel intern), Bild
const [repo, out, sizes, venues] = process.argv.slice(2); const lib = await import(`file://${repo}/scripts/e2e/lib.mjs`);
Object.assign(lib.SIZES, { tq: { width: 1280, height: 800, touch: true }, th: { width: 800, height: 1280, touch: true }, tk: { width: 960, height: 600, touch: true } }); const b = await lib.launch();
await Promise.all(sizes.split(',').map(async (size) => { for (const v of venues.split(',')) for (const r of ['nah', 'normal', 'weit']) {
  const p = await lib.page(b, size, { query: `?venue=${v}&notitle&debug&seed=4&zeit=mittag` }); await p.evaluate((x) => localStorage.setItem('sunday-league:camerarange', x), r); await p.reload(); await p.waitForTimeout(6000);
  await p.evaluate(() => document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click());
  const m = await p.evaluate(() => { const g = globalThis.__sl ?? {}; const c = g.rig?.camera ?? g.camera; return c ? { breite: +(c.right - c.left).toFixed(1), hoehe: +(c.top - c.bottom).toFixed(1), rufe: g.renderer?.info?.render } : Object.keys(g).slice(0, 20); });
  console.log(size, v, r, JSON.stringify(m), 'Fehler', p.errors.length); await p.screenshot({ path: `${out}/k-${size}-${v}-${r}.png` }); await p.context().close(); } })); await b.close();
