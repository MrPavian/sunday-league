// Bausteine für den Stadionsprecher zählen: Vornamen, Nachnamen, Vereine. node sprecher82.mjs <Repo>
const R = process.argv[2];
const { getPool, createCareer } = await import(`${R}/src/career/career.js`), RL = await import(`${R}/src/career/realleagues.js`), C = await import(`${R}/src/data/clubs.js`), T = await import(`${R}/src/data/teams.js`);
createCareer({ seed: 5 });
const count = (list) => list.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map());
const P = getPool().everyone(), first = count(P.map((p) => p.name.split(' ')[0])), last = count(P.map((p) => p.name.split(' ').slice(1).join(' ')));
const cover = (m) => { const v = [...m.values()].sort((a, b) => b - a); return [100, 300, 500, 800, 1200, 2000].filter((n) => n < v.length + 400).map((n) => `${n}→${(v.slice(0, n).reduce((a, b) => a + b, 0) / P.length * 100).toFixed(0)} %`).join('  '); };
console.log('Leute im Spiel', P.length, '\nVornamen', first.size, cover(first), '\nNachnamen', last.size, cover(last));
console.log('Zeichen je Name', (([...first.keys(), ...last.keys()].join('').length) / (first.size + last.size)).toFixed(1));
console.log('Beispiele', [...last.keys()].slice(0, 15).join(', '));
console.log('realleagues', Object.keys(RL).join(' '), '\nclubs', Object.keys(C).join(' '), '\nteams', Object.keys(T).join(' '));
const clubs = new Set(); for (let l = 1; l <= 12; l++) for (const c of [...RL.realClubs(l), ...(l <= 9 ? RL.outsideClubs(l) : [])]) clubs.add(c.name);
console.log('Vereine', clubs.size, 'Zeichen im Mittel', ([...clubs].join('').length / clubs.size).toFixed(1));
