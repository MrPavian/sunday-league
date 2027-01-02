// Jahresüberblick: Zeilen vorher/nachher und Beispiele. node ueberblickmass.mjs <Repo> <Stand.json> …
import { readFileSync } from 'node:fs';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const [, , d, ...files] = process.argv;
const { digest } = await import(`file://${d}/src/career/annals.js`);
for (const f of files) {
  const c = JSON.parse(readFileSync(f, 'utf8')), lists = [c.saga.chronicle, ...(c.pastClubs ?? []).map((p) => p.chronicle)];
  const out = lists.map((l) => digest(l)), n = (x) => x.reduce((a, l) => a + l.length, 0), was = new Set(lists.flat().map((e) => e.text));
  const neu = out.flat().filter((e) => !was.has(e.text)).map((e) => e.text);
  console.log(`== ${f.split('/').pop()}: ${n(lists)} → ${n(out)} Zeilen; längste ${Math.max(...neu.map((t) => t.length))} Zeichen`);
  const seen = new Set(); for (const t of neu) { const k = t.replace(/[A-ZÄÖÜ]\S*/g, '').slice(0, 24); if (!seen.has(k)) (seen.add(k), console.log('   ', t.slice(0, 260))); }
}
