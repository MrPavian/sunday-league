// vorschau.mjs <venue> <seed> <extra> <Zeit,Zeit…>: je Tor 8 kleine Bilder von −3 s bis +4 s
import { open } from './kamera.mjs'; import { anpfiff, STORE } from './menues.mjs';
const [venue, seed, extra, times] = process.argv.slice(2);
const CAR = venue.endsWith('.json'); const p = await open(CAR ? { query: '?notitle&debug&quality=PC_ULTRA', store: STORE(venue), w: 960, h: 540 } : { query: `?venue=${venue}&seed=${seed}&notitle&debug&quality=PC_ULTRA${extra}`, w: 960, h: 540 });
if (CAR) await anpfiff(p);
await p.evaluate(() => { const S = __sl; window.__goals = []; let v = null; window.__go = (dt) => { if (S.view !== v) { v = S.view; const h = v.handleEvents.bind(v); v.handleEvents = (m) => { for (const e of m.events) if (e.type === 'goal') __goals.push(`${m.time.toFixed(1)} via ${JSON.stringify(e.via?.type ?? e.via ?? '')} acro ${e.acro ?? '-'}${e.ownGoal ? ' EIGENTOR' : ''}`); h(m); }; } __tick(dt, false); const go = document.querySelector('.half-panel [data-action="go"]'); if (go && !document.getElementById('halfpanel').hidden) go.click(); }; });
for (const t of times.split(',').map(Number)) {
  await p.evaluate((u) => { const S = __sl; S.pixel.render = () => {}; let k = 0; while (S.match.time < u && k++ < 20000 && S.match.phase !== 'ended') __go(50); delete S.pixel.render; }, t - 3);
  for (let i = 0; i < 8; i++) { await p.evaluate((n) => { const r = __sl.pixel.render; __sl.pixel.render = () => {}; for (let j = 0; j < n - 1; j++) __go(1000 / 30); delete __sl.pixel.render; __go(1000 / 30); }, 27); await p.screenshot({ path: `v_${venue}_${seed}_${t}_${i}.png` }); }
}
console.log(venue, seed, (await p.evaluate(() => __goals)).join(' | ')); await p.fin();
