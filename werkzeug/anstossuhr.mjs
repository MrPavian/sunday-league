// anstossuhr.mjs <Server> <Repo> [Wiederholungen]: s vom Schließen des Taktik-Blatts bis die Spieluhr läuft (e2e match.mjs, Trainer-Spiel).
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, repo, n = '4'] = process.argv.slice(2); process.env.E2E_BASE = base; const lib = await import(`${repo}/scripts/e2e/lib.mjs`), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), R = [];
for (let r = 0; r < +n; r++) {
  const p = await lib.page(b, 'land', { query: '?venue=ascheplatz&notitle&trainer&debug&dauer=60&seed=3', store: { 'sunday-league:coachlevel': 'profi' } });
  await p.waitForTimeout(1500); const f0 = await p.evaluate(() => ({ t: __sl.match.time, tot: __sl.match.setPiece?.t ?? null, fz: __sl.match.setPiece?.freeze ?? null }));
  await p.click('[data-tap="plan"]'); await p.waitForTimeout(2200); await p.click('.plan-panel footer [data-action="close"]');
  const s = await p.evaluate(() => new Promise((ok) => { const a = performance.now(), t0 = __sl.match.time; (function f() { if (__sl.match.time > t0 || performance.now() - a > 6000) ok(performance.now() - a); else requestAnimationFrame(f); })(); }));
  R.push(`${(s / 1000).toFixed(2)} (Uhr davor ${f0.t.toFixed(2)})`); await p.context().close();
}
console.log(repo.split('/').pop(), R.join(' | ')); await b.close();
