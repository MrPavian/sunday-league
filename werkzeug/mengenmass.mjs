// Wie groß sind die Ränge, wo stehen die Leute? node mengenmass.mjs <Repo> <venue,…>
import { pathToFileURL } from 'node:url'; const R = process.argv[2], imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const ctx = new Proxy({}, { get: (t, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' || k === 'createImageData' ? (a, b, w, h) => ({ data: new Uint8ClampedArray(4 * (w ?? a) * (h ?? b)) }) : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const v = await imp('render/venues/index.js'); console.log(Object.keys(v).join(' '));
