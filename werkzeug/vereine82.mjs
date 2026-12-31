// Alle Vereine und Länder für den Stadionsprecher. node vereine82.mjs <Repo> <de|en>
const [R, lang] = process.argv.slice(2); globalThis.location = { search: `?lang=${lang}` };
const RL = await import(`${R}/src/career/realleagues.js`), E = await import(`${R}/src/career/europadata.js`), { NATIONS } = await import(`${R}/src/data/nations.js`);
const s = new Set(); for (let l = 1; l <= 12; l++) for (const c of [...RL.realClubs(l), ...(l <= 9 ? RL.outsideClubs(l) : [])]) s.add(c.name);
const n = s.size; for (const c of Object.values(E.EURO_CLUBS ?? {}).flat()) s.add(c.name ?? c); const m = s.size; for (const x of Object.values(NATIONS)) s.add(x[lang]);
console.error(lang, 'Liga', n, 'Europa', m - n, 'Länder', s.size - m, Object.keys(E).join(' ')); console.log([...s].join('\n'));
