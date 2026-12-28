// feldweit.mjs <dir> <Seeds> <eigene Stufe> <gewinnen 0/1>: Verbliebene je Runde nach Stufe (Mittel)
const [,, d, n, lv, win] = process.argv; const P = await import(`file://${d}/src/career/pokal.js`); const C = await import(`file://${d}/src/career/career.js`);
const R = Array.from({ length: 7 }, () => ({}));
for (let seed = 1; seed <= +n; seed++) { const c = C.createCareer({ seed }); c.level = +lv; c.bundQual = c.season; const cup = P.startPokal(c, 'bund'); const me = C.humanClub(c).id;
  let out = false;
  for (let r = 0; r < 6; r++) { for (const f of cup.field) if (cup.alive.includes(f.id)) R[r][f.level] = (R[r][f.level] ?? 0) + 1;
    c.round = cup.rounds[cup.round]; const tie = P.roundTies(cup).find((t) => t.home === me || t.away === me);
    if (!tie) break; const w = +win === 1; tie.result = (tie.home === me) === w ? { home: 2, away: 0 } : { home: 0, away: 2 }; P.afterHumanTie(c, 'bund'); if (!w) break; } }
R.forEach((x, r) => console.log(r + 1, Object.entries(x).map(([k, v]) => `L${k} ${(v / n).toFixed(2)}`).join('  ')));
