// Englische Rohaufnahmen mit tiny-voca (reines JavaScript). Aufruf: node englisch.mjs <tiny-voca/js> <tiny-voca-js.gguf> < Aufträge.json
// Auftrag: { text, speed, shift, range, out }; schreibt je Auftrag eine WAV-Datei.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const [lib, weights] = process.argv.slice(2), load = (f) => import(pathToFileURL(`${lib}/${f}`));
const { readGGUF, TinyVoca } = await load('tiny-voca.js'), { fromGGUF } = await load('dizione/engine.js'), { utterancesOf, limited, wav } = await load('text.js');
const file = readGGUF(new Uint8Array(readFileSync(weights)).buffer), voca = new TinyVoca(file), phonemizer = await fromGGUF(file);
for (const { text, speed, shift, range, out } of JSON.parse(readFileSync(0, 'utf8'))) {
  const parts = utterancesOf(text, phonemizer, voca.config.max_tokens - 12).map(({ ids, stress }, seed) => voca.synthesize(ids, stress, { voice: 'M2', seed, speed, pitchShift: shift, pitchRange: range }).audio);
  writeFileSync(out, new Uint8Array(wav(limited(Float32Array.from(parts.flatMap((a) => [...a]))), voca.config.sample_rate)));
}
