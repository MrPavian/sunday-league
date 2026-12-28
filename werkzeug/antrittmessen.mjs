// Antritt, Bremsen und Kurve in der echten Spielansicht (ohne Browser): Wo steht der Fuß unter dem Körper, wie neigt sich der Körper?
// Maß: Damit jemand mit a beschleunigt und nicht umfällt, liegt der Fuß im Mittel h · a / g hinter dem Schwerpunkt (Kräftegleichgewicht,
// h = Höhe des Schwerpunkts, hier Hüfte). node antrittmessen.mjs <Repo> <venue> <seeds a-b> [Teile] [Sekunden je Spiel]
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; const [R, venue, seeds, T = '', sek = '60'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true }); globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} }; globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { MatchView } = await imp('render/MatchView.js'), { MOTION } = await imp('render/player/motion.js'); for (const k of T.split(',')) if (k && k !== '-') MOTION[k] = true;
const dt = 1 / 60, out = {}, V = new THREE.Vector3(), H = new THREE.Vector3(), t0 = Date.now(), [a, b] = seeds.split('-').map(Number), D = 180 / Math.PI;
const add = (k, f, v) => ((out[k] ??= {})[f] ??= []).push(v);
const klasse = (v, f, s) => (Math.abs(s) > 4 && v > 2.5 && Math.abs(s) > Math.abs(f) ? 'Kurve (seitlich > 4 m/s²)' : f > 3.5 && v < 4 ? 'Antritt (> 3,5 m/s², unter 4 m/s)' : f > 2 && v >= 4 ? 'Beschleunigen (> 2 m/s², ab 4 m/s)' : f < -4 && v > 1 ? 'Bremsen (> 4 m/s²)' : Math.abs(f) < 1 && Math.abs(s) < 1 && v > 2.5 ? 'gleichmäßig (ab 2,5 m/s)' : null);
for (let seed = a; seed <= (b || a); seed++) {
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false }), view = new MatchView(new THREE.Scene(), m), Q = new Map();
  for (let n = 0; n < +sek * 60 && m.phase !== 'ended' && Date.now() - t0 < 200000; n++) {
    stepMatch(m, undefined, dt); view.handleEvents(m); m.events.length = 0; view.sync(m, dt);
    for (const p of m.players) {
      const md = view.models.get(p.id); if (p.role === 'gk' || !md?.group.visible) continue;
      const q = Q.get(p.id) ?? { h: [], ev: null }; Q.set(p.id, q);
      const g = md.group, yaw = g.rotation.y, v = Math.hypot(p.vel.x, p.vel.z), ok = p.state === 'normal' && !(p.kickAnim > 0) && !(p.headAnim > 0) && !md.fp?.idle;
      q.h.push([p.vel.x, p.vel.z]); if (q.h.length > 13) q.h.shift();
      const e = q.h.length === 13 ? [(q.h[12][0] - q.h[0][0]) / (12 * dt), (q.h[12][1] - q.h[0][1]) / (12 * dt)] : [0, 0]; // Mittel über 0,2 s
      const A = Math.hypot(...e), vx = v > 0.5 ? p.vel.x / v : Math.sin(yaw), vz = v > 0.5 ? p.vel.z / v : Math.cos(yaw), f = e[0] * vx + e[1] * vz, s = e[0] * vz - e[1] * vx, k = ok && A < 14 ? klasse(v, f, s) : null;
      g.updateMatrixWorld(true); md.bones.hips.getWorldPosition(H);
      const foot = {}; for (const S of ['L', 'R']) { const h = md.bones[`foot${S}`].localToWorld(new THREE.Vector3(0, -0.075, -0.085)), t = md.bones[`foot${S}`].localToWorld(new THREE.Vector3(0, -0.075, 0.21)); foot[S] = { x: (h.x + t.x) / 2, z: (h.z + t.z) / 2, on: Math.min(h.y, t.y) < 0.02, hx: h.x, hz: h.z, tx: t.x, tz: t.z, hy: h.y, ty: t.y }; }
      if (k) {
        const ux = e[0] / (A || 1), uz = e[1] / (A || 1), r = k[0] === 'g' ? [vx, vz] : [ux, uz], K = md.bones.head.getWorldPosition(V);
        for (const S of ['L', 'R']) if (foot[S].on) add(k, 'fuss', (foot[S].x - H.x) * r[0] + (foot[S].z - H.z) * r[1]);
        add(k, 'soll', k[0] === 'g' ? 0 : (-H.y * A) / 9.81); add(k, 'a', A); add(k, 'v', v); add(k, 'huefte', H.y / g.scale.x);
        add(k, 'neigung', Math.atan2((K.x - H.x) * r[0] + (K.z - H.z) * r[1], K.y - H.y) * D); add(k, 'luft', foot.L.on || foot.R.on ? 0 : 1); for (const S of ['L', 'R']) if (md.fp?.[S].on) add(k, 'verdreht', Math.abs(Math.atan2(Math.sin(md.fp[S].yaw - yaw), Math.cos(md.fp[S].yaw - yaw))) * D);
        if (q.f) for (const S of ['L', 'R']) { const c = foot[S], o = q.f[S], d = Math.min(c.hy < 0.012 && o.hy < 0.012 ? Math.hypot(c.hx - o.hx, c.hz - o.hz) : 9, c.ty < 0.012 && o.ty < 0.012 ? Math.hypot(c.tx - o.tx, c.tz - o.tz) : 9); if (d < 9) add(k, 'rutsch', d / dt); }
        if (q.hy != null) add(k, 'ruck', Math.abs(H.y - q.hy) / dt);
      }
      if (k && k !== q.ev) add(k, 'mal', 1); q.ev = k; q.f = foot; q.hy = H.y;
    } } }
const av = (x) => (x?.length ? x.reduce((p, q) => p + q, 0) / x.length : NaN), p9 = (x) => (x?.length ? [...x].sort((p, q) => p - q)[Math.floor(x.length * 0.95)] : NaN), all = Object.values(out).reduce((s, o) => s + o.v.length, 0);
console.log(`${venue} Seeds ${seeds} ${T || 'wie eingestellt'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
for (const k of Object.keys(out).sort()) { const o = out[k]; console.log(`  ${k}: ${o.mal.length}×, ${o.v.length} Bilder, a ${av(o.a).toFixed(1)} m/s², Tempo ${av(o.v).toFixed(1)} · Fuß am Boden ${(av(o.fuss) * 100).toFixed(0)} cm (nötig ${(av(o.soll) * 100).toFixed(0)}) · Körper ${av(o.neigung).toFixed(0)}° in Richtung · Hüfte ${(av(o.huefte) * 100).toFixed(1)} cm · Luft ${(av(o.luft) * 100).toFixed(0)} % · Rutschen Mittel ${av(o.rutsch).toFixed(2)} / 95 % ${p9(o.rutsch).toFixed(2)} m/s · Fuß verdreht 95 % ${p9(o.verdreht).toFixed(0)}° · Hüfte auf/ab 95 % ${p9(o.ruck).toFixed(2)} m/s`); }
