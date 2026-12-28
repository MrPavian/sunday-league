// auswahl.mjs <dir> <ziel> <grösse>: alle Auswahlfelder im Vereinsheim suchen und fotografieren.
const [dir, out, size = 'port'] = process.argv.slice(2); const I = (p) => import(`file://${dir}/${p}`);
const C = await I('src/career/career.js'); const { launch, page, click, hScroll, declineTutorial } = await I('scripts/e2e/lib.mjs');
const c = C.createCareer({ seed: 5, coach: { first: 'Toni', last: 'Test', age: 45, style: 'spielmacher', relation: 'single', children: [], profession: 'Angestellter', mode: 'coachOnly' } });
c.cash = 90000; c.level = 3; delete c.founding; c.tutorial = { done: true }; if (!c.week) C.startWeek(c); const TP = await I('src/career/tacticpresets.js'); TP.savePreset(c, 'Auswärts mauern'); const SW = await I('src/career/switches.js').catch(() => I('src/sim/switches.js')); console.log(Object.keys(SW).join(','));
const b = await launch(); const p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:career': JSON.stringify(c) } });
await p.click('.career button'); await p.waitForTimeout(1200); await declineTutorial(p).catch(() => {});
const seen = new Set();
const suche = async (wo) => {
  for (const el of await p.$$('select')) {
    const k = await el.evaluate((e) => Object.keys(e.dataset).join('-') || e.id); if (seen.has(k) || !(await el.isVisible())) continue; seen.add(k);
    await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(150);
    const st = await el.evaluate((e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return `${s.color} auf ${s.backgroundColor}, ${Math.round(r.width)}×${Math.round(r.height)}, rechts ${Math.round(innerWidth - r.right)}`; });
    await p.screenshot({ path: `${out}/ausw-${size}-${k}.png` }); console.log(size, wo, k, st);
  }
};
const areas = await p.$$eval('[data-action="area"]', (l) => [...new Set(l.map((e) => e.dataset.value))]);
for (const a of areas) { await click(p, `[data-action="area"][data-value="${a}"]`); await p.waitForTimeout(250); await suche(a);
  for (const t of await p.$$eval('#club [data-action="tab"]', (l) => l.map((e) => e.dataset.value))) { await click(p, `[data-action="tab"][data-value="${t}"]`).catch(() => {}); await p.waitForTimeout(250); await suche(`${a}/${t}`);
    for (const y of await p.$$eval('#club [data-action="youthTab"]', (l) => l.map((e) => e.dataset.value))) { await click(p, `[data-action="youthTab"][data-value="${y}"]`).catch(() => {}); await p.waitForTimeout(200); await suche(`${a}/${t}/${y}`); }
    const add = await p.$('#club [data-action="addSwitch"]'); if (add) { await add.evaluate((e) => e.click()); await p.waitForTimeout(300); await suche('Wechsel'); }
    const pl = await p.$('[data-action="playerCard"]'); if (pl && !seen.has('shirtno-testid')) { await pl.evaluate((e) => e.click()); await p.waitForTimeout(300); await suche(`${a}/${t}/Karte`); } } }
for (const t of ['club', 'name', 'design']) {}
console.log(size, 'gefunden', [...seen].join(', '), '| quer', await hScroll(p), '| Fehler', p.errors.length); await b.close();
