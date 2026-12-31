// vier.mjs <Stand.json> <Ausgabe> <teil>: Gegenprobe zu S11, S12, S17. Teil: gruendung | zeitung | ticker. Server: E2E_BASE.
import { readFileSync, mkdirSync } from 'node:fs';
const [stand, aus, teil] = process.argv.slice(2), { launch, page, click, settle, leaveHalftime, SIZES } = await import(`file://${process.env.REPO}/scripts/e2e/lib.mjs`);
mkdirSync(aus, { recursive: true }); const b = await launch(), store = { 'sunday-league:lang': 'de', 'sunday-league:coachlevel': 'profi' };
const schuss = (p, n) => p.screenshot({ path: `${aus}/${n}.png` });
if (teil === 'gruendung') for (const size of ['land', 'desk', 'port', 'tiny']) {
  const p = await page(b, size, { query: '?notitle&debug', store }); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('.career button').click()); await p.waitForTimeout(900);
  await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test'); await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1500);
  await p.evaluate(() => { document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click(); document.querySelector('.verband-form')?.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(500);
  console.log(size, JSON.stringify(await p.evaluate(() => { const v = document.querySelector('.verband-form'); if (!v) return 'FEHLT'; const r = [...v.children].map((e) => e.getBoundingClientRect()), s = v.querySelector('select').getBoundingClientRect(); return { kinder: r.map((x) => [x.left, x.top, x.right, x.bottom].map(Math.round).join()), select: [s.left, s.top, s.right, s.bottom].map(Math.round).join(), ueberlappt: r.slice(1).some((x) => x.left < s.right - 1 && s.left < x.right - 1 && x.top < s.bottom - 1 && s.top < x.bottom - 1) }; })));
  await schuss(p, `gruendung-${size}`); await p.context().close();
}
if (teil.startsWith('zeitung')) { const size = teil.split(':')[1];
  const p = await page(b, size, { query: '?venue=grossfeld&notitle&trainer&debug&dauer=20&seed=3', store });
  await p.waitForFunction(() => !document.getElementById('halfpanel').hidden, null, { timeout: 90000 }); await leaveHalftime(p);
  await p.waitForFunction(() => !document.getElementById('end').hidden, null, { timeout: 90000 }); await p.waitForTimeout(800);
  const n = await p.$$eval('#end .news-tab', (e) => e.length);
  for (let i = 0; i < n; i++) { await p.evaluate((k) => document.querySelectorAll('#end .news-tab')[k].click(), i); await p.waitForTimeout(500);
    console.log(size, 'Seite', i + 1, JSON.stringify(await p.evaluate(() => { const g = document.querySelector('#end .news-page'), f = document.querySelector('#end .news-foot').getBoundingClientRect(), l = Math.max(...[...g.querySelectorAll('*')].map((e) => e.getBoundingClientRect().bottom)), blatt = document.querySelector('#end .paper').getBoundingClientRect(), e = document.getElementById('end'); return { ueberLeiste: Math.round(l - f.top), ausBlatt: Math.round(f.bottom - blatt.bottom), rollbar: e.scrollHeight - e.clientHeight, overflow: getComputedStyle(e).overflowY }; })));
    await schuss(p, `zeitung-${size}-${i + 1}`); }
}
if (teil === 'ticker') { const p = await page(b, 'port', { query: '?notitle&debug', store: { ...store, 'sunday-league:career': readFileSync(stand, 'utf8') } });
  await click(p, '.career [data-c="continue"]'); await p.waitForTimeout(1500);
  const da = await p.evaluate(() => { const x = [...document.querySelectorAll('#club button')].find((e) => /Liveticker|live ticker/i.test(e.textContent)); x?.click(); return !!x; }); await p.waitForTimeout(2500);
  console.log('ticker Knopf', da, await p.evaluate(() => [...document.querySelectorAll('.clock')].filter((e) => e.offsetParent).map((e) => e.textContent)), await p.evaluate(() => /undefined/.test(document.body.innerText))); await schuss(p, 'ticker'); }
await b.close();
