// Spiel über außen (Prototyp): Schalter WIDE_OUT, aus = wie vorher (bitgleich). Nur Großfeld.
// pass: Ballführer im mittleren Streifen sucht den freien Mann außen auch auf weite Entfernung (bisher nur bis 16 m).
// high: Außen im Mittelfeld bieten sich push m vor dem Ball an. av: Außenverteidiger rücken bis avGap m hinter den Ball nach.
import { attackDir, distToSegment } from './players.js';
import { dist2d } from '../core/math.js';
export const WIDE_OUT = { on: false, minFormat: 11, pass: true, k: 0.3, lane: 0.4, out: 0.55, reach: 34, back: 6, free: 5, line: 1.5, from: -0.6, to: 0.6, high: false, push: 12, av: false, avGap: 0 };
export const wideOn = (m) => WIDE_OUT.on && (m.pitch.format ?? 5) >= WIDE_OUT.minFormat;
export function wideMan(m, p) {
  const W = WIDE_OUT, { halfWidth: hw, halfLength: hl } = m.pitch, s = attackDir(m, p.team), x = p.pos.x * s;
  if (Math.abs(p.pos.z) > hw * W.lane || x < hl * W.from || x > hl * W.to) return null;
  let best = null, bs = -Infinity;
  for (const t of m.players) {
    if (t.team !== p.team || t === p || t.role === 'gk' || t.state !== 'normal' || Math.abs(t.pos.z) < hw * W.out) continue;
    const ahead = (t.pos.x - p.pos.x) * s, d = dist2d(t.pos, p.pos);
    if (ahead < -W.back || d > W.reach) continue;
    let near = Infinity, shut = false;
    for (const o of m.players) if (o.team !== p.team && o.role !== 'gk' && o.state === 'normal') { near = Math.min(near, dist2d(o.pos, t.pos)); if (dist2d(o.pos, p.pos) > 1.5 && distToSegment(o.pos, p.pos, t.pos) < W.line) shut = true; }
    if (near < W.free || shut) continue;
    const sc = ahead + Math.min(near, 12);
    if (sc > bs) { bs = sc; best = t; }
  }
  return best;
}
