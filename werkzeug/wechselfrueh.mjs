// Ersatztorwart gleich nach dem Start einwechseln (wie scripts/e2e/match.mjs kitSwap) und mitschreiben, was passiert. node wechselfrueh.mjs <Server> <an|aus> [Sekunden]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, sw, secs = 60] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 844, height: 390 } });
p.on('pageerror', (e) => console.log('Fehler', e.message));
await p.route('**/render/player/motion.js*', async (r) => { const a = await r.fetch(), t = await a.text(); await r.fulfill({ response: a, body: t.replace(/prelude: (true|false)/, `prelude: ${sw === 'an'}`) }); });
await p.goto(`${base}/?venue=sportplatz&notitle&trainer&debug&dauer=120&seed=3`); await p.waitForFunction(() => globalThis.__sl?.match, null, { timeout: 60000 }); await p.waitForTimeout(1500);
const ids = await p.evaluate(() => { const m = __sl.match; return { out: m.players.find((q) => q.team === 0 && q.role === 'mid')?.id, gk: m.bench[0].find((q) => q.role === 'gk')?.id }; });
await p.click('[data-tap="sub"]'); await p.waitForTimeout(500);
console.log(sw, JSON.stringify(ids), await p.evaluate(({ out, gk }) => { const f = (s) => { const e = document.querySelector(`#subpanel ${s}`); e?.click(); return !!e; }; return JSON.stringify([f(`[data-action="out"][data-value="${out}"]`), f(`[data-action="in"][data-value="${gk}"]`), f('[data-action="confirm"]')]); }, ids));
const t0 = Date.now(); for (let i = 0; i < secs; i++) { const s = await p.evaluate((id) => { const m = __sl.match; return { on: m.players.some((q) => q.id === id), t: m.time, ph: m.phase, sp: m.setPiece?.type ?? null, pre: __sl.view.prelude ? [__sl.view.prelude.ready, __sl.view.prelude.done] : null, pend: JSON.stringify(m.subQueue ?? m.pendingSubs ?? null)?.slice(0, 90), panel: getComputedStyle(document.querySelector('#subpanel')).display }; }, ids.gk); if (i % 6 === 0 || s.on) console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', JSON.stringify(s)); if (s.on) break; await p.waitForTimeout(1000); }
await b.close();
