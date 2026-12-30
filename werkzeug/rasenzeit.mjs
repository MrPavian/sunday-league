// Rechenzeit der Rasentextur mit und ohne dünnen Strafraum. node rasenzeit.mjs <Repo>
import { pathToFileURL } from 'node:url';
const at = (p) => import(pathToFileURL(`${process.argv[2]}/src/${p}`));
const { makeLawnTexture, THIN } = await at('render/textures.js'), { createRng } = await at('core/rng.js'), { PITCHES } = await at('sim/pitch.js');
globalThis.document = { createElement: () => ({ getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }) }) };
const p = PITCHES.grossfeld, t = { false: [], true: [] };
for (let i = 0; i < 12; i++) for (const on of [false, true]) { THIN.on = on; const a = performance.now(); makeLawnTexture(createRng(5), { width: 2 * p.halfLength + 20, depth: 2 * p.halfWidth + 16, pitch: p, texelsPerMeter: 15 }); if (i > 1) t[on].push(performance.now() - a); }
for (const k in t) console.log(k, Math.min(...t[k]).toFixed(0), 'ms bestes,', (t[k].reduce((a, b) => a + b) / t[k].length).toFixed(0), 'ms Mittel');
