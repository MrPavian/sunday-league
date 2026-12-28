// Sucht Abstürze in view.sync über viele kurze Spiele. node absturz.mjs <Repo> <venue> <Seeds,…> <Sekunden> [Schalter=an/aus,…]
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; const [R, venue, seeds, secs, T = ''] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true }); globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} }; globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { MatchView } = await imp('render/MatchView.js'), { MOTION } = await imp('render/player/motion.js'); for (const k of T.split(',')) if (k) MOTION[k.split('=')[0]] = k.split('=')[1] !== 'aus';
for (const s of seeds.split(',')) for (const n of [1, 3]) { // n Simulationsschritte je Bild
  const m = createMatch({ seed: +s, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }), view = new MatchView(new THREE.Scene(), m); let i = 0;
  try { for (; i < (+secs * 60) / n && m.phase !== 'end'; i++) { for (let k = 0; k < n; k++) stepMatch(m, undefined, 1 / 60); view.handleEvents(m); m.events.length = 0; view.sync(m, n / 60); } console.log(venue, s, `×${n}`, 'ok'); }
  catch (e) { console.log(venue, s, `×${n}`, `ABSTURZ Bild ${i}, ${m.time.toFixed(2)} s, Phase ${m.phase}:`, e.stack.split('\n').slice(0, 5).join(' | ').replaceAll(`file://${R}/`, '')); }
}
