// menuelast.mjs <Repo> [Sekunden=6] [Drossel=4]: Rechenzeit je Sekunde im Startmenü, Vereinsheim und Spiel (CPU gedrosselt wie ein Handy). E2E_BASE = Server.
const [repo, sec = '6', slow = '1'] = process.argv.slice(2);
const { launch, page, newCareer } = await import(`file://${repo}/scripts/e2e/lib.mjs`);
const b = await launch(); const p = await page(b, 'land', { query: '?notitle&debug&quality=ANDROID_MEDIUM' });
const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable'); if (+slow > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +slow });
await p.evaluate(() => { const o = requestAnimationFrame; globalThis.__raf = 0; globalThis.__draw = 0; const c = document.querySelector('canvas').getContext('webgl2'); const P = WebGL2RenderingContext.prototype; const d = P.drawElements; P.drawElements = function (...a) { globalThis.__draw++; return d.apply(this, a); }; const tick = () => (globalThis.__raf++, o(tick)); o(tick); });
const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
const run = async (name) => { const a = await m(), r0 = await p.evaluate(() => [__raf, __draw, __sl.match?.time ?? 0]); await p.waitForTimeout(+sec * 1000); const z = await m(), r1 = await p.evaluate(() => [__raf, __draw, __sl.match?.time ?? 0]); const t = z.Timestamp - a.Timestamp;
  console.log(name.padEnd(14), `Rechenzeit ${(((z.TaskDuration - a.TaskDuration) / t) * 100).toFixed(0)} %`, `Skript ${(((z.ScriptDuration - a.ScriptDuration) / t) * 100).toFixed(0)} %`, `Bilder/s ${((r1[0] - r0[0]) / t).toFixed(0)}`, `Zeichenaufrufe/s ${((r1[1] - r0[1]) / t).toFixed(0)}`, `Spielzeit +${(r1[2] - r0[2]).toFixed(1)} s`); };
await p.waitForTimeout(2500); await run('Startmenü');
await newCareer(p).catch((e) => console.log(e.message.slice(0, 100))); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click()); await run('Vereinsheim');
await b.close();
