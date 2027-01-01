// Moderatorentisch und Reporter: oft auf- und abbauen, Geometrien/Texturen dürfen nicht wachsen. node tvleck.mjs <Server> [Spielstand]
import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'); const [S, save] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await (await b.newContext({ viewport: { width: 800, height: 360 } })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.route('**/render/interview.js*', async (r) => { const q = await r.fetch(); r.fulfill({ response: q, body: (await q.text()).replace('INTERVIEW = { on: false', 'INTERVIEW = { on: true') }); });
await p.goto(`${S}/?venue=grossfeld&notitle&trainer&debug&dauer=60&seed=4`); await p.waitForFunction(() => window.__sl?.view, null, { timeout: 60000 }); await p.waitForTimeout(1500);
console.log(await p.evaluate(async () => { const v = __sl.view, m = __sl.match, px = __sl.pixel, info = (px.renderer ?? v.renderer).info.memory, out = []; const frame = () => new Promise((d) => requestAnimationFrame(() => requestAnimationFrame(d)));
  for (let i = 0; i < 24; i++) { const t = v.startInterview(m, i % 2, { level: i % 3 ? 12 : 5, cup: false, facts: i % 3 === 1 ? { anlass: 'derby', me: 'A', opp: 'B', pm: 1, po: 2, lagen: [], star: null } : null, before: i % 3 === 1 }); await frame(); await frame(); if (i % 4 === 0) out.push(`${t ? (t.table ? 'Tisch' : 'Reporter') : '–'} ${info.geometries}/${info.textures}`); v.endInterview(); await frame(); } out.push(`Ende ${info.geometries}/${info.textures}`); return out.join(' | '); }), 'Fehler', errs.length, errs.slice(0, 2).join(' | '));
await b.close();
