import { readFileSync } from 'node:fs'; const [, , dir, repo] = process.argv; const L = await import(repo + '/scripts/e2e/lib.mjs'); const b = await L.launch();
await Promise.all([['port', 'de'], ['tiny', 'de'], ['desk', 'en']].map(async ([size, lang]) => { const p = await L.page(b, size, { store: { 'sunday-league:lang': lang } }); await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelector('.settings-link')?.click()); await p.waitForTimeout(600);
  const r = await p.evaluate(() => { const all = [...document.querySelectorAll('#settings [data-action="category"], #settings [role=tab], #settings [data-tab]')]; return { offen: !document.getElementById('settings').hidden, reiter: all.map((x) => x.innerText.trim()), da: !!document.querySelector('[data-action="leaguesize"]') }; });
  if (!r.da) { const t = await p.$$('#settings [data-action="category"], #settings [role=tab], #settings [data-tab]'); for (const x of t) { await x.click(); await p.waitForTimeout(200); if (await p.$('[data-action="leaguesize"]')) break; } }
  const g = await p.$('[data-action="leaguesize"]'); if (g) { await g.scrollIntoViewIfNeeded(); await p.waitForTimeout(200); }
  const v = await p.evaluate(() => ({ knoepfe: [...document.querySelectorAll('[data-action="leaguesize"]')].map((x) => `${x.innerText}${x.classList.contains('active') ? ' *' : ''} ${x.scrollWidth}/${x.clientWidth}`), seite: [document.documentElement.scrollWidth, innerWidth] }));
  console.log(size, lang, JSON.stringify(r), JSON.stringify(v), p.errors.length);
  if (g) { await p.click('[data-action="leaguesize"][data-value="8"]'); await p.waitForTimeout(150); const s8 = await p.evaluate(() => localStorage.getItem('sunday-league:leaguesize')); await p.click('[data-action="leaguesize"][data-value="20"]'); await p.waitForTimeout(150); console.log('  gemerkt', s8, await p.evaluate(() => localStorage.getItem('sunday-league:leaguesize'))); }
  await p.screenshot({ path: `${dir}/einstell-${size}.png` }); await p.context().close(); }));
await b.close();
