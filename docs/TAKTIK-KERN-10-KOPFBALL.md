# Taktik-Kern 10 – Flanken und Kopfballtore (`HEAD_SHOT`, 2026-12-24)

Nutzerauftrag 2026-12-24 „weiter mit den Flanken und Kopfballtoren“. Code: `src/sim/headshot.js`, `src/sim/actions.js` (`headerTouch`,
`keeperSaves`). Nur Großfeld. Test: `tests/headshot.test.js`. Vorgeschichte: `BALANCING-QA-25`, `FIS-2.0-22`, `-32`, `-34`.

## 1. Echt gegen Spiel

Quelle: [StatsBomb Open Data](https://github.com/statsbomb/open-data), 80 Spitzenspiele. Echte Spiele haben 172 Ballbesitze, unsere 80 –
deshalb auch umgerechnet. Spiel: 160 Spiele mit `BOX_PLAY`.

| je Spiel | echt | echt auf 80 Ballbesitze | Spiel vorher |
|---|---|---|---|
| Flanken aus dem Spiel | 20,7 | 9,6 | 4,7 |
| Kopfbälle aufs Tor | 3,9 | 1,8 | 1,2 |
| Kopfballtore | 0,51 | 0,24 | 0,125 |
| Tor je Kopfball | 13 % | | 10 % |
| gehalten / daneben | 19 / 53 % | | 36 / 16 % |

Die Kopfbälle je Ballbesitz liegen näher an echt, als es die reinen Spielzahlen zeigen (gut zwei Drittel). Auffällig ist der Torwart:
Von den Kopfbällen auf den Kasten gingen 22 % rein, echt sind es 41 %.

## 2. Lösung

`HEAD_SHOT` (schon seit 2026-12-07 vorhanden, aus): Kopfbälle zielen weiter in die Ecken (`place` 1,15 – dadurch gehen auch mehr daneben),
das Flankentempo bleibt erhalten (`keep` 1), und neu `beat` 0,3: Ein Kopfball kommt ohne sichtbares Ausholen, der Torwart ist öfter
geschlagen. Spielwerte, eingemessen auf gehalten 19 % und Tor 13–16 % je Kopfball.

| 160 Spiele | vorher | mit `HEAD_SHOT` |
|---|---|---|
| Kopfballtore je Spiel | 0,125 | 0,19 |
| Anteil an allen Toren | 4,6 % | 7,0 % |
| gehalten / daneben / Tor | 36 / 16 / 10 % | 19 / 26 / 16 % |
| Kopfballtore je Ecke | 2,5 % | 3,7 % (echt 1,9 %; alle Tore nach Ecke 4,3 %) |

Eingeschaltet 2026-12-24 (Nutzerentscheid). Wirkung auf die Ergebnisse, 800 Spiele, gleiche Startwerte:

| | vorher | mit `HEAD_SHOT` |
|---|---|---|
| Tore je Spiel (±0,06) | 2,66 | 2,78 |
| 0:0 / 0 oder 1 Tor | 6,6 / 25,8 % | 6,6 / 23,4 % |
| 5+ / 6+ Tore | 14,9 / 5,5 % | 15,6 / 5,9 % |
| Unentschieden | 22,4 % | 23,6 % |
| Außenseiter gewinnt | 28,9 % | 25,6 % |

| Tordifferenz je Spiel (±0,12) | vorher | mit `HEAD_SHOT` |
|---|---|---|
| Ausgewogen | −0,10 | −0,32 |
| Offensiv | −0,13 | −0,12 |
| Konter | +0,26 | +0,26 |
| Flügelspiel | +0,03 | +0,15 |
| Kurzpass | −0,15 | −0,16 |
| Pressing | +0,16 | +0,16 |
| Mauern | −0,06 | +0,05 |

**Nachprüfung mit neuen Paarungen (2026-12-24):** Die 800 Spiele oben nutzen immer dieselben Paarungen; „Ausgewogen“ hatte dort die
schwächeren Kader (0,01 Kaderstärke = 0,17 Tore je Spiel). 600 neue Spiele von „Ausgewogen“ mit im Mittel gleich starken Kadern: −0,05 ± 0,07
(xG −0,11 ± 0,04). 800 neue Spiele aller Stile: 2,76 Tore, 25,1 % mit 0/1 Tor, 15,1 % mit 5+, 7,1 % mit 6+, Außenseiter gewinnt 24,7 %.
Stilstärke um Kader, Heimvorteil und Gegnerstil bereinigt (lineares Modell):

| Tore je Spiel gegen den Durchschnitt | alte 800 (±0,11) | neue 800 (±0,11) | beide (±0,08) |
|---|---|---|---|
| Ausgewogen | −0,24 | −0,12 | −0,18 |
| Offensiv | −0,12 | −0,08 | −0,10 |
| Konter | +0,24 | +0,12 | +0,18 |
| Flügelspiel | +0,12 | +0,19 | +0,16 |
| Kurzpass | −0,14 | −0,12 | −0,13 |
| Pressing | +0,15 | −0,01 | +0,07 |
| Mauern | +0,00 | +0,01 | +0,01 |

Alle Stile liegen innerhalb ±0,2 Toren je Spiel. „Ausgewogen“ bleibt mit allen drei Messungen zusammen etwa 0,1 im Minus, keine Änderung
nötig. Lehre: Stile künftig auf neuen Paarungen messen und um die Kaderstärke bereinigen.

Befehle (24 Spiele je Fassung) unverändert: „Sicher“ +21,6 → +20,5 % Pässe, Hinweis „Pressing greift“ in 22 → 23 von 24 Spielen. Zwei
Tests hatten dafür zu wenige Spiele und wurden mit Nutzer-OK geändert: `sicher.test.js` 10 statt 3 Spiele, Schwelle 1,10 statt 1,15,
Zeitlimit 480 statt 180 s (grundloser Alarm 28 → 2 %, wirkungsloser Befehl rutscht durch 4,4 → 1,6 %); `orderfeedback.test.js` 3 Spiele statt
eines, Hinweis in mindestens 2, Zeitlimit 240 statt 120 s.

## 3. Verworfen (gemessen)

| Versuch | Ergebnis |
|---|---|
| Aus der Mitte zum freien Mann außen spielen, Außen 12 m vor den Ball | mehr Flanken (4,5 → 5,2), aber 2,44 statt 2,66 Tore, 31 % Spiele mit 0/1 Tor (800 Spiele) |
| dasselbe nur für das Flügelspiel | Flügelspiel +0,03 → −0,23 Tore je Spiel (800 Spiele) |
| Flanke auf den Platz, den ein Mitspieler vor dem Gegner erreicht, dazu Einlaufen der übrigen Angreifer | Kopfballtore 0,125 → 0,144, im Rauschen (160 Spiele) |

Lehre: Kleine Proben täuschen bei Kopfballtoren besonders – 48 Spiele zeigten 0,31 je Spiel, 160 Spiele nur 0,14.

Offen: Die Zahl der Flanken bleibt halb so hoch wie echt. Im Angriffsdrittel ist der Ball nur in 17 % der Zeit außen (echt 53 %), weil der
Angriff im kurzen Spiel zu schnell durch die Mitte kommt; mehr Flügelspiel kostet derzeit Tore.
