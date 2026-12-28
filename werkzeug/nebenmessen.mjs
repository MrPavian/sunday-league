// Schiri, Assistenten, Trainer in der echten Spielansicht: Gelenksprünge, Gleiten, Drehtempo. node nebenmessen.mjs <Repo> <venue> <seeds a-b> [Teile] [Sekunden]
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; const [R, venue, seeds, T = '', sek = '60'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true }); globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} }; globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { MatchView } = await imp('render/MatchView.js'), { MOTION } = await imp('render/player/motion.js'); for (const k of T.split(',')) if (k && k !== '-') MOTION[k] = true;
const dt = 1 / 60, out = {}, t0 = Date.now(), [a, b] = seeds.split('-').map(Number), D = 180 / Math.PI, B = ['spine', 'head', 'upperArmL', 'upperArmR', 'lowerArmL', 'lowerArmR', 'upperLegL', 'upperLegR', 'lowerLegL', 'lowerLegR'];
for (let seed = a; seed <= (b || a); seed++) {
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: +(process.env.LEVEL ?? 9) }), view = new MatchView(new THREE.Scene(), m), Q = new Map();
  const figs = () => { const r = []; if (view.referee) r.push(['Schiri', view.referee]); for (const [k, v] of Object.entries(view)) if (/assist|coach|bench|staff|fourth/i.test(k) && v && typeof v === 'object') { const go = (x, d) => { if (!x || typeof x !== 'object' || d > 3) return; if (x.bones && x.group) return r.push([k, x]); for (const y of x instanceof Map ? x.values() : Array.isArray(x) ? x : Object.values(x).filter((z) => z && typeof z === 'object' && !z.isObject3D)) go(y, d + 1); }; go(v, 0); } return r; };
  let F = null;
  for (let n = 0; n < +sek * 60 && m.phase !== 'ended' && Date.now() - t0 < 100000; n++) {
    stepMatch(m, undefined, dt); view.handleEvents(m); m.events.length = 0; view.sync(m, dt); if (n % 600 === 0) F = figs();
    for (const [k, md] of F) {
      if (!md.group.visible) continue; md.group.updateMatrixWorld(true); const q = Q.get(md), r = B.map((x) => md.bones[x].quaternion.clone()), o = (out[k] ??= { j: [], g: [], d: [], n: 0, v: [] });
      const f = ['L', 'R'].map((S) => [-0.085, 0.21].map((z) => md.bones[`foot${S}`].localToWorld(new THREE.Vector3(0, -0.075, z)))), pos = md.group.getWorldPosition(new THREE.Vector3()), yaw = md.group.rotation.y;
      if (q) { o.n++; o.j.push(Math.max(...r.map((x, i) => x.angleTo(q.r[i]) * D))); const v = pos.distanceTo(q.pos) / dt; if (v < 12) { o.v.push(v); f.forEach((s, i) => { const d = Math.min(...s.map((x, j) => (x.y < 0.012 && q.f[i][j].y < 0.012 ? x.distanceTo(q.f[i][j]) : 9))); if (d < 9) o.g.push(d / dt); }); } o.d.push(Math.abs(Math.atan2(Math.sin(yaw - q.yaw), Math.cos(yaw - q.yaw))) * D / dt); }
      Q.set(md, { r, f, pos, yaw });
    } } }
const pc = (x, w) => (x?.length ? [...x].sort((p, q) => p - q)[Math.min(x.length - 1, Math.floor(x.length * w))] : NaN), cnt = (x, g) => x.filter((y) => y > g).length;
console.log(`${venue} Seeds ${seeds} ${T || 'wie eingestellt'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
for (const [k, o] of Object.entries(out)) console.log(`  ${k}: ${o.n} Bilder · Tempo 50/95 % ${pc(o.v, 0.5).toFixed(1)}/${pc(o.v, 0.95).toFixed(1)} · Gelenksprung über 30°: ${cnt(o.j, 30)}×, höchstens ${pc(o.j, 1).toFixed(0)}° · gleitet 95/99 % ${pc(o.g, 0.95)?.toFixed(2)}/${pc(o.g, 0.99)?.toFixed(2)} m/s · dreht 99 % ${pc(o.d, 0.99).toFixed(0)}°/s, über 720°/s ${cnt(o.d, 720)}×`);
