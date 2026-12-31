// taktbild.mjs <Repo>: gezeichnete Bilder je Sekunde mit und ohne Bildtakt (render/pace.js), sehr kleines Fenster, damit die Software-Grafik mitkommt.
const [repo] = process.argv.slice(2); const { launch, page, newCareer } = await import(`file://${repo}/scripts/e2e/lib.mjs`);
const b = await launch();
for (const on of [true]) {
  const p = await page(b, 'land', { query: '?venue=park&notitle&trainer&debug&dauer=60&quality=ANDROID_LOW' }); await p.setViewportSize({ width: 260, height: 160 });
  if (on) { await p.route(/render\/pace\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('PACE = { on: false', 'PACE = { on: true') }); }); await p.reload(); await p.waitForTimeout(1500); }
  await p.evaluate(() => { globalThis.__f = 0; const P = WebGL2RenderingContext.prototype, d = P.bindFramebuffer; P.bindFramebuffer = function (t, x) { if (x === null) globalThis.__f++; return d.call(this, t, x); }; globalThis.__r = 0; const t = () => (globalThis.__r++, requestAnimationFrame(t)); t(); });
  const rate = async (n) => { const a = await p.evaluate(() => [__f, __r, performance.now(), __sl.match.time]); await p.waitForTimeout(3000); const z = await p.evaluate(() => [__f, __r, performance.now(), __sl.match.time]); const s = (z[2] - a[2]) / 1000; console.log(on ? 'an ' : 'aus', n.padEnd(8), `Bildschirm ${((z[1] - a[1]) / s).toFixed(0)}/s`, `Bildwechsel ${((z[0] - a[0]) / s).toFixed(0)}/s`, `Spielzeit ${((z[3] - a[3]) / s).toFixed(2)} s/s`); };
  await p.waitForTimeout(5000); await rate('Spiel'); await p.keyboard.press('KeyX'); await p.waitForTimeout(500); await rate('Tafel');  await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(900); await rate('Menü'); console.log('Tafel offen', await p.evaluate(() => [...document.querySelectorAll('body > *')].filter((e) => !e.hidden && e.id && e.offsetParent !== null).map((e) => e.id).join(',')), 'Fehler', p.errors.length); await p.context().close();
}
await b.close();
