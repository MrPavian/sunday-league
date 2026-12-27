// Aufbau über außen (Audit P2-11, docs/TAKTIK-KERN-24-LESEN.md). Schalter WIDE_OUT, aus = wie vorher (bitgleich). An seit 2026-12-27
// (Nutzerentscheid). Nur Großfeld.
// Diagnose (SkillCorner Open Data, 20 Spiele, StatsBomb Premier League 2015/16, gegen das Spiel): Ins letzte Drittel geht es echt zu 20–23 %
// durch die Mitte, im Spiel zu 74 %. Der Ballführende suchte den freien Mann nur bis 16 m (ai/decide.js), echt steht er außen 29 m weg;
// die Außen im Mittelfeld standen beim eigenen Aufbau 7 m hinter dem Ball (echt 12 m davor).
// pass: Im Aufbau (from … to · halbe Länge) sucht der Ballführende mit Chance k den freien Mann außen bis reach m, höchstens back m zurück.
// high: Die Außen im Mittelfeld bieten sich push m vor dem Ball an. Alle Werte sind Spielwerte. Weiter vorn (to 0,6) oder mit
// aufrückenden Außenverteidigern kostete dasselbe 0,3 Tore je Spiel und die torreichen Spiele.
import { dist2d } from '../core/math.js';
import { attackDir, distToSegment } from './players.js';

export const WIDE_OUT = { on: true, minFormat: 11, pass: true, k: 0.6, from: -0.8, to: 0.1, out: 0.55, reach: 34, back: 2, free: 5, line: 1.5, high: true, push: 12 };
export const wideOn = (m) => WIDE_OUT.on && (m.pitch.format ?? 5) >= WIDE_OUT.minFormat;

// Freier Mitspieler außen mit offenem Passweg: am liebsten weit vorn und mit viel Platz. Sonst null.
export function wideMan(m, p) {
  const W = WIDE_OUT, { halfWidth, halfLength } = m.pitch, s = attackDir(m, p.team), x = p.pos.x * s;
  if (x < halfLength * W.from || x > halfLength * W.to) return null;
  const opps = m.players.filter((o) => o.team !== p.team && o.role !== 'gk' && o.state === 'normal');
  let best = null, bestScore = -Infinity;
  for (const t of m.players) {
    if (t.team !== p.team || t === p || t.role === 'gk' || t.state !== 'normal' || Math.abs(t.pos.z) < halfWidth * W.out) continue;
    const ahead = (t.pos.x - p.pos.x) * s;
    if (ahead < -W.back || dist2d(t.pos, p.pos) > W.reach) continue;
    const room = Math.min(...opps.map((o) => dist2d(o.pos, t.pos)));
    if (room < W.free || opps.some((o) => dist2d(o.pos, p.pos) > 1.5 && distToSegment(o.pos, p.pos, t.pos) < W.line)) continue;
    const score = ahead + Math.min(room, 12);
    if (score > bestScore) (bestScore = score), (best = t);
  }
  return best;
}
