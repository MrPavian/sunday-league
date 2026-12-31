// museum79.mjs <dir> <ziel> <grösse> <sprache>: „In Erinnerung“ mit Erinnerungsstück im Museum ansehen (Breite, Fehler).
const [dir, out, size, lang] = process.argv.slice(2);
const { launch, page, founding, click } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(); const p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:lang': lang } });
await p.click('.career button'); await p.waitForTimeout(400); await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test'); await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1200); await founding(p);
await p.evaluate(async () => { const C = await import('/src/career/career.js'); (await import('/src/career/farewell.js')).LIFEPATHS.on = true; const c = __sl.career; const club = C.humanClub(c).id;
  c.farewell = { dead: ['zaun', 'platzwart'].map((elder, i) => ({ idx: null, name: i ? 'Karl-Heinz Westermann' : 'Hannelore Beispiel', age: 84, season: 1, club, what: i ? 'früherer Platzwart' : 'Stammgast am Zaun', memento: { elder, role: null } })) };
  c.elders = { list: [{ id: 0, kind: 'gerettet', name: 'Horst Beispiel', age: 61, since: 1 }], n: 1 }; });
await click(p, '[data-action="area"][data-value="club"]').catch(() => {}); await p.waitForTimeout(200);
const t = p.locator('#club [data-action="tab"][data-value="leben"]'); if (await t.count()) await t.first().click(); await p.waitForTimeout(400);
for (const id of ['in-memory', 'souls']) { let m = p.locator(`[data-testid="${id}"]`); if (!(await m.count())) { const s = p.locator('#club [data-value="museum"], #club [data-part="museum"]'); if (await s.count()) { await s.first().click(); await p.waitForTimeout(300); } m = p.locator(`[data-testid="${id}"]`); }
  console.log(size, lang, id, await m.count(), (await m.count()) ? (await m.innerText()).replace(/\s+/g, ' ').slice(0, 260) : ''); if (await m.count()) { await m.scrollIntoViewIfNeeded(); await p.screenshot({ path: `${out}/museum-${size}-${lang}-${id}.png` }); } }
console.log('Überbreite', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'Fehler', p.errors.length); await b.close();
