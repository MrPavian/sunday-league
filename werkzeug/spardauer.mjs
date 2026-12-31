// spardauer.mjs <Repo>: Wie viele Saisons spart ein Verein auf einen Ausbau, vorher und jetzt (ROADMAP 87)? Überschüsse aus etat87.mjs.
const r = process.argv[2]; const { ETAT } = await import(`${r}/src/career/etat.js`); const { FACILITIES, buildCost } = await import(`${r}/src/career/facilities.js`); const { createCareer } = await import(`${r}/src/career/career.js`);
const old = { 1: 880, 2: 711, 3: 1521, 4: 1468, 5: 6489, 6: 12641, 7: 20078, 8: 32029 }, neu = { 1: 1525, 2: 4624, 3: 7699, 4: 9182, 5: 16130, 6: 26261, 7: 34470, 8: 50376 };
for (const [id, levels] of [['duschen', [1, 2]], ['grill', [1, 2]], ['kabine', [2, 3]], ['flutlicht', [2, 3, 5]], ['tribuene', [3, 5]], ['vereinsbus', [3, 5]], ['kunstrasen', [3, 5, 7]], ['jugendhaus', [4, 6]], ['stadion', [8]]]) {
  if (!FACILITIES[id]) { console.log('fehlt', id); continue; }
  for (const lv of levels) { const c = createCareer({ seed: 5 }); c.level = lv; c.platz = {}; const g = (on, w) => ((ETAT.on = on), buildCost(c, id, w)); const a = g(false, 'handwerker'), b = g(true, 'handwerker'), e = g(true, 'einsatz');
    console.log(FACILITIES[id].name.padEnd(28), 'Liga', lv, `vorher ${a} € = ${(a / old[lv]).toFixed(1)} Saisons`, `jetzt ${b} € = ${(b / neu[lv]).toFixed(1)}`, `mit Arbeitseinsatz ${e} € = ${(e / neu[lv]).toFixed(1)}`); }
}
