// Vorrat an Anliegen je Ligastufe gegen die Zahl der Spieltage: node vorrat.mjs <Repo>
const R = process.argv[2]; const { MATTERS } = await import(R + '/src/career/deskmatters.js'); const { LEAGUES } = await import(R + '/src/career/clubs.js').catch(() => ({}));
const C = await import(R + '/src/career/career.js'); const cal = [];
for (let l = 1; l <= 12; l++) { const m = Object.entries(MATTERS).filter(([, x]) => l >= (x.from ?? 1) && l <= (x.to ?? 12)); const plain = m.filter(([, x]) => !x.part || x.part === 'leagues'); const own = plain.filter(([, x]) => x.part === 'leagues');
  const by = {}; plain.forEach(([, x]) => (by[x.area] = (by[x.area] ?? 0) + 1));
  cal.push({ Liga: l, Anliegen: plain.length, davonLiga: own.length, jährlich: plain.filter(([, x]) => x.yearly).length, Geschichten: new Set(m.filter(([, x]) => x.part === 'stories').map(([, x]) => x.tale)).size, ...by }); }
console.table(cal); console.log(Object.keys(MATTERS).filter((id) => MATTERS[id].part === 'leagues').map((id) => `${id}[${MATTERS[id].from ?? 1}-${MATTERS[id].to ?? 12}]${MATTERS[id].yearly ? 'J' : ''}`).join(' '));
