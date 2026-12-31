const R = process.argv[2]; const C = await import(`${R}/src/career/career.js`), RN = await import(`${R}/src/data/regionalnames.js`);
const sets = {}; const add = (key, P) => { const s = (sets[key] ??= { f: new Map(), l: new Map(), n: 0 }); for (const p of P) { const [a, ...b] = p.name.split(' '); s.f.set(a, (s.f.get(a) ?? 0) + 1); s.l.set(b.join(' '), (s.l.get(b.join(' ')) ?? 0) + 1); s.n++; } };
const regions = [null, ...Object.keys(RN.REGIONS ?? RN.REGION_NAMES ?? RN.default ?? {})];
console.log('Regionen', regions.join(','));
for (const ed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) for (const r of ed === 11 ? regions : [null]) { try { C.setNameEdition(ed, r); add('ed' + ed, C.getPool().everyone()); } catch (e) { console.log(ed, r, e.message); } }
for (const [k, s] of Object.entries(sets)) console.log(k, 'Vornamen', s.f.size, 'Nachnamen', s.l.size, [...s.l.keys()].slice(0, 5).join(', '));
const u = (keys, w) => new Set(keys.flatMap((k) => [...sets[k][w].keys()]));
const en = ['ed5', 'ed10', 'ed12'], de = Object.keys(sets).filter((k) => !en.includes(k));
console.log('alle deutschen', u(de, 'f').size, u(de, 'l').size, 'alle englischen', u(en, 'f').size, u(en, 'l').size);
