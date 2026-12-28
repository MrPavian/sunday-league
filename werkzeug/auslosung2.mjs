// auslosung2.mjs <dir> <von> <bis>: größte Zahl von Vereinen eines Landes in einem Lostopf (nur eu1) und ob die Auslosung klappt.
const [dir, a, z] = process.argv.slice(2);
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const C = await import(`file://${dir}/src/career/career.js`), E = await import(`file://${dir}/src/career/europa.js`);
const c = C.createCareer({ seed: 5 }); c.level = 12; c.pro = true;
const dom = c.clubs.filter((x) => !x.human).slice(0, 8).map((x) => x.id), out = {};
for (let s = +a; s <= +z; s++) {
  c.seed = s; c.season = 2 + (s % 9); c.pokale = {}; c.euroQual = { season: c.season, kind: 'eu1', domestic: { eu1: dom } };
  let ok = 1; try { E.startEuro(c); } catch { ok = 0; }
  const n = {}; for (const f of globalThis.FIELD) n[f.country + f.pot] = (n[f.country + f.pot] ?? 0) + 1;
  const m = Math.max(...Object.values(n)), o = (out[m] ??= { klappt: 0, scheitert: 0, versuche: 0 }); o[ok ? 'klappt' : 'scheitert']++; if (ok) o.versuche = Math.max(o.versuche, globalThis.ATT);
  if (!ok) console.log(s, JSON.stringify(Object.entries(n).filter(([, v]) => v > 2)));
}
console.log(JSON.stringify(out));
