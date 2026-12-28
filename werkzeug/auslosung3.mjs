// auslosung3.mjs <dir alt> <dir neu> <von> <bis>: alte und neue Auslosung vergleichen (Seeds wie im Test, ohne deutsche Vereine).
const [alt, neu, a, z] = process.argv.slice(2);
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const load = async (d) => ({ C: await import(`file://${d}/src/career/career.js`), E: await import(`file://${d}/src/career/europa.js`) });
const O = await load(alt), W = await load(neu); let gleich = 0, anders = 0, crash = [], neuCrash = 0;
const run = ({ C, E }, seed, kind) => { const c = C.createCareer({ seed }); c.level = 12; c.euroQual = { season: c.season, kind, domestic: { eu1: [], eu2: [], eu3: [] } }; try { return JSON.stringify(E.startEuro(c)); } catch { return null; } };
for (let s = +a; s <= +z; s++) for (const kind of ['eu1', ...(s % 5 ? [] : ['eu2', 'eu3'])]) {
  const x = run(O, s, kind), y = run(W, s, kind);
  if (!x) crash.push(kind + s); if (!y) neuCrash++; if (x) x === y ? gleich++ : anders++;
}
console.log('alt abgestürzt', crash.join(' ') || 0, '| neu abgestürzt', neuCrash, '| sonst gleich', gleich, 'anders', anders);
