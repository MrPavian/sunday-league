// Neue Spielweisen im Browser: E2E_BASE=<Server> node stil63browser.mjs <Repo-Kopie mit Schalter an> <Ausgabeordner>
const [repo, dir] = process.argv.slice(2);
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { createCareer, startWeek } = await import(repo + '/src/career/career.js'), { moveTo } = await import(repo + '/src/career/clubchange.js'), { ensureLeagues } = await import(repo + '/src/career/pyramid.js');
const mk = (level, style) => { const c = createCareer({ seed: 5 }); if (level > 1) moveTo(c, ensureLeagues(c)[level][3].id, level); if (!c.week) startWeek(c); const k = c.clubs.find((x) => x.human); (k.tactic ??= { style: 'ausgewogen', systems: {} }).style = style; return JSON.stringify(c); };
const lib = await import(repo + '/scripts/e2e/lib.mjs'), b = await lib.launch();
const run = async (size, level, style, name) => {
  const p = await lib.page(b, size, { query: '?notitle&debug&trainer&quality=ANDROID_LOW', store: { 'sunday-league:coachlevel': 'profi', 'sunday-league:career': mk(level, style) } }), err = [], say = (...a) => console.log(`${name} ${size}:`, ...a);
  p.on('pageerror', (e) => err.push(e.message)); await p.waitForTimeout(1500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /^Karriere fortsetzen/.test(x.textContent.trim()))?.click()); await p.waitForTimeout(1500);
  for (let i = 0; i < 6; i++) await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Weiter|OK|Alles klar|Verstanden|Schließen)$/.test(x.textContent.trim()))?.click()), await p.waitForTimeout(150);
  await p.evaluate(() => document.querySelector('[data-action="area"][data-value="team"]')?.click()); await p.waitForTimeout(300);
  await p.evaluate(() => (document.querySelector('[data-action="tab"][data-value="tactic"]') ?? document.querySelector('[data-action="tab"][data-value="lineup"]'))?.click()); await p.waitForTimeout(500);
  const btn = () => p.evaluate(() => [...document.querySelectorAll('[data-action="tacticStyle"]')].map((e) => e.textContent.trim() + (e.disabled ? ' (gesperrt)' : '') + (e.classList.contains('active') ? ' *' : '')).join(' · '));
  say('Knöpfe:', await btn());
  for (const id of ['gegenpressing', 'zielspieler', 'positionsspiel']) { const ok = await p.evaluate((v) => { const e = document.querySelector(`[data-action="tacticStyle"][data-value="${v}"]`); if (!e || e.disabled) return false; e.click(); return true; }, id); if (ok) { await p.waitForTimeout(250); say(id, '→', await p.evaluate(() => document.querySelector('[data-action="tacticStyle"].active')?.textContent.trim()), '|', await p.evaluate(() => [...document.querySelectorAll('.tactic-board .hint')].map((e) => e.textContent.trim()).slice(0, 3).join(' | '))); } }
  await p.evaluate(() => document.querySelector('[data-action="tacticStyle"]')?.scrollIntoView({ block: 'center' })); await p.waitForTimeout(250); await p.screenshot({ path: `${dir}/${name}_${size}.png` });
  say('Hinweise:', await p.evaluate(() => [...document.querySelectorAll('.tactic-board .hint')].map((e) => e.textContent.trim()).slice(0, 3).join(' | ')));
  say('zu breit:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), err.length ? 'FEHLER ' + err.join(' | ') : 'keine Seitenfehler'); await p.close();
};
await Promise.all([run('port', 6, 'ausgewogen', 'liga6'), run('land', 6, 'ausgewogen', 'liga6'), run('port', 1, 'positionsspiel', 'liga1')]); await b.close();
