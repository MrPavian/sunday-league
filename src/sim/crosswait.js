// Flanke erst, wenn Abnehmer im Strafraum sind (FIS 2.0, ROADMAP Mittelfeld „Abnehmer bei Flanken“, docs/FIS-2.0-34-FLANKE.md).
// Schalter CROSS_WAIT, aus = wie vorher (bitgleich). Nur auf dem Großfeld.
// Diagnose (Großfeld, 80 Spiele): Die Flanke kommt im Mittel 0,63 s, nachdem ein Mitspieler außen im letzten Drittel an den Ball kommt;
// nur 43 % der Flankenden sind dabei bedrängt (Gegner < 2,5 m). Im Strafraum sind bei der Flanke 1,2 Angreifer (MS 0,78, 8er 0,23,
// ballferner Außen 0,16); der 8er ist im Mittel 30 m, der Außen 34 m vom Tor entfernt – ihre Läufe kommen zu spät.
// Mit Schalter: Unbedrängt (kein Gegner < press m) und mit weniger als n Mitspielern im Strafraum flankt er noch nicht – höchstens max s
// lang je Anlauf; er spielt dann wie sonst weiter (Dribbling, Pass). Alle Werte Spielwerte.
export const CROSS_WAIT = { on: false, n: 2, max: 1.5, press: 2.5 };

export function holdCross(m, p, oppGoal) {
  if (!CROSS_WAIT.on || (m.pitch.base ?? m.pitch.id) !== 'grossfeld') return false;
  const { pitch } = m;
  if (m.players.some((o) => o.team !== p.team && o.role !== 'gk' && o.state === 'normal' && Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < CROSS_WAIT.press)) return false;
  const inBox = m.players.filter((t) => t.team === p.team && t !== p && t.role !== 'gk' && Math.abs(t.pos.x - oppGoal.x) < pitch.halfLength * 0.28 && Math.abs(t.pos.z) < pitch.goalHalfWidth * 2.5).length;
  if (inBox >= CROSS_WAIT.n) return false;
  if (p.crossWaitAt == null || m.time - p.crossWaitAt > CROSS_WAIT.max + 1) p.crossWaitAt = m.time;
  return m.time - p.crossWaitAt < CROSS_WAIT.max;
}
