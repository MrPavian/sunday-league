// Kopfball aufs Tor (FIS 2.0, ROADMAP Stürmer „Strafraum bei Flanken“, docs/FIS-2.0-32-KOPFBALL.md; Werte und Messung:
// docs/TAKTIK-KERN-10-KOPFBALL.md). Schalter HEAD_SHOT, aus = wie vorher (bitgleich). Nur Großfeld.
// Diagnose (Großfeld, hdrdiag 200 Spiele): Angreifer-Kopfbälle ≤ 16 m 1,7 je Spiel, davon gehen 49 % Richtung Tor; Ausgang: Torwart hält
// 38 %, Gegner 31 %, daneben 17 %, Tor 7,5 %. Kopfballtore 0,06 je Spiel (2,4 % der Tore). Vergleich Opta: 4,0 Kopfball-Schüsse je
// Spiel, 1,6 aufs Tor, Verwertung etwa 12 % der Kopfball-Schüsse. Die Läufe sind nicht der Engpass (docs/BALANCING-QA-25-I7-KOPFBALL.md).
// Teilschalter (je einzeln messen, alles Spielwerte):
//   place – Ziel quer bis place · halbe Torbreite (vorher fest höchstens 2,0 m neben der Tormitte, actions.js HEAD_PLACE).
//   keep  – Anteil des Flankentempos, der beim Kopfball bleibt (vorher HEAD_KEEP 0,75).
//   beat  – Zuschlag auf die Chance, dass der Torwart geschlagen ist (actions.js keeperSaves): Ein Kopfball kommt ohne sichtbares
//           Ausholen. Kopfbälle auf den Kasten waren zu 22 % drin, echt zu 41 % (StatsBomb Open Data, 80 Spitzenspiele).
export const HEAD_SHOT = { on: true, place: 1.15, keep: 1, beat: 0.3 };
// Gilt die Schicht auf diesem Platz? Dann ihre Werte, sonst null.
export const headShot = (m) => (HEAD_SHOT.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld' ? HEAD_SHOT : null);
