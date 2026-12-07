// Pass in die Tiefe bis in den Strafraum (FIS 2.0, ROADMAP „Großfeld-Tore anders anheben“, docs/FIS-2.0-30-TIEFE.md).
// Schalter DEEP_PASS, aus = wie vorher (bitgleich). Seit 2026-12-07 an (Nutzerentscheid).
// Diagnose (Großfeld, 40 Spiele): Steilpässe kommen im Mittel aus 51 m vor dem Tor, die letzte Linie steht dabei 30 m davor; der Zielpunkt
// liegt fest 3 m hinter der Linie (ai/decide.js throughTarget). Angenommen wird der Ball 35 m vor dem Tor, nur 3 % im Strafraum; danach
// folgt meist ein Fernschuss. Nur 25 % aller Schüsse fallen im Strafraum (Premier League etwa 67 %, Opta).
// Mit Schalter: Der Passgeber prüft auch tiefere Punkte hinter der Linie (depths m statt 3 m) und nimmt den tiefsten, bei dem der Läufer
// das Laufduell noch mit Vorsprung need s gewinnt (gleiche Rechnung wie bisher). Alle Werte Spielwerte.
export const DEEP_PASS = { on: true, depths: [6, 10, 14], need: 0 };
// Nur auf dem Großfeld: Dort hob es die Tore (qa-fis „ausgewogen“ 0,80 → 1,50); auf den kleineren Plätzen kein Gewinn, auf dem 7er weniger
// Ecken (2,98 → 2,67 in 48 Spielen). Nutzerentscheid 2026-12-07.
export const deepOn = (m) => DEEP_PASS.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld';
