// ausbau87.mjs <Repo>: alle Ausbauten mit Preis, Ligagrenze und Dauer auflisten (ROADMAP 87)
const r = process.argv[2]; const f = await import(`file://${r}/src/career/facilities.js`);
const list = Object.entries(f.FACILITIES).map(([id, x]) => ({ id, name: x.name ?? x.label ?? x.title, cost: x.cost, lvl: x.level ?? x.minLevel ?? x.from ?? '', upkeep: x.upkeep ?? '', keys: Object.keys(x).join(',') }));
console.log(list[0].keys); for (const x of list.sort((a, b) => (Array.isArray(a.cost) ? a.cost[0] : a.cost) - (Array.isArray(b.cost) ? b.cost[0] : b.cost))) console.log(x.id.padEnd(18), String(x.name).padEnd(30), String(x.cost).padStart(8), 'Liga', x.lvl, x.upkeep);
