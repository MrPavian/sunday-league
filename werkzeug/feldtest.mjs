// feldtest.mjs <dir> <Seed>: Bundespokal im alten Feld (ohne Profiligen), Stand für Stand vergleichen
const d = process.argv[2]; const seed = +process.argv[3];
const P = await import(`file://${d}/src/career/pokal.js`); const C = await import(`file://${d}/src/career/career.js`);
const c = C.createCareer({ seed }); c.level = 5; c.bundQual = c.season; console.log('pro', c.pro);
const cup = P.startPokal(c, 'bund');
console.log(cup.field.length, cup.field.slice(0, 70).map((f) => `${f.id}:${f.klass}:${f.str}`).join(' '));
console.log(cup.guests.map((g) => `${g.id} ${g.klass} ${g.level}`));
