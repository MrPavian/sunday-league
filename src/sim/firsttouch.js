// Erste Ballberührung (Realism Spec 2.0 Kap. 6, Audit P0-1, docs/AUDIT-REALISM-2.0.md). Schalter FIRST_TOUCH, an seit
// 2026-12-22 (Nutzerentscheid; Messung docs/TAKTIK-KERN-08-VERTEILUNG.md 3c), aus = wie vorher
// (bitgleich: der Zufall wird nur gezogen, wo er auch vorher gezogen wurde).
// Diagnose (100 Spiele Großfeld, scratchpad ft/touchdiag.mjs): 19 % der Annahmen verunglücken, fast nur nach Balltempo (6–9 m/s 3 %,
// 9–13 m/s 31 %, darüber 51 %); Gegnerdruck wirkt verkehrt herum (frei 23 %, bedrängt < 2 m 13 % – harte lange Bälle kommen zu
// freien Spielern), die Körperorientierung nur indirekt. Die Spec verlangt: Annahmequalität aus Passtempo, Flugbahn,
// Körperorientierung, Technik, schwachem Fuß und Gegnerdruck; Fehler kontextabhängig und nachvollziehbar.
// Mit Schalter: Fehlerchance des harten Balls (alte Formel aus Technik und Tempo, actions.js) mal Faktoren
//   orient – Ball kommt von hinten statt von vorn: × (1 + orient · (1 − cos) / 2)  (cos = Ballrichtung zu Blickrichtung)
//   press  – nächster Gegner binnen pressR m: × (1 + press · (pressR − d) / pressR)
//   air    – Ball in der Luft (über airY m): × (1 + air)
//   weak   – Ball kommt auf der Seite des schwachen Fußes (habits.js footOf): × (1 + weak)
//   norm   – Gesamtfaktor, damit die Fehlerquote insgesamt gleich bleibt (Spielwert; keine belastbare Quelle für die Rate)
// und für langsame Bälle (≤ hard m/s, vorher nie verunglückt) eine kleine Chance slow · ((1 − cos) / 2 + Druck) – nur unter Druck
// oder mit dem Rücken zum Ball. Alle Werte Spielwerte.
import { clamp } from '../core/math.js';
import { footOf } from './habits.js';

export const FIRST_TOUCH = { on: true, hard: 9, orient: 0.8, press: 1, pressR: 3, air: 0.2, airY: 0.5, weak: 0.3, norm: 0.5, slow: 0.03 };

// Lage der Annahme: cos (1 = Ball von vorn), Druck 0…1, in der Luft, schwacher Fuß.
export function touchSituation(m, p) {
  const { ball } = m;
  const v = Math.hypot(ball.vel.x, ball.vel.z) || 1;
  const cos = clamp((-ball.vel.x * p.facing.x - ball.vel.z * p.facing.z) / v, -1, 1);
  let d = Infinity;
  for (const o of m.players) if (o.team !== p.team && o.role !== 'gk') d = Math.min(d, Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z));
  const press = clamp((FIRST_TOUCH.pressR - d) / FIRST_TOUCH.pressR, 0, 1);
  // Seite des Balls zum Körper: rechts = (−facing.z, facing.x) in der x-z-Ebene.
  const side = Math.sign((ball.pos.x - p.pos.x) * -p.facing.z + (ball.pos.z - p.pos.z) * p.facing.x);
  return { cos, press, air: ball.pos.y > FIRST_TOUCH.airY, weak: side !== 0 && side !== footOf(p) };
}

// Fehlerchance der Annahme mit Schalter. failHard: Fehlerchance des harten Balls nach alter Formel (1 − pControl).
export function touchFail(m, p, bs, failHard) {
  const F = FIRST_TOUCH, s = touchSituation(m, p);
  const back = (1 - s.cos) / 2;
  if (bs <= F.hard) return clamp(F.slow * (back + s.press), 0, 1);
  const k = (1 + F.orient * back) * (1 + F.press * s.press) * (s.air ? 1 + F.air : 1) * (s.weak ? 1 + F.weak : 1) * F.norm;
  return clamp(failHard * k, 0, 0.95);
}
