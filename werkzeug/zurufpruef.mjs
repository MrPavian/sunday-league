// zurufpruef.mjs <Repo>: Warum wirkt Taste 1 im Testspiel nicht, und wann kommt der Endbildschirm? (E2E_BASE = Server)
const [repo] = process.argv.slice(2);
const { launch, page } = await import(`file://${repo}/scripts/e2e/lib.mjs`);
const b = await launch(); const p = await page(b, 'desk', { query: '?venue=park&notitle&debug&dauer=20&seed=5' });
const st = () => p.evaluate(() => { const m = __sl.match; return { t: +m.time?.toFixed?.(1), phase: m.phase, lineup: !!m.lineup, orders: JSON.stringify(m.orders?.[0]), ui: [...document.querySelectorAll('#ui > *, body > *')].filter((e) => !e.hidden && e.id && e.offsetParent !== null).map((e) => e.id).join(','), focus: document.activeElement?.tagName + '.' + document.activeElement?.className }; });
await p.waitForTimeout(1500); console.log('Start', JSON.stringify(await st()));
await p.keyboard.press("Digit1"); for (let i = 0; i < 6; i++) { await p.waitForTimeout(700); console.log('nach Taste 1', JSON.stringify(await st())); }
await b.close(); process.exit();
for (let i = 0; i < 8; i++) { console.log('Ende +', i * 1.5, 's', JSON.stringify(await st()), await p.evaluate(() => document.getElementById('end').hidden)); await p.waitForTimeout(1500); }
console.log(p.errors); await b.close();
