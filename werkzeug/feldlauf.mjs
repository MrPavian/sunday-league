// feldlauf.mjs <dir> <SeedVon> <SeedBis>: Bundespokal als Amateur sechsmal gewinnen, Klassen der Gegner und der Verbliebenen
const [,, d, a, b] = process.argv; const P = await import(`file://${d}/src/career/pokal.js`); const C = await import(`file://${d}/src/career/career.js`);
const T = {}; let finalAma = 0, n = 0;
for (let seed = +a; seed <= +b; seed++) {
  const c = C.createCareer({ seed }); c.level = 5; c.bundQual = c.season;
  const cup = P.startPokal(c, 'bund'); const me = C.humanClub(c).id; const seen = [];
  for (let r = 0; r < 6; r++) {
    const alive = cup.field.filter((f) => cup.alive.includes(f.id));
    const k = {}; alive.forEach((f) => (k[f.klass] = (k[f.klass] ?? 0) + 1));
    c.round = cup.rounds[cup.round];
    const tie = P.roundTies(cup).find((t) => t.home === me || t.away === me);
    seen.push(`${cup.guests.at(-1).klass}[${Object.entries(k).map(([x, y]) => x[0] + y).join(' ')}]`);
    tie.result = tie.home === me ? { home: 2, away: 0 } : { home: 0, away: 2 };
    P.afterHumanTie(c, 'bund');
  }
  n++; if (seen.some((s) => s.startsWith('ama'))) { finalAma++; console.log(seed, seen.join(' ')); }
}
console.log('Seeds', n, 'mit Amateur als Gegner', finalAma);
