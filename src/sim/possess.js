// Ballbesitzspiel (FIS 2.0, Nutzerentscheid 2026-12-06 „A“; docs/FIS-2.0-28-BALLBESITZ.md). Schalter POSSESS, aus = wie vorher
// (bitgleich). Seit 2026-12-07 an mit exec, ohne keep (Nutzerentscheid Teil C).
// Diagnose (possdiag, 30 Spiele je Format): 0,66–0,99 Pässe je Ballbesitz aus dem Spiel (Opta: 2,84–5,1 Pässe je Spielzug, je nach
// Mannschaft), 46–58 % der Ballbesitze ohne einen Pass; die meisten davon dauern über 0,5 s und enden mit Ballverlust – der Ballführende
// dribbelt, ohne abzuspielen. Ohne Druck spielt er bisher nur ab, wenn vorn einer frei ist (ai/decide.js aiDecide, open).
// Teilschalter (je einzeln messen):
//   keep – Ist vor dem Ballführenden kein Raum (Gegner < space m im Kegel Richtung Tor), spielt er mit Chance k einen sicheren Pass auf
//          einen freien Mitspieler (gap bis reach m, höchstens back m zurück, kein Gegner < free m, Passweg frei) – Raumgewinn zählt,
//          zurück ist erlaubt. Nicht in Schusslage.
//   exec – Geplanter Pass aus dem eigenen Dribbling darf die kurze Sperre nach der Dribbel-Berührung überspringen, wie der Schuss
//          (actions.js tryExecute). Gemessen: 36–42 % der geplanten KI-Pässe verfielen ungespielt (Auftrag läuft nach 0,3 s ab).
// Alle Werte Spielwerte.
import { dist2d } from '../core/math.js';
import { attackDir, distToSegment } from './players.js';

export const POSSESS = { on: true, keep: false, exec: true, k: 0.8, space: 6, cone: 0.7, gap: 4, reach: 20, back: 10, free: 2.5 };

// Ist vor p (Richtung gegnerisches Tor) Raum zum Dribbeln?
export function spaceAhead(m, p, space = POSSESS.space) {
  const s = attackDir(m, p.team);
  for (const o of m.players) {
    if (o.team === p.team || o.role === 'gk' || o.state !== 'normal') continue;
    const rx = o.pos.x - p.pos.x, rz = o.pos.z - p.pos.z, d = Math.hypot(rx, rz);
    if (d < space && d > 0 && (rx * s) / d > POSSESS.cone) return false;
  }
  return true;
}

// Sicherer Pass für p: freier Mitspieler mit dem größten Raumgewinn (oder null).
export function safeOption(m, p) {
  const s = attackDir(m, p.team);
  let best = null, bx = -Infinity;
  for (const t of m.players) {
    if (t.team !== p.team || t === p || t.role === 'gk' || t.state !== 'normal') continue;
    const d = dist2d(t.pos, p.pos), ahead = (t.pos.x - p.pos.x) * s;
    if (d < POSSESS.gap || d > POSSESS.reach || ahead < -POSSESS.back) continue;
    if (m.players.some((o) => o.team !== p.team && o.state === 'normal' && (dist2d(o.pos, t.pos) < POSSESS.free || distToSegment(o.pos, p.pos, t.pos) < 1.3))) continue;
    if (ahead > bx) { bx = ahead; best = t; }
  }
  return best;
}
