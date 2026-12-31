// Spitze und Ferse beider Füße im Stand (cm über dem Rasen) über 200 Figuren und 20 s: node standspitze.mjs <Repo>
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module';
const R = process.argv[2], THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js'))), PM = await import(pathToFileURL(`${R}/src/render/PlayerModel.js`)), { MOTION } = await import(pathToFileURL(`${R}/src/render/player/motion.js`));
MOTION.stand = true;
const hi = [], lo = [], jump = [], sink = [], V = new THREE.Vector3();
for (let number = 1; number <= 200; number++) {
  const m = PM.createPlayerModel({ skin: 1, hair: 1, height: 0.92 + (number % 9) * 0.02 }, { shirt: 1, shorts: 1, socks: 1, pattern: 'uni' }, { number });
  let last = null, top = 0, low = 0, j = 0;
  for (let i = 0; i < 1200; i++) {
    PM.animatePlayer(m, { dt: 1 / 60, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', speed: 0 });
    const y = m.bones.hips.position.y; if (last !== null) j = Math.max(j, Math.abs(y - last)); last = y; sink.push(m.fp.sink * 100);
    if (i % 20 || !m.fp.L.on || !m.fp.R.on) continue;
    m.group.updateMatrixWorld(true);
    for (const s of ['L', 'R']) for (const z of [-0.085, 0.21]) { const h = 100 * m.bones[`foot${s}`].localToWorld(V.set(0, -0.075, z)).y; top = Math.max(top, h); low = Math.min(low, h); }
  }
  hi.push(top); lo.push(low); jump.push(j * 100);
}
const q = (a, p) => a.sort((x, y) => x - y)[Math.floor((a.length - 1) * p)].toFixed(2);
console.log(`Sohle höchster Punkt je Figur cm: Median ${q(hi, 0.5)}, 90 % ${q(hi, 0.9)}, max ${q(hi, 1)} · tiefster ${q(lo, 0)} · Hüftsprung je Bild max ${q(jump, 1)} · Absenkung Median ${q(sink, 0.5)}, max ${q(sink, 1)}`);
