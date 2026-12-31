// Misst die Laufbewegung der Figur je Tempo (Winkel in Grad, Höhen in cm). Aufruf: node laufwinkel.mjs <Repo>
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const R = process.argv[2];
const PM = await import(pathToFileURL(`${R}/src/render/PlayerModel.js`));
const THREE = await import(pathToFileURL(createRequire(`${R}/package.json`).resolve('three').replace('three.cjs', 'three.module.js')));
const { MOTION } = await import(pathToFileURL(`${R}/src/render/player/motion.js`)); for (const k of (process.argv[3] ?? '').split(',')) if (k) MOTION[k] = true;
const D = 180 / Math.PI, dt = 1 / 60;
const look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1.02 }, kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' };
const base = { dt, kickAnim: 0, headAnim: 0, holding: null, state: 'normal' };
const rows = [];
for (const v of [1.4, 2.5, 3.5, 4.5, 6, 7.5, 9]) {
  const m = PM.createPlayerModel(look, kit), a = [];
  for (let i = 0; i < 420; i++) {
    m.group.position.z += v * dt;
    PM.animatePlayer(m, { ...base, speed: v });
    if (i < 120) continue;
    m.group.updateMatrixWorld(true);
    const p = (n) => m.bones[n].getWorldPosition(new THREE.Vector3());
    const pt = (n, q) => m.bones[n].localToWorld(new THREE.Vector3(...q));
    const seg = (A, B) => Math.atan2(B.z - A.z, A.y - B.y) * D; // vor = positiv
    const f = {};
    for (const s of ['L', 'R']) {
      const h = p(`upperLeg${s}`), k = p(`lowerLeg${s}`), an = p(`foot${s}`), sh = p(`upperArm${s}`), el = p(`lowerArm${s}`);
      const sole = [pt(`foot${s}`, [0, -0.075, -0.085]).y, pt(`foot${s}`, [0, -0.075, 0.21]).y];
      f[s] = { th: seg(h, k), knee: m.bones[`lowerLeg${s}`].rotation.x * D, ank: m.bones[`foot${s}`].rotation.x * D, down: Math.min(...sole) < 0.006, up: seg(sh, el), el: -m.bones[`lowerArm${s}`].rotation.x * D, dz: an.z - h.z, sole: Math.min(...sole) };
    }
    const hp = p('hips'), hd = p('head');
    f.hy = hp.y * 100; f.lean = seg(hd, hp) * -1; f.lean = Math.atan2(hd.z - p('spine').z, hd.y - p('spine').y) * D;
    a.push(f);
  }
  const all = (g) => a.flatMap((f) => [g(f.L), g(f.R)]);
  const mx = (x) => Math.max(...x), mn = (x) => Math.min(...x), av = (x) => x.reduce((p, q) => p + q, 0) / x.length;
  const ot = [], td = [], to = [], st = [], stmin = [], swmax = [], thTd = [], thTo = [];
  for (const s of ['L', 'R']) {
    let cur = null;
    for (let i = 1; i < a.length; i++) {
      const p0 = a[i - 1][s], q = a[i][s];
      if (q.down && !p0.down) ot.push(a[i][s === 'L' ? 'R' : 'L'].knee), td.push(q.knee), thTd.push(q.th), (cur = []);
      if (cur && q.down) cur.push(q.knee);
      if (!q.down && p0.down) { to.push(p0.knee); thTo.push(p0.th); if (cur) stmin.push(mx(cur)); cur = null; }
    }
  }
  const jump = []; // größter Winkelsprung eines Beins/Arms von Bild zu Bild
  let hold = 0;
  for (let i = 1; i < a.length; i++) {
    const d = Math.max(...['L', 'R'].flatMap((s) => [Math.abs(a[i][s].up - a[i - 1][s].up), Math.abs(a[i][s].el - a[i - 1][s].el)]));
    jump.push(d); if (d < 0.01) hold++;
  }
  rows.push({ 'm/s': v, 'Oberschenkel vor': mx(all((q) => q.th)), 'zurück': mn(all((q) => q.th)), 'Knie Schwung': mx(all((q) => q.knee)), 'Knie andere': av(ot), 'Knie Aufsetzen': av(td), 'Knie Stand max': av(stmin), 'Knie Abdruck': av(to), 'Sch.Aufs.': av(thTd), 'Sch.Abdr.': av(thTo),
    'Hüfte cm': mx(a.map((f) => f.hy)) - mn(a.map((f) => f.hy)), 'Rumpf vor': av(a.map((f) => f.lean)), 'Arm vor': mx(all((q) => q.up)), 'Arm zurück': mn(all((q) => q.up)), 'Ellbogen min': mn(all((q) => q.el)), 'Ellb max': mx(all((q) => q.el)), 'Arm-Sprung': mx(jump), 'steht %': (100 * hold) / jump.length, 'Boden %': (100 * all((q) => (q.down ? 1 : 0)).reduce((x, y) => x + y, 0)) / (2 * a.length), 'Fuß max cm': mx(all((q) => q.sole)) * 100 });
}
for (const r of rows) for (const k in r) r[k] = +r[k].toFixed(1);
const keys = Object.keys(rows[0]);
for (const k of keys) console.log(k.padEnd(18), rows.map((r) => String(r[k]).padStart(7)).join(''));
