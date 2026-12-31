// Kopfbälle aus echten Spielen: Lage des Balls bei der Berührung, Vorlauf der Anzeige, Abstand Stirn–Ball, Rutschen der Füße davor/danach.
// node kopfballmessen.mjs <Repo> <venue> <seeds a-b> [Teile]
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; const [R, venue = 'grossfeld', seeds = '1-1', T = ''] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : el()), apply: () => el(), set: () => true }); globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} }; globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), PM = await imp('render/PlayerModel.js'), { MOTION } = await imp('render/player/motion.js'), { MatchView } = await imp('render/MatchView.js'); for (const k of T.split(',')) if (k) MOTION[k] = true;
const dt = 1 / 60, Y = [], H = [], P = [], G = [], SP = [], FW = [], TB = [], L = [], [a, b] = seeds.split('-').map(Number); let none = 0;
for (let seed = a; seed <= b; seed++) {
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false }), V = new Map(), neu = (p) => (V.set(p.id, { model: PM.createPlayerModel(p.look, { shirt: 1, shorts: 1, socks: 1, pattern: 'uni' }), prep: { headPrep: 0 }, peak: 0, last: 0, jump: 1, since: 99, pre: 0 }), V.get(p.id)); let n = 0;
  while (m.phase !== 'finished' && m.phase !== 'end' && n++ < 60 * 700) {
    const by = { ...m.ball.pos }; stepMatch(m, undefined, dt);
    for (const p of m.players) { const v = V.get(p.id) ?? neu(p); if (p.role === 'gk') continue; MatchView.prototype.headerPrep.call({}, p, v.prep, m.ball, dt);
      const hit = p.headAnim > 0 && !(v.last > 0); if (hit) v.jump = Math.min(1, v.peak * 1.4); v.last = p.headAnim; v.peak = Math.max(v.prep.headPrep, v.peak - dt * 3);
      v.pre = v.prep.headPrep > 0 ? v.pre + dt : hit ? v.pre : 0;
      const near = v.prep.headPrep > 0 || p.headAnim > 0 || v.since++ < 20 || Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z) < 12 && m.ball.pos.y > 1; if (!near) continue; if (p.headAnim > 0) v.since = 0;
      const g = v.model.group; g.position.set(p.pos.x, 0, p.pos.z); g.rotation.y = Math.atan2(p.facing.x, p.facing.z); const sp = Math.hypot(p.vel.x, p.vel.z);
      PM.animatePlayer(v.model, { dt, speed: sp, kickAnim: p.kickAnim, headAnim: p.headAnim, headPrep: v.prep.headPrep, headJump: v.jump, holding: null, state: p.state });
      if (!hit) continue; g.updateMatrixWorld(true); const f = v.model.bones.head.localToWorld(new THREE.Vector3(0, 0.17, 0.12)), dx = by.x - p.pos.x, dz = by.z - p.pos.z;
      if (v.prep.headPrep <= 0.01 && v.peak < 0.05) none++; Y.push(by.y); H.push(Math.hypot(dx, dz)); FW.push(dx * p.facing.x + dz * p.facing.z); P.push(v.peak); SP.push(sp); G.push(f.distanceTo(new THREE.Vector3(by.x, by.y, by.z)) - 0.11); L.push(f.y); TB.push(by.y - f.y); } } }
const q = (a) => { a = [...a].sort((u, v) => u - v); return [0.1, 0.5, 0.9].map((x) => a[Math.floor(a.length * x)]?.toFixed(2)).join(' / '); };
console.log(`${venue} ${Y.length} Kopfbälle (10/50/90 %): Ballhöhe ${q(Y)} m · waagerecht ${q(H)} m, davon vorn ${q(FW)} · Tempo ${q(SP)} m/s · Vorlauf ${q(P)}, ganz ohne ${none} · Stirn ${q(L)} m hoch, Ball darüber ${q(TB)} · Lücke Stirn–Ball ${q(G)} m`);
