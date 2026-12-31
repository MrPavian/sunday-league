globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2]; const L = await import(`file://${d}/src/career/clubs.js`), B = await import(`file://${d}/src/career/bundespokal.js`);
for (let l = 1; l <= 12; l++) console.log(l, [...L.LEAGUES[l].clubs, ...(L.EXTRA_CLUBS[l] ?? [])].map((x) => `${x.name} (${x.short}${l < 5 ? ' ' + x.venue : ''})`).join(' | '));
