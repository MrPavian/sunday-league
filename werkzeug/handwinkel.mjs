// Armwinkel für Haltungen: Hand an Ziele im Rahmen eines Knochens. node handwinkel.mjs <Repo>
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module';
const R = process.argv[2], imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const { createPlayerModel } = await imp('render/player/model.js'), { arm } = await imp('render/player/poses.js'), { animatePlayer } = await imp('render/player/animate.js');
const look = (await imp('sim/match.js')).createMatch({ seed: 1, pitch: (await imp('sim/pitch.js')).PITCHES.halle, human: false }).players[2].look;
const v = new THREE.Vector3(), t = new THREE.Vector3();
// Name, Geste, Zeitpunkt, Seite, Knochen, Ziel (x nach außen, y hoch, z vor)
const JOBS = process.argv[3] ? JSON.parse(process.argv[3]) : [
  ['SOCK.low', 'stutzen', 0.6, 'R', 'lowerLegR', [0.09, -0.25, 0.03]], ['SOCK.high', 'stutzen', 0.6, 'R', 'lowerLegR', [0.09, -0.08, 0.04]],
  ['SOCK.farLow', 'stutzen', 0.6, 'L', 'lowerLegR', [-0.09, -0.25, 0.06]], ['SOCK.farHigh', 'stutzen', 0.6, 'L', 'lowerLegR', [-0.09, -0.08, 0.07]],
  ['WAIST', 'trikot', 0.6, 'R', 'spine', [0.1, 0.02, 0.17]], ['WAIST_IN', 'trikot', 0.6, 'R', 'spine', [0.1, -0.05, 0.15]],
  ['COLLAR', 'zupfen', 0.6, 'R', 'spine', [0.02, 0.38, 0.17]], ['COLLAR_OUT', 'zupfen', 0.6, 'R', 'spine', [0.02, 0.36, 0.29]],
  ['BROW', 'schweiss', 0.6, 'R', 'head', [-0.08, 0.24, 0.19]], ['BROW_OUT', 'schweiss', 0.9, 'R', 'head', [0.17, 0.24, 0.12]],
  ['RUB', 'reiben', 0.5, 'R', 'spine', [0.03, 0.22, 0.3]], ['BLOW', 'reiben', 1.5, 'R', 'head', [0.03, 0.02, 0.24]],
  ['NECK', 'nacken', 0.45, 'R', 'head', [0.14, 0.0, -0.08]], ['KNEES.arm', 'puste', 1.05, 'R', 'lowerLegR', [0.02, 0.0, 0.1]],
];
const box = (m, b) => { const g = new THREE.Box3(); return g; };
for (const [name, gesture, at, side, bone, [x, y, z], bend = 0] of JOBS) {
  const m = createPlayerModel(look, { shirt: 0xcc0000, shorts: 0xffffff, socks: 0xcc0000 }, { textured: false });
  for (let i = 0; i < 60; i++) animatePlayer(m, { speed: 0, dt: 1 / 60, state: 'normal' });
  for (let i = 0; i < at * 60; i++) animatePlayer(m, { speed: 0, dt: 1 / 60, state: 'normal', gesture });
  m.group.updateMatrixWorld(true); m.bones[bone].localToWorld(t.set(x, y, z)); const sc = m.group.scale.x; let best = [9];
  const up = m.bones[`upperArm${side}`], lo = m.bones[`lowerArm${side}`];
  for (let f = -3; f <= 0.6; f += 0.06) for (let o = -1; o <= 1.4; o += 0.06) for (let e = -2.4; e <= bend; e += 0.06) {
    arm(m.bones, side, f, o, e); up.updateMatrixWorld(true); const d = lo.localToWorld(v.set(0, -0.25, 0)).distanceTo(t) / sc + 0.004 * Math.abs(o); if (d < best[0]) best = [d, f, o, e, v.y / sc];
  }
  console.log(`${name.padEnd(13)} [${best.slice(1, 4).map((q) => q.toFixed(2)).join(', ')}]  ${(best[0] * 100).toFixed(1)} cm, Hand ${best[4].toFixed(2)} m hoch`);
}
