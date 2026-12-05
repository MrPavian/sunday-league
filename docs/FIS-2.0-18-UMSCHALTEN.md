# FIS 2.0 – Umschalten nach Ballgewinn (Schritt 13)

Stand 2026-12-05. Nutzerauftrag „Mach weiter so wie du denkst, dass es am Besten wäre“ nach Schritt 12: Umschaltphasen
(Masterprompt 6.2 Spielphasen 3/4, Test F; Kompendium 8). Umschalten nach Ballverlust (Gegenpressing) gibt es schon als `INTENT`
(Schritt 5, aus, ohne Ertrag); hier geht es um das Umschalten nach Ballgewinn.

## A. Diagnose (neues Werkzeug `transdiag`, 60 Spiele je Format, ausgewogen gegen ausgewogen)
Ballgewinne im Spiel nach Drittel und Ordnung des Gegners (ungeordnet = höchstens die Hälfte seiner Feldspieler torseitig vom Ball).
- Gegen einen ungeordneten Gegner gibt es schon heute deutlich öfter einen Schuss binnen 10 s als gegen einen geordneten
  (Mittelfeld: 35–50 % gegen 19–36 %). Der erste Pass kommt dort später (2,2–4,0 s), weil der Ballführende in den freien Raum dribbelt.
- Schwachpunkt Ballsicherung: Nach Gewinnen im Mittelfeld und letzten Drittel ist der Ball in 30–50 % der Fälle binnen 3 s wieder
  weg. 51–85 % dieser Verluste passieren ohne Pass, meist als freier Ball; der Gewinner ist im Moment des Gewinns zu 67–88 % bedrängt.

## B. Lösung (`TRANSITION` in `src/sim/transition.js`, Standard **aus**, alle Werte Spielwerte)
Lage nach Ballgewinn: höchstens `win` = 3 s her; Gegner ungeordnet, wenn höchstens `open` = 0,5 seiner Feldspieler torseitig vom Ball.
- `secure`: Gegner geordnet und Ballführender bedrängt (Gegner < 2,2 m) – sofort entscheiden (`quick` = 0,15 s) und wie unter Druck
  abspielen (Kompendium 8.1 „Ball sichern“).
- `runs`: Gegner ungeordnet – Stürmer und Mittelfeld laufen sofort `push` = 8 m in die Tiefe (Sprint, Abseitslinie wie beim Freilaufen).
- `look`: Gegner ungeordnet – der Pass nach vorn zählt mehr (+ `fwd` = 0,06 je Meter Raumgewinn).

## C. Änderungen
- Neu `src/sim/transition.js`: `TRANSITION`, `transitionOf`, `transitionSecure`.
- `src/sim/ai/decide.js` (Bedenkzeit, underPressure), `src/sim/ai/support.js` (Lauf in die Tiefe), `src/sim/options.js` (Passwahl).
- Neu `tests/transition.test.js` mit 5 Tests: Schalter aus, ohne Schalter keine Lage, Lage, secure, runs.

## D. Tests
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). vitest 1751/1751.

## E. Messung
`transdiag` (30 Spiele je Format; Anteil der Gewinne, nach denen der Ball binnen 3 s weg ist, alle / gegen geordneten Gegner):

| Variante | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| aus | 33,2 / 27,6 % | 34,3 / 29,8 % | 28,9 / 25,0 % | 24,5 / 21,2 % |
| nur `secure` | 35,3 / 29,1 % | 30,5 / 26,3 % | 28,4 / 25,7 % | 23,1 / 19,7 % |
| nur `runs` | 36,0 / 29,3 % | 32,6 / 26,6 % | 30,1 / 24,9 % | 23,3 / 21,6 % |
| nur `look` | 33,7 / 28,7 % | 35,7 / 29,7 % | 26,7 / 23,7 % | 25,2 / 22,0 % |
| alle drei | 36,0 / 30,6 % | 32,1 / 28,2 % | 29,0 / 23,0 % | 20,9 / 17,5 % |

Schuss binnen 10 s nach Gewinn gegen ungeordneten Gegner (aus / alle drei): 44,9 / 41,8 · 42,9 / 39,4 · 33,4 / 34,1 · 30,8 / 32,6 %.

`qa-fis` (550 Spiele je Format), aus / alle drei, Test F:
- Rückgewinn des Gegners binnen 5 s: 48,1 / 50,2 · 48,3 / 44,5 · 41,6 / 40,3 · 34,9 / 32,4 % (± 1,0…1,5).
- Schuss binnen 10 s nach Gewinn: 48,2 / 47,0 · 40,8 / 38,8 · 31,8 / 30,5 · 20,0 / 20,9 % (± 0,8…1,9).
- Tore (Test B) im Rauschen; Rechenzeit gleich bis −11 %.

## F. Ergebnis
- Keiner der Teilschalter wirkt in allen Formaten in dieselbe Richtung; die Änderungen liegen bei ±2–4 Punkten und meist im Rauschen.
- Die schnellen Verluste entstehen im Gewühl um den Ballgewinn selbst (freier Ball, Gewinner bedrängt). Früher abspielen (`secure`)
  ändert daran so wenig wie in Schritt 9 (Pressingresistenz): Der Pass aus dem Gewühl kommt ebenso oft nicht an.
- Konter funktionieren schon ohne die Schicht (mehr Schüsse gegen ungeordneten Gegner). `runs` und `look` erhöhen das nicht.
- Kein Gewinn. Die Schicht bleibt aus; der Code bleibt drin (Nutzerentscheid E5).

## G. Risiken
Mit Schalter aus keine.
