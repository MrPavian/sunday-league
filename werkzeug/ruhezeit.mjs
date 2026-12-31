// Wie viel Zeit haben Spieler zwischen den Szenen? Dauer der Unterbrechungen und wie oft/lange jemand steht oder geht und weit weg vom Ball ist.
// node ruhezeit.mjs <Repo> <venue> <Sekunden> [seed]
import { pathToFileURL } from 'node:url'; const [R, venue, S = '240', seed = '1'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js');
const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: 9 }), D = 1 / 60, dead = {}, share = {}, runs = [], cur = new Map();
let ph = null, t0 = 0, kind = '';
const N = +S * 60;
for (let i = 0; i < N; i++) {
  stepMatch(m, undefined, D);
  const k = m.phase === 'setpiece' ? `setpiece:${m.setPiece?.type}` : m.phase;
  if (k !== kind) { if (kind) (dead[kind] ??= []).push((i - t0) * D); (kind = k), (t0 = i); }
  share[k.split(':')[0]] = (share[k.split(':')[0]] ?? 0) + 1;
  for (const p of m.players) {
    const v = Math.hypot(p.vel.x, p.vel.z), d = Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z);
    const free = p.state === 'normal' && v < 1.6 && d > 18 && m.setPiece?.takerId !== p.id;
    if (free) cur.set(p.id, (cur.get(p.id) ?? 0) + 1);
    else if (cur.has(p.id)) runs.push(cur.get(p.id) * D), cur.delete(p.id);
  }
  m.events.length = 0;
}
const q = (a, x) => (a.sort((p, r) => p - r), a.length ? a[Math.min(a.length - 1, Math.floor(a.length * x))].toFixed(1) : '-');
console.log(`${venue} Start ${seed}, ${S} s: ` + Object.entries(share).map(([k, n]) => `${k} ${((100 * n) / N).toFixed(0)} %`).join(', '));
for (const [k, a] of Object.entries(dead)) if (k !== 'play') console.log(`  ${k}: ${a.length}×, Mitte ${q(a, 0.5)} s, längste ${q(a, 0.99)} s`);
const min = (N / 3600) * m.players.length;
console.log(`  steht/geht (<1,6 m/s) weiter als 18 m vom Ball: je Spieler und Minute ${[1, 2, 3, 4, 6].map((s) => `≥${s} s ${(runs.filter((r) => r >= s).length / min).toFixed(2)}×`).join(', ')}, längste ${q(runs, 1)} s`);
