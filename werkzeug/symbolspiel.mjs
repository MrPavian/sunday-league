// symbolspiel.mjs <dir> <ziel>: Auswechseltafel mit Verletztem, Halbzeit und Spielbericht mit Pixel-Symbolen (Handyformat).
const [dir, out] = process.argv.slice(2);
const { launch, page, founding } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(); const p = await page(b, 'port', { query: '?notitle&debug&dauer=16' });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.route(/ui\/ds\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('PIXEL = { on: false }', 'PIXEL = { on: true }') }); });
await p.reload(); await p.waitForTimeout(1200);
await p.click('.career button'); await p.waitForTimeout(300); await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test');
await p.click('#creator [data-action="done"]'); await p.waitForTimeout(900); await founding(p);
const stop = () => p.evaluate(() => document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click()); await stop();
const shot = (n) => p.screenshot({ path: `${out}/spiel-${n}.png` });
await p.locator('#club .coach-play').first().click(); await p.waitForTimeout(4000); await stop();
console.log(await p.evaluate(() => { const m = __sl.match; const me = m.coachTeam ?? 0; const pl = m.players.filter((x) => x.team === me && x.role !== 'gk'); pl[0].knock = { kind: 'zerrung' }; pl[1].oop = pl[1].oop ?? null; return [m.phase, me, pl.length, m.bench[me].length].join(' '); }));
console.log('Knöpfe', await p.evaluate(() => JSON.stringify([...document.querySelectorAll('.hud-btn')].map((x) => [x.innerText.trim(), Math.round(x.getBoundingClientRect().width), Math.round(x.querySelector('svg')?.getBoundingClientRect().width ?? -1), getComputedStyle(x).padding, getComputedStyle(x).gap]))));
await shot('leiste'); await p.keyboard.press('x'); await p.waitForTimeout(900); await stop(); await shot('wechsel');
const outB = p.locator('.sub-token:not([disabled])').first(); if (await outB.count()) await outB.click({ force: true }); await p.waitForTimeout(200);
const inB = p.locator('.sub-panel [data-action="in"]').first(); if (await inB.count()) await inB.click({ force: true }); await p.waitForTimeout(300); await shot('wechsel2');
console.log('Symbole', await p.evaluate(() => document.querySelectorAll('.sub-panel .sign').length), 'Fehler', JSON.stringify(errs)); await b.close();
