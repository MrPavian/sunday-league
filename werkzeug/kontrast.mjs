// Kontrast Trikot gegen Boden: node kontrast.mjs <Server> <Ordner>. Stellt je Platz × Zeit × Wetter Tafeln in allen Trikotfarben auf den Boden (gleiches Licht, gleiche Nachbearbeitung),
// macht ein Bild und schreibt die Orte der Tafeln dazu; kontrast.py misst den Farbabstand. NUR=venue,… begrenzt.
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, src] = process.argv.slice(2), { Q = 'ANDROID_MEDIUM', NUR = '', PAR = 4 } = process.env; mkdirSync(out, { recursive: true });
const set = new Set(); for (const d of ['data', 'career', 'sim']) for (const f of readdirSync(`${src}/src/${d}`)) if (f.endsWith('.js')) for (const m of readFileSync(`${src}/src/${d}/${f}`, 'utf8').matchAll(/shirt: (0x[0-9a-fA-F]{6})/g)) set.add(Number(m[1]));
for (const m of readFileSync(`${src}/src/career/career.js`, 'utf8').match(/KIT_COLORS = \[([^]*?)\];/)[1].matchAll(/0x[0-9a-f]{6}/g)) set.add(Number(m[0]));
const colors = [...set].sort((a, b) => a - b);
const V = ['hinterhof', 'parkplatz', 'park', 'ascheplatz', 'rasenplatz', 'sportplatz', 'grossfeld', 'stadion', 'halle'].filter((v) => !NUR || NUR.split(',').includes(v));
const jobs = V.flatMap((v) => (v === 'halle' ? [[v, 'tag', 'klar']] : ['tag', 'abend'].flatMap((z) => ['klar', 'regen', 'schnee'].map((w) => [v, z, w]))));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(Array.from({ length: +PAR }, async () => { for (let j; (j = jobs.shift()); ) {
  const [v, z, w] = j, c = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await c.newPage(); p.on('pageerror', (e) => console.log('Fehler', j, e.message));
  try { await p.goto(`${base}/?venue=${v}&notitle&trainer&debug&dauer=200&seed=4&zeit=${z}&wetter=${w}&quality=${Q}`); await p.waitForFunction(() => globalThis.__sl?.match && __sl.rig, null, { timeout: 40000, polling: 200 }); await p.waitForTimeout(1500);
    const at = await p.evaluate(async (colors) => { const S = __sl, { box } = await import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/render/props.js')));
      const t = S.rig.target, k = [], V3 = S.scene.position.constructor; S.view.root.visible = false; if (S.crowd) S.view.root.visible = false;
      const hw = S.match.pitch.halfWidth, rows = 6, per = Math.ceil(colors.length / rows), dx = 0.85, dz = Math.min(1.9, (2 * hw - 2) / rows);
      const cz = Math.max(-hw + 1 + 2.5 * dz, Math.min(hw - 1 - 2.5 * dz, t.z));
      colors.forEach((col, i) => { const x = t.x + ((i % per) - (per - 1) / 2) * dx, zz = cz + (Math.floor(i / per) - (rows - 1) / 2) * dz, m = box(0.45, 0.6, 0.25, col, x, 1.1, zz); S.scene.add(m); k.push([col, x, zz]); });
      await new Promise((r) => setTimeout(r, 400)); S.scene.updateMatrixWorld(true);
      const pr = (x, y, zz) => { const q = new V3(x, y, zz).project(S.rig.camera); return [((q.x + 1) / 2) * innerWidth, ((1 - q.y) / 2) * innerHeight]; };
      return k.map(([col, x, zz]) => ({ col, a: pr(x, 1.1, zz + 0.125), g: [pr(x - dx / 2, 0, zz + 0.5), pr(x + dx / 2, 0, zz + 0.9), pr(x, 0, zz + 0.9)] })); }, colors);
    await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important }' }); await p.screenshot({ path: `${out}/${v}_${z}_${w}.png` }); writeFileSync(`${out}/${v}_${z}_${w}.json`, JSON.stringify(at));
  } catch (e) { console.log(j.join(' '), e.message.slice(0, 200)); } await c.close(); } })); await b.close(); console.log('fertig', colors.length, 'Farben');
