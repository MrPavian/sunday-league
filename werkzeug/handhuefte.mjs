// Gitter-Suche: Hand seitlich an der Hüfte
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module';
const R = process.argv[2], PM = await import(pathToFileURL(`${R}/src/render/PlayerModel.js`)), THREE = await import(pathToFileURL(createRequire(`${R}/package.json`).resolve('three').replace('three.cjs', 'three.module.js')));
const m = PM.createPlayerModel({ skin: 1, hair: 1, height: 1 }, { shirt: 1, shorts: 1, socks: 1, pattern: 'uni' }), bn = m.bones, v = new THREE.Vector3();
const hip = bn.hips.position.y, sh = new THREE.Vector3(); m.group.updateMatrixWorld(true); bn.upperArmL.getWorldPosition(sh);
const goal = new THREE.Vector3(Math.sign(sh.x) * 0.2, hip + 0.09, 0.03); let best = [9];
for (let a = -0.6; a <= 1.4; a += 0.05) for (let o = 0; o <= 1.4; o += 0.05) for (let y = -1.6; y <= 1.6; y += 0.1) for (let e = -2.4; e <= -0.8; e += 0.1) {
  bn.upperArmL.rotation.set(a, y, -o); bn.lowerArmL.rotation.set(e, 0, 0); bn.upperArmL.updateWorldMatrix(true, true); bn.lowerArmL.localToWorld(v.set(0, -0.27, 0)); const d = v.distanceTo(goal);
  bn.lowerArmL.getWorldPosition(v); const elbowOut = Math.abs(v.x) - 0.3; const cost = d + 0.3 * Math.max(0, 0.12 - elbowOut); if (cost < best[0]) best = [cost, d, a, o, y, e, elbowOut]; }
console.log('Schulter', sh.toArray().map((x) => +x.toFixed(2)), 'Ziel', goal.toArray(), best.map((x) => +x.toFixed(3)));
