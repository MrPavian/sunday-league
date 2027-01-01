// geschbild.mjs <Repo> <Ziel> <Grösse> <Sprache>: Schreibtisch mit Geschichten durchspielen und fotografieren (E2E_BASE = Dev-Server mit an).
const [dir, out, size, lang] = process.argv.slice(2);
const { launch, page, founding, smallTargets } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(), p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:lang': lang } });
await p.click('.career button'); await p.waitForTimeout(400); await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test');
await p.locator('#creator [data-action="startMode"][data-value="president"]').first().click({ force: true });
await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1000); await founding(p).catch((e) => console.log('Gründung', e.message.slice(0, 120)));
for (const sel of ['interview', 'talk', 'hire', 'sign', 'confirm', 'done']) { const x = p.locator(`[data-action="${sel}"]:visible`).first(); if (await x.count()) { await x.click(); await p.waitForTimeout(350); } }
await p.evaluate(() => document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click()); await p.waitForTimeout(150);
const go = async (sel) => { const el = p.locator(`#club ${sel}`).first(); if (!(await el.count())) return console.log('fehlt', sel); await el.click(); await p.waitForTimeout(150); };
const show = async (items, due) => { await p.evaluate(([i, d]) => { const c = __sl.career; c.desk.items = i; c.desk.due = d; c.desk.spent = 0; c.cash = 5000; }, [items, due]); await go('[data-action="area"][data-value="home"]'); await go('[data-action="area"][data-value="club"]'); await go('[data-action="tab"][data-value="me"]'); };
const shot = async (n) => { const el = p.locator('[data-testid="desk"]').first(); await el.evaluate((x) => x.scrollIntoView({ block: 'start' })); await p.waitForTimeout(120); await p.screenshot({ path: `${out}/${size}-${lang}-${n}.png` }); console.log(n, 'Überbreite', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'kleine Ziele', JSON.stringify(await smallTargets(p, '.desk button')).slice(0, 120)); };
const it = (id, ctx = {}) => ({ id, ctx, choice: null, text: null });
await show([it('talent', { kid: 'Emre' }), it('getraenke'), it('geburtstag')], [{ id: 'jsg_farben', in: 2, ctx: { club: 'SV Kanalbrücke' } }]); await shot('1-anfang');
await go('[data-action="deskPick"]:not([disabled])'); await shot('2-folge');
await show([it('getraenke_spur'), it('knirpse')], [{ id: 'talent_ruhm', in: 5, ctx: { kid: 'Emre' } }]); await shot('3-fortsetzung');
console.log('Fehler', p.errors.length, p.errors[0] ?? '');
await b.close();
