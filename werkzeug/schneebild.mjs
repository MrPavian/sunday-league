// Bestandsaufnahme Grafik (Roadmap 72 a): je Platz ein Bogen, Zeilen = Zeit/Wetter, Spalten = Kamerastellen (Mitte, linkes Tor, Ecke). node bestand.mjs <Server> <out-Ordner> <venue,…> [Zeilen zeit:wetter,…] [quality]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
import { mkdirSync } from 'node:fs';
const [base, out, venues, rows = 'tag:sonne,abend:sonne,tag:regen,tag:schnee', q = 'PC_HIGH'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } });
if (process.env.SNOW) await p.route('**/render/weather.js*', async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('SNOW_PLAY = { on: false', 'SNOW_PLAY = { on: true') }); });
p.on('pageerror', (e) => console.log('Fehler', e.message));
for (const v of venues.split(',')) for (const [i, r] of rows.split(',').entries()) { const [zeit, w] = r.split(':');
  await p.goto(`${base}/?venue=${v}&notitle&debug&seed=3&zeit=${zeit}&wetter=${w}&quality=${q}`); await p.waitForFunction(() => globalThis.__sl?.match, null, { timeout: 60000 });
  await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important }' });
  for (const [k, spot] of [[0, 0], [-1, 0], [-1, 1]].entries()) {
    await p.evaluate(([sx, sz]) => { const { rig, match: m } = __sl; rig.__f ??= rig.follow; rig.follow = (x, z, dt, bo) => { rig.snap = true; rig.__f.call(rig, sx * m.pitch.halfLength, sz * m.pitch.halfWidth, dt, bo, 0, 0, 0); }; }, spot);
    await p.waitForTimeout(k ? 500 : 900); await p.screenshot({ path: `${out}/${v}_${i}_${k}.png` });
  } }
await b.close();
