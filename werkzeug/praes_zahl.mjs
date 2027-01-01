const dir = process.argv[2];
const { MATTERS } = await import(`${dir}/src/career/deskmatters.js`);
const C = await import(`${dir}/src/career/councils.js`), ids = Object.keys(MATTERS);
console.log('Anliegen gesamt', ids.length, 'einmal je Saison', ids.filter((i) => MATTERS[i].yearly).length);
for (const l of [1, 2, 4, 6, 8, 10, 12]) { const f = ids.filter((i) => l >= (MATTERS[i].from ?? 1) && l <= (MATTERS[i].to ?? 12)); console.log('Liga', l, 'möglich', f.length); }
console.log(Object.keys(C));
