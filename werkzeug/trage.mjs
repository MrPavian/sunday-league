// Verletzter wird hinausgetragen oder humpelt: node trage.mjs <Server> <Ordner> <venue:kind:x:z:seed,…>. Setzt die Verletzung von Hand, dann Bilder alle S Sekunden.
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, list] = process.argv.slice(2), { Q = 'PC_HIGH', T = '2,3.6,5,7,9,11,13', ZOOM = '' } = process.env; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(list.split(',').map(async (spec) => {
  const [venue, kind, x, z, seed = 3] = spec.split(':'), c = await b.newContext({ viewport: { width: 1280, height: 720 } });
  await c.addInitScript(() => { let q = [], now = 0, id = 0; window.requestAnimationFrame = (f) => (q.push([++id, f]), id); window.cancelAnimationFrame = (i) => (q = q.filter((x) => x[0] !== i)); performance.now = () => now; window.__tick = (ms) => { now += ms; const r = q; q = []; for (const [, f] of r) f(now); }; window.__pending = () => q.length; });
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('Fehler', e.message)); p.on('console', (m) => m.type() === 'error' && !/403/.test(m.text()) && console.log('Konsole', m.text().slice(0, 300)));
  const auto = setInterval(() => p.evaluate(() => !globalThis.__sl?.match && globalThis.__tick?.(16)).catch(() => {}), 50);
  await p.goto(`${base}/?venue=${venue}&notitle&debug&dauer=200&seed=${seed}&zeit=tag&wetter=klar&quality=${Q}`); await p.waitForFunction(() => globalThis.__sl?.match, null, { timeout: 40000, polling: 150 }); clearInterval(auto);
  await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important }' });
  const r = await p.evaluate(async ([kind, x, z]) => { const S = __sl, real = S.pixel.render.bind(S.pixel); S.pixel.render = () => {}; window.__real = real;
    const mod = await import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('hurtoff.js'))); mod.CARRY.on = true;
    for (let i = 0; i < 60 * 12 || S.match.phase !== 'play'; i++) __tick(16.7);
    const m = S.match, q = m.players.filter((p) => p.role !== 'gk' && p.state === 'normal').sort((a, b) => Math.hypot(a.pos.x - x, a.pos.z - z) - Math.hypot(b.pos.x - x, b.pos.z - z))[0];
    q.knock = { kind, out: true, time: m.time }; q.state = 'down'; q.stateTimer = 4; q.pending = null; q.mustLeave = true; m.events.push({ type: 'injury', playerId: q.id, team: q.team, kind, out: true }); m.knockStop = m.time + 3; window.__q = q;
    return [q.id, q.pos.x.toFixed(0), q.pos.z.toFixed(0), m.bench[q.team].length]; }, [kind, +x, +z]);
  let t = 0; for (const s of T.split(',').map(Number)) {
    const o = await p.evaluate(([n, zoom]) => { const S = __sl; for (let i = 0; i < n; i++) __tick(16.7); S.pixel.render = window.__real; const v = S.view, at = v.carried ?? v.walkers.find((w) => w.hurt)?.out ?? window.__q.pos;
      __tick(0.001); S.pixel.render = () => {}; return { phase: S.match.phase, load: v.carried?.load?.toFixed(2), x: at.x.toFixed(1), z: at.z.toFixed(1), walkers: v.walkers.length, scr: (() => { const w = new (S.scene.position.constructor)(at.x, 0.4, at.z).project(S.rig.camera); return [(w.x + 1) / 2, (1 - w.y) / 2].map((k) => +k.toFixed(2)); })() }; }, [Math.round((s - t) * 60), ZOOM]);
    t = s; console.log(spec, s, JSON.stringify(o)); await p.screenshot({ path: `${out}/${venue}_${kind}_${s}.png` }); }
  console.log(spec, String(r)); await c.close();
})); await b.close();
