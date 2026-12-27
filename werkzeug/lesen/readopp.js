// Gegner lesen (Audit P2-11): Schalter READ_OPP, aus = wie vorher (bitgleich). Nur Großfeld. Eine Mannschaft merkt sich während des Spiels,
// über wen und über welche Seite der Gegner in ihre Hälfte kommt, und stellt sich nach und nach darauf ein.
// man: Der wichtigste Mann bekommt einen Gegenspieler (Abstand gap[0] beim ersten Verdacht … gap[1] bei voller Sicherheit).
// side: Der Block schiebt bis shift · halbe Breite zur bevorzugten Seite. Sicherheit wächst mit der Zahl der Ballaktionen (from … full)
// und damit, wie weit der Anteil über einem gleichmäßigen Spiel liegt (share[0] … share[1]).
import { clamp, dist2d, norm } from '../core/math.js';
import { attackDir, clampToPitch } from './players.js';
export const READ_OPP = { on: false, minFormat: 11, zone: 0.1, from: 8, full: 24, man: true, share: [0.16, 0.36], min: 0.15, gap: [4, 1], lane: 0.3, reach: 16, sprint: 3, side: true, tilt: [0.15, 0.6], shift: 0.2 };

const ramp = (v, [a, b]) => clamp((v - a) / (b - a), 0, 1);
// Stand der Beobachtung: { n, by: { id: Anzahl }, z: Summe der Seiten, last }
export const readState = (m, team) => ((m.read ??= [0, 1].map(() => ({ n: 0, by: {}, z: 0, last: null })))[team]);

function note(m, team, s) {
  const r = readState(m, team), { ball, pitch } = m;
  if (ball.lastTouch === r.last) return r;
  r.last = ball.lastTouch;
  const o = m.players.find((q) => q.id === r.last);
  if (!o || o.team === team || o.role === 'gk' || ball.pos.x * s > pitch.halfLength * READ_OPP.zone) return r;
  r.n++;
  r.by[o.id] = (r.by[o.id] ?? 0) + 1;
  r.z += Math.abs(ball.pos.z) > pitch.halfWidth / 3 ? Math.sign(ball.pos.z) * s : 0; // aus Sicht der verteidigenden Mannschaft, gilt über die Halbzeit hinaus
  return r;
}

export function readOpp(m, team, ownGoal, free, seen) {
  if (!READ_OPP.on || (m.pitch.format ?? 5) < READ_OPP.minFormat) return;
  const s = attackDir(m, team), r = note(m, team, s), { ball, pitch } = m, R = READ_OPP;
  const sure = ramp(r.n, [R.from, R.full]);
  if (!sure || ball.pos.x * s > pitch.halfLength * R.zone) return;
  if (R.side) {
    const mean = r.z / r.n, dz = Math.sign(mean) * s * ramp(Math.abs(mean), R.tilt) * sure * R.shift * pitch.halfWidth;
    if (dz) for (const p of free) { const t = m.tactics[p.id]; if (t?.type === 'zone') t.z = clamp(t.z + dz, -pitch.halfWidth * 0.9, pitch.halfWidth * 0.9); }
  }
  if (!R.man) return;
  let id = null;
  for (const k in r.by) if (id == null || r.by[k] > r.by[id]) id = k;
  const o = m.players.find((q) => String(q.id) === id), k = id == null ? 0 : ramp(r.by[id] / r.n, R.share) * sure;
  if (!o || k < R.min || o.id === ball.lastTouch || o.state !== 'normal') return;
  const at = seen(m, o), g = norm(ownGoal.x - at.x, ownGoal.z - at.z), b = norm(ball.pos.x - at.x, ball.pos.z - at.z);
  const d = norm(g.x * (1 - R.lane) + b.x * R.lane, g.z * (1 - R.lane) + b.z * R.lane), gap = R.gap[0] + (R.gap[1] - R.gap[0]) * k;
  const spot = { x: at.x + d.x * gap, z: at.z + d.z * gap }, of = m.manOf?.[team] ?? {};
  let who = null, wd = R.reach;
  for (const p of free) {
    const t = m.tactics[p.id]?.type;
    if (p.role === 'fwd' || (t !== 'zone' && t !== 'mark') || (of[p.id] != null && of[p.id] !== o.id)) continue;
    const w = dist2d(p.pos, spot) - (r.who === p.id ? 3 : 0);
    if (w < wd || of[p.id] === o.id) (wd = of[p.id] === o.id ? -Infinity : w), (who = p);
  }
  r.who = who?.id ?? null;
  if (who) m.tactics[who.id] = { type: 'mark', ...clampToPitch(pitch, spot.x, spot.z), trap: dist2d(who.pos, spot) > R.sprint };
}
