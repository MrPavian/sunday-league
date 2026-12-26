// Was Spieler nicht tun sollen (Audit P1 Punkt 6, Realism Spec Kap. 5 „Negative Decision System“, docs/TAKTIK-KERN-21-OHNE-NOT.md).
// Schalter NEED, nur Großfeld, an seit 2026-12-26 (Nutzerentscheid), aus = wie vorher (bitgleich). Diagnose (24 Spiele gegen zwei echte Spiele, Metrica Sports): Echte
// Spieler laufen umso langsamer, je weiter der Ball weg ist (gegen den Ball 5–10 m: 2,8 m/s, über 40 m: 1,8 m/s); im Spiel laufen alle
// überall etwa 4 m/s, mehr als 25 m vom Ball weg sind sie 22–27 % der Zeit über 20 km/h (echt 1 %) und kehren 4-mal je Minute um.
//   pace – nicht rennen, wo Laufen reicht: Ab near m vom Ball zählt, bis wann der Platz gebraucht wird (bis zu T s ab far m);
//          Tempo = Weg / Zeit, mindestens vMin. Ausnahmen (Not): geschlagener Verteidiger, Läufe in Strafraum und Tiefe, Fallen.
//   turn – nicht hin und her: Wer weg vom Ball umkehren müsste (mehr als 100°, schneller als vTurn), läuft erst aus und t s höchstens
//          im Tempo v.
// near, far, T, vMin, vTurn, t, v sind Spielwerte. Ohne Wirkung und daher nicht eingebaut: Strafe für Freilaufplätze entgegen der
// Laufrichtung und für Plätze nah am eigenen Ballführenden.
import { clamp, dist2d } from '../core/math.js';
import { attackDir } from './players.js';
import { topSpeed } from './context.js';

export const NEED = { on: true, minFormat: 11, pace: { on: true, near: 10, far: 30, T: 4, vMin: 1.2 }, turn: { on: true, near: 10, vTurn: 2, t: 0.8, v: 2 } };
export const needOn = (m) => NEED.on && (m.pitch.format ?? 5) >= NEED.minFormat;

// Laufentscheidung out ({ move, sprint }) eines Spielers ohne Ball auf dem Weg zu Auftrag t (d m entfernt, Richtung n) beruhigen.
export function calm(m, p, t, d, n, out) {
  if ((t.type !== 'zone' && t.type !== 'support') || t.box || t.burst) return out;
  const db = dist2d(p.pos, m.ball.pos), s = attackDir(m, p.team);
  // Geschlagener Verteidiger: Der Ball ist näher am eigenen Tor als er.
  if (t.type === 'zone' && p.role === 'def' && (m.ball.pos.x - p.pos.x) * s < 0) return out;
  const vTrot = topSpeed(p) * (0.72 + 0.28 * p.stamina), mag = Math.hypot(out.move.x, out.move.z);
  let v = Infinity;
  if (NEED.pace.on) {
    const w = clamp((db - NEED.pace.near) / (NEED.pace.far - NEED.pace.near), 0, 1);
    if (w > 0) v = Math.max(NEED.pace.vMin, d / (NEED.pace.T * w));
  }
  if (NEED.turn.on && db > NEED.turn.near) {
    const sp = Math.hypot(p.vel.x, p.vel.z);
    if (sp > NEED.turn.vTurn && (p.vel.x * n.x + p.vel.z * n.z) / sp < -0.17) p.turnAt = m.time;
    if (m.time - (p.turnAt ?? -9) < NEED.turn.t) v = Math.min(v, NEED.turn.v);
  }
  if (v >= vTrot * 1.28) return out;
  const k = Math.min(mag, v / vTrot);
  return { move: { x: n.x * k, z: n.z * k }, sprint: out.sprint && v > vTrot };
}
