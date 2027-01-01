// Bilder von Meldung, beschädigtem Spielstand und Hauptmenü (Handy hoch und quer, Englisch)
const R = process.argv[2], O = process.argv[3]; const { launch, page, click } = await import(R + '/scripts/e2e/lib.mjs'); const { createCareer, startWeek } = await import(R + '/src/career/career.js');
const c = createCareer({ seed: 7, coach: { first: 'Erika', last: 'Test', age: 40, style: 'taktiker', children: [] } }); startWeek(c); const raw = JSON.stringify(c); const K = 'sunday-league:career'; const b = await launch();
const shot = async (size, store, q, steps, name) => { const p = await page(b, size, { query: q, store }); for (const s of steps) { await s(p); await p.waitForTimeout(700); } await p.screenshot({ path: `${O}/${name}.png` }); const small = await p.evaluate(() => [...document.querySelectorAll('#notice:not([hidden]) button, #saves:not([hidden]) button')].map((x) => [x.textContent, Math.round(x.getBoundingClientRect().height)]).filter((x) => x[1] < 44)); console.log(name, 'zu klein:', JSON.stringify(small), 'breiter als Bild:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)); await p.context().close(); };
const full = (p) => p.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('voll', 'QuotaExceededError'); }; window.dispatchEvent(new Event('pagehide')); });
await Promise.all([
  shot('port', { [K]: raw.slice(0, 4000), [K + ':backup']: raw }, '?notitle', [], 'menue'),
  shot('port', { [K]: raw.slice(0, 4000), [K + ':backup']: raw, [K + ':3:beschaedigt']: 'x' }, '?notitle', [(p) => click(p, '#menu [data-c="saves"]')], 'staende'),
  shot('land', { [K]: raw }, '?notitle&debug', [(p) => click(p, '#menu [data-c="continue"]'), full], 'voll_quer'),
  shot('tiny', { [K]: raw, 'sunday-league:lang': 'en' }, '?notitle&debug', [(p) => click(p, '#menu [data-c="continue"]'), (p) => p.evaluate(() => { __sl.view.constructor.prototype.sync = () => { throw new Error('x'); }; }), (p) => p.waitForTimeout(4000)], 'klemmt_klein'),
]); await b.close();
