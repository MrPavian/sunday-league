// Absturzverhalten: Ausnahme in der Bildschleife, WebGL-Kontext weg, Speicher voll
import { readFileSync } from 'node:fs';
process.env.E2E_BASE = 'http://localhost:4391';
const { launch, page } = await import(process.argv[2] + '/scripts/e2e/lib.mjs'); const b = await launch(); const which = process.argv[3];
const save = readFileSync(process.argv[4], 'utf8'); const out = (...a) => console.log(which, ...a);
if (which === 'ausnahme') {
  const p = await page(b, 'land', { query: '?debug&notitle&seed=4', store: { 'sunday-league:career': save } });
  const f0 = await p.evaluate(() => __sl.diag.frame); await p.waitForTimeout(1500); const f1 = await p.evaluate(() => __sl.diag.frame);
  await p.evaluate(() => { const v = __sl.view, o = v.sync; let n = 0; v.sync = function (...a) { if (n++ === 0) throw new Error('Probe'); return o.apply(this, a); }; });
  await p.waitForTimeout(2500); const f2 = await p.evaluate(() => __sl.diag.frame); await p.waitForTimeout(2500); const f3 = await p.evaluate(() => __sl.diag.frame);
  out('Bilder vor der Ausnahme in 1,5 s:', f1 - f0, '| danach in 2,5 s:', f3 - f2, '| Meldung sichtbar:', await p.evaluate(() => /fehler|error/i.test(document.body.innerText)));
}
if (which === 'webgl') {
  const p = await page(b, 'land', { query: '?debug&notitle&seed=4', store: { 'sunday-league:career': save } });
  const lum = () => p.evaluate(() => new Promise((res) => requestAnimationFrame(() => { __sl.pixel.render(__sl.scene, __sl.rig.camera, { moving: true }); const g = __sl.renderer.getContext(); const w = g.drawingBufferWidth, h = g.drawingBufferHeight, d = new Uint8Array(4 * 64 * 64); g.readPixels((w >> 1) - 32, (h >> 1) - 32, 64, 64, g.RGBA, g.UNSIGNED_BYTE, d); let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; res(+(s / (64 * 64 * 3)).toFixed(1)); })));
  out('Helligkeit vorher', await lum()); await p.evaluate(() => { window.__e = __sl.renderer.getContext().getExtension('WEBGL_lose_context'); __e.loseContext(); }); await p.waitForTimeout(1500);
  out('nach Verlust: Bilder laufen', await p.evaluate(async () => { const a = __sl.diag.frame; await new Promise((r) => setTimeout(r, 800)); return __sl.diag.frame - a; }), 'verloren', await p.evaluate(() => __sl.renderer.getContext().isContextLost()), 'Hinweis', await p.evaluate(() => /grafik|neu laden|reload/i.test(document.body.innerText)));
  await p.evaluate(() => __e.restoreContext()); await p.waitForTimeout(3000); out('nach Wiederkehr: Helligkeit', await lum().catch((e) => 'Fehler ' + e.message.slice(0, 120)), 'Seitenfehler', p.errors.slice(0, 3)); await p.screenshot({ path: process.argv[5] + '/webgl.png' });
}
if (which === 'voll') {
  const p = await page(b, 'land', { query: '?debug&notitle', store: { 'sunday-league:career': save } });
  await p.evaluate(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'sunday-league:career') throw new DOMException('voll', 'QuotaExceededError'); return o.call(this, k, v); }; });
  await p.click('.career button'); await p.waitForTimeout(1500); const before = await p.evaluate(() => document.body.innerText.length);
  await p.evaluate(() => document.querySelector('#club [data-action]')?.click()); await p.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await p.waitForTimeout(600);
  out('Hinweis auf gescheitertes Speichern sichtbar:', await p.evaluate(() => /speicher|save|voll/i.test([...document.querySelectorAll('.toast, .ui-toast, [role=alert], [role=status]')].map((x) => x.innerText).join(' '))), 'Seitenfehler', p.errors.length);
}
await b.close();
