# FIS 2.0 – Timing und Fehler an der Abseitslinie (Schritt 11)

Stand 2026-12-05. Nutzerauftrag „Ja Schritt 11. Zusätzlich eine höhere Fehlerquote bei Stürmern und Passgebern, je nach Fähigkeiten?“
nach Schritt 10 (`docs/FIS-2.0-15-ABSEITSFALLE.md`).

## A. Problem
Auf dem Großfeld gibt es etwa 2,1 Abseits je Spiel (Ziel aus I23: 4–5; Bundesliga etwa 2,4 je Mannschaft). Seit Schritt 8b steht der
Stürmer fehlerfrei vor der Linie (`RUNS.hold`), und der Passgeber erkennt Abseits mit festen 85 % (`RUNS.sense`, `OFFSIDE_SENSE`).
Die Abseitsfalle (Schritt 10) fängt deshalb niemanden.

## B. Lösung (`RUN_TIMING` in `src/sim/runs.js`, Standard **aus**, alle Werte Spielwerte)
Qualität: Stürmer Technik, Passgeber Passen (mit MIND-Schicht Antizipation bzw. Übersicht), je 0…1.
- `misjudge`: Der Stürmer schätzt die Linie falsch. Bei jeder neuen Platzwahl gilt ein Fehler gauss · `mis` (1,5 m) · (1,2 − Qualität),
  + = zu weit vorn. Danach richten sich Freilaufen (hold), Ankerpunkt und die Prüfung „stehe ich im Abseits?“.
- `see`: Der Passgeber erkennt Abseits mit Chance 0,85 − `seeK` (0,4) · (1 − Qualität) statt fest 0,85 (Pass und Steilpass).
- `depth`: Lauf in die Tiefe. Steht ein Stürmer höchstens `near` = 3 m vor der Linie und hat ein Mitspieler den Ball mindestens
  `gap` = 8 m dahinter, plant er mit Chance `chance` = 0,5 einen Lauf `run` = 8 m hinter die Kette. Start `lead` = 0,15 s vor dem
  Abspiel, gestreut um `jitter` = 0,5 s · (1,2 − Qualität). Wer zu früh startet, steht beim Pass im Abseits. Höchstens einmal je
  `every` = 3 s, Lauf höchstens `time` = 1,5 s.

## C. Änderungen
- `src/sim/runs.js`: `RUN_TIMING`, `rollLineErr`, `lineErr`, `offsideSelf`, `seeChance`, `depthRun`.
- `src/sim/ai/support.js`: Lauf in die Tiefe vor dem Freilaufen; Linienfehler in hold, Ankerpunkt und Abseitsprüfung.
- `src/sim/options.js`, `src/sim/ai/decide.js`: Erkennungschance je Passgeber.
- Neu `tests/runtiming.test.js` mit 5 Tests: Schalter aus, ohne Schalter keine Wirkung, misjudge, see, depth.

## D. Tests
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). vitest 1745/1745.

## E. Messung (Großfeld, `linediag` 60 Spiele je Lauf, Niveau 5, ausgewogen)

| Variante | Abseits je Spiel | Tore je Spiel | Steilpässe je Spiel |
|---|---|---|---|
| aus | 2,12 | 2,65 | 11,7 |
| nur `see` | 2,90 | 2,85 | 13,1 |
| nur `depth` | 3,48 | 2,62 | 12,6 |
| nur `misjudge` | 2,25 | 2,50 | 10,9 |
| alle drei | **5,55** | 2,60 | 14,3 |
| alle drei + `LINE_TRAP` | 5,68 | 2,48 | 16,0 |
| alle drei + `LINE_TRAP` maximal | 6,02 | 2,68 | 15,5 |

Die Teile verstärken sich gegenseitig: Zusammen +3,4, einzeln zusammengezählt +2,3.

Abseits-Diagnose mit allen drei (120 Spiele, 5,2 je Spiel): 81 % waren Passziel, 50 % Steilpässe. Beim Abspiel stand der
Abseitsstehende in 39 % der Fälle unter 1 m drüber (knappe Entscheidungen), 29 % standen schon ≥ 2 s drüber. 99 % sind Stürmer.

`qa-fis` Großfeld (550 Spiele), alle drei: Passquote 66,5 → 64,0 (± 1,0), Tore 1,50 → 1,37 (± 0,2), hohe Ballgewinne 4,97 → 5,13,
Rechenzeit +4 %. 5er, 7er und 9er haben kein Abseits.

Mit `LINE_TRAP` kommen 3,2 % der Fallen zum Erfolg (vorher 1,7 %); das bringt +0,1 bis +0,5 Abseits.

## F. Ergebnis
- Alle drei Teile zusammen bringen das Abseits auf 5,5 je Spiel, knapp über dem Zielband 4–5. Die Tore bleiben gleich.
- Die Passquote sinkt um etwa 2,5 Punkte, weil Pässe ins Abseits jetzt vorkommen.
- Einschalten nur per Nutzerentscheid. Mit Schalter an ändert sich die Regressionsbasis für das Großfeld (Freigabe nötig).

## H. Eingeschaltet (Nutzerentscheid 2026-12-05, „1 ja 2 ja 3 ja“)
- `RUN_TIMING` an (alle drei Teile), `LINE_TRAP` an (`docs/FIS-2.0-15-ABSEITSFALLE.md`), Regressionsbasis neu geschrieben.
- Korrektur beim Einschalten: Der Linienfehler wird nur noch auf Plätzen mit Abseits gewürfelt – vorher zog er auch auf den kleinen
  Plätzen Zufallszahlen und änderte dort den Spielverlauf. Jetzt ändert sich nur das Großfeld (Prüfsumme der 7 anderen Plätze gleich).
- `qa-regress` gegen die alte Basis (Stand vor Schritt 8a, Großfeld seitdem nicht neu geschrieben): 5er, 7er gleich. Großfeld Tore
  2,81 → 2,43 (Warnung, Grenze 1,2–3,5), Pässe 160,6 → 164,4, Passquote 63,0 → 64,1. Ein Teil davon stammt aus den Schritten 8a/8b
  (Abseitsregel, Läufe); laut `linediag` (60 Spiele) bringen die beiden neuen Schichten selbst 2,65 → 2,48 Tore (± 0,2).
- Teständerungen (Nutzerentscheid): `tests/pokal2.test.js` Profi gegen Amateur Grenze < 15 → < 18 Tore (Seed 70 jetzt 16; über
  20 Seeds im Mittel 7,5 statt 8,7). `tests/lines.test.js` 12 Seeds statt 3, Grenze 0,92 → 0,95 (Falle lässt Verteidiger
  absichtlich verspätet stehen). Standard-Tests in `tests/runtiming.test.js` und `tests/linetrap.test.js` auf „an“.

## I. Feinjustierung 2026-12-06 (Nutzerentscheid)
`depth`-Chance 0,5 → 0,35 (`linediag` 60 Spiele, Großfeld, mit `LINE_TRAP`): Abseits 5,68 → 4,95 je Spiel, Tore 2,48 → 2,48. Mit 0,25:
4,82, Tore 2,23. Regressionsbasis Großfeld neu geschrieben.

## G. Risiken
Mit Schalter aus keine. Mit Schalter an: `see` betrifft nur KI-Passgeber. `misjudge` und `depth` steuern die
Läufe der KI-Mitspieler – auch wenn der Spieler selbst passt, stehen seine Stürmer dann öfter knapp im Abseits.
