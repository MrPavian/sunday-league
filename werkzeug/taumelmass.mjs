// Rutschen die Füße beim Taumeln nach einem Rempler? Weg des tieferen Fußes am Boden (m) in den 0,95 s danach, dazu dieselben Spieler 1 s vorher. node taumelmass.mjs <Repo> <venue> <Seeds,…> <Sekunden>
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; const [R, venue, seeds = '1', secs = '60'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true }); globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} }; globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const { MOTION } = await imp('render/player/motion.js'); for (const k of (process.argv[6] ?? '').split(',')) if (k) MOTION[k] = true;
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { MatchView } = await imp('render/MatchView.js'), { duelPairs, bumpPlan } = await imp('render/reactions.js');
const pc = (x, w) => { const y = [...x].sort((p, q) => p - q); return y.length ? y[Math.min(y.length - 1, Math.floor(y.length * w))] : NaN; }, V = new THREE.Vector3(), all = [];
for (const s of seeds.split(',')) {
  const m = createMatch({ seed: +s, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }), view = new MatchView(new THREE.Scene(), m), H = new Map(), open = []; view.handleEvents(m); m.events.length = 0;
  for (let i = 0; i < +secs * 60 && m.phase !== 'end'; i++) {
    stepMatch(m, undefined, 1 / 60); const E = m.events.filter((e) => e.type === 'bump' && e.force >= 0.8); view.handleEvents(m); m.events.length = 0; view.sync(m, 1 / 60);
    for (const p of m.players) { const md = view.models.get(p.id); if (!md) continue; md.group.updateMatrixWorld(true); const f = ['footL', 'footR'].map((k) => md.bones[k].localToWorld(V.set(0, -0.075, 0.05)).clone()), h = H.get(p.id) ?? H.set(p.id, { f: null, r: [] }).get(p.id); const low = f[0].y < f[1].y ? 0 : 1; const d = h.f && f[low].y < 0.05 ? Math.hypot(f[low].x - h.f[low].x, f[low].z - h.f[low].z) : 0; h.f = f; h.r.push(d); if (h.r.length > 57) h.r.shift(); }
    for (const c of open) if (i - c.i === 57 && c.ok) { c.slip = H.get(c.id).r.reduce((a, x) => a + x, 0); all.push(c); }
    for (const e of E) { const p = m.players.find((q) => q.id === e.playerId); if (p && view.fouls.some((f) => f.vId === p.id && f.plan?.kind === 'bump')) open.push({ i, id: p.id, ok: 1, act: bumpPlan(e, view.models.get(p.id).group.rotation.y)?.vicAct, force: e.force, v: Math.hypot(p.vel.x, p.vel.z), pre: H.get(p.id).r.reduce((a, x) => a + x, 0) }); }
  }
}
const G = {}; for (const c of all) (G[`${c.v < 1.5 ? 'steht' : 'läuft'} alle`] ??= []).push(c);
console.log(venue, process.argv[6] ?? 'aus', all.length, 'Rempler'); for (const [k, L] of Object.entries(G).sort()) console.log(' ', k.padEnd(18), String(L.length).padStart(3), '· Rutschweg danach 50/90 %', [0.5, 0.9].map((w) => (pc(L.map((c) => c.slip), w) * 100).toFixed(0)).join('/'), 'cm · 1 s vorher', [0.5, 0.9].map((w) => (pc(L.map((c) => c.pre), w) * 100).toFixed(0)).join('/'), 'cm · Stoß', pc(L.map((c) => c.force), 0.5).toFixed(1), 'm/s');
