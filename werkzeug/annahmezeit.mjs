// Ballannahmen im echten Spiel: Art, Lauftempo, Zeit bis zum nächsten Schuss/Pass. node annahmezeit.mjs <Repo> <venue> <seed>
import { pathToFileURL } from 'node:url'; const [R, venue = 'grossfeld', seed = '1'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js');
const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false, aiCoach: false }), T = { fuss: [], schenkel: [], brust: [] }; let prev = null, n = 0, seen = 0; const duel = [];
while (m.phase !== 'finished' && m.phase !== 'end' && n++ < 60 * 700) {
  const before = m.events.length; stepMatch(m, undefined, 1 / 60);
  for (const e of m.events) { if (e.__s) continue; Object.defineProperty(e, '__s', { value: 1 }); if (e.type !== 'touch') continue; const p = m.players.find((q) => q.id === e.playerId), y = m.ball.pos.y; if (p && p.role !== 'gk') { const v = Math.hypot(p.vel.x, p.vel.z); if (y > 0.55 && y < 1.6) T[y > 1.05 ? 'brust' : 'schenkel'].push(v); else if (y <= 0.55 && prev !== p.id && !(p.kickAnim > 0)) T.fuss.push(v); } prev = e.playerId; }
  if (m.phase === 'play' && n % 6 === 0) { const c = m.players.map((p) => [p, Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z)]).filter((x) => x[1] < 1.6); for (const [p] of c) if (p.role !== 'gk' && c.some(([q]) => q.team !== p.team && Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) < 1.3)) duel.push(Math.hypot(p.vel.x, p.vel.z)); }
}
const q = (a, x) => a.sort((u, v) => u - v)[Math.floor(a.length * x)]?.toFixed(1); for (const k in T) console.log(venue, k.padEnd(9), String(T[k].length).padStart(4), 'Tempo 10/50/90 %:', q(T[k], 0.1), q(T[k], 0.5), q(T[k], 0.9)); console.log(venue, 'Zweikampf (Bilder/6)', duel.length, 'Tempo', q(duel, 0.1), q(duel, 0.5), q(duel, 0.9));
