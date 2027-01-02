// Dieselbe Karriere vor und nach dem Abspecken: node schlankprobe.mjs <Repo mit Schaltern an> <Stand.json> …
import { readFileSync } from 'node:fs';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const [, , d, ...files] = process.argv;
const { slim, SLIM } = await import(`file://${d}/src/career/slim.js`), { museum } = await import(`file://${d}/src/career/museum.js`);
const kb = (o) => Buffer.byteLength(JSON.stringify(o)) / 1024;
for (const f of files) {
  const c = JSON.parse(readFileSync(f, 'utf8')), was = kb(c), m = JSON.stringify(museum(c)), parts = {};
  const now = (k) => kb(c[k] ?? null); const before = Object.fromEntries(['players', 'reviews', 'meetings', 'pastClubs'].map((k) => [k, now(k)]));
  SLIM.on = true; slim(c, true);
  for (const k in before) parts[k] = Math.round(now(k) - before[k]);
  console.log(f.split('/').pop(), `${was.toFixed(0)} → ${kb(c).toFixed(0)} KB`, JSON.stringify(parts), 'Museum gleich:', m === JSON.stringify(museum(c)));
}
