import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module';
const R = process.argv[2], v = +process.argv[3], kind = process.argv[4], ph = +process.argv[5];
const PM = await import(pathToFileURL(`${R}/src/render/PlayerModel.js`)), { MOTION } = await import(pathToFileURL(`${R}/src/render/player/motion.js`));
const THREE = await import(pathToFileURL(createRequire(`${R}/package.json`).resolve('three').replace('three.cjs', 'three.module.js')));
MOTION.kick = MOTION.run = true;
const dt = 1 / 60, base = { dt, kickAnim: 0, headAnim: 0, holding: null, state: 'normal' }, m = PM.createPlayerModel({ skin: 1, hair: 1, height: 1.02 }, { shirt: 1, shorts: 1, socks: 1, pattern: 'uni' });
for (let i = 0; i < 60 + ph; i++) { m.group.position.z += v * dt; PM.animatePlayer(m, { ...base, speed: v }); }
const surf = kind === 'shot' ? 'spann' : 'innen';
const f = (t) => (t < 0.14 ? { kick: kind, kickFoot: 1, kickSurf: surf, kickPrep: t / 0.14 } : t < 0.44 ? { kick: kind, kickFoot: 1, kickSurf: surf, kickAnim: 0.53 * (0.3 - (t - 0.14)) } : { kick: kind, kickFoot: 1, kickSurf: surf, kickTail: Math.max(0, 1 - (t - 0.44) / 0.18) });
for (let i = 0; i < 38; i++) { m.group.position.z += v * dt; PM.animatePlayer(m, { ...base, speed: v, ...f(i * dt) }); m.group.updateMatrixWorld(true);
  const q = (s, z) => m.bones[`foot${s}`].localToWorld(new THREE.Vector3(0, -0.075, z)); const a = q('L', -0.085), b = q('L', 0.21), c = q('R', -0.085), d = q('R', 0.21), g = m.group.position.z, K = m.kickFix;
  console.log(String(i).padStart(2), 'W', m.kickW.toFixed(2), 'Stand t', K?.t.toFixed(2), 'frei', K?.done, ' L Ferse z', (a.z - g).toFixed(2), 'abs', a.z.toFixed(2), 'y', (a.y * 100).toFixed(1), (b.y * 100).toFixed(1), ' R', (c.z - g).toFixed(2), 'y', (c.y * 100).toFixed(1), (d.y * 100).toFixed(1), 'Hüfte', m.bones.hips.position.y.toFixed(3)); }
