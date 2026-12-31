import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1500, height: 1180 } }); p.on('pageerror', (e) => console.log('Fehler', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await p.goto('http://localhost:4311/pruef.html'); await p.waitForFunction(() => window.bereit, null, { timeout: 30000 });
const P = Math.PI, rows = [[1.5, P], [2.5, P * 0.75], [2.5, P * 0.3], [1.2, P / 2], [2, P / 2], [3, P / 2]];
for (const [n, on, view] of [['vorher-vorn', false, 0], ['nachher-vorn', true, 0]]) { await p.evaluate(([o, r, v]) => window.reihen(o, r, v), [on, rows, view]); await p.screenshot({ path: `/tmp/claude-0/s/856900208832/scratchpad/rw/pr-${n}.png` }); }
await b.close();
