const [a, b] = process.argv.slice(2); const A = await import(`file://${a}/src/career/deskmatters.js`), B = await import(`file://${b}/src/career/deskmatters.js`);
const show = (M, id, l) => M.MATTERS[id]?.options.map((o) => `${o.label}: ${o.cost ? M.price({ level: l }, o.cost) : 0}`).join(' | ');
for (const id of process.argv[4].split(',')) for (const l of [1, 5, 12]) console.log(id, 'Liga', l, '\n  alt', show(A, id, l), '\n  neu', show(B, id, l));
