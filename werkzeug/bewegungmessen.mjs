// Federn der Hüfte gegen die Standphase und Rutschen des Standfußes bei Aktionen. Aufruf: node bewegungmessen.mjs <Repo>
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const R = process.argv[2];
const PM = await import(pathToFileURL(`${R}/src/render/PlayerModel.js`));
const THREE = await import(pathToFileURL(createRequire(`${R}/package.json`).resolve('three').replace('three.cjs', 'three.module.js')));
const { MOTION } = await import(pathToFileURL(`${R}/src/render/player/motion.js`)); for (const k of (process.argv[3] ?? '').split(',')) if (k) MOTION[k] = true;
const dt = 1 / 60, base = { dt, kickAnim: 0, headAnim: 0, holding: null, state: 'normal' };
const look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1.02 }, kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' };
const sole = (m, s) => { const p = (z) => m.bones[`foot${s}`].localToWorld(new THREE.Vector3(0, -0.075, z)); const h = p(-0.085), t = p(0.21); return h.y < t.y ? h : t; };
console.log('Hüfthöhe über die Standphase (0 = Aufsetzen, 1 = Abheben), cm über dem tiefsten Punkt');
for (const v of [1.4, 2.5, 3.5, 5, 7.5]) {
  const m = PM.createPlayerModel(look, kit), a = [];
  for (let i = 0; i < 1200; i++) { m.group.position.z += v * dt; PM.animatePlayer(m, { ...base, speed: v }); m.group.updateMatrixWorld(true); if (i > 120) a.push([m.bones.hips.position.y * 100, sole(m, 'L').y < 0.006]); }
  const bins = Array.from({ length: 5 }, () => []), fly = []; let s = -1;
  for (let i = 1; i < a.length; i++) { if (a[i][1] && !a[i - 1][1]) s = i; if (!a[i][1] && a[i - 1][1] && s > 0) { for (let k = s; k < i; k++) bins[Math.min(4, Math.floor(((k - s) / (i - s)) * 5))].push(a[k][0]); const g = Math.round((i - s) * 0.12); for (let k = i; k < i + Math.max(1, g) && k < a.length; k++) fly.push(a[k][0]); s = -1; } }
  const av = (x) => x.reduce((p, q) => p + q, 0) / x.length, lo = Math.min(...a.map((x) => x[0]));
  console.log(String(v).padStart(4), 'm/s  Stand:', bins.map((b) => (av(b) - lo).toFixed(1).padStart(4)).join(' '), '  gleich danach:', (av(fly) - lo).toFixed(1));
}
const kick = (kind, surf) => (t) => (t < 0.14 ? { kick: kind, kickFoot: 1, kickSurf: surf, kickPrep: t / 0.14 } : t < 0.44 ? { kick: kind, kickFoot: 1, kickSurf: surf, kickAnim: 0.53 * (0.3 - (t - 0.14)) } : { kick: kind, kickFoot: 1, kickSurf: surf, kickTail: Math.max(0, 1 - (t - 0.44) / 0.18) });
const A = { schuss: [0.62, kick('shot', 'spann'), 'L'], pass: [0.62, kick('pass', 'innen'), 'L'], annahme: [0.44, (t) => (MOTION.touch ? { ctrl: t < 0.14 ? null : { kind: 'fuss', t: (t - 0.14) / 0.3, side: 1 }, reach: { side: 1, x: 0.15, z: 0.5 - 0.2 * Math.max(0, t - 0.14) / 0.3, w: t < 0.14 ? t / 0.14 : 1 - Math.max(0, Math.min(1, ((t - 0.14) / 0.3 - 0.3) / 0.7)) } } : { ctrl: t < 0.14 ? null : { kind: 'fuss', t: (t - 0.14) / 0.3, side: 1 } }), 'L'], schenkel: [0.5, (t) => ({ ctrl: { kind: 'schenkel', t: t / 0.5, side: 1 } }), 'L'], brust: [0.5, (t) => ({ ctrl: { kind: 'brust', t: t / 0.5, side: 1 } }), 'L'], zweikampf: [0.8, () => ({ duel: 1, duelDir: 1.57, duelPush: 0.5 }), 'L'], rempler: [0.35, (t) => ({ hit: { t: t / 0.35, side: 1 } }), 'L'], kurve: [0.8, () => ({ roll: 0.25 }), 'L'], laufen: [0.8, () => ({}), 'L'] };
console.log('Standfuß während der Aktion: gerutschter Weg in cm je Aktion (Fuß am Boden), größte Tiefe im Rasen, Anteil ohne Bodenkontakt');
for (const v of [0, 2.5, 5]) for (const n in A) {
  const [sec, f] = A[n]; let slip = 0, low = 9, air = 0, tot = 0;
  for (let ph = 0; ph < 12; ph++) {
    const m = PM.createPlayerModel(look, kit); let last = null;
    for (let i = 0; i < 60 + ph * 3; i++) { m.group.position.z += v * dt; PM.animatePlayer(m, { ...base, speed: v }); }
    for (let i = 0; i < sec * 60; i++) {
      m.group.position.z += v * dt; PM.animatePlayer(m, { ...base, speed: v, ...f(i * dt) }); m.group.updateMatrixWorld(true);
      const now = {}; for (const q of ['L', 'R']) for (const [e, z] of [['h', -0.085], ['t', 0.21]]) now[q + e] = m.bones[`foot${q}`].localToWorld(new THREE.Vector3(0, -0.075, z)); const mn = Math.min(...Object.values(now).map((x) => x.y)); low = Math.min(low, mn); tot++;
      if (mn > 0.02) air++;
      if (last) { let best = Infinity; for (const s in now) if ((!(n === 'schuss' || n === 'pass') || s[0] === 'L') && now[s].y < 0.02 && last[s].y < 0.02) best = Math.min(best, Math.hypot(now[s].x - last[s].x, now[s].z - last[s].z)); if (best < Infinity) slip += best; }
      last = now;
    }
  }
  console.log(`${v} m/s ${n.padEnd(10)} rutscht ${(slip / 12 * 100).toFixed(0).padStart(4)} cm (Weg ${(v * sec * 100).toFixed(0)}), tiefster Punkt ${(low * 100).toFixed(1)} cm, in der Luft ${(100 * air / tot).toFixed(0)} %`);
}
