# FIS 2.0 – Abwehr: Kette schließen (`LINE_DROP`)

Stand 2026-12-08. ROADMAP „Verhalten der Spielerrollen“ Punkt 4 (Abwehr), zweiter Teil nach `docs/FIS-2.0-38-AUFBAU.md`.

## A. Diagnose (Großfeld, neues Messwerkzeug `kettediag`, 24 Spiele; `linediag` 60 Spiele)
- Versatz vorderster–hinterster Verteidiger 6,0 m. Davon entfallen auf die Kette selbst (Aufträge `zone`/`mark`) 3,1 m; der Rest kommt
  von Verteidigern, die gerade als Jäger oder Absicherer aus der Kette gehen (in 36 % der Momente mindestens einer).
- Die Kettenspieler stehen im Mittel 6,6 m von ihrem Linienziel entfernt, in 70 % der Momente mehr als 1 m davor: Die Linie fällt
  zurück, wenn der Ballführende ungestört ist (7 m hinter dem Ball, `src/sim/ai/team.js` holdLine), die Verteidiger kommen nicht nach.
- Pässe hinter die Kette: 0,42–0,47 Tore je Spiel.

## B. Schicht `LINE_DROP` (`src/sim/linedrop.js`, Standard **aus**, nur mit Abseits)
Liegt das Linienziel mehr als 1,5 m hinter dem Verteidiger, läuft er im Sprint zurück (vorher Trab, Sprint erst ab 5 m). Neu
`tests/linedrop.test.js` (2 Tests). Schalter aus: bitgleich.

## C. Messung (Großfeld)

| | aus | `LINE_DROP` |
|---|---|---|
| Abstand zum Linienziel / > 1 m davor | 6,55 m / 69,8 % | 6,08 m / 62,8 % |
| Versatz der Kette (`linediag`) | 5,87 m | 6,29 m |
| Steilpässe des Gegners / hinter der Kette angekommen | 20,8 / 16,5 % | 22,1 / 16,1 % |
| Tore nach Pass hinter die Kette | 0,42 | 0,47 |
| Tore 5er / 7er / 9er / Großfeld (`goaldiag` 60) | 3,05 / 2,60 / 2,75 / 2,42 | 3,23 / 2,93 / 2,48 / 2,28 |

## D. Ergebnis
Ohne Wirkung: Das Linienziel wandert mit dem Ball (Pässe sind schneller als jeder Sprint); schneller zurücklaufen ändert die Lage beim
Steilpass nicht. `LINE_DROP` bleibt aus; der Code bleibt. Fachlicher Hinweis für den Kompendium-Abgleich: Eine echte Kette fällt
vorausschauend (beim Blick des Ballführenden nach vorn, vor dem Pass) – das gehört zur Antizipation (`LINE_TRAP.antic`, aus).

Teständerung (mit Zustimmung des Nutzers, 2026-12-08): `tests/system_switch.test.js` Zeitlimit 120 → 300 s – im vollen Lauf zweimal
über 120 s (allein 108 s für die ganze Datei), seit Kette und „nach innen“ mehr Spiele rechnen; Inhalt unverändert.

## E. Risiken
Mit Schalter aus keine.
