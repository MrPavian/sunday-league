// Wie viele Vereine haben Trikot und Hose in der Farbe des Bodens? node trikotzahl.mjs <Repo>
const r = process.argv[2], c = await import(`${r}/src/career/career.js`);
const G = { Rasen: 0x3a7d44, Asphalt: 0x8a9096, Asche: 0x9a6b4f, Schnee: 0xdcdcdc }, d = c.colorDistance, out = {};
let n = 0; const seen = new Set();
for (let s = 1; s <= 12; s++) { const k = c.createCareer({ seed: s, clubName: 'X' }); const all = [...k.clubs, ...Object.values(k.world?.clubs ?? {}), ...(k.pyramid?.flatMap?.((l) => l.clubs ?? []) ?? [])];
  for (const q of all) { if (!q.kit || seen.has(q.name)) continue; seen.add(q.name); n++; for (const [g, col] of Object.entries(G)) { const a = d(q.kit.shirt, col) < 60, b = d(q.kit.shorts ?? 0, col) < 60; if (a) { (out[g] ??= { shirt: 0, both: [], rescued: 0 }).shirt++; if (b) out[g].both.push(q.name); if (d(c.awayKitOf(q).shirt, col) >= 60) out[g].rescued++; } } } }
console.log('Vereine', n); for (const [g, o] of Object.entries(out)) console.log(g, 'Trikot', o.shirt, 'Trikot und Hose', o.both.length, 'Auswärtstrikot hilft', o.rescued, o.both.slice(0, 6).join(', '));
