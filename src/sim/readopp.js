// Gegner lesen (Audit P2-11, docs/TAKTIK-KERN-24-LESEN.md). Schalter READ_OPP, aus = wie vorher (bitgleich). Nur Großfeld.
// Bleibt aus (Nutzerentscheid 2026-12-27): Zusammen mit dem Aufbau über außen kostet es 0,12 Tore je Spiel und die sehr torreichen Spiele.
// Eine Mannschaft merkt sich während des Spiels, über wen der Gegner in ihre Hälfte kommt, und stellt diesen Mann nach und nach zu.
// Diagnose: Wer vorn in der ersten Hälfte die meisten Bälle hatte, bekommt danach echt 12 % (SkillCorner, 20 Spiele), im Spiel 21–23 %.
// Die Sicherheit wächst mit der Zahl der gesehenen Ballaktionen (from … full, etwa 36 je Halbzeit) und damit, wie weit der Anteil des
// Mannes über einem gleichmäßigen Spiel liegt (share). Ab min bekommt er einen Gegenspieler: Abstand gap[0] beim ersten Verdacht bis
// gap[1] bei voller Sicherheit, torseitig, zu lane Anteilen im Passweg. Alle Werte sind Spielwerte.
import { clamp, dist2d, norm } from '../core/math.js';
import { attackDir, clampToPitch } from './players.js';

export const READ_OPP = { on: false, minFormat: 11, zone: 0.1, from: 8, full: 36, share: [0.16, 0.36], min: 0.15, gap: [4, 1], lane: 0.3, reach: 16, keep: 3, sprint: 3 };
const ramp = (v, a, b) => clamp((v - a) / (b - a), 0, 1);

// Was die Mannschaft bisher gesehen hat: n Ballaktionen, by je Gegenspieler, last = zuletzt am Ball, who = eigener Sonderbewacher.
export const readState = (m, team) => (m.read ??= [0, 1].map(() => ({ n: 0, by: {}, last: null, who: null })))[team];

// Wichtigster Mann des Gegners und wie sicher die Mannschaft sich ist (0 … 1).
export function keyMan(m, team) {
  const r = readState(m, team);
  let id = null;
  for (const k in r.by) if (id == null || r.by[k] > r.by[id]) id = k;
  return id == null ? { id, sure: 0 } : { id, sure: ramp(r.by[id] / r.n, ...READ_OPP.share) * ramp(r.n, READ_OPP.from, READ_OPP.full) };
}

// free: Spieler ohne Sonderaufgabe; seen(m, o): wahrgenommene Stelle des Gegners (ai/team.js reactPos).
export function readOpp(m, team, ownGoal, free, seen) {
  if (!READ_OPP.on || (m.pitch.format ?? 5) < READ_OPP.minFormat) return;
  const R = READ_OPP, { ball, pitch } = m, r = readState(m, team);
  if (ball.pos.x * attackDir(m, team) > pitch.halfLength * R.zone) return;
  if (ball.lastTouch !== r.last) {
    r.last = ball.lastTouch;
    const q = m.players.find((o) => o.id === r.last);
    if (q && q.team !== team && q.role !== 'gk') r.n++, (r.by[q.id] = (r.by[q.id] ?? 0) + 1);
  }
  const { id, sure } = keyMan(m, team), o = sure < R.min ? null : m.players.find((q) => String(q.id) === id);
  if (!o || o.id === ball.lastTouch || o.state !== 'normal') return;
  const at = seen(m, o), g = norm(ownGoal.x - at.x, ownGoal.z - at.z), b = norm(ball.pos.x - at.x, ball.pos.z - at.z);
  const d = norm(g.x * (1 - R.lane) + b.x * R.lane, g.z * (1 - R.lane) + b.z * R.lane), gap = R.gap[0] + (R.gap[1] - R.gap[0]) * sure;
  const spot = { x: at.x + d.x * gap, z: at.z + d.z * gap }, marks = m.manOf?.[team] ?? {}; // wer schon einen anderen Mann hat (manmark.js), bleibt bei ihm
  let who = null, best = R.reach;
  for (const p of free) {
    const t = m.tactics[p.id]?.type;
    if (p.role === 'fwd' || (t !== 'zone' && t !== 'mark') || (marks[p.id] != null && marks[p.id] !== o.id)) continue;
    const w = marks[p.id] === o.id ? -Infinity : dist2d(p.pos, spot) - (r.who === p.id ? R.keep : 0);
    if (w < best) (best = w), (who = p);
  }
  r.who = who?.id ?? null;
  if (who) m.tactics[who.id] = { type: 'mark', ...clampToPitch(pitch, spot.x, spot.z), trap: dist2d(who.pos, spot) > R.sprint };
}
