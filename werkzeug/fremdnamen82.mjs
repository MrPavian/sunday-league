// Namen aus nicht deutschen Gruppen (zum Prüfen der Aussprache). node fremdnamen82.mjs <Repo>
const R = process.argv[2]; const O = await import(`${R}/src/data/origins.js`), C = await import(`${R}/src/career/career.js`);
const f = new Set(), l = new Set(), dt = new Set();
C.setNameEdition(11); for (const p of C.getPool().everyone()) { const [a, ...b] = p.name.split(' '), k = b.join(' '), o = O.originOf(k); (o === 'de' || o === 'ruhr' ? dt : f).add(a); if (o !== 'de') l.add(k); }
console.log([...[...f].filter((x) => !dt.has(x)), ...l].join('\n'));
