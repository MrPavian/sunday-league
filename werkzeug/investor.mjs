// investor.mjs <dir>: Stärke des Retortenclubs vorher, nach dem Einstieg, je weiterem Sommer und nach dem Ausstieg (Mittel der besten 7), je Ligastufe.
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2]; const C = await import(`file://${d}/src/career/career.js`), V = await import(`file://${d}/src/career/investor.js`), M = await import(`file://${d}/src/career/clubchange.js`), P = await import(`file://${d}/src/career/pyramid.js`);
const str = (c, k) => [...k.squad].map((i) => C.playerOf(c, i).rating).sort((a, b) => b - a).slice(0, 7).reduce((s, x) => s + x, 0) / 7;
for (const level of [2, 3, 5, 7]) {
  const row = []; let n = 0;
  for (let seed = 1; seed <= 400 && n < 25; seed++) {
    const c = C.createCareer({ seed }); if (!M.moveTo(c, P.ensureLeagues(c)[level][0].id, level)) throw new Error('kein Wechsel'); delete c.investor; c.season = 2; c.pendingNews = [];
    const b = Object.fromEntries(c.clubs.map((k) => [k.id, str(c, k)])); V.nextSeason(c); if (!c.investor) continue; n++;
    const k = C.clubById(c, c.investor.id); const r = [b[k.id], str(c, k)]; const mean = Object.values(b).reduce((s, x) => s + x, 0) / c.clubs.length;
    while (c.investor) { c.season++; V.nextSeason(c); if (c.investor) r[2] = str(c, k); } r[3] = str(c, k); r[4] = mean; row.push(r);
  }
  const av = (i) => { const l = row.map((r) => r[i]).filter((x) => x != null); return (l.reduce((s, x) => s + x, 0) / l.length).toFixed(1); };
  console.log('Stufe', level, '| n', n, '| Liga', av(4), '| vorher', av(0), '| Einstieg', av(1), '| weitere', av(2), '| Ausstieg', av(3));
}
