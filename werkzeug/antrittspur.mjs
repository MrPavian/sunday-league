// Eine Figur ohne Spiel: läuft mit v0 und ändert das Tempo mit a (m/s²) bis v1. node antrittspur.mjs <Repo> <v0> <a> <v1> [Teile] [zeig]
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module';
const [R, v0, acc, v1, T = '', zeig = ''] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const PM = await imp('render/PlayerModel.js'), { MOTION } = await imp('render/player/motion.js'), THREE = await import(pathToFileURL(createRequire(`${R}/package.json`).resolve('three').replace('three.cjs', 'three.module.js')));
for (const k of T.split(',')) if (k && k !== '-') MOTION[k] = true;
const dt = 1 / 60, look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1.0 }, kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' };
let air = 0, n = 0, off = 0, on = 0;
for (let ph = 0; ph < 10; ph++) {
  const m = PM.createPlayerModel(look, kit); let v = +v0, A = 0, z = 0; const K = 0.5;
  for (let i = -(60 + ph * 3); i < 60; i++) {
    const a = i >= 0 && (acc > 0 ? v < +v1 : v > +v1) ? +acc : 0; v += a * dt; if (i >= 0 && (acc > 0 ? v > +v1 : v < +v1)) v = +v1;
    A += (a - A) * Math.min(1, dt * 8); const g = Math.abs(A) > 2 ? (Math.abs(A) - 2) * Math.sign(A) / 9.81 : 0; m.group.position.z += v * dt;
    PM.animatePlayer(m, { dt, speed: v, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', az: g, ax: 0, lean: K * Math.atan(g) }); m.group.updateMatrixWorld(true);
    if (i < 0) continue; const h = m.bones.hips.getWorldPosition(new THREE.Vector3()), F = ['L', 'R'].map((s) => { const a1 = m.bones[`foot${s}`].localToWorld(new THREE.Vector3(0, -0.075, -0.085)), b = m.bones[`foot${s}`].localToWorld(new THREE.Vector3(0, -0.075, 0.21)); return { d: (a1.z + b.z) / 2 - h.z, y: Math.min(a1.y, b.y) }; });
    const down = F.filter((f) => f.y < 0.02); if (a) { n++; if (!down.length) air++; for (const f of down) (off += f.d), on++; }
    if (zeig && ph === +zeig) console.log(String(i).padStart(3), `v ${v.toFixed(1)} az ${g.toFixed(2)} Phase ${((m.phase / Math.PI) % 2).toFixed(2)}`, ['L', 'R'].map((s, q) => `${s} ${m.fp[s].on ? 'steht ' : 'schwingt'} ${(F[q].d * 100).toFixed(0).padStart(4)} cm hoch ${(F[q].y * 100).toFixed(0).padStart(3)}`).join('  '), `Hüfte ${(h.y * 100).toFixed(0)}`, m.fp.idle ? 'Stand' : '');
  }
}
console.log(`${v0} → ${v1} m/s mit ${acc} m/s² ${T}: ohne Bodenkontakt ${((100 * air) / n).toFixed(0)} %, Fuß am Boden ${((100 * off) / on).toFixed(0)} cm vor der Hüfte`);
