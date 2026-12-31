// Flache Annahme: Abstand und Lage des Balls bei der Berührung, Tempo des Balls relativ zum Spieler, Vorhersage 0,15 s vorher. node annahmeweite.mjs <Repo> <venue> <seed>
import { pathToFileURL } from 'node:url'; const [R, venue = 'grossfeld', seed = '1'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js');
const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false, aiCoach: false }), D = [], F = [], S = [], V = [], hist = []; let prev = null, n = 0, hit = 0, all = 0; const seen = new WeakSet();
const loc = (p) => { const dx = m.ball.pos.x - p.pos.x, dz = m.ball.pos.z - p.pos.z; return [dx * p.facing.x + dz * p.facing.z, dx * p.facing.z - dz * p.facing.x]; };
while (m.phase !== 'finished' && m.phase !== 'end' && n++ < 60 * 700) {
  hist.push(new Map(m.players.map((p) => [p.id, [Math.hypot(m.ball.pos.x - p.pos.x, m.ball.pos.z - p.pos.z), ...loc(p), m.ball.vel.x - p.vel.x, m.ball.vel.z - p.vel.z]]))); if (hist.length > 12) hist.shift();
  stepMatch(m, undefined, 1 / 60);
  for (const e of m.events) { if (seen.has(e)) continue; seen.add(e); if (e.type !== 'touch') continue; const p = m.players.find((q) => q.id === e.playerId); if (p && p.role !== 'gk' && m.ball.pos.y <= 0.55 && prev !== p.id && !(p.kickAnim > 0)) { const h = hist.at(-1).get(p.id); D.push(h[0]); F.push(h[1]); S.push(Math.abs(h[2])); V.push(Math.hypot(h[3], h[4])); } prev = e.playerId; }
}
const q = (a) => { a.sort((u, v) => u - v); return [0.1, 0.5, 0.9].map((x) => a[Math.floor(a.length * x)]?.toFixed(2)).join(' / '); };
console.log(venue, D.length, 'Annahmen, 10/50/90 %: Abstand', q(D), 'm, vorn', q(F), ', seitlich', q(S), ', Balltempo relativ', q(V), 'm/s');
