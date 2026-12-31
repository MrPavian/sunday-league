// Läuft der Ballführende durch den Ball? Lage des gezeigten Balls in der Figur und Eindringtiefe von Schienbein und Schuh. node balldurch.mjs <Repo> <Platz> <Seed> <Sekunden> [Schalter,…]
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module';
const [R, venue, seed = '1', secs = '60', T = ''] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true });
globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} }; globalThis.window ??= globalThis;
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { MatchView } = await imp('render/MatchView.js'), { MOTION } = await imp('render/player/motion.js');
for (const k of T.split(',')) if (k) MOTION[k.replace('-', '')] = !k.startsWith('-');
if (process.env.ROOM) Object.assign((await imp('render/player/lead.js')).ROOM, JSON.parse(process.env.ROOM));
const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }), view = new MatchView(new THREE.Scene(), m), dt = 1 / 60, BR = 0.2;
const A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3(), L = new THREE.Vector3(), seg = (a, b, p) => { const x = b.clone().sub(a), u = Math.max(0, Math.min(1, p.clone().sub(a).dot(x) / x.lengthSq())); return p.distanceTo(a.clone().addScaledVector(x, u)); };
view.handleEvents(m); m.events.length = 0; const F = [], jump = [], off = []; let last = null, lastId = null;
for (let i = 0; i < +secs * 60 && m.phase !== 'ended'; i++) {
  stepMatch(m, undefined, dt); view.handleEvents(m); m.events.length = 0; view.sync(m, dt);
  const id = m.ball.lastTouch, md = m.ball.lastAction === 'dribble' && !m.ball.holder ? view.models.get(id) : null, p = m.players.find((q) => q.id === id);
  if (!md || !p || p.role === 'gk' || m.ball.pos.y > 0.4) { last = null; continue; }
  view.ball.getWorldPosition(P); md.group.updateMatrixWorld(true); if (Math.hypot(P.x - p.pos.x, P.z - p.pos.z) > 1.2) { last = null; continue; }
  L.copy(P); md.group.worldToLocal(L); let deep = 0;
  for (const s of ['L', 'R']) { const kn = md.bones[`lowerLeg${s}`].getWorldPosition(A), f = md.bones[`foot${s}`]; const an = f.getWorldPosition(B); deep = Math.max(deep, BR + 0.055 - seg(kn, an, P)); const h = f.localToWorld(new THREE.Vector3(0, -0.02, -0.06)), t = f.localToWorld(new THREE.Vector3(0, -0.02, 0.18)); deep = Math.max(deep, BR + 0.04 - seg(h, t, P)); }
  F.push({ x: L.x, z: L.z, deep, v: Math.hypot(p.vel.x, p.vel.z) }); off.push(Math.hypot(P.x - m.ball.pos.x, P.z - m.ball.pos.z));
  if (last && lastId === id) jump.push(P.distanceTo(last)); last = P.clone(); lastId = id;
}
const pc = (x, w) => { const y = [...x].sort((a, b) => a - b); return y.length ? y[Math.min(y.length - 1, Math.floor(w * y.length))] : NaN; }, cm = (v) => (v * 100).toFixed(0), sh = (L, f) => ((100 * L.filter(f).length) / L.length).toFixed(0) + ' %';
for (const [n, L] of [['alle', F], ['steht', F.filter((f) => f.v < 1)], ['läuft', F.filter((f) => f.v >= 1)]]) if (L.length) console.log(venue, seed, T || 'wie ist', n, L.length, 'Bilder · Ball vor der Hüfte 5/25/50/75 %', [0.05, 0.25, 0.5, 0.75].map((w) => cm(pc(L.map((f) => f.z), w))).join('/'), 'cm · Bein im Ball > 8 cm', sh(L, (f) => f.deep > 0.08), '> 14 cm', sh(L, (f) => f.deep > 0.14), '· tiefste 95 %', cm(pc(L.map((f) => f.deep), 0.95)));
console.log('  Versatz zum echten Ball 50/95/max', [0.5, 0.95, 1].map((w) => cm(pc(off, w))).join('/'), 'cm · Weg je Bild 95/99/max', [0.95, 0.99, 1].map((w) => cm(pc(jump, w))).join('/'), 'cm');
