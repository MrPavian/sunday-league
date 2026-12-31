// taktikblatt.mjs <Server> [an|aus]: Läuft das Spiel nach dem Schließen des Taktik-Blatts weiter? Wie e2e match.mjs, aber mit Zustand alle 100 ms.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const lib = await import(`${process.argv[3]}/scripts/e2e/lib.mjs`).catch((e) => (console.log(e.message), null));
process.env.E2E_BASE = base;
const p = await lib.page(b, 'land', { query: '?venue=ascheplatz&notitle&trainer&debug&dauer=60&seed=3', store: { 'sunday-league:coachlevel': 'profi' } });
await p.waitForTimeout(1500);
await p.click('[data-tap="plan"]'); await p.waitForTimeout(1400);
await p.click('.plan-panel [data-action="shout"][data-value="press"]'); await p.waitForTimeout(400);
await p.evaluate(() => [...document.querySelectorAll('.plan-panel [data-action="system"]')].find((x) => !x.classList.contains('active'))?.click()); await p.waitForTimeout(400);
await p.click('.plan-panel footer [data-action="close"]'); let last = '';
for (let i = 0; i < 60; i++) {
  const s = await p.evaluate(() => { const m = __sl.match, L = m.setPiece?.lineup; return { t: +m.time.toFixed(2), phase: m.phase, sp: m.setPiece?.type, fr: m.setPiece?.freeze ?? m.freeze, L: L ? { t: +L.t.toFixed(1), done: L.done } : null, sc: m.score?.join(':'), panel: document.querySelector('.plan-panel')?.offsetParent != null }; });
  const k = JSON.stringify(s); if (k !== last) console.log((i * 0.1).toFixed(1), k); last = k; await p.waitForTimeout(100);
}
await b.close();
