// Wegwerf-Daten je Bild: node --expose-gc muell.mjs <Repo> <Platz> [Sekunden]: Bytes je Bild für Simulation und Darstellung, dazu die größten Verursacher (Stichprobe)
import { Session } from 'node:inspector'; import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const [dir, pitch = 'grossfeld', sec = '20'] = process.argv.slice(2), I = (f) => import(pathToFileURL(resolve(dir, f)));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 64 : k === 'data' ? new Uint8ClampedArray(4 * 64 * 64) : el()), apply: () => el(), set: () => true });
const THREE = await I('node_modules/three/build/three.module.js'), { createMatch, stepMatch } = await I('src/sim/match.js'), { PITCHES } = await I('src/sim/pitch.js'), { MatchView } = await I('src/render/MatchView.js');
globalThis.document = { createElement: () => el() };
const m = createMatch({ seed: 4, pitch: PITCHES[pitch], human: false }), v = new MatchView(new THREE.Scene(), m), dt = 1 / 60;
const sim = () => stepMatch(m, undefined, dt), view = () => v.sync(m, dt);
for (let i = 0; i < 900; i++) { sim(); view(); }
const bytes = (f) => { globalThis.gc(); const a = process.memoryUsage().heapUsed; f(); return process.memoryUsage().heapUsed - a; };
let s = 0, w = 0, n = 0; for (let i = 0; i < 60; i++) { s += bytes(sim); w += bytes(view); n++; }
console.log(pitch, `Simulation ${(s / n / 1024).toFixed(0)} KB je Schritt, Darstellung ${(w / n / 1024).toFixed(0)} KB je Bild`);
const S = new Session(); S.connect(); const post = (x, p) => new Promise((r, j) => S.post(x, p, (e, q) => (e ? j(e) : r(q))));
await post('HeapProfiler.startSampling', { samplingInterval: 8192, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
const N = Math.round(+sec * 60); for (let i = 0; i < N; i++) { sim(); view(); }
const { profile } = await post('HeapProfiler.stopSampling'), T = {}; (function walk(q) { const c = q.callFrame, k = `${c.functionName || '(anonym)'} ${c.url.replace(/.*\/src\//, '').replace(/.*node_modules\//, '')}:${c.lineNumber + 1}`; T[k] = (T[k] ?? 0) + q.selfSize; q.children.forEach(walk); })(profile.head);
const all = Object.values(T).reduce((a, b) => a + b, 0); console.log(`Stichprobe: ${(all / N / 1024).toFixed(0)} KB je Bild`); for (const [k, b] of Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 32)) console.log(`${(b / N / 1024).toFixed(1).padStart(7)} KB  ${k}`);
