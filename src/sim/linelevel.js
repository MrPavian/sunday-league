// Kettenhöhe je Pressingbefehl (FIS 2.0 Folgeauftrag 5, Nutzerentscheid 2026-12-14 „Kettenhöhe, dann Falle“). Schalter LINE_LEVEL,
// aus = wie vorher (bitgleich).
// Diagnose (Großfeld, 60 Spiele, Ballbesitz des Gegners, hinterster Feldspieler): Kette ohne Befehl 28,5 m vor dem eigenen Tor,
// press:mittel 29,7 m, press:hoch 33,9 m – alle drei im Bereich eines tiefen Blocks; „mittel“ ist von ohne Befehl kaum zu unterscheiden.
// Richtwerte (Analyse-Blogs/Glossare, uneinheitlich gemessen): hohes Pressing etwa 45–55 m, Mittelfeldblock 35–45 m, tiefer Block
// 20–30 m vor dem eigenen Tor; Premier-League-Schnitt 44 m (the-footballanalyst.com, kiqiq.com, markrstats). Hergeleitet als Anteil
// der Feldlänge (105 m): high 0,45 (47 m), mid 0,36 (38 m), low 0,24 (25 m) – der hinterste Spieler steht etwas tiefer als der
// Schnitt der Kette, daher jeweils am unteren Rand.
// Mit Schalter, nur bei Befehl press hoch/mittel/tief und ohne Ball: Der ganze Block wird so verschoben, dass die Abwehr auf dieser
// Höhe steht – nie näher als gap m an den Ball heran (der Ball bestimmt weiter, wie weit die Kette zurückweicht). hoch/mittel
// schieben nur nach vorn, tief nur nach hinten. gap ist ein Spielwert (wie LINES.gapFree).
// Gemessen (Befehl gegen „ausgewogen“, 60 Spiele je Format): Großfeld Kette hoch 33,9 → 40,4 m, mittel 29,7 → 36,0 m, tief gleich;
// Abseits des Gegners hoch 2,7 → 4,6, mittel 2,8 → 3,7; Gegner-Passquote hoch −3,9; Gegentore gleich oder weniger (5er/7er −0,2…−0,4).
// An seit 2026-12-14 (Nutzerentscheid). Wirkt nur mit Befehl press – qa-fis unverändert.
import { orderOf } from './plan.js';
import { attackDir } from './players.js';

export const LINE_LEVEL = { on: true, high: 0.45, mid: 0.36, low: 0.24, gap: 7 };

// Verschiebung (in Anteilen der halben Länge, wie anchor u) für team; defU = heutige Höhe der Abwehr in u.
export function lineShift(m, team, defU) {
  if (!LINE_LEVEL.on) return 0;
  const o = orderOf(m, team, 'press');
  const frac = o === 'hoch' ? LINE_LEVEL.high : o === 'mittel' ? LINE_LEVEL.mid : o === 'tief' ? LINE_LEVEL.low : null;
  if (frac == null) return 0;
  const hl = m.pitch.halfLength;
  const ballU = (m.ball.pos.x * attackDir(m, team)) / hl;
  const target = Math.min(frac * 2 - 1, ballU - LINE_LEVEL.gap / hl);
  return o === 'tief' ? Math.min(0, target - defU) : Math.max(0, target - defU);
}
