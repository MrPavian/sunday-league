// Armwinkel, bei denen die Hand am Ziel ist (Gitter-Suche an der Standardfigur). node klatschwinkel.mjs <Repo> <x> <y> <z>
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module';
const [R, X, Y, Z] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const { createPlayerModel } = await imp('render/player/model.js'), { arm } = await imp('render/player/poses.js');
const look = (await imp('sim/match.js')).createMatch({ seed: 1, pitch: (await imp('sim/pitch.js')).PITCHES.halle, human: false }).players[2].look;
const m = createPlayerModel(look, { shirt: 0xcc0000, shorts: 0xffffff, socks: 0xcc0000 }, { textured: false }), T = new THREE.Vector3(+X, +Y, +Z), v = new THREE.Vector3(); let best = [9];
m.group.updateMatrixWorld(true); const sc = m.group.scale.x;
for (let f = -2; f <= 0; f += 0.05) for (let o = -0.7; o <= 0.9; o += 0.05) for (let e = -2.2; e <= 0; e += 0.05) {
  arm(m.bones, 'R', f, o, e); m.bones.upperArmR.updateMatrixWorld(true); v.set(0, -0.25, 0); m.bones.lowerArmR.localToWorld(v).divideScalar(sc); const d = v.distanceTo(T); if (d < best[0]) best = [d, f, o, e];
}
console.log(`Ziel ${T.toArray()} Abstand ${(best[0] * 100).toFixed(1)} cm Winkel ${best.slice(1).map((x) => x.toFixed(2))}`);
