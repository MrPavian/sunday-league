// Der 8er rückt nach (FIS 2.0, ROADMAP Mittelfeld „8 nachrücken“, docs/FIS-2.0-35-ACHTER.md). Schalter MID_RUN, aus = wie vorher
// (bitgleich). Nur auf dem Großfeld.
// Diagnose (Großfeld, 80 Spiele): Bei einer Flanke ist der 8er im Mittel 27–30 m vom Tor entfernt (im Strafraum 0,23 je Flanke). Sein
// Laufziel liegt im Ballbesitz 2 m vor dem Ball (ai/support.js anchor), er bekommt aber den Auftrag „anbieten“ (Trab) und hängt hinterher.
// Mit Schalter: Ist der Ball im letzten Drittel (ab from · halbe Länge), sprintet der dem Strafraum nächste 8er (nicht der Ballführende)
// in den Strafraum – depth m vor das Tor, z · halbe Torbreite zur ballfernen Seite – wie ein Lauf zur Flanke (Auftrag „Lauf“). Die
// Abseitsgrenze gilt weiter. Alle Werte Spielwerte.
export const MID_RUN = { on: false, from: 1 / 3, depth: 12, z: 0.5 };
export const midRunOn = (m) => MID_RUN.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld';
