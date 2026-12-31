// Größter Sprung des Oberkörpers (Grad je Bild) bei Beginn, Mitte und Ende jeder Geste. node gestenmessen.mjs <Repo> [Teile]
import { readFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const [repo, T = ''] = process.argv.slice(2), imp = (f) => import(pathToFileURL(resolve(repo, 'src', f)));
const { MOTION } = await imp('render/player/motion.js'), { animatePlayer, createPlayerModel, createRefereeModel } = await imp('render/PlayerModel.js'); for (const k of T.split(',')) if (k) MOTION[k] = true;
const src = readFileSync(resolve(repo, 'src/render/player/gestures.js'), 'utf8'), i = src.indexOf('const GESTEN = table({'), names = [...src.slice(i, src.indexOf('\n});', i)).matchAll(/^  (\w+)\(st/gm)].map((x) => x[1]).concat('dehnenR', 'karteRot');
const B = ['spine', 'head', 'upperArmL', 'lowerArmL', 'upperArmR', 'lowerArmR', 'upperLegL', 'upperLegR', 'lowerLegL', 'lowerLegR'], D = 180 / Math.PI, out = [];
for (const name of names) for (const speed of [0]) {
  const m = (/^(karte|notiz|buch|punkt|vorteil)/.test(name) && createRefereeModel ? createRefereeModel : createPlayerModel)({ skin: 1, hair: 2, height: 1 }, { shirt: 1, shorts: 2, socks: 3, pattern: 'uni' }, {}), get = () => B.map((n) => m.bones[n].quaternion.clone());
  const r = { name, a: 0, m: 0, e: 0 }; let q; for (let k = 0; k < 330; k++) { const g = k >= 90 && k < 240 ? name : null; animatePlayer(m, { dt: 1 / 60, speed, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', gesture: g }); const n = get(); if (q && k > 60) { const j = Math.max(...n.map((x, z) => x.angleTo(q[z]) * D)); if (k === 90) r.a = j; else if (k === 240) r.e = j; else r.m = Math.max(r.m, j); } q = n; } out.push(r);
}
const med = (f) => out.map((r) => r[f]).sort((p, q) => p - q)[out.length >> 1]; console.log(`${out.length} Gesten ${T || 'wie eingestellt'}: Median Beginn ${med('a').toFixed(0)}°, dazwischen ${med('m').toFixed(0)}°, Ende ${med('e').toFixed(0)}°`);
console.log(out.map((r) => `${r.name} ${r.a.toFixed(0)}/${r.m.toFixed(0)}/${r.e.toFixed(0)}`).join(' · '));
