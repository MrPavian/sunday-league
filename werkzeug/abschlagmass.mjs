// Abschlag und Abwurf des Torwarts: Wie weit springt der gezeigte Ball je Bild, wie nah ist der Fuß (die Hand) am Ball bei der Freigabe? node abschlagmass.mjs <Repo> <venue> <Seeds,…> <Sekunden> [Schalter,…] [nur Art]
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; const [R, venue, seeds = '1', secs = '60', sw = ''] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true }); globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} }; globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const { MOTION } = await imp('render/player/motion.js'); for (const k of sw.split(',')) if (k) MOTION[k] = true;
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { MatchView } = await imp('render/MatchView.js');
const pc = (x, w) => { const y = x.filter((q) => !isNaN(q)).sort((p, q) => p - q); return y.length ? y[Math.min(y.length - 1, Math.floor(y.length * w))] : NaN; }, A = {}, D = 180 / Math.PI;
for (const s of seeds.split(',')) {
  const m = createMatch({ seed: +s, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }), view = new MatchView(new THREE.Scene(), m), H = []; view.handleEvents(m); m.events.length = 0; let seen = null;
  for (let i = 0; i < +secs * 60 && m.phase !== 'end'; i++) {
    stepMatch(m, undefined, 1 / 60); view.handleEvents(m); m.events.length = 0; view.sync(m, 1 / 60);
    const row = { b: view.ball.getWorldPosition(new THREE.Vector3()), v: Math.hypot(m.ball.vel.x, m.ball.vel.y, m.ball.vel.z), g: new Map() };
    for (const p of m.players) if (p.role === 'gk') { const md = view.models.get(p.id); md.group.updateMatrixWorld(true); const f = ['L', 'R'].map((x) => md.bones[`foot${x}`].localToWorld(new THREE.Vector3(0, -0.04, 0.09))), h = ['L', 'R'].map((x) => md.bones[`lowerArm${x}`].localToWorld(new THREE.Vector3(0, -0.27, 0))); row.g.set(p.id, { f: Math.min(...f.map((q) => q.distanceTo(row.b))), h: Math.min(...h.map((q) => q.distanceTo(row.b))), q: Object.values(md.bones).map((q) => q.quaternion.clone()), kind: md.release?.kind }); }
    H.push(row); const r = m.keeperRelease;
    if (r && r.time !== seen) (seen = r.time), (row.rel = { ...r });
    const back = H[H.length - 31]; if (back?.rel) { // 30 Bilder nach und 40 vor der Freigabe ansehen
      const at = H.length - 31, id = back.rel.id, W = H.slice(Math.max(0, at - 40), at + 31), k = back.rel.lofted ? `Abschlag ${H[at - 1].g.get(id)?.kind ?? 'alt'}` : `Wurf ${H[at - 1].g.get(id)?.kind ?? 'alt'}`, o = (A[k] ??= { n: 0, near: [], jump: [], late: [], bone: [] });
      let jump = 0, bone = 0; for (let j = 1; j < W.length; j++) { jump = Math.max(jump, W[j].b.distanceTo(W[j - 1].b) * 60 / Math.max(W[j].v, 6)); const a = W[j].g.get(id).q, c = W[j - 1].g.get(id).q; bone = Math.max(bone, ...a.map((q, z) => q.angleTo(c[z]) * D)); }
      const L = H.slice(at - 2, at + 14).map((q) => q.g.get(id)[back.rel.lofted ? 'f' : 'h']), nj = L.indexOf(Math.min(...L)); o.n++; o.near.push(L[nj] - 0.2); o.late.push((nj - 2) / 60 * 1000); o.jump.push(jump); o.bone.push(bone);
    } if (H.length > 200) H.splice(0, 100);
  }
}
for (const [k, o] of Object.entries(A)) console.log(`${venue} ${k}: ${o.n} mal · Abstand zur Balloberfläche 50/90 % ${(pc(o.near, 0.5) * 100).toFixed(0)}/${(pc(o.near, 0.9) * 100).toFixed(0)} cm · am nächsten ${pc(o.late, 0.5).toFixed(0)} ms nach der Freigabe · Ball höchstens ${pc(o.jump, 0.5).toFixed(1)}/${pc(o.jump, 0.9).toFixed(1)} × so schnell wie echt · größter Gelenksprung ${pc(o.bone, 0.5).toFixed(0)}/${pc(o.bone, 0.9).toFixed(0)}°`);
