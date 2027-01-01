// Fehlersuche: Was macht das Karrierespiel, wenn die Darstellung dauernd scheitert?
const R = process.argv[2]; const { launch, page, click } = await import(R + '/scripts/e2e/lib.mjs'); const { createCareer, startWeek } = await import(R + '/src/career/career.js');
const c = createCareer({ seed: 7, coach: { first: 'Erika', last: 'Test', age: 40, style: 'taktiker', children: [] } }); startWeek(c);
const b = await launch(); const p = await page(b, 'land', { query: '?notitle&debug&dauer=20', store: { 'sunday-league:career': JSON.stringify(c) } });
await click(p, '#menu [data-c="continue"]'); await p.waitForTimeout(1500);
console.log('Aktionen', await p.evaluate(() => [...new Set([...document.querySelectorAll('#club [data-action]')].map((x) => x.dataset.action))].join(' ')));
await p.evaluate(() => { const o = __sl.view.constructor.prototype; o.sync = () => { throw new Error('Probe Figuren'); }; const h = o.handleEvents; o.handleEvents = function (m, ...a) { if (m.events.length) throw new Error('Probe Ereignisse'); return h.call(this, m, ...a); }; });
await p.click('[data-action="onCoach"]').catch((e) => console.log('onCoach', e.message.slice(0, 100)));
for (let i = 0; i < 9; i++) { await p.waitForTimeout(4000); console.log(JSON.stringify(await p.evaluate(() => ({ mode: document.body.className, t: +__sl.match.time.toFixed(1), d: __sl.match.duration, ph: __sl.match.phase, prel: !!__sl.view.prelude && !__sl.view.prelude.ready, half: !document.getElementById('halfpanel').hidden, end: !document.getElementById('end').hidden, frame: __sl.diag.frame, sys: __sl.diag.sys, n: document.getElementById('notice').dataset.kind })))); await p.evaluate(() => document.querySelector('.half-panel [data-action="go"]')?.click()); }
console.log(p.errors.slice(0, 6)); await b.close();
