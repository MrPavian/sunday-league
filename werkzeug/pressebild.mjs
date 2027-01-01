// pressebild.mjs <Repo> <Ziel> <Grösse> <Sprache>: Presserunde am Schreibtisch durchspielen und fotografieren (Dev-Server; Schalter press wird hier eingeschaltet).
const [dir, out, size, lang] = process.argv.slice(2);
const { launch, page, founding, smallTargets } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(), p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:lang': lang } });
await p.route('**/src/career/desk.js*', async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('press: false', 'press: true') }); }); await p.reload(); await p.waitForTimeout(1500);
await p.click('.career button'); await p.waitForTimeout(400); await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test');
await p.locator('#creator [data-action="startMode"][data-value="president"]').first().click({ force: true });
await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1000); await founding(p).catch((e) => console.log('Gründung', e.message.slice(0, 120)));
for (const sel of ['interview', 'talk', 'hire', 'sign', 'confirm', 'done']) { const x = p.locator(`[data-action="${sel}"]:visible`).first(); if (await x.count()) { await x.click(); await p.waitForTimeout(350); } }
await p.evaluate(() => document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click()); await p.waitForTimeout(150);
const go = async (sel) => { const el = p.locator(`#club ${sel}`).first(); if (!(await el.count())) return console.log('fehlt', sel); await el.click(); await p.waitForTimeout(150); };
const show = async (now, extra = {}) => { await p.evaluate(([n, x]) => { const c = __sl.career; c.presse = { rel: {}, next: 99, now: n && { season: c.season, round: c.round, ...n }, words: [], recall: null, asked: {}, log: [], coach: c.hired?.id ?? null, fresh: false, ...x }; c.desk.items = []; c.desk.spent = 0; c.cash = 5000; }, [now, extra]); await go('[data-action="area"][data-value="home"]'); await go('[data-action="area"][data-value="club"]'); await go('[data-action="tab"][data-value="me"]'); };
const shot = async (n) => { const el = p.locator('[data-testid="press"]').first(); if (!(await el.count())) return console.log('keine Karte', n); await el.evaluate((x) => x.scrollIntoView({ block: 'start' })); await p.waitForTimeout(120); await p.screenshot({ path: `${out}/${size}-${lang}-${n}.png` }); console.log(n, 'Überlauf', await p.evaluate(() => [...document.querySelectorAll('[data-testid="press"] *')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').length + (document.documentElement.scrollWidth > innerWidth ? 1 : 0)), 'klein', await p.evaluate(() => [...document.querySelectorAll('[data-testid="press"] button')].filter((e) => e.getBoundingClientRect().height < 44).length)); };
const q = (id, x = {}) => ({ id, x, pick: null, effects: [] });
const medium = await p.evaluate(async () => (await import('/src/data/media.js')).MEDIA.filter((m) => m.from <= 1).map((m) => m.id)); console.log(medium.join(' '));
await show({ medium: medium[0], who: 0, qs: [q('recall', { say: 'Wir wollen aufsteigen.', broke: 'Gereicht hat es nicht.' }), q('wurst')], head: null }); await shot('1-fragen');
await go('[data-action="deskPress"][data-value="1:2"]'); await shot('2-halb');
await go('[data-action="deskPress"][data-value="0:0"]'); await shot('3-schlagzeile');
await show(null, { words: [{ id: 'aufstieg', say: 'Wir wollen aufsteigen.', medium: medium[0], season: 1, round: 0 }], log: [{ medium: medium[1] ?? medium[0], text: 'Großes Mundwerk im kleinen Vereinsheim', good: false }] }); await shot('4-versprochen');
console.log('Fehler', p.errors.length, p.errors[0] ?? '');
await b.close();
