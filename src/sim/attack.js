// Angriff gegen den geordneten Gegner (FIS 2.0, Nutzerentscheid 2026-12-06 „A“; docs/FIS-2.0-25-ANGRIFF.md). Schalter ATTACK_SET,
// aus = wie vorher (bitgleich).
// Diagnose (posdiag, 30 Spiele je Format): Tore aus Ballbesitzen ab 4 s bleiben mit BLOCK gleich, es fehlen die Tore direkt nach
// Ballgewinnen. Gegen die geordnete Abwehr kommt der Ball auf dem Großfeld nur in 5–6 % der Angriffe in den Strafraum, 40–45 % enden
// im Zweikampf, geschossen wird meist von außerhalb (Premier League 68 % der Schüsse aus dem Strafraum, Opta Analyst 2024/25).
// Teilschalter (je einzeln messen):
//   box – Ball im Angriffsdrittel (x > from · halbe Länge): Die Stürmer laufen in den Strafraum wie bei einer Flanke, auch wenn der Ball
//         in der Mitte ist (ai/support.js anchor), und ein freier Mitspieler (kein Gegner < free m) im Strafraum zählt beim Pass bonus
//         mehr (options.js).
//   ahead – Ball in der gegnerischen Hälfte: Stürmer ohne Ball stehen an der letzten Linie (OFFSIDE_MARGIN davor) statt auf Ballhöhe,
//         und Gegner in der Nähe schrecken beim Freilaufen nur nearK so stark ab (ai/support.js). Gemessen: Beim Eintritt ins
//         Angriffsdrittel stand der zweite Stürmer auf Ballhöhe, 5,5 m vor der Linie; 0,74 Mitspieler vor dem Ball gegen 3,6 Gegner.
// Alle Werte Spielwerte.
export const ATTACK_SET = { on: false, box: true, ahead: false, nearK: 0.5, from: 1 / 3, bonus: 0.5, free: 2.5 };

// Steht pos im Strafraum vor dem Tor, auf das Angriffsrichtung s zielt? Tiefe Elfmeterabstand + 5,5 m (Großfeld 16,5 m),
// Breite Tor + je diese Tiefe zur Seite (Großfeld 40,3 m).
export function inBox(m, pos, s) {
  const { pitch } = m;
  const depth = (pitch.penaltyDistance ?? 11) + 5.5;
  const d = pitch.halfLength - s * pos.x;
  return d >= 0 && d < depth && Math.abs(pos.z) < pitch.goalHalfWidth + depth;
}
