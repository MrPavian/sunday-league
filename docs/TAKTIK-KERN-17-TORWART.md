# Taktik-Kern 17: Torwart nach echten Schüssen (Audit P1 Punkt 9, Großfeld)

Schalter `KEEP` (`src/sim/keepreal.js`), eingeschaltet am 2026-12-26 (Nutzerentscheid). Aus = bitgleich wie vorher (16 Spiele geprüft).
Kleinere Plätze sind nicht betroffen. Test: `tests/torwartecht.test.js`.

## 1. Vergleich mit echten Schüssen

Echt: [StatsBomb Open Data](https://github.com/statsbomb/open-data), 215 Spiele (WM 2022, EM 2024, erste 100 Spiele der Premier League 2015/16),
4.160 Fußschüsse aus dem Spiel, davon 1.360 aufs Tor. Spiel: gemischte Spiele auf dem Großfeld, vorher 128 (2.039 Fußschüsse), neu 576 (8.335).

| Fußschüsse aufs Tor | echt | vorher | neu |
|---|---|---|---|
| Trefferquote | 29 % | 28 % | 35 % |
| Torwart höchstens 0,5 m neben der Schussbahn: Anteil → Quote | 39 → 10 % | 14 → 33 % | 18 → 8 % |
| 0,5–1 m | 19 → 23 % | 14 → 26 % | 19 → 18 % |
| 1–1,5 m | 17 → 33 % | 14 → 26 % | 19 → 32 % |
| 1,5–2,5 m | 18 → 50 % | 30 → 31 % | 30 → 57 % |
| mehr als 2,5 m | 8 → 79 % | 28 → 24 % | 14 → 52 % |
| Schüsse aufs Tor | 33 % | 53 % | 49 % |

Vorher stimmte die Gesamtquote, aber aus den falschen Gründen: Die Schützen trafen zu genau, und der Torwart glich das mit Paraden aus, die es
echt kaum gibt. Dazu kamen drei Fehler:

- **Stellung:** Bei Schüssen von der Seite (20–45°) stand er 1,5–3,0 m zu weit in der kurzen Ecke (echt 0,0–0,5 m), ab 18 m neben dem Pfosten.
- **Torwartwert:** Bei Schüssen bis 18 m ohne Wirkung. Größere Reichweite heißt früherer Kontakt, also öfter „noch in der Reaktionszeit“.
- **Paraden an Bällen, die ohnehin vorbeigehen:** 24 % aller Paraden.

## 2. Regel

- **Stellung** (`stand`): auf der Linie Ball–Tormitte, 2 m vor der Torlinie, bis 0,4 m zur kurzen Ecke, nie neben dem Tor.
- **Halten** (`judge`): Es zählt, wie weit der Torwart beim Abschuss neben der Schussbahn steht und wie weit der Ball bis zu ihm fliegt; hohe Bälle
  sind schwerer. Hergeleitet aus 1.604 echten Schüssen aufs Tor (466 Tore):
  logit = −0,321 + 2,01 · Abstand (m) − 0,253 · Weg (m) + 0,997 (über 1,7 m) − 1,442 (Kopfball); Standardfehler 0,16 / 0,12 / 0,017 / 0,21 / 0,21.
  Für Kopfbälle gilt im Spiel −0,7 (Spielwert): Sie kommen dort aus 9,6 statt 7,0 m, mit −1,442 wären nur 22 % der Kopfbälle aufs Tor drin (echt
  33–41 %). Der Torwartwert gegen den Schusswert ist ein Spielwert (`skill`). Bälle klar neben das Tor lässt er durch.
- **Zielbereich und Streuung der Schützen** (`aim` 0,7, `miss` 1,3): Spielwerte, eingemessen auf gleich viele Tore wie vorher.

Einmessen (je 128 Paarungen, Tore gegen vorher 2,83): Zielbereich 0,7 / 0,8 ohne mehr Streuung +0,61 / +0,35 (± 0,19); mit Streuung 1,3: 0,7 → −0,12,
0,6 → −0,28; Streuung 1,6 mit 0,7 → −0,21 (± 0,18). Ohne die alte Fernschuss-Regel (`FAR_SHOT.keep`, sie zählte die Entfernung doppelt) passt die Quote ab
24 m besser (1 → 4 %, echt 8).

Identische Schüsse aus 11 m zentral, Tore bei Mitte / halb / Ecke: vorher 52 / 34 / 56 %, mit der Regel 9 / 59 / 91 %. Torwartwert 0,3 / 0,45 / 0,6 / 0,75 /
0,95: vorher 46 / 56 / 34 / 44 / 50 %, mit der Regel 69 / 63 / 59 / 49 / 45 %.

## 3. Ergebnis (800 Paarungen, Startwerte 8000–8799)

| je Spiel | ohne | mit | gepaart |
|---|---|---|---|
| Tore | 2,82 | 2,89 | +0,08 ± 0,08 |
| 0:0 | 5,8 % | 5,4 % | −0,3 ± 1,2 |
| 0 oder 1 Tor | 23,6 % | 18,4 % | −5,1 ± 1,9 |
| fünf Tore und mehr | 15,6 % | 15,3 % | −0,1 ± 1,8 |
| Unentschieden | 22,0 % | 24,3 % | +1,9 ± 2,1 |
| Außenseiter gewinnt | 31,0 % | 29,0 % | −1,9 ± 2,2 |
| Schüsse | 17,4 | 16,3 | −1,1 ± 0,2 |
| Pässe | 205 | 208 | +2,6 ± 0,6 |
| Kopfballtore (vorher 128 Spiele) | 0,20 ± 0,04 | 0,13 ± 0,01 | |

Tordifferenz je Spielweise, gepaart: ausgewogen −0,02 ± 0,17, offensiv +0,23 ± 0,17, Konter −0,16 ± 0,18, Flügelspiel −0,23 ± 0,16, Kurzpass
+0,03 ± 0,16, Pressing +0,28 ± 0,19, Mauern −0,10 ± 0,16. Keine davon ist über zwei Standardfehler; mit der Regel liegen alle sieben zwischen −0,25
und +0,28 Toren je Spiel (vorher −0,11 bis +0,23).

Weniger Schüsse gibt es, weil die Spieler ihre Chance auch danach einschätzen, wie weit der Torwart neben der Schussbahn steht: Er steht jetzt
richtig, Schüsse von außerhalb des Strafraums gehen von 7,0 auf 5,8 je Spiel zurück, aus dem Strafraum bleiben es 9,0 (Anteil 56 → 61 %, echt 60).

## 4. Chancenwert (xG)

Der angezeigte Chancenwert war auf den alten Torwart geeicht (2,07 je Spiel bei 2,89 Toren) und auf dem Großfeld auch vorher schief: Schüsse ab 22 m
0,06 statt 0,015, aus 11–16,5 m 0,145 statt 0,24. Neues Modell nur für Ticker, Szenenbilder und Auswertung (`chances.js` `XG.big`), hergeleitet aus
384 Spielen (5.982 Abschlüsse, 999 Tore): logit = 0,76 − 1,45 · Abstand (10 m) − 1,28 (Kopfball) − 1,14 je Gegner in der Schussbahn. Gegenprobe an 160
neuen Spielen: 2,57 erwartete, 2,58 gefallene Tore. Die Schusswahl der Spieler rechnet weiter mit dem alten Modell (ihre Schwellen sind darauf
eingemessen); die Spiele bleiben dadurch gleich (32 von 32 geprüft). Szenenbilder je Spiel 7,2 → 8,1.

## 5. Tests

Zwei Tests waren mit der Regel rot und wurden angepasst (Nutzerentscheid 2026-12-26):

- `strafraum`: Schüsse aus dem Strafraum je Spiel statt Anteil, 16 statt 8 Startwerte, mindestens 20 % mehr (gemessen 5,7 → 9,0 über 96 Spiele).
- `lines`: Verhältnis höchstens 0,98 statt 0,95. Über 192 Startwerte 0,933 ohne und 0,930 mit der Regel; mit 96 Startwerten lag es auch ohne sie bei
  etwa jedem fünften Lauf zufällig über 0,95.

## 6. Offen

- Kopfballtore 0,20 → 0,13 je Spiel: Es gibt nur rund einen Kopfball aufs Tor je Spiel (echt 4), und sie kommen aus größerer Entfernung.
- Trefferquote aufs Tor 35 % (echt 29) und 49 % der Schüsse aufs Tor (echt 33): Mit mehr Fehlschüssen bräuchte es mehr Chancen für gleich viele Tore.
- Schüsse aus spitzem Winkel (über 45°): 3 %, echt 18 %.
- Die Spieler halten Fernschüsse für besser, als sie sind; das hält ihre Zahl nahe an echt.
