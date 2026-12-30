// Neue Plätze (ROADMAP 73) im Bild. node plaetze73.mjs <Dev-Server> <Ordner> <hoch|quer> <venue:look:x:z>,… – gibt Draw Calls, Dreiecke, Fehler aus.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, form, list] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const one = async (item) => { const [venue, look, x, z] = item.split(':');
  const p = await b.newPage({ viewport: form === 'hoch' ? { width: 390, height: 780 } : { width: 960, height: 540 } }), errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(`${base}/?venue=${venue}${look === '-' ? '' : `&look=${look.replaceAll('+', ',')}`}&notitle&debug&dauer=300&seed=4&quality=ANDROID_MEDIUM${process.env.QS ?? ''}`); await p.waitForFunction(() => globalThis.__sl?.match && globalThis.__sl?.crowd, null, { timeout: 90000 });
  await p.addStyleTag({ content: '#shoutbar,#hud{visibility:hidden!important}' });
  await p.evaluate((c) => { document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click(); const { rig } = __sl, place = rig.place.bind(rig), P = __sl.match.pitch; globalThis.cam = c; rig.place = () => place(c[0] * (P.halfLength + 2), c[1], 1); }, [+x, +(z || 0)]);
  await p.waitForTimeout(1200); await p.screenshot({ path: `${out}/${venue}_${look.replaceAll('+', '-')}_${x}${form === 'hoch' ? 'h' : ''}.png` });
  const r = await p.evaluate(() => new Promise((res) => requestAnimationFrame(() => res([__sl.renderer.info.render.calls, __sl.renderer.info.render.triangles]))));
  console.log(venue, look, x, form, 'Draw Calls', r[0], 'Dreiecke', r[1], 'Fehler', errors.length, errors.slice(0, 2).join(' | ')); await p.close(); };
const jobs = list.split(','); const work = async () => { while (jobs.length) { const j = jobs.shift(); await one(j).catch((e) => console.log(j, e.message.slice(0, 200))); } };
await Promise.all([work(), work()]); await b.close();
