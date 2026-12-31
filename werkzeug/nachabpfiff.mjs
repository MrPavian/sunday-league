// Was tun die Figuren nach dem Abpfiff? node nachabpfiff.mjs <Repo> <venue> [seed]
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; const [R, venue = 'halle', seed = '1'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 64 : k === 'data' ? new Uint8ClampedArray(4 * 64 * 64) : el()), apply: () => el(), set: () => true }); globalThis.document = { createElement: () => el(), documentElement: { dataset: {} } };
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js'))), { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { MatchView } = await imp('render/MatchView.js');
(await imp('render/player/motion.js')).MOTION.quiet = true;
const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: 9 }), v = new MatchView(new THREE.Scene(), m), dt = 1 / 60; v.handleEvents(m);
while (m.phase !== 'ended') { stepMatch(m, undefined, dt); v.handleEvents(m); m.events.length = 0; }
const st = () => { stepMatch(m, undefined, dt); v.handleEvents(m); m.events.length = 0; v.sync(m, dt); };
for (let i = 0; i < 30; i++) st();
const show = (t) => console.log(`${t} s nach Abpfiff (${m.score.join(':')}): ` + m.players.map((p) => { const q = v.models.get(p.id); return `${p.id} ${q.gestName ?? q.joy?.name ?? '-'}`; }).join(' | '));
show(0.5); for (let i = 0; i < 90; i++) st(); show(2);
