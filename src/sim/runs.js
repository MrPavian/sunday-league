// Läufe und Abseitslinie (FIS 2.0 Schritt 8b, docs/FIS-2.0-10-LAEUFE.md). Schalter RUNS (an; aus = wie vor Schritt 8b).
// Diagnose (Großfeld, 240 Spiele): 78 % der Abseitsstellungen sind Pässe direkt auf den Abseitsstehenden (die Abseitserkennung
// OFFSIDE_SENSE gab es nur beim Steilpass), 36 % standen schon ≥ 2 s hinter der Linie (Freilaufen wählte Punkte bis 5 m vor dem
// Ankerpunkt, über die Linie hinaus). Teilschalter:
//   hold  – Freilaufen (ai/support.js supportSpot): Kandidatenpunkte nicht hinter die Abseitslinie; wer drüber steht, sucht sofort neu.
//   back  – Wer im Ballbesitz im Abseits steht, läuft zügig (Sprint) zurück, statt zu traben.
//   sense – Passwahl (options.js): Der Passgeber erkennt eine klare Abseitsstellung mit Chance see und spielt dort nicht hin
//           (wie OFFSIDE_SENSE beim Steilpass, gleicher Spielwert).
import { LEVEL_TOL } from './offside.js';
import { attackDir } from './players.js';

// Eingeschaltet (Nutzerentscheid 2026-12-04: alle drei; Abseitszahl unter dem Zielband steht auf der ROADMAP).
export const RUNS = { on: true, hold: true, back: true, sense: true, see: 0.85 };

// Abseitslinie für team (in Angriffsrichtung, x · s): vorletzter Gegner, Ball, Mittellinie – wie offside.js. list – wahrgenommene
// Spieler oder alle.
export function offsideLineX(m, team, list = m.players) {
  const s = attackDir(m, team);
  let a = -Infinity, b = -Infinity; // größter, zweitgrößter
  for (const o of list) {
    if (o.team === team) continue;
    const x = o.pos.x * s;
    if (x > a) (b = a), (a = x);
    else if (x > b) b = x;
  }
  return Math.max(b === -Infinity ? m.pitch.halfLength : b, m.ball.pos.x * s, 0);
}

// Steht q jetzt im Abseits (aus Sicht seines Teams)?
export function offsideNow(m, q, list = m.players) {
  return !!m.pitch.offside && q.pos.x * attackDir(m, q.team) > offsideLineX(m, q.team, list) + LEVEL_TOL;
}
