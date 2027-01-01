// Lostöpfe aus/an: Qualifikation im dritten Wettbewerb unbeobachtet gespielt – Gegnerstärke und Anteil Weiterkommen.
const R = process.argv[2]; const im = (f) => import(`${R}/src/career/${f}`);
const { createCareer, humanClub } = await im('career.js'); const { startEuro, playSlot } = await im('europa.js'); const { moveTo } = await im('clubchange.js'); const { ensureLeagues } = await im('pyramid.js'); const { REAL_LEAGUE } = await im('realleagues.js').catch(() => ({}));
const { COEF } = await im('eurocoef.js');
for (const on of [false, true]) { COEF.on = on; let w = 0, n = 0, s = 0, first = [];
  for (let seed = 1; seed <= 60; seed++) { const c = createCareer({ seed, leagueSize: 20 }); moveTo(c, ensureLeagues(c)[12][2].id, 12); c.euroQual = { season: c.season, kind: 'eu3', domestic: { eu1: [], eu2: [], eu3: [] } };
    let cup; try { cup = startEuro(c); } catch (e) { console.log(seed, e.message); continue; }
    if (!cup.quali) { console.log('keine Qualifikation', Object.keys(c.euroQual)); break; }
    s += cup.quali.str; n++; while (!cup.done && cup.slots[cup.cursor]?.stage === 'q') playSlot(c, cup, cup.cursor); const ok = !cup.out; w += ok; if (seed < 9) first.push(`${cup.quali.id}:${cup.quali.str.toFixed(1)}:${ok ? 'weiter' : 'raus'}`); }
  console.log(on ? 'an ' : 'aus', 'weiter', w, '/', n, 'Stärke Gegner', (s / n).toFixed(1), first.join(' ')); }
