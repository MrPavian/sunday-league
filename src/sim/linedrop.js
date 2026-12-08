// Kette fällt zügig zurück (FIS 2.0, ROADMAP Abwehr „Kette schließen“, docs/FIS-2.0-39-KETTE.md). Schalter LINE_DROP, aus = wie vorher
// (bitgleich). Nur mit Abseits (gemeinsame Linie, ai/team.js holdLine).
// Diagnose (Großfeld, kettediag 24 Spiele): Die Kettenspieler stehen im Mittel 6,6 m von ihrem Linienziel entfernt, in 70 % der Momente
// mehr als 1 m davor (die Kette fällt zu langsam); sie traben und sprinten erst ab 5 m Rückstand (ai/decide.js). Pässe hinter die Kette
// bringen 0,47 Tore je Spiel (linediag).
// Mit Schalter: Liegt das Linienziel (zone/mark) mehr als from m hinter dem Verteidiger, läuft er im Sprint zurück. Spielwert.
export const LINE_DROP = { on: false, from: 1.5 };
