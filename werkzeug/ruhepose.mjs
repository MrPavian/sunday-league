// Kehrt die Figur nach kurzen Posen in dieselbe Ruhe zurück? node ruhepose.mjs <Repo> <Teile>
import { pathToFileURL } from 'node:url'; const [R, T] = process.argv.slice(2); const PM = await import(pathToFileURL(`${R}/src/render/PlayerModel.js`)), { MOTION } = await import(pathToFileURL(`${R}/src/render/player/motion.js`));
for (const k of T.split(',')) if (k) MOTION[k] = true;
for (const extra of [{ hit: { t: 0.5, side: 1 } }, { duck: 0.5 }, { headPrep: 0.8 }, { kickPrep: 1 }, { kickAnim: 0.1 }]) for (const dt of [0, 1 / 60]) {
  const m = PM.createPlayerModel({ skin: 1, hair: 1, height: 1 }, { shirt: 1, shorts: 1, socks: 1, pattern: 'uni' }, { number: 7 }), base = { speed: 0, dt, kickAnim: 0, headAnim: 0, holding: null, state: 'normal' };
  const snap = () => ['spine', 'upperLegL', 'upperLegR', 'lowerLegR'].map((n) => m.bones[n].rotation.x.toFixed(3)).join(' ') + ' Hüfte ' + m.bones.hips.position.y.toFixed(4);
  for (let i = 0; i < 60; i++) PM.animatePlayer(m, { ...base, dt: dt && 1 / 60 }); const a = snap(); PM.animatePlayer(m, { ...base, ...extra }); const L = []; for (let i = 0; i < 61; i++) { PM.animatePlayer(m, base); if (i % 20 === 0) L.push(snap()); }
  console.log(JSON.stringify(extra), 'dt', dt.toFixed(3), '\n  Ruhe ', a, '\n  1 Bild danach', L[0], '\n  60 Bilder    ', L[3]);
}
