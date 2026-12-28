// Torwart in Bereitschaft: Gleiten die Füße (langsamerer der beiden Schuhe, m/s), wie schnell schiebt er sich, wie oft kommt was vor? node torwartfuss.mjs <Repo> <venue> <Seeds,…> <Sekunden> [Schalter,…] [GUARD-Werte als JSON]
import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; const [R, venue, seeds = '1', secs = '60'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true }); globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} }; globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const THREE = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const { MOTION } = await imp('render/player/motion.js'); for (const k of (process.argv[6] ?? '').split(',')) if (k) MOTION[k] = true;
const ST = await imp('render/player/stride.js'); if (process.argv[7]) Object.assign(ST.GUARD, JSON.parse(process.argv[7])); const W = [];
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), { MatchView } = await imp('render/MatchView.js'), { duelPairs, bumpPlan } = await imp('render/reactions.js');
const pc = (x, w) => { const y = [...x].sort((p, q) => p - q); return y.length ? y[Math.min(y.length - 1, Math.floor(y.length * w))] : NaN; }, A = { ruhig: [], geht: [], laeuft: [] }, B = { ruhig: [], geht: [], laeuft: [] }, J = [], C = {}, D = 180 / Math.PI; let ready = 0, all = 0;
const cnt = (k) => (C[k] = (C[k] ?? 0) + 1);
for (const s of seeds.split(',')) {
  const m = createMatch({ seed: +s, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }), view = new MatchView(new THREE.Scene(), m), L = new Map(); view.handleEvents(m); m.events.length = 0;
  for (let i = 0; i < +secs * 60 && m.phase !== 'end'; i++) {
    stepMatch(m, undefined, 1 / 60); view.handleEvents(m);
    for (const e of m.events) { const p = m.players.find((q) => q.id === e.playerId); if (p?.role === 'gk') cnt(e.type + (e.punch ? ':faust' : '') + (e.kind ? ':' + e.kind : '')); }
    m.events.length = 0; view.sync(m, 1 / 60);
    for (const p of m.players) if (p.role === 'gk') {
      all++; const md = view.models.get(p.id), k = Math.max(md.readyK ?? 0, md.wideK ?? 0); md.group.updateMatrixWorld(true);
      const f = ['L', 'R'].map((x) => md.bones[`foot${x}`].getWorldPosition(new THREE.Vector3())), q = ['upperLegL', 'upperLegR', 'lowerLegL', 'lowerLegR'].map((x) => md.bones[x].quaternion.clone()), o = L.get(p.id); L.set(p.id, { i, f, q });
      if (o?.i !== i - 1 || k < 0.7 || p.state !== 'normal' || md.save?.up || m.ball.holder === p.id) continue;
      ready++; const v = f.map((x, j) => Math.hypot(x.x - o.f[j].x, x.z - o.f[j].z) * 60), sp = Math.hypot(p.vel.x, p.vel.z), g = sp < 0.3 ? 'ruhig' : sp < 2 ? 'geht' : 'laeuft'; A[g].push(Math.min(...v)); { const y = md.group.rotation.y, dx = f[0].x - f[1].x, dz = f[0].z - f[1].z; if (sp > 0.3) W.push(-(dx * Math.cos(y) - dz * Math.sin(y)) / (md.group.scale.x || 1)); } B[g].push(sp); J.push(Math.max(...q.map((x, j) => x.angleTo(o.q[j]) * D)));
    }
  }
}
console.log(venue, process.argv[6] ?? '-', 'bereit', ((ready / all) * 100).toFixed(0), '% der Zeit', ready, 'Bilder');
for (const g in A) console.log(' ', g, A[g].length, 'Bilder · Tempo 50 %', pc(B[g], 0.5).toFixed(2), '· gleitender Fuß 50/90 %', pc(A[g], 0.5).toFixed(2) + '/' + pc(A[g], 0.9).toFixed(2), 'm/s · gleitet > 0,25 m/s', ((A[g].filter((x) => x > 0.25).length / A[g].length) * 100).toFixed(0), '%');
console.log('  Beinsprung 50/95/99 %', [0.5, 0.95, 0.99].map((w) => pc(J, w).toFixed(0)).join('/'), '° · Ereignisse', JSON.stringify(C));
console.log('  Fußabstand quer beim Schieben 1/5/25/50/95 %', [0.01, 0.05, 0.25, 0.5, 0.95].map((w) => pc(W, w).toFixed(2)).join('/'), 'm · enger als 0,15 m', ((W.filter((x) => x < 0.15).length / W.length) * 100).toFixed(0), '% · gekreuzt', ((W.filter((x) => x < 0).length / W.length) * 100).toFixed(1), '%');
