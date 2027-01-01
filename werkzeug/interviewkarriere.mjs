// interviewkarriere.mjs <Repo> <Ordner> <Server> <coach|president> <größe>: erstes Karrierespiel bis zum Abpfiff, Interview durchtippen, Kreisblatt, beste Szenen, zurück, „Weiter“ ins Vereinsheim.
const [dir, out, base, who, size] = process.argv.slice(2); process.env.E2E_BASE = base;
const { launch, page, click, leaveHalftime, founding } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(), p = await page(b, size, { query: '?notitle' });
await p.route(/render\/interview\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('on: false', 'on: true') }); });
await p.goto(`${base}/?notitle&debug&dauer=60&seed=9`); await p.waitForSelector('.career button'); await p.waitForTimeout(800);
await p.click('.career button'); await p.waitForTimeout(500);
if (who === 'president') await p.click('#creator [data-action="startMode"][data-value="president"]');
await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test'); await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1500);
if (who === 'president') {
  await click(p, '[data-action="foundClub"]'); await p.waitForTimeout(800); await click(p, '.hire [data-action="talk"]'); await click(p, '.hire [data-action="sign"]'); await p.waitForTimeout(800);
  if (await p.$('[data-tut="no"]')) await click(p, '[data-tut="no"]');
  await click(p, '[data-action="onCoach"]');
} else { await founding(p); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('[data-tut="no"]')?.click()); await p.waitForTimeout(300); await p.evaluate(() => (document.querySelector('[data-action="onCoach"]') ?? document.querySelector('.hub-actions button')).click()); }
await p.waitForFunction(() => __sl.match && !__sl.match.attract && document.getElementById('club').hidden, null, { timeout: 20000 }); await p.waitForTimeout(1500);
await p.evaluate(() => { const { match: m, regie: r } = __sl; for (let i = 0; i < 2e5 && m.time < m.duration * 0.96 && m.phase !== 'ended'; i++) r.next().events.length = 0; });
await leaveHalftime(p).catch(() => {});
const st = () => p.evaluate(() => ({ talk: document.body.classList.contains('talking'), end: !document.getElementById('end').hidden, card: !document.getElementById('replay').hidden, who: document.querySelector('#replay b').textContent, text: document.querySelector('#replay span').textContent, phase: __sl.match.phase, club: !document.getElementById('club').hidden, rep: __sl.view?.interview?.model.group.visible ?? null, gast: __sl.view?.interview ? __sl.match.players.find((q) => q.id === __sl.view.interview.talk.guest)?.team : null }));
await p.waitForFunction(() => document.body.classList.contains('talking'), null, { timeout: 70000 }).catch(() => {});
const log = [['Interview', await st()]];
await p.waitForTimeout(700); await p.screenshot({ path: `${out}/karriere-${who}-${size}-0.png` });
await p.keyboard.press('Enter'); await p.waitForTimeout(300); log.push(['Enter', await st()]);
await p.keyboard.press('Escape'); await p.waitForTimeout(500); log.push(['Esc', await st()]);
await p.screenshot({ path: `${out}/karriere-${who}-${size}-1.png` });
if (await p.$('#end [data-scenes]')) { await click(p, '#end [data-scenes]'); await p.waitForTimeout(900); log.push(['Szenen', await st()]); await click(p, '#replay button'); await p.waitForTimeout(600); log.push(['zurück', await st()]); }
await p.keyboard.press('Enter'); await p.waitForTimeout(2500); log.push(['weiter', await st()]);
await p.screenshot({ path: `${out}/karriere-${who}-${size}-2.png` });
console.log(`${who} ${size}\n` + log.map(([a, s]) => `  ${a}: ${JSON.stringify(s)}`).join('\n') + `\n  Fehler ${p.errors.length} ${p.errors.slice(0, 2).join(' | ')}`);
await b.close();
