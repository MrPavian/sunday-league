# FIS 2.0 – Antizipation der Abwehrkette (Schritt 12)

Stand 2026-12-05. Nutzerauftrag „A“ nach dem Einschalten von `RUN_TIMING` und `LINE_TRAP`: Antizipation gegen die zu langsame Kette.

## A. Problem
Die Abseitsfalle (`LINE_TRAP`, Schritt 10) löst erst kurz vor dem Pass aus, im Mittel 0,55–0,6 s davor. Aus dem Stand kommt die Kette
in der Zeit kaum 1 m heraus, und der langsamste Verteidiger hält alle onside. Nur etwa 3 % der Fallen führen zu einem Abseits.

## B. Lösung (Unterschalter `LINE_TRAP.antic` in `src/sim/ai/team.js`, Standard **aus**, `antQ` ist ein Spielwert)
- Die Kette liest die Lage früher: Die Falle löst schon aus, wenn der Gegner den Ball kontrolliert (ohne `read`-Bedingung), oder
  wenn ein Pass des Gegners zu einem Mitspieler unterwegs ist (der Adressat gilt als Ballführender).
- Jeder Verteidiger reagiert schneller, je besser er ist: Verzögerung · (1 − `antQ` · Qualität), `antQ` = 0,6. Qualität ist
  Zweikampf, mit MIND-Schicht Antizipation (0…1).

## C. Änderungen
- `src/sim/ai/team.js`: `antic`, `antQ`, `defQ`; Auslöser und Verzögerung in `lineTrap`.
- `tests/linetrap.test.js`: neuer Test (Standard aus; Falle schon bei Ballkontrolle; kürzere Reaktion bei gleicher Lage).

## D. Tests
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). vitest 1746/1746.

## E. Messung (Großfeld, `linediag` 60 Spiele, Stand mit `RUN_TIMING` und `LINE_TRAP` an)

| | aus | `antic` | `antic` + `chance` 1 |
|---|---|---|---|
| Abseits je Spiel | 5,68 | 6,23 | 6,80 |
| Tore je Spiel | 2,48 | 2,68 | 2,28 |
| Fallen je Spiel | 17,5 | 21,9 | 43,9 |
| Abseits aus der Falle | 3,2 % | 2,7 % | 2,6 % |
| Kette beim Pass bewegt (m, + = auf) | −0,12 | +0,03 | −0,07 |
| Angreifer an der Linie beim Pass bewegt (m, − = zurück) | −0,76 | −0,80 | −0,68 |
| Tore nach Pass hinter die Kette | 0,27 | 0,55 | 0,43 |

Einzelne Fallen (Protokoll): Die Verteidiger reagieren nach 0,1–0,4 s und sind nach 0,75 s erst auf 2–3 m/s; bis zum Pass sind sie
etwa 0,7 m herausgerückt.

## F. Ergebnis
- Die Kette rückt früher heraus, aber die Stürmer weichen im gleichen Maß zurück: Sie richten sich nach der Linie (`RUNS.hold`) und
  laufen beim Herausrücken im Mittel 0,7–0,8 m Richtung eigenes Tor. Die Falle wird dadurch nicht erfolgreicher (2,7 % statt 3,2 %).
- Abseits steigt leicht (5,7 → 6,2), also weiter über das Zielband 4–5; mehr Tore nach Pässen hinter die Kette (0,27 → 0,55).
- Kein Gewinn. `antic` bleibt aus; der Code bleibt drin (Nutzerentscheid E5).

## G. Risiken
Mit Schalter aus keine.
