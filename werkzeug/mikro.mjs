// Gitter-Suche: Armwinkel, mit denen die Hand des Reporters am eigenen Mund bzw. vor dem Mund des Gastes ist.
import * as THREE from '/home/user/sunday-league/node_modules/three/build/three.module.js';
const dir = process.argv[2];
const { createPlayerModel, animatePlayer } = await import(`${dir}/src/render/PlayerModel.js`);
const look = { skin: 0xf1d0b5, hair: 0x2a1d14, belly: 0.1, height: 1 };
const m = createPlayerModel(look, { shirt: 0x2c3a63, shorts: 0x222222, socks: 0x111111 }, {});
for (let i = 0; i < 20; i++) animatePlayer(m, { speed: 0, dt: 1 / 60, state: 'normal' });
m.group.updateMatrixWorld(true);
const bn = m.bones, v = new THREE.Vector3();
const head = bn.head.getWorldPosition(new THREE.Vector3());
console.log('Kopfknochen', head.toArray().map((x) => x.toFixed(2)).join(' '), 'Schulter R', bn.upperArmR.getWorldPosition(v).toArray().map((x) => x.toFixed(2)).join(' '), 'L', bn.upperArmL.getWorldPosition(v).toArray().map((x) => x.toFixed(2)).join(' '));
const box = new THREE.Box3().setFromObject(m.group); console.log('Höhe', box.max.y.toFixed(2));
const find = (s, want) => {
  let best = [9];
  for (let f = -3; f <= 0.2; f += 0.1) for (let o = -0.9; o <= 1.6; o += 0.1) for (let e = -2.4; e <= 0; e += 0.1) {
    bn[`upperArm${s}`].rotation.set(f, 0, s === 'L' ? -o : o); bn[`lowerArm${s}`].rotation.set(e, 0, 0);
    bn[`upperArm${s}`].updateMatrixWorld(true);
    const h = bn[`lowerArm${s}`].localToWorld(v.set(0, -0.27, 0)), d = h.distanceTo(want);
    if (d < best[0]) best = [d, f.toFixed(2), o.toFixed(2), e.toFixed(2), h.toArray().map((x) => x.toFixed(2)).join(' ')];
  }
  return best;
};
const mouth = new THREE.Vector3(0, head.y + 0.05, head.z + 0.24);
console.log('eigener Mund', find('L', mouth), find('R', mouth));
for (const [x, z] of [[0, 0.55], [0.15, 0.55], [-0.15, 0.55]]) console.log('hin', x, z, find('L', new THREE.Vector3(x, head.y - 0.02, z)), find('R', new THREE.Vector3(x, head.y - 0.02, z)));
