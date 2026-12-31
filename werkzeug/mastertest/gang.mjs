// gang.mjs <Ausgabe> <Aufträge Sprache:Größe,…>: Rundgang durch alle Bildschirme außerhalb des Vereinsheims – Titel, Menü, Einstellungen, Trainer anlegen,
// Gründung, Tutorial, Spiel (Anzeige, Taktik, Info, Wechsel), Halbzeit, Zeitung, Liveticker. Prüfungen wie seiten.mjs, je Bildschirm ein Bild. Server: E2E_BASE.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pruef } from './pruef.mjs';
const [aus, auftraege] = process.argv.slice(2), { launch, page, click, hScroll, smallTargets, settle, leaveHalftime, SIZES } = await import(`file://${process.env.REPO}/scripts/e2e/lib.mjs`);
const axe = readFileSync(process.env.AXE, 'utf8'); mkdirSync(aus, { recursive: true });
const b = await launch(), erg = [];
for (const a of auftraege.split(',')) {
  const [lang, size] = a.split(':');
  const store = { 'sunday-league:lang': lang, 'sunday-league:coachlevel': 'profi' };
  let p;
  const auf = async (name, wurzel = 'body') => {
    await p.waitForTimeout(500); await settle(p).catch(() => {});
    const o = { stand: 'x', lang, size, seite: name };
    try {
      Object.assign(o, await p.evaluate(pruef, [lang, wurzel]));
      if (await hScroll(p)) o.scroll = true;
      if (SIZES[size].touch) { const k = await smallTargets(p, `${wurzel} button`); if (k.length) o.klein = k.slice(0, 5); }
      if (!(await p.evaluate(() => !!window.axe))) await p.evaluate(axe);
      o.axe = await p.evaluate(async (w) => (await window.axe.run(w, { resultTypes: ['violations'], runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((v) => `${v.impact} ${v.id} ×${v.nodes.length}: ${v.nodes[0].target.join(' ')} ${v.nodes[0].any[0]?.message?.slice(0, 120) ?? ''}`), wurzel);
    } catch (e) { p.errors.push(`${name}: ${e.message.slice(0, 200)}`); }
    if (p.errors.length) { o.fehler = [...p.errors]; p.errors.length = 0; }
    await p.screenshot({ path: `${aus}/${lang}-${size}-${name}.png` }); erg.push(o);
  };
  const tu = async (name, f) => { try { await f(); } catch (e) { p.errors.push(`${name}: ${e.message.slice(0, 200)}`); await auf(`${name}-FEHLER`); } };
  // 1. Titel und Menü
  p = await page(b, size, { query: '', store }); await auf('titel');
  await tu('menue', async () => { await p.keyboard.press('Enter'); await p.waitForTimeout(900); await auf('menue'); }); await p.context().close();
  p = await page(b, size, { query: '?notitle&debug', store }); await auf('menue-direkt');
  await tu('einstellungen', async () => {
    const s = await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find((e) => e.offsetParent && /Einstellungen|Settings/i.test(e.textContent + (e.title ?? '') + (e.ariaLabel ?? ''))); x?.click(); return !!x; });
    if (!s) throw new Error('kein Knopf Einstellungen'); await p.waitForTimeout(700); await auf('einstellungen');
    const n = await p.evaluate(() => { const e = [...document.querySelectorAll('*')].filter((x) => x.scrollHeight > x.clientHeight + 40 && /(auto|scroll)/.test(getComputedStyle(x).overflowY) && x.offsetParent).sort((x, y) => y.clientHeight - x.clientHeight)[0]; if (e) e.scrollTop = 1e6; return !!e; }); if (n) await auf('einstellungen-unten');
    await p.keyboard.press('Escape');
  });
  await tu('trainer', async () => { await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('.career button').click()); await p.waitForTimeout(900); await auf('trainer-anlegen'); await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test'); await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1500); await auf('gruendung'); await click(p, '[data-action="foundClub"]'); await p.waitForTimeout(1000); await auf('tutorial-frage');
    await p.evaluate(() => document.querySelector('.tutorial:not([hidden]) .tut-bubble[data-step="offer"] [data-tut]:not([data-tut="stop"])')?.click()); await p.waitForTimeout(800); await auf('tutorial-1'); });
  await p.context().close();
  // 2. Spiel an der Seitenlinie
  p = await page(b, size, { query: '?venue=grossfeld&notitle&trainer&debug&dauer=60&seed=3', store }); await p.waitForTimeout(2500); await auf('spiel');
  for (const k of ['plan', 'info', 'sub']) await tu(k, async () => { await p.evaluate((x) => { const e = document.querySelector(`[data-tap="${x}"]`); if (!e) throw new Error('Knopf fehlt: ' + x); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); e.click(); }, k); await p.waitForTimeout(800); await auf(`spiel-${k}`); await p.keyboard.press('Escape'); await p.waitForTimeout(500); });
  await tu('halbzeit', async () => { await p.waitForFunction(() => !document.getElementById('halfpanel').hidden, null, { timeout: 200000 }); await p.waitForTimeout(900); await auf('halbzeit', '#halfpanel'); await leaveHalftime(p); });
  await tu('zeitung', async () => {
    await p.waitForFunction(() => !document.getElementById('end').hidden, null, { timeout: 200000 }); await p.waitForTimeout(1200); await auf('zeitung', '#end');
    const n = await p.$$eval('#end .news-tab', (e) => e.length); for (let i = 1; i < n; i++) { await p.evaluate((k) => document.querySelectorAll('#end .news-tab')[k].click(), i); await auf(`zeitung-${i + 1}`, '#end'); }
  });
  await p.context().close();
  // 3. Liveticker aus dem Vereinsheim
  if (process.env.STAND) {
    p = await page(b, size, { query: '?notitle&debug', store: { ...store, 'sunday-league:career': readFileSync(process.env.STAND, 'utf8') } });
    await tu('ticker', async () => { await click(p, '.career [data-c="continue"]'); await p.waitForTimeout(1500); await p.evaluate(() => { const x = [...document.querySelectorAll('#club button')].find((e) => /Liveticker|live ticker/i.test(e.textContent)); if (!x) throw new Error('kein Liveticker-Knopf'); x.click(); }); await p.waitForTimeout(4000); await auf('ticker'); await p.waitForTimeout(15000); await auf('ticker-2'); });
    await p.context().close();
  }
  console.log(a, 'fertig');
}
writeFileSync(`${aus}/erg-${auftraege.replace(/[^\w]+/g, '_')}.json`, JSON.stringify(erg)); await b.close();
