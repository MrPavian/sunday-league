// Laufstile der Figuren messen: node laufstil.mjs <Repo> [Teile] [Figuren]
// 1. Schritte je s, Bodenkontakt, Hub, Rumpf je Tempo (Mittel ± Streuung zwischen den Figuren). 2. Rutschen, Schuh unter dem Rasen.
// 3. Wiedererkennen: Figur aus einem Lauf (Tempo a) am Bewegungsbild eines anderen Laufs (Tempo b) unter allen Figuren richtig gefunden?
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const [R, teile = '', nF = '22'] = process.argv.slice(2);
const PM = await import(pathToFileURL(`${R}/src/render/PlayerModel.js`));
const THREE = await import(pathToFileURL(createRequire(`${R}/package.json`).resolve('three').replace('three.cjs', 'three.module.js')));
const { MOTION } = await import(pathToFileURL(`${R}/src/render/player/motion.js`));
for (const k of teile.split(',')) if (k && k !== '-') MOTION[k] = true;
let styleMod = null; try { styleMod = await import(pathToFileURL(`${R}/src/render/player/style.js`)); } catch {}
const kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' }, dt = 1 / 60, D = 180 / Math.PI;
const rnd = (() => { let s = 7; return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 2 ** 32; })();
const F = Array.from({ length: +nF }, (_, i) => ({ look: { skin: 0xe0b090 - i, hair: 0x3a2a1a + i * 977, height: 1, belly: 0.1 + 0.6 * rnd() * rnd() }, a: { pace: 0.3 + 0.6 * rnd(), technique: 0.3 + 0.6 * rnd() } }));
const V = [1.4, 2.5, 3.06, 3.61, 5, 7], B = ['spine', 'head', 'upperArmL', 'lowerArmL', 'upperArmR', 'lowerArmR', 'upperLegL', 'lowerLegL', 'upperLegR', 'lowerLegR'];
const av = (x) => x.reduce((a, b) => a + b, 0) / x.length, sd = (x) => Math.sqrt(av(x.map((q) => (q - av(x)) ** 2)));
const sig = {}, v3 = new THREE.Vector3(), rows = [];
for (const v of V) {
  const per = F.map((q, i) => {
    const m = PM.createPlayerModel(q.look, kit, { number: i + 2 });
    if (MOTION.style) m.style = styleMod.runStyle(m.hash, q.a, q.look.belly);
    let down = 0, n = 0, slip = 0, sN = 0, deep = 0, ph0 = 0, hy = [9, -9], lean = 0; const s = Array(B.length * 2).fill(0), sq = Array(B.length * 2).fill(0), last = {};
    for (let k = 0; k < 480; k++) {
      m.group.position.z += v * dt;
      PM.animatePlayer(m, { dt, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', speed: v });
      if (k === 119) ph0 = m.phase;
      if (k < 120) continue;
      m.group.updateMatrixWorld(true); n++;
      const y = m.bones.hips.getWorldPosition(v3).y; hy[0] = Math.min(hy[0], y); hy[1] = Math.max(hy[1], y); lean += m.bones.spine.rotation.x * D;
      for (const side of ['L', 'R']) {
        const b = m.bones[`foot${side}`], h = b.localToWorld(new THREE.Vector3(0, -0.075, -0.085)), t = b.localToWorld(new THREE.Vector3(0, -0.075, 0.21)), low = Math.min(h.y, t.y);
        deep = Math.max(deep, -low); const on = m.fp[side].on; if (on) down++;
        const a = b.localToWorld(new THREE.Vector3(0, 0, 0)); if (on && last[side]?.on) (slip += Math.hypot(m.fp[side].x - last[side].x, m.fp[side].z - last[side].z)), sN++; last[side] = { on, x: m.fp[side].x, z: m.fp[side].z };
      }
      B.forEach((b, j) => [m.bones[b].rotation.x, m.bones[b].rotation.z].forEach((x, e) => ((s[j * 2 + e] += x), (sq[j * 2 + e] += x * x))));
    }
    sig[`${i}|${v}`] = [...s.map((x) => x / n), ...sq.map((x, j) => Math.sqrt(Math.max(0, x / n - (s[j] / n) ** 2)))];
    return { f: ((m.phase - ph0) / Math.PI) / (n * dt), duty: (down / 2 / n) * 100, hub: (hy[1] - hy[0]) * 100, lean: lean / n, slip: slip / Math.max(1, sN) / dt, deep: deep * 100 };
  });
  const z = (k, d = 1) => `${av(per.map((p) => p[k])).toFixed(d)} ± ${sd(per.map((p) => p[k])).toFixed(d)}`;
  rows.push({ 'm/s': v, 'Schritte/s': z('f', 2), 'Boden %': z('duty'), 'Hub cm': z('hub'), 'Rumpf °': z('lean'), 'rutscht m/s': Math.max(...per.map((p) => p.slip)).toFixed(3), 'im Rasen cm': Math.max(...per.map((p) => p.deep)).toFixed(1) });
}
console.log(`${R.split('/').pop()} ${teile || '-'} · ${nF} Figuren`); console.table(rows);
let ok = 0, all = 0; // je Merkmal auf den Mittelwert des Tempos bezogen, dann nächster Nachbar
for (const [a, b] of [[2.5, 3.06], [3.06, 3.61], [3.61, 5], [5, 7], [2.5, 5]]) {
  const cen = (v) => { const L = F.map((_, i) => sig[`${i}|${v}`]), mu = L[0].map((_, j) => av(L.map((x) => x[j]))); return L.map((x) => x.map((q, j) => q - mu[j])); };
  const X = cen(a), Y = cen(b);
  X.forEach((x, i) => { const d = Y.map((y) => Math.hypot(...y.map((q, j) => q - x[j]))), m = Math.min(...d); all++; if (d[i] === m && d.filter((q) => q - m < 1e-9).length === 1) ok++; });
}
console.log(`Wiedererkannt am Bewegungsbild bei anderem Tempo: ${Math.round((ok / all) * 100)} % (Raten: ${Math.round(100 / F.length)} %)`);
