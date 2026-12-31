globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2]; const R = await import(`file://${d}/src/career/realleagues.js`);
const all = []; for (let l = 1; l <= 12; l++) { const c = R.realClubs(l); all.push(...c); const s = c.map((x) => x.short); const dup = s.filter((x, i) => s.indexOf(x) !== i); console.log(l, c.length, 'soll', R.REAL_RULES[l].size - (l === 1 ? 1 : 0), 'doppelte Kürzel:', dup.join(' ') || '–', '|', c.slice(7).map((x) => `${x.name} ${x.short}`).join(', ')); }
for (let l = 1; l <= 9; l++) { const o = R.outsideClubs(l); all.push(...o); console.log('außen', l, o.map((x) => `${x.name} ${x.short}`).join(', ')); }
const n = all.map((x) => x.name), i = all.map((x) => x.id); console.log('gesamt', all.length, 'doppelte Namen', n.filter((x, k) => n.indexOf(x) !== k), 'doppelte Kennungen', i.filter((x, k) => i.indexOf(x) !== k));
