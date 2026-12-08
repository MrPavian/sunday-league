// Spielaufbau absichern (FIS 2.0, ROADMAP Abwehr „Spieleröffnung“, docs/FIS-2.0-38-AUFBAU.md). Schalter BUILD_SAFE, aus = wie vorher
// (bitgleich).
// Diagnose (Großfeld, builddiag 60 Spiele): Ballverluste im eigenen Abwehrdrittel, solange höchstens die Hälfte der Feldspieler hinter
// dem Ball steht, 10,9 je Spiel, daraus 1,0 Tore ≤ 15 s. Darunter: kurzer flacher Pass eines Verteidigers (12,9 m) abgefangen 1,42 je Spiel
// (0,15 Tore), kurzer Abstoß (12,7 m) abgefangen 0,73 (0,12 Tore). Der Torwart spielt kurz, sobald um den Mitspieler 4 m frei sind.
// Teilschalter (je einzeln messen, Spielwerte):
//   gk   – Abstoß/Abwurf kurz nur, wenn um den Mitspieler gkNear m frei sind (vorher 4 m, ai/keeper.js openMate); sonst weit.
//   pass – Verteidiger im eigenen Drittel (KI): Steht am gewählten Mitspieler ein Gegner näher als near m, wird geklärt
//          (Befreiungsschlag wie actions.js CLEAR) statt kurz gespielt.
// Eingeschaltet 2026-12-08 (Nutzerentscheid): nur gk; pass ohne Wirkung, aus.
export const BUILD_SAFE = { on: true, gk: true, gkNear: 8, pass: false, near: 4 };
