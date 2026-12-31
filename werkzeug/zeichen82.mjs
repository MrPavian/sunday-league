// Alle Namen und Vereine, die der Stadionsprecher kennen soll, und ihre Sonderzeichen. node zeichen82.mjs <Repo>
const R = process.argv[2]; const C = await import(`${R}/src/career/career.js`), RN = await import(`${R}/src/data/regionalnames.js`), RL = await import(`${R}/src/career/realleagues.js`);
const odd = (list, ok) => list.filter((x) => [...x].some((c) => !ok.test(c)));
const names = (eds) => { const f = new Set(), l = new Set(); for (const [e, r] of eds) { C.setNameEdition(e, r); for (const p of C.getPool().everyone()) { const [a, ...b] = p.name.split(' '); f.add(a); l.add(b.join(' ')); } } return [[...f], [...l]]; };
const de = names([[4], [9], ...[null, ...Object.keys(RN.REGION_NAMES)].map((r) => [11, r])]), en = names([[5], [12]]);
console.log('de', de.map((x) => x.length), 'Sonderzeichen:', odd([...de[0], ...de[1]], /[a-zäöüß '-]/i).join(' '));
console.log('mehrteilig:', [...de[0], ...de[1]].filter((x) => /[ '-]/.test(x)).join(' | '));
console.log('en', en.map((x) => x.length), odd([...en[0], ...en[1]], /[a-z '-]/i).join(' '), '|', [...en[0], ...en[1]].filter((x) => /[ '-]/.test(x)).join(' | '));
const clubs = new Set(); for (let l = 1; l <= 12; l++) for (const c of [...RL.realClubs(l), ...(l <= 9 ? RL.outsideClubs(l) : [])]) clubs.add(c.name);
console.log([...clubs].join(' | '));
