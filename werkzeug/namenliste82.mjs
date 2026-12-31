// Alle Namen für den Stadionsprecher: { first: [...], last: [...] }. node namenliste82.mjs <Repo> <de|en>
const [R, lang] = process.argv.slice(2), C = await import(`${R}/src/career/career.js`), { REGION_NAMES } = await import(`${R}/src/data/regionalnames.js`);
const first = new Set(), last = new Set();
for (const e of lang === 'en' ? [5, 12] : [1, 4, 9]) { C.setNameEdition(e); for (const p of C.getPool().everyone()) { const [a, ...b] = p.name.split(' '); first.add(a); last.add(b.join(' ')); } }
if (lang !== 'en') for (const g of Object.values(REGION_NAMES)) { g.first.forEach((x) => first.add(x)); g.last.forEach((x) => last.add(x)); }
console.log(JSON.stringify({ first: [...first].sort(), last: [...last].sort() }));
