// Kopfball aufs Tor (FIS 2.0, ROADMAP Stürmer „Strafraum bei Flanken“, docs/FIS-2.0-32-KOPFBALL.md). Schalter HEAD_SHOT, aus = wie
// vorher (bitgleich).
// Diagnose (Großfeld, hdrdiag 200 Spiele): Angreifer-Kopfbälle ≤ 16 m 1,7 je Spiel, davon gehen 49 % Richtung Tor; Ausgang: Torwart hält
// 38 %, Gegner 31 %, daneben 17 %, Tor 7,5 %. Kopfballtore 0,06 je Spiel (2,4 % der Tore). Vergleich Opta: 4,0 Kopfball-Schüsse je
// Spiel, 1,6 aufs Tor, Verwertung etwa 12 % der Kopfball-Schüsse. Die Läufe sind nicht der Engpass (docs/BALANCING-QA-25-I7-KOPFBALL.md).
// Teilschalter (je einzeln messen, alles Spielwerte):
//   place – Ziel quer bis place · halbe Torbreite (vorher fest höchstens 2,0 m neben der Tormitte, actions.js HEAD_PLACE).
//   keep  – Anteil des Flankentempos, der beim Kopfball bleibt (vorher HEAD_KEEP 0,75).
export const HEAD_SHOT = { on: false, place: 0, keep: 0 };
