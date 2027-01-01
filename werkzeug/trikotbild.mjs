// Spielbild mit vorgegebenen Trikots: node trikotbild.mjs <Server> <Ordner> <venue:zeit:wetter:trikotHeim:trikotGast[:hose],…> (Farben hex). Baut die Ansicht mit den neuen Farben neu auf.
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, list] = process.argv.slice(2), { Q = 'PC_MEDIUM', SEK = 14 } = process.env; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), jobs = list.split(',');
await Promise.all(Array.from({ length: 4 }, async () => { for (let spec; (spec = jobs.shift()); ) { const [venue, zeit, wetter, h, g, sh = h] = spec.split(':'), c = await b.newContext({ viewport: { width: 1280, height: 720 } });
  await c.addInitScript(() => { let q = [], now = 0, id = 0; window.requestAnimationFrame = (f) => (q.push([++id, f]), id); window.cancelAnimationFrame = (i) => (q = q.filter((x) => x[0] !== i)); performance.now = () => now; window.__tick = (ms) => { now += ms; const r = q; q = []; for (const [, f] of r) f(now); }; });
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('Fehler', spec, e.message));
  const auto = setInterval(() => p.evaluate(() => !globalThis.__sl?.match && globalThis.__tick?.(16)).catch(() => {}), 50);
  await p.goto(`${base}/?venue=${venue}&notitle&debug&dauer=200&seed=4&zeit=${zeit}&wetter=${wetter}&quality=${Q}`); await p.waitForFunction(() => globalThis.__sl?.match, null, { timeout: 40000, polling: 150 }); clearInterval(auto);
  await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important }' });
  await p.evaluate(([h, g, sh, sek]) => { const S = __sl, real = S.pixel.render.bind(S.pixel); S.pixel.render = () => {}; for (let i = 0; i < 60 * sek; i++) __tick(16.7); S.pixel.render = real;
    const m = S.match, kit = (s, k) => ({ shirt: parseInt(s, 16), shorts: parseInt(k, 16), socks: parseInt(s, 16), pattern: 'uni', second: parseInt(k, 16) }); m.teams[0].kit = kit(h, sh); m.teams[1].kit = kit(g, '1c1c1c');
    const old = S.view, v = new old.constructor(S.scene, m); old.root.visible = false; for (let i = 0; i < 3; i++) v.sync(m, 0.016); S.pixel.setTeamEdges([m.teams[0].kit.shirt, m.teams[1].kit.shirt, 0x1c1c1c]); S.pixel.classifyShadowCasters?.(S.scene); const keep = old.sync.bind(old); old.sync = () => {}; __tick(0.001); __tick(0.001); }, [h, g, sh, +SEK]);
  await p.screenshot({ path: `${out}/${spec.replaceAll(':', '_')}.png` }); await c.close(); } })); await b.close(); console.log('fertig');
