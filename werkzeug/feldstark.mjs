// feldstark.mjs <dir>: Stärke der Teilnehmer im Bundespokal nach Stufe (Mittel aus 5 Startwerten), eigene Stufe 5 und 11
const d = process.argv[2]; const P = await import(`file://${d}/src/career/pokal.js`); const C = await import(`file://${d}/src/career/career.js`);
for (const [ls, lv] of [[6, 5], [20, 5], [20, 9]]) { const S = {};
  for (let seed = 1; seed <= 5; seed++) { const c = C.createCareer({ seed, leagueSize: ls }); c.level = lv; c.bundQual = c.season; const cup = P.startPokal(c, 'bund'); for (const f of cup.field) (S[`${f.klass}${f.level}`] ??= []).push(f.str ?? 0); }
  console.log(ls, lv, Object.entries(S).map(([k, v]) => `${k}: n ${v.length / 5} Ø ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)} (${Math.min(...v)}–${Math.max(...v)})`).join(' | ')); }
