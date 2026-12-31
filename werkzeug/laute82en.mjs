// Lautschrift des englischen Modells. node laute82en.mjs <tiny-voca/js> <gguf> < Zeilen
import { readFileSync } from 'node:fs';
const [lib, weights] = process.argv.slice(2);
const { readGGUF, TinyVoca } = await import(`${lib}/tiny-voca.js`), { fromGGUF } = await import(`${lib}/dizione/engine.js`), T = await import(`${lib}/text.js`);
const file = readGGUF(new Uint8Array(readFileSync(weights)).buffer), v = new TinyVoca(file), ph = await fromGGUF(file), S = v.config.symbols ?? v.symbols ?? [];
if (!S.length) console.log(Object.keys(v), Object.keys(v.config), Object.keys(T), Object.getOwnPropertyNames(Object.getPrototypeOf(ph)));
for (const l of readFileSync(0, 'utf8').split('\n').filter(Boolean)) console.log(l + '=' + T.utterancesOf(l, ph, 400).map((u) => u.ids.map((i) => S[i] ?? i).filter((s) => !/bos|eos/.test(s)).map((s) => (s === '<sp>' ? ' ' : s)).join('')).join(' / '));
