# FIS 2.0 – Abseitsfalle (Schritt 10)

Stand 2026-12-05. Nutzerauftrag „B“ nach Schritt 9: Abwehrkette und Abseitsfalle (Masterprompt Abschnitt 12), Abseits auf dem
Großfeld wieder in Richtung 4–5 je Spiel (I23; nach Schritt 8b etwa 1,8–2,1).

## A. Diagnose (Großfeld, 60 Spiele, Niveau 5, ausgewogen; Werkzeug `linediag`)
- Abseits 2,1 je Spiel.
- Die Kette rückt nur nach einem Rückpass des Gegners auf (`LINES.step` 3 m für 1,5 s): 13 Mal je Team und Spiel, 5 % der Zeit.
  Daraus entsteht praktisch kein Abseits (2 % der Pfiffe).
- Die Kette ist im Mittel 5,0 m tief gestaffelt (vorderster bis hinterster Verteidiger), in 37 % der Zeit mehr als 4 m.
- Von den Steilpässen des Gegners (11,7 je Spiel) kommen 25 % hinter der Kette an.

## B. Lösung (`LINE_TRAP` in `src/sim/ai/team.js`, Standard **aus**, alle Werte Spielwerte)
- Auslöser (`lineTrap`): Die Kette steht (höchstens `flat` = 3 m gestaffelt, keiner läuft schneller als 2 m/s zurück), ein Angreifer
  steht höchstens `near` = 2 m vor ihr, und der Ballführende spielt gleich ab (Pass angesetzt oder Bedenkzeit unter `read` = 0,35 s).
  Dann rückt sie mit Chance `chance` = 0,5 auf (wie nach einem Rückpass), höchstens einmal je `every` = 3 s.
- Die Falle darf scheitern: Jeder Verteidiger reagiert mit Verzögerung `lag` · (1,2 − Zweikampf) · Zufall 0,5…1,5 (Masterprompt:
  „individuelle Qualität beeinflusst Timing und Erfolg“). Wer noch nicht reagiert hat, bleibt auf der alten Linie und hebt das Abseits auf.
- Wer reagiert hat, rückt im Sprint heraus (`ai/decide.js`, Auftrag mit `trap`).

## C. Änderungen
- `src/sim/ai/team.js`: `LINE_TRAP`, `lineTrap`, Verzögerung je Verteidiger in `holdLine`.
- `src/sim/ai/decide.js`: Sprint beim Herausrücken.
- Neu `tests/linetrap.test.js` mit 3 Tests: Schalter aus, ohne Schalter keine Falle, Kette rückt heraus bzw. bleibt bei Verspätung.

## D. Tests
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). vitest 1740/1740.

## E. Messung
`linediag` Großfeld, 60 Spiele: aus / an / an mit `chance` 1 und ohne `read`-Bedingung:

| | aus | an | maximal |
|---|---|---|---|
| Abseits je Spiel | 2,12 | 2,47 | 2,58 |
| Tore je Spiel | 2,65 | 2,80 | 2,58 |
| Fallen je Spiel | – | 16,0 | 34,3 |
| Kette beim Pass bewegt (m, + = auf) | – | −0,12 | −0,24 |
| Abseits aus der Falle | – | 1,7 % | 1,1 % |
| Steilpässe hinter die Kette angekommen | 25,0 % | 23,9 % | 23,8 % |
| Tore nach Pass hinter die Kette | 0,48 | 0,52 | 0,37 |

`qa-fis` (550 Spiele je Format): 5er, 7er, 9er unverändert (kein Abseits). Großfeld: alle Werte im Rauschen
(Tore 1,50 / 1,67 ± 0,2; hohe Ballgewinne 4,97 / 4,10 ± 0,5), Rechenzeit +8 %.

Schnelltests (12 Spiele): `chance` 1, `read` 0,8, `near` 4, `lag` 0 und ohne Sprint – alle Abseits 1,9–3,0, im Rauschen.

## F. Ergebnis
- Die Falle löst aus, aber die Kette kommt nicht rechtzeitig heraus: Bis zum Pass (im Mittel 0,55 s nach dem Auslösen) bewegt sie
  sich kaum. Aus dem Stand mit Antritt (`INERTIA`) schafft ein Verteidiger in 0,5 s unter 1 m; dazu kommt die Reaktionszeit.
  Gleichzeitig weicht der Stürmer mit `RUNS.hold` zurück, und der Passgeber erkennt Abseits (`RUNS.sense`, `OFFSIDE_SENSE`).
- Abseits steigt nur um etwa 0,4 je Spiel. Das Zielband 4–5 wird so nicht erreicht.
- Die Schicht bleibt aus; der Code bleibt drin (Nutzerentscheid E5).
- Der größere Hebel liegt auf der Angriffsseite: Der Stürmer steht heute fehlerfrei an der Linie (`RUNS.hold`). Laufen in die Tiefe
  mit Timingfehlern je nach Spielerqualität (zu früh gestartet = Abseits) fehlt noch.

## G. Risiken
Mit Schalter aus keine.

## H. Eingeschaltet
Nutzerentscheid 2026-12-05 zusammen mit `RUN_TIMING` (Schritt 11, `docs/FIS-2.0-16-TIMING.md`): zusammen 5,7 Abseits je Spiel.
