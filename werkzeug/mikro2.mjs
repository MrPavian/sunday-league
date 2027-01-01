// Gitter-Suche: Armwinkel (rechts), mit denen der Kopf des Mikrofons am eigenen Mund bzw. vor dem Mund des Gastes ist.
import * as THREE from '/home/user/sunday-league/node_modules/three/build/three.module.js';
const dir = process.argv[2];
const { createPlayerModel, animatePlayer } = await import(`${dir}/src/render/PlayerModel.js`);
const m = createPlayerModel({ skin: 0xf1d0b5, hair: 0x2a1d14, belly: 0.1, height: 1 }, { shirt: 1, shorts: 2, socks: 3 }, {});
for (let i = 0; i < 20; i++) animatePlayer(m, { speed: 0, dt: 1 / 60, state: 'normal' });
m.group.updateMatrixWorld(true);
const bn = m.bones, MIC = [0, -0.28, 0.185], h = bn.head.getWorldPosition(new THREE.Vector3());
const find = (want, ok) => {
  const best = [];
  for (let f = -3; f <= 0.6; f += 0.05) for (let o = -1; o <= 1.6; o += 0.05) for (let e = -2.5; e <= 0; e += 0.05) {
    bn.upperArmR.rotation.set(f, 0, o); bn.lowerArmR.rotation.set(e, 0, 0); bn.upperArmR.updateMatrixWorld(true);
    const t = bn.lowerArmR.localToWorld(new THREE.Vector3(...MIC)), d = t.distanceTo(want);
    if (d > 0.12) continue;
    const hand = bn.lowerArmR.localToWorld(new THREE.Vector3(0, -0.27, 0)), el = bn.lowerArmR.getWorldPosition(new THREE.Vector3());
    if (!ok(hand, el, t)) continue;
    best.push([d + 0.02 * Math.abs(o), f, o, e, t, hand, el]);
  }
  return best.sort((a, b) => a[0] - b[0]).slice(0, 3).map((b) => b.map((x) => typeof x === 'number' ? x.toFixed(2) : x.toArray().map((y) => y.toFixed(2)).join(' ')).join(' | '));
};

const head = [0.06, 1.5, 0.3];
console.log('selbst', find(new THREE.Vector3(...head), (hand, el, t) => hand.y < t.y - 0.05 && el.y < 1.25)[0]);
for (const [tr, tg, gap] of [[0.6, -0.4, 0.85], [0.65, -0.4, 0.9], [0.6, -0.35, 0.95]]) {
  const x = gap + Math.sin(tg) * 0.36, z = Math.cos(tg) * 0.36; // 10 cm vor dem Mund des Gastes
  const w = new THREE.Vector3(Math.cos(tr) * x - Math.sin(tr) * z, 1.47, Math.sin(tr) * x + Math.cos(tr) * z);
  console.log('hin', tr, tg, gap, w.toArray().map((v) => v.toFixed(2)).join(' '), find(w, (hand, el, t) => hand.y < t.y - 0.05 && el.y < 1.35)[0]);
}
