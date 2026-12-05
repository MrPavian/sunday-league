# FIS 2.0 – Pressingresistenz (Schritt 9)

Stand 2026-12-05. Nutzerauftrag „Ok“ zum Vorschlag aus Schritt 8e (`docs/FIS-2.0-13-GRUNDDRUCK.md`).

## A. Problem
Bei 87–88 % der bedrängten Pässe ist der nächste Gegner der Jäger. Auch wenn er nur stellt (Schritt 8e), läuft der Ballführende
selbst auf ihn zu und spielt erst ab, wenn er ihn erreicht hat: Zeit vom Druck (≤ 2 m) bis zum Pass 0,7–1,0 s. Deshalb fallen
68–78 % der gezielten Pässe mit einem Gegner unter 2 m (Serie A etwa 10,5 % unter Druck, StatsBomb ab etwa 5 m, arXiv 2506.22119).

## B. Lösung (`PRESS_RESIST` in `src/sim/ai/decide.js`, Standard **aus**, alle Werte Spielwerte)
- `pressComing(m, p)`: Ein Feldspieler des Gegners ist näher als `radius` = 6 m und erreicht die 2,2 m (Grenze „bedrängt“) in
  weniger als `ttc` = 0,6 s, oder er ist schon unter 2,2 m.
- Dann kürzt der Ballführende seine Bedenkzeit auf `quick` = 0,15 s (vorher 0,4–0,8 s).
- Unterschalter `early` (an): Er wählt dabei wie unter Druck (`underPressure` in `aiDecide`).

## C. Änderungen
- `src/sim/ai/decide.js`: `PRESS_RESIST`, `pressComing`, Bedenkzeit im Jäger-Zweig, `underPressure` in `aiDecide`.
- Neu `tests/pressresist.test.js` mit 3 Tests: Schalter aus, `pressComing` (anlaufend, stehend, zu langsam, nah, zu weit),
  Bedenkzeit gekürzt nur mit Schalter.

## D. Tests
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). vitest 1737/1737.

## E. Messung (Druck-Diagnose 60 Spiele, `qa-fis` 550 Spiele je Format, `qa-poss` 60 Spiele)
Druck-Diagnose, Basis / an:

| Format | Pässe mit Gegner < 2 m | Ballführungen bedrängt | Zeit Druck → Pass |
|---|---|---|---|
| 5er | 77,5 / 62,6 % | 90,5 / 71,4 % | – / 0,41 s |
| 7er | 75,5 / 48,4 % | 85,1 / 55,3 % | – / 0,43 s |
| 9er | 68,0 / 42,4 % | 79,4 / 46,5 % | – / 0,46 s |
| Großfeld | 67,5 / 38,7 % | 78,5 / 42,3 % | 0,7–1,0 / 0,59 s |

`qa-fis` (± Standardfehler), Basis / an / nur `quick` (early aus) / an + `PRESS_BASE`:
- Test B (ausgewogen) Passquote: 5er 65,4 / 58,6 / 63,2 / 59,9 · 7er 65,2 / 63,3 / 67,1 / 63,0 · 9er 62,0 / 59,7 / 60,9 / 59,2 ·
  Großfeld 66,5 / 62,7 / 66,4 / 61,2 (je ± 0,6…1,3).
- Test B Pässe je Ballbesitz: 1,30 / 1,70 / 1,37 / 1,81 · 1,29 / 1,67 / 1,43 / 1,69 · 1,33 / 1,62 / 1,45 / 1,72 ·
  1,43 / 1,93 / 1,63 / 1,84.
- Test D hohe Ballgewinne: 3,13 / 2,80 / 4,07 / 2,33 · 3,57 / 3,23 / 2,97 / 2,57 · 6,23 / 4,70 / 5,43 / 5,17 ·
  4,97 / 4,47 / 4,43 / 3,73 (je ± 0,3…0,6).
- Test B Tore: uneinheitlich (Großfeld 1,50 / 1,37 / 1,20 / 1,00).
- Rechenzeit gleich bis −9 %.

`qa-poss` (Schalter an): Anteil der Ballbesitze, die mit Abschluss enden, 5er 28,5 → 20,7 %, 7er 25,4 → 19,9 %, 9er 23,0 → 20,8 %,
Großfeld 22,4 → 19,4 %; Tore je Ballbesitz 4,7 → 3,3 % (5er) bis 2,6 → 2,2 % (Großfeld). Pässe ohne Ziel (Befreiungsschlag, Notpass)
5er 661 → 1189, 9er 557 → 920, Großfeld 433 → 777.

## F. Ergebnis
- Der Druckanteil sinkt deutlich (um 15–29 Punkte), bleibt aber weit über dem Vergleichswert.
- Mit `early` wählt der Spieler schon beim Anlaufen wie bedrängt: mehr Befreiungsschläge und Notpässe, weniger Abschlüsse, Passquote
  −2 bis −7 Punkte. Pressing bringt weniger hohe Ballgewinne, weil der Ball früher weg ist.
- Nur `quick` (early aus): Passquote unverändert, Pässe je Ballbesitz +0,1 bis +0,2, hohe Ballgewinne und Tore uneinheitlich.
- Kein klarer Gewinn. Die Schicht bleibt aus; der Code bleibt drin (Nutzerentscheid E5).

## G. Risiken
Mit Schalter aus keine.
