// Oberschenkel-Annahme: Rutschen des Standfußes, Kniehöhe, Haltungssprung. node schenkelrutsch.mjs <Repo> [frei] – frei: das Schwungbein nimmt den Ball
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; const [R, mode] = process.argv.slice(2);
const { thighSide } = await import(pathToFileURL(`${R}/src/render/player/animate.js`)); const PM = await import(pathToFileURL(`${R}/src/render/PlayerModel.js`)), THREE = await import(pathToFileURL(createRequire(`${R}/package.json`).resolve('three').replace('three.cjs', 'three.module.js')));
const dt = 1 / 60, base = { dt, kickAnim: 0, headAnim: 0, holding: null, state: 'normal' }, look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1.02 }, kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' }, D = 180 / Math.PI;
for (const v of [0, 1, 1.5, 2, 2.5, 3.5, 5, 6.7]) {
  let slip = 0, worst = 0, knee = 9, jump = 0, low = 9, air = 0, n = 0;
  for (let ph = 0; ph < 20; ph++) {
    const m = PM.createPlayerModel(look, kit); let last = null, q0 = null, top = 0, s = 0;
    for (let i = 0; i < 60 + ph * 2; i++) { m.group.position.z += v * dt; PM.animatePlayer(m, { ...base, speed: v }); }
    const f = m.fp, back = m.bones.upperLegL.rotation.x > m.bones.upperLegR.rotation.x ? -1 : 1, side = mode === 'echt' ? thighSide(m, ph % 2 ? 1 : -1) : mode === 'misch' && v > 0 ? (f.L.on !== f.R.on ? (f.L.on ? 1 : -1) : f.L.on ? back : -back) : mode === 'hinten' && v > 0 ? (m.bones.upperLegL.rotation.x > m.bones.upperLegR.rotation.x ? -1 : 1) : mode === 'vorn' && v > 0 ? (m.bones.upperLegL.rotation.x > m.bones.upperLegR.rotation.x ? 1 : -1) : ph % 2 ? 1 : -1, bones = ['upperLegL', 'upperLegR', 'lowerLegL', 'lowerLegR'];
    for (let i = 0; i < 48; i++) {
      const t = (i * dt) / 0.45; m.group.position.z += v * dt; PM.animatePlayer(m, { ...base, speed: v, ctrl: t < 1 && mode !== 'ohne' ? { kind: 'schenkel', t, side } : null }); m.group.updateMatrixWorld(true);
      const now = {}; for (const q of ['L', 'R']) for (const [e, z] of [['h', -0.085], ['t', 0.21]]) now[q + e] = m.bones[`foot${q}`].localToWorld(new THREE.Vector3(0, -0.075, z)); const mn = Math.min(...Object.values(now).map((x) => x.y)); low = Math.min(low, mn); n++; if (mn > 0.02) air++;
      if (last) { let b = Infinity; for (const k in now) if (now[k].y < 0.02 && last[k].y < 0.02) b = Math.min(b, Math.hypot(now[k].x - last[k].x, now[k].z - last[k].z)); if (b < Infinity) s += b; } last = now;
      top = Math.max(top, m.bones[side > 0 ? 'lowerLegR' : 'lowerLegL'].getWorldPosition(new THREE.Vector3()).y);
      const q = bones.map((k) => m.bones[k].rotation.x); if (q0) jump = Math.max(jump, ...q.map((x, k) => Math.abs(x - q0[k]))); q0 = q;
    }
    slip += s; worst = Math.max(worst, s); knee = Math.min(knee, top);
  }
  console.log(`${v} m/s: rutscht ${(slip * 5).toFixed(0)} cm (höchstens ${(worst * 100).toFixed(0)}), Knie mindestens ${(knee * 100).toFixed(0)} cm hoch, größter Sprung ${(jump * D).toFixed(0)}° je Bild, tiefster Punkt ${(low * 100).toFixed(1)} cm, Luft ${(100 * air / n).toFixed(0)} %`);
}
