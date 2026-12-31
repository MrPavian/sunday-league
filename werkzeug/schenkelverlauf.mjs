// Ein Ablauf Bild für Bild: node schenkelverlauf.mjs <Repo> <m/s> <Phase>
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; const [R, v0, ph0] = process.argv.slice(2), v = +v0;
const PM = await import(pathToFileURL(`${R}/src/render/PlayerModel.js`)), THREE = await import(pathToFileURL(createRequire(`${R}/package.json`).resolve('three').replace('three.cjs', 'three.module.js')));
const dt = 1 / 60, base = { dt, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', speed: v }, m = PM.createPlayerModel({ skin: 1, hair: 1, height: 1.02 }, { shirt: 1, shorts: 1, socks: 1, pattern: 'uni' }), b = m.bones;
for (let i = 0; i < 60 + ph0 * 2; i++) { m.group.position.z += v * dt; PM.animatePlayer(m, base); }
const side = b.upperLegL.rotation.x > b.upperLegR.rotation.x ? -1 : 1; console.log('Bein', side > 0 ? 'R' : 'L');
for (let i = 0; i < 40; i++) { const t = (i * dt) / 0.45; m.group.position.z += v * dt; PM.animatePlayer(m, { ...base, ctrl: t < 1 ? { kind: 'schenkel', t, side } : null }); m.group.updateMatrixWorld(true);
  console.log(String(i).padStart(2), ['L', 'R'].map((q) => { const f = [-0.085, 0.21].map((z) => b[`foot${q}`].localToWorld(new THREE.Vector3(0, -0.075, z))), l = f[0].y < f[1].y ? f[0] : f[1]; return `${q} hoch ${(l.y * 100).toFixed(1).padStart(5)} z ${(l.z * 100).toFixed(0).padStart(5)} Hüfte ${(b[`upperLeg${q}`].rotation.x * 57.3).toFixed(0).padStart(4)} Knie ${(b[`lowerLeg${q}`].rotation.x * 57.3).toFixed(0).padStart(4)} ${m.fp[q].on ? 'steht' : '  -  '}`; }).join(' | ')); }
