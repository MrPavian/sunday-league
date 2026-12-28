// pokalfeld.mjs <dir>: Stehen die Vereine der eigenen Liga im überregionalen Pokal? Vergleich nach Namen, je Stufe.
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2]; const C = await import(`file://${d}/src/career/career.js`), P = await import(`file://${d}/src/career/pyramid.js`), B = await import(`file://${d}/src/career/bundespokal.js`);
const c = C.createCareer({ seed: 5 }); const L = P.ensureLeagues(c);
const pros = B.FIELD_PROS(), amas = B.FIELD_AMATEURS();
console.log('Profis im Pokal', pros.length, '| Amateure', amas.length);
for (const l of Object.keys(L)) { const names = P.membersOf(c, Number(l)).map((x) => x.name); console.log('Stufe', l, names.length, 'Vereine | im Profifeld', names.filter((n) => pros.some((p) => p.name === n)).length, '| im Amateurfeld', names.filter((n) => amas.some((p) => p.name === n)).length, '|', names.slice(0, 6).join(', ')); }
console.log(pros.map((p) => `${p.name}${p.klass ? ` (${p.klass})` : ''}`).join(', '));
console.log(amas.map((p) => p.name).join(', '));
