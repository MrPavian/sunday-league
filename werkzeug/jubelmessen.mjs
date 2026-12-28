// Torjubel in der echten Spielansicht (ohne Browser): größter Gelenksprung beim Anfang und Ende, Tempo, Gleiten, Hüfte auf/ab.
// node jubelmessen.mjs <Repo> <venue> <seeds a-b> [Teile] [Sekunden je Spiel]
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; const [R, venue, seeds, T = '', sek = '60'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true }); globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} }; globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { MatchView } = await imp('render/MatchView.js'), { MOTION } = await imp('render/player/motion.js'); for (const k of T.split(',')) if (k && k !== '-') MOTION[k] = true;
const dt = 1 / 60, out = {}, t0 = Date.now(), [a, b] = seeds.split('-').map(Number), D = 180 / Math.PI, B = ['spine', 'head', 'upperArmL', 'upperArmR', 'lowerArmL', 'lowerArmR', 'upperLegL', 'upperLegR', 'lowerLegL', 'lowerLegR'];
const add = (k, f, v) => ((out[k] ??= {})[f] ??= []).push(v); let tore = 0;
for (let seed = a; seed <= (b || a); seed++) {
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false }), view = new MatchView(new THREE.Scene(), m), Q = new Map();
  for (let n = 0; n < +sek * 60 && m.phase !== 'ended' && Date.now() - t0 < 150000; n++) {
    const s0 = m.score.join(); stepMatch(m, undefined, dt); if (m.score.join() !== s0) tore++; view.handleEvents(m); m.events.length = 0; view.sync(m, dt);
    for (const p of m.players) {
      const md = view.models.get(p.id); if (!md?.group.visible) continue; const mood = p.mood === 'scorer' || p.mood === 'celebrate' ? p.mood : null, q = Q.get(p.id) ?? {};
      if (!mood && !q.mood && !(q.nach > 0)) { Q.set(p.id, { r: B.map((n) => md.bones[n].rotation.toArray().slice(0, 3)), mood: null, y: md.bones.hips.position.y }); continue; }
      md.group.updateMatrixWorld(true); const v = Math.hypot(p.vel.x, p.vel.z), r = B.map((n) => md.bones[n].rotation.toArray().slice(0, 3)), k = `${mood ?? q.name?.split(' ')[0] ?? '-'} ${md.celebration ?? ''}`;
      const F = ['L', 'R'].map((S) => [-0.085, 0.21].map((z) => md.bones[`foot${S}`].localToWorld(new THREE.Vector3(0, -0.075, z)))), jump = q.r ? Math.max(...r.map((x, i) => Math.max(...x.map((y, j) => Math.abs(Math.atan2(Math.sin(y - q.r[i][j]), Math.cos(y - q.r[i][j])) * D))))) : 0;
      const same = mood === q.mood; if (!same) add('alle', mood ? 'Beginn' : 'Ende', jump); else if (mood) add(k, 'mitten', jump), add(k, 'v', v), add(k, 'hoch', Math.min(...F.flat().map((f) => f.y)));
      if (mood && q.F) F.forEach((f, i) => { const d = Math.min(...f.map((x, j) => (x.y < 0.012 && q.F[i][j].y < 0.012 ? x.distanceTo(q.F[i][j]) : 9))); if (d < 9) add(k, 'gleit', d / dt); });
      if (mood && q.y != null) add(k, 'huefte', Math.abs(md.bones.hips.position.y - q.y) / dt);
      Q.set(p.id, { r, F, mood, name: k, y: md.bones.hips.position.y, nach: mood ? 20 : (q.nach ?? 0) - 1 });
    } } }
const av = (x) => (x?.length ? x.reduce((p, q) => p + q, 0) / x.length : NaN), pc = (x, w) => (x?.length ? [...x].sort((p, q) => p - q)[Math.min(x.length - 1, Math.floor(x.length * w))] : NaN);
console.log(`${venue} Seeds ${seeds} ${T || 'wie eingestellt'}: ${tore} Tore (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
if (out.alle) console.log(`  Gelenksprung im ersten Bild: Median ${pc(out.alle.Beginn, 0.5)?.toFixed(0)}°, höchstens ${pc(out.alle.Beginn, 1).toFixed(0)}° (${out.alle.Beginn.length}×) · beim Ende Median ${pc(out.alle.Ende, 0.5)?.toFixed(0)}°, höchstens ${pc(out.alle.Ende, 1)?.toFixed(0)}°`);
for (const k of Object.keys(out).filter((x) => x !== 'alle').sort()) { const o = out[k]; if (o.v) console.log(`  ${k}: ${o.v.length} Bilder, Tempo ${pc(o.v, 0.1).toFixed(1)}/${pc(o.v, 0.5).toFixed(1)}/${pc(o.v, 0.9).toFixed(1)} m/s · Gelenksprung 99 % ${pc(o.mitten, 0.99).toFixed(0)}° · gleitet 95 % ${pc(o.gleit, 0.95)?.toFixed(1)} m/s · Füße höchstens ${(pc(o.hoch, 1) * 100).toFixed(0)} cm hoch · Hüfte 95 % ${pc(o.huefte, 0.95).toFixed(1)} m/s`); }
