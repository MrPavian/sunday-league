# FIS 2.0 – Grunddruck nach Stil und Zone (Schritt 8e)

Stand 2026-12-04. Nutzerauftrag „Erst B, dann A“ (A = Grunddruck an Stil und Zone binden), „Weiter“ nach Schritt 8d.

## A. Problem
Schritt 8d (`docs/FIS-2.0-12-UEBERZAHL.md`) zeigte, dass der Grunddruck zu hoch ist: 68–78 % der gezielten Pässe fallen mit einem
Gegner unter 2 m. Zum Vergleich: In der Serie A sind etwa 10,5 % der Pässe unter Druck (StatsBomb-Daten, arXiv 2506.22119), und
StatsBomb zählt Druck schon ab etwa 5 m. Der Jäger (`m.chasers`) läuft in jedem Stil und überall bis auf 0,35 m an den Ballführenden.

## B. Lösung (`PRESS_BASE` in `src/sim/ai/team.js`, Standard **aus**, alle Werte Spielwerte)
- `pressEngage(m, team)` sagt, ob der Ball in der eigenen Pressingzone liegt:
  - hohes Pressing (`pressZone 'high'` oder Stil mit `press` ohne Zone): überall;
  - mittleres Pressing: Ball unter `mid` = 1/3 der halben Länge in der gegnerischen Hälfte (wie das bestehende `pressHere`);
  - kein Pressing: Ball unter `block` = 0, also in der eigenen Hälfte.
- Außerhalb der Zone stellt der Jäger den Ballführenden nur (`ai/decide.js`): Er läuft auf einen Punkt `hold` = 3 m torseitig vor
  dem Ball und bleibt dort. Den Zweikampf nimmt er wie bisher an, wenn der Ball auf 2,2 m herankommt.
- Unterschalter `flight` (aus): Schon beim Pass des Gegners auf Abstand zum Adressaten, wenn der den Ball vor dem Jäger erreicht.

## C. Änderungen
- `src/sim/ai/team.js`: `PRESS_BASE`, `pressEngage`.
- `src/sim/ai/decide.js`: Haltepunkt für den Jäger.
- Neu `tests/pressbase.test.js` mit 3 Tests: Schalter aus, Pressingzone je Stil und Befehl, Jäger stellt statt anzulaufen.

## D. Tests
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). vitest 1734/1734.

## E. Messung (Druck-Diagnose 60 Spiele, `qa-fis` 550 Spiele je Format; `hold` = 3 bzw. 2)
Anteil der gezielten Pässe mit Gegner unter 2 m und Ballführungen, bei denen ein Gegner auf 2 m herankam (Basis / an):

| Format | Pässe unter Druck | Ballführungen bedrängt |
|---|---|---|
| 5er | 77,5 / 74,7 % | 90,5 / 86,4 % |
| 7er | 75,5 / 69,0 % | 85,1 / 81,1 % |
| 9er | 68,0 / 62,2 % | 79,4 / 74,5 % |
| Großfeld | 67,5 / 63,4 % | 78,5 / 75,2 % |

`qa-fis` (± Standardfehler), Basis / hold 3 / hold 2:
- Test D hohe Ballgewinne: 5er 3,13 / 3,00 / 2,73 · 7er 3,57 / 3,70 / 2,73 · 9er 6,23 / **5,10** / **4,53** · Großfeld 4,97 / 4,40 / 4,47
  (je ± 0,3…0,6).
- Test B (ausgewogen) Pässe je Ballbesitz: 1,30 / 1,47 / 1,39 · 1,29 / 1,52 / 1,49 · 1,33 / 1,43 / 1,46 · 1,43 / 1,53 / 1,54
  (± 0,03…0,05; steigt in allen Formaten).
- Test B Tore: uneinheitlich (7er 1,40 / 0,87 / 1,30; Großfeld 1,50 / 1,13 / 0,73).
- Rechenzeit −4 bis −15 %.

Wer ist beim bedrängten Pass der nächste Gegner? (12 Spiele je Platz, Rasenplatz / Großfeld): in 87–88 % der Jäger, mit und ohne
Schalter. Mit Schalter steht der Ball dabei in 55 % der Fälle in der Pressingzone, in 30–34 % außerhalb – dort kommt der Ballführende
selbst auf den stellenden Jäger zu. `flight` ändert daran nichts (68,1 / 64,9 % unter Druck).

## F. Ergebnis
- Der Druckanteil sinkt nur um 3–6 Punkte. Die Passfolgen werden länger (Pässe je Ballbesitz +0,1 bis +0,2), aber Pressing bringt
  dadurch keine zusätzlichen Ballgewinne; die hohen Ballgewinne fallen eher (9er −1,1).
- Ursache liegt auf der Angriffsseite: Der Ballführende dribbelt auf den Verteidiger zu und spielt erst ab, wenn der ihn erreicht
  (Zeit vom Druck bis zum Pass 0,7–1,0 s). Ein Verteidiger auf Abstand ändert das nicht. Das ist Schritt 9 (Pressingresistenz,
  Abspielen vor dem Kontakt), nicht die Verteidigung.
- Die Schicht bleibt aus; der Code bleibt drin (Nutzerentscheid E5).

## G. Risiken
Mit Schalter aus keine.
