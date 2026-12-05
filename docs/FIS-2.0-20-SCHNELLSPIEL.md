# FIS 2.0 – Ein- und zweikontaktiges Spiel (Phase 4)

Stand 2026-12-05. Nutzerauftrag „Dann nächster Schritt“ zum Vorschlag aus `docs/FIS-2.0-19-INTEGRATION.md`.

## A. Problem
57–66 % der gezielten Pässe fallen mit einem Gegner unter 2 m. Der Druck entsteht nach der Annahme. Ohne Druck spielt der Ballführende
nur ab, wenn ein Mitspieler vorn (≥ 3 m) oder außen frei ist; sonst dribbelt er 0,4–0,8 s bis zur nächsten Entscheidung, und der Jäger
ist heran.

## B. Lösung (`QUICK_PLAY` in `src/sim/ai/decide.js`, Standard **aus**, alle Werte Spielwerte)
Qualität: Passen (mit MIND-Schicht Übersicht), 0…1.
- `circ` (Ball laufen lassen): ohne Druck und ohne freien Mann vorn spielt er mit Chance `circ` = 0,5 · Qualität einen sicheren Pass
  quer oder zurück (Mitspieler `gap` = 4 bis `reach` = 16 m entfernt, kein Gegner im Umkreis 2,5 m, Passweg frei).
- `tempo`: Bedenkzeit beim Dribbeln · (1 − `tempo` · Qualität), `tempo` = 0,4.

## C. Änderungen
- `src/sim/ai/decide.js`: `QUICK_PLAY`, `playQ`; Bedenkzeit und sicherer Pass in `aiDecide`.
- Neu `tests/quickplay.test.js` mit 3 Tests: Schalter aus, circ (öfter abspielen), tempo (kürzere Bedenkzeit).

## D. Tests
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). vitest 1756/1756.

## E. Messung (`integdiag`, 12 Spiele je Format; Basis 30 Spiele)

| | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Pässe mit Gegner < 2 m: aus / `circ` / `tempo` / beide | 66,2 / 64,7 / 66,1 / 67,2 % | 66,1 / 64,3 / 64,6 / 61,9 % | 57,2 / 55,0 / 57,1 / 56,5 % | 56,7 / 55,6 / 55,9 / 54,9 % |
| Pässe je Spiel: aus / beide | 103,9 / 105,0 | 110,7 / 114,3 | 149,3 / 157,0 | 166,3 / 174,2 |
| Passquote: aus / beide | 73,8 / 70,1 % | 71,7 / 74,4 % | 69,4 / 68,2 % | 70,9 / 72,2 % |
| Tore: aus / beide | 3,33 / 4,00 | 3,00 / 2,92 | 2,37 / 4,08 | 2,30 / 1,92 |

Die Rechenzeit war in diesem Lauf in allen Varianten etwa doppelt so hoch wie in der Basis, auch ohne `tempo` – Maschinenlast, nicht
der Code (die Schicht rechnet nur bei einer Entscheidung ohne Druck).

## F. Ergebnis
- Der Druckanteil sinkt höchstens um 4 Punkte, uneinheitlich. Etwas mehr Pässe, Passquote und Tore im Rauschen (12 Spiele).
- Nach Schritt 8e (Grunddruck), 9 (Pressingresistenz), `MARK_LOOSE` und `QUICK_PLAY` ist der Druckanteil gegen alle einzelnen Eingriffe
  in Verteidigung und Ballführung robust. Nur Schritt 9 mit `early` senkte ihn deutlich, kostete aber Abschlüsse. Vermutlich liegt
  der Wert an der Dichte der Plätze (Spieler je Fläche) und am Maß selbst: „Gegner unter 2 m beim Abspiel“ zählt auch Gegner hinter
  oder neben dem Passgeber, die nicht angreifen; StatsBomb zählt nur aktiven Druck.
- `QUICK_PLAY` bleibt aus; der Code bleibt drin (Nutzerentscheid E5).

## G. Risiken
Mit Schalter aus keine.
