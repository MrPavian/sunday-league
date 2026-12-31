// auslosung.mjs <dir> <von> <bis>: Wie oft scheitert die Auslosung der Ligaphase (400 Durchgänge)? Feld wie im Spiel (buildField über startEuro).
const [dir, a, z] = process.argv.slice(2);
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const C = await import(`file://${dir}/src/career/career.js`), E = await import(`file://${dir}/src/career/europa.js`);
const c = C.createCareer({ seed: 5 }); c.level = 12; c.pro = true;
const dom = c.clubs.filter((x) => !x.human).slice(0, 8).map((x) => x.id);
for (const kind of E.EURO_KINDS) {
  let bad = 0, n = 0, t0 = Date.now(), slow = 0; const seeds = [];
  for (let s = +a; s <= +z; s++) {
    c.seed = s; c.season = 2 + (s % 9); c.pokale = {}; c.euroQual = { season: c.season, kind, domestic: { [kind]: dom } };
    const t = Date.now(); n++;
    try { if (!E.startEuro(c)) { console.log('kein Start', kind); break; } } catch (e) { bad++; seeds.push([s, c.season]); if (!/Auslosung/.test(e.message)) console.log(e.message); }
    slow = Math.max(slow, Date.now() - t);
  }
  console.log(kind, 'Auslosungen', n, 'gescheitert', bad, 'im Schnitt', ((Date.now() - t0) / n).toFixed(0), 'ms, längste', slow, 'ms', JSON.stringify(seeds.slice(0, 5)));
}
