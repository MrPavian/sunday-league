# FIS 2.0 – Überzahl am Ball (Schritt 8d)

Stand 2026-12-04. Nutzerauftrag „Erst B, dann A“ nach der Druck-Diagnose („Warum funktioniert Pressing und Gegenpressing nicht?“).

## A. Problem
Die Druck-Diagnose (60 Spiele je Format, nur lesen) zeigte:
- Druck wirkt je Pass ungefähr richtig: unter Druck (Gegner < 2 m) kommen 63–72 % der gezielten Pässe an, frei 76–80 %.
  Quelle zum Vergleich: Kognia-Daten, 144 Spiele La Liga und Premier League (A. Llinàs, „Beneath the Press“): Pässe nach vorn
  63 % unter Druck gegen 75 % ohne.
- Der Anteil unter Druck ist viel zu hoch: 68–78 % der gezielten Pässe werden mit einem Gegner unter 2 m gespielt, 78–91 % der
  Ballführungen bekommen einen Gegner auf 2 m. Quelle: StatsBomb-Daten, Serie A Männer (arXiv 2506.22119) etwa 10,5 % (unter Druck
  angekommene Pässe je Passversuch); gegen stark pressende Teams gut die Hälfte der Pässe nach vorn.
- Der Druck zählt nur den nächsten Gegner. Ein zweiter oder dritter Presser ändert nichts. Deshalb bringt Gegenpressing nichts
  zusätzlich: Wer ohnehin fast immer bedrängt ist, wird durch einen zweiten Mann nicht schlechter.

Idee B: Die Passstreuung soll mit der Zahl der Gegner am Ball und mit zugestellten Anspielstationen steigen.

## B. Lösung (`PRESS_COUNT` in `src/sim/profiles.js`, Standard **aus**, alle Werte Spielwerte)
`pressCrowd(m, p)` gibt einen Faktor ≥ 1 auf die Passstreuung (zusätzlich zu `pressureChaos`), nur wenn der Passgeber bedrängt ist:
- `count`: Jeder weitere Gegner (ohne Torwart) im Umkreis `radius` = 3 m nach dem nächsten erhöht den Faktor um
  `count · (radius − Abstand) / radius`.
- `options`: Anteil der Mitspieler im Blickkegel (± `cone` = 25°), bei denen ein Gegner näher als `near` = 2 m steht, mal `options`.

## C. Änderungen
- `src/sim/profiles.js`: `PRESS_COUNT`, `pressCrowd`.
- `src/sim/actions.js`: Passstreuung mal `pressCrowd(m, p)`.
- Neu `tests/presscount.test.js` mit 3 Tests: Schalter aus, `count`, `options`.

## D. Tests
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). vitest 1731/1731.

## E. Messung (`count` = 0,3 bzw. `options` = 0,3 allein; Druck-Diagnose 60 Spiele, `qa-fis` 550 Spiele je Format)
Angekommene gezielte Pässe nach Zahl der Gegner im Umkreis 3 m (Basis / count / options):

| Format | 1 Gegner | 2 Gegner | 3+ Gegner | Anteil 2 Gegner | Anteil 3+ |
|---|---|---|---|---|---|
| 5er | 70,5 / 71,3 / 70,4 % | 68,7 / 67,3 / 66,8 % | 61,9 / 57,9 / 54,9 % | 34 % | 2,7 % |
| 7er | 68,6 / 68,5 / 67,7 % | 59,7 / 59,3 / 61,3 % | 55,9 / 60,3 / 56,0 % | 26 % | 2,2 % |
| 9er | 67,2 / 65,6 / 66,4 % | 61,7 / 60,9 / 60,5 % | 60,0 / 50,9 / 45,5 % | 24 % | 0,9 % |
| Großfeld | 65,5 / 67,3 / 65,7 % | 66,3 / 64,4 / 63,2 % | 53,8 / 54,8 / 65,6 % | 21 % | 0,3 % |

Die Basis fällt schon von selbst mit der Zahl der Gegner (ohne Schicht: 1 → 2 Gegner −0 bis −9 Punkte). Die Schicht verschiebt das um
0 bis −3 Punkte, innerhalb des Rauschens (je Zelle ± 1–2 Punkte, bei 3+ ± 5–10).

`qa-fis` Test D (Kurzpass-Gegner gegen Pressing, ± Standardfehler), hohe Ballgewinne Basis / count / options:
5er 3,13 / 3,17 / 3,67 · 7er 3,57 / **2,57** / 3,70 · 9er 6,23 / 6,17 / 5,63 · Großfeld 4,97 / 5,07 / 5,00 (je ± 0,3…0,6).
Passquote des Gegners in Test D unverändert (± 1,5 Punkte, alle unter 2 Standardfehlern). Tore uneinheitlich.

Mit Gegenpressing (`INTENT.on`, Passweg aus) ohne / mit `count`: hohe Ballgewinne 5er 2,93 / 3,23 · 7er 4,00 / 3,57 · 9er
4,73 / 5,23 · Großfeld 5,03 / 4,67. Keine gleichgerichtete Wirkung; `count` macht Gegenpressing nicht ertragreich.

## F. Ergebnis
- Keine messbare Wirkung. Grund: Zwei und mehr Gegner im Umkreis 3 m gibt es nur bei 21–37 % der Pässe, und dort ist der Pass ohnehin
  schon schlechter. Der eigentliche Fehler ist der zu hohe Grunddruck (fast jeder Ballführende ist bedrängt), nicht die fehlende
  Überzahl-Wertung.
- Die Schicht bleibt aus; der Code bleibt drin (Nutzerentscheid E5). Nächster Schritt ist A: Grunddruck an Stil und Zone binden.

## G. Risiken
Mit Schalter aus keine.
