// Gleiten und Springen bei Standards: node gleiten.mjs <Repo> <venue> <Seeds> <Sek> [Art throwin|freekick|…] [Level] [Liste]
// Gleiten: In 0,25 s legt die Figur > 0,25 m zurück und beide Füße rücken dabei um mehr als 70 % davon mit (kein Schritt). Sprung: > 0,4 m in einem Bild.
import { createRequire } from 'node:module';
const [R, venue, seeds, secs, kind = 'throwin', level = 8, list] = process.argv.slice(2), imp = (f) => import(`${R}/src/${f}`);
const THREE = await import(createRequire(`${R}/package.json`).resolve('three').replace('three.cjs', 'three.module.js'));
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true });
globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} }; globalThis.window ??= { addEventListener() {} }; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { MatchView } = await imp('render/MatchView.js'), { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js');
if (process.env.LINEUP) (await imp('sim/lineup.js')).LINEUP.on = process.env.LINEUP === '1';
const DT = 1 / 60, W = 15, V = new THREE.Vector3(), S = {}, add = (who, k, n = 1) => ((S[who] ??= { fig: 0, move: 0, slide: 0, jump: 0, jumpM: [] }), k === 'jumpM' ? S[who].jumpM.push(n) : (S[who][k] += n));
let sets = 0; const rows = [];
for (const seed of seeds.split(',')) {
  const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: +level }), view = new MatchView(new THREE.Scene(), m), H = new Map(); let win = null;
  for (let i = 0; i < secs * 60; i++) {
    stepMatch(m, undefined, DT); view.handleEvents(m);
    const ev = m.events.find((e) => e.type === 'setpiece'); m.events.length = 0; view.sync(m, DT);
    if (ev) win = ev.kind === kind ? (sets++, { t0: i, end: null, taker: ev.playerId, team: ev.team, pre: true, b: { ...m.ball.pos } }) : null;
    if (win && win.end == null && (m.setPiece?.taken || i - win.t0 > 600)) win.end = i + 60;
    for (const p of m.players) {
      const md = view.models.get(p.id), g = md.group, foot = ['L', 'R'].map((s) => { (md.bones[`foot${s}`] ?? md.bones[`lowerLeg${s}`]).getWorldPosition(V); return [V.x, V.y, V.z]; });
      const h = H.get(p.id) ?? []; H.set(p.id, h);
      const last = h[h.length - 1], step = last ? Math.hypot(g.position.x - last.x, g.position.z - last.z) : 0;
      const plant = last && foot.some((f, k) => f[1] < 0.16 && Math.hypot(f[0] - last.foot[k][0], f[2] - last.foot[k][2]) * 60 < 0.6);
      h.push({ x: g.position.x, z: g.position.z, foot, plant, jump: step > 0.4 }); if (h.length > W + 1) h.shift();
      if (!win) { // Vergleichswert: ganz normales Laufen im Spiel
        if (m.phase === 'play' && m.time - (m.setPiece?.time ?? 0) > 3 && h.length > W && !h.some((q) => q.jump) && p.state === 'normal') { const d = Math.hypot(h[W].x - h[0].x, h[W].z - h[0].z), key = `Vergleich normales Spiel · ${d < 0.75 ? 'langsam' : 'schnell'}`; if (d > 0.25) { add(key, 'move'); const f0 = h[0].foot, f1 = h[W].foot; if (Math.min(...[0, 1].map((k) => Math.hypot(f1[k][0] - f0[k][0], f1[k][2] - f0[k][2]))) > 0.7 * d) add(key, 'slide'); } }
        continue;
      }
      const who = p.id === win.taker ? 'Ausführender' : p.role === 'gk' ? 'Torwart' : p.team === win.team ? 'Mitspieler' : 'Gegner', ph = m.phase === 'setpiece' ? 'Pause' : m.setPiece?.taken ? 'danach' : 'bis Ausführung', key = `${who} · ${ph}`;
      add(key, 'fig');
      if (step > 0.4) add(key, 'jump'), add(key, 'jumpM', step), rows.push(`${venue} s${seed} t=${(i / 60).toFixed(1)} ${key} ${p.id} Sprung ${step.toFixed(1)} m`);
      if (h.length > W && !h.some((q) => q.jump) && p.state === 'normal') { const d = Math.hypot(h[W].x - h[0].x, h[W].z - h[0].z); if (d > 0.25) { const kb = `${key} · ${d < 0.75 ? 'langsam' : 'schnell'}`; add(kb, 'move'); const f0 = h[0].foot, f1 = h[W].foot; if (Math.min(...[0, 1].map((k) => Math.hypot(f1[k][0] - f0[k][0], f1[k][2] - f0[k][2]))) > 0.7 * d) add(kb, 'slide'), rows.push(`${venue} s${seed} t=${(i / 60).toFixed(1)} ${key} ${p.id} gleitet ${(d * 4).toFixed(1)} m/s, Sim ${Math.hypot(p.vel.x, p.vel.z).toFixed(1)}`); } }
    }
    if (win?.end != null && i >= win.end) win = null;
    if (m.phase === 'ended') break;
  }
}
console.log(`${venue} ${kind}: ${sets} Fälle`);
for (const [k, s] of Object.entries(S).sort()) console.log(`  ${k.padEnd(44)} in Bewegung ${(s.move / 60).toFixed(1).padStart(6)} s · gleitet ${s.move ? ((100 * s.slide) / s.move).toFixed(0).padStart(3) : '  0'} % (${(s.slide / 60 / Math.max(1, sets)).toFixed(2)} s je Fall) · Sprünge ${(s.jump / Math.max(1, sets)).toFixed(2)} je Fall, Median ${s.jumpM.length ? s.jumpM.sort((a, b) => a - b)[s.jumpM.length >> 1].toFixed(1) : '-'} m`);
if (list) console.log(rows.slice(0, +list).join('\n'));
