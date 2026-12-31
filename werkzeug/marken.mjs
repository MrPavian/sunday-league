// marken.mjs <dir>: prüft für jedes Spielsystem, ob sich die Marken im Wechselfenster bei 284 × 256 px (320er Handy) überdecken (Marke etwa 53 × 48).
const dir = process.argv[2];
const { SYSTEMS, systemFormation } = await import(`file://${dir}/src/sim/tactics.js`);
const { pitchSpot } = await import(`file://${dir}/src/ui/SubPanel.js`);
const spot = (e, f) => pitchSpot(e, f.map((x) => ({ formationEntry: x })));
for (const [format, sys] of Object.entries(SYSTEMS)) for (const id of Object.keys(sys)) {
  const f = systemFormation(format, Array.isArray(sys) ? sys[id].id ?? sys[id] : id), r = f.map((e) => { const [x, y] = spot(e, f); return [Math.min(90.5, Math.max(9.5, x)) * 2.84, Math.min(91, Math.max(9, y)) * 2.56]; });
  const hits = []; r.forEach((a, i) => r.forEach((c, j) => j > i && Math.abs(a[0] - c[0]) < 50 && Math.abs(a[1] - c[1]) < 44 && hits.push(`${f[i].role}/${f[j].role} dx ${Math.abs(a[0] - c[0]).toFixed(0)} dy ${Math.abs(a[1] - c[1]).toFixed(0)}`)));
  console.log(format, id, f.length, hits.length ? hits.join(' | ') : 'ok');
}
