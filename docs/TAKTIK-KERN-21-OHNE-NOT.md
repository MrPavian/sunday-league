# Taktik-Kern 21: Was Spieler nicht tun sollen (Audit P1 Punkt 6 Rest, 2026-12-26)

Schalter `NEED` (`src/sim/need.js`, Bewegung in `src/sim/ai/decide.js`), nur Großfeld,
**eingeschaltet (Nutzerentscheid 2026-12-26)**. Aus = bitgleich.
Test: `tests/ohnenot.test.js`. Grundlage: Realism Spec 2.0 Kap. 5 („Negative Decision System“).

## 1. Ausgangslage (24 Spiele gegen zwei echte Spiele, [Metrica Sports](https://github.com/metrica-sports/sample-data))

| | echt | Spiel |
|---|---|---|
| über 20 km/h, obwohl der Ball mehr als 25 m weg ist (mit / gegen den Ball) | 1,2 / 1,3 % | 22,0 / 27,5 % |
| mittleres Tempo (mit / gegen den Ball) | 2,2 / 2,4 m/s | 4,1 / 4,0 m/s |
| Kehrtwenden je Spieler und Minute | 0,02 | 4,1 |
| Mitspieler höchstens 5 m am eigenen Ballführenden | 10 % der Zeit | 36 % |
| zwei laufen auf denselben Fleck, je 100 Augenblicke (mit / gegen den Ball) | 1,3 / 3,5 | 9,4 / 19,2 |
| mindestens zwei Gegner höchstens 5 m am Ballführenden | 12 % | 33 % |
| Abstand vom eigenen Platz, Median (mit / gegen den Ball) | 8,5 / 6,2 m | 5,0 / 5,6 m |

- Echte Spieler laufen umso ruhiger, je weiter der Ball weg ist (gegen den Ball 2,8 m/s bei 5–10 m, 1,8 m/s über 40 m). Im Spiel laufen alle
  überall etwa gleich schnell.
- Ihren Platz halten die Spieler gut. Zwei echte Spiele sind wenig: Die Richtung ist belastbar, einzelne Punkte nicht.

## 2. Regeln

- **Nicht rennen, wo Laufen reicht** (`pace`): Ab 10 m vom Ball zählt, wann der Platz gebraucht wird (ab 30 m erst in 4 s). Tempo = Weg / Zeit.
  Ausnahmen: geschlagener Verteidiger, Läufe in Strafraum und Tiefe.
- **Nicht hin und her** (`turn`): Wer weg vom Ball umkehren müsste, läuft erst 0,8 s aus.

Alle Werte sind Spielwerte. Verworfen, weil ohne Wirkung: Strafe für Freilaufplätze entgegen der Laufrichtung und für Plätze nah am eigenen
Ballführenden.

## 3. Ergebnis der einzelnen Regeln (24 Spiele)

| | heute | nur `pace` | nur `turn` | beide |
|---|---|---|---|---|
| rennt fern vom Ball, mit / gegen den Ball % | 22,0 / 27,5 | 7,0 / 10,8 | 23,1 / 27,8 | 6,3 / 10,0 |
| Kehrtwenden je Spieler und Minute | 4,1 | 3,0 | 2,5 | 2,0 |
| mittleres Tempo m/s, mit / gegen den Ball | 4,1 / 4,0 | 3,6 / 3,6 | 4,1 / 4,0 | 3,5 / 3,6 |

(„beide“ einschließlich der zwei verworfenen Regeln gemessen.)

## 4. Ermüdung

Wer weniger rennt, wird weniger müde. Rückgang der Läufe über 5 m/s, letzte gegen erste 15 % der Spielzeit (32 Spiele je Stufe, Streuung
± 5 Punkte; Ziel −20 %, Nutzerentscheid 2026-12-22):

| `STAMINA_FIT.k.grossfeld` | ohne Regeln 0,5 | mit Regeln 0,5 | 0,65 | **0,67** | 0,7 | 0,8 |
|---|---|---|---|---|---|---|
| Rückgang | −30 % | −2 % | −16 % | **−17 %** | −27 % | −30 % |

Mit `NEED` gilt deshalb `STAMINA_FIT.k.grossfeld = 0.67` (vorher 0,5). Ohne die Regeln lag der Rückgang zuletzt bei −30 %, also über dem
Ziel (bei der Eichung −21,6 %).

## 5. Tore und Spielweisen (504 gleiche Paarungen, jede Spielweise 72-mal gegen die anderen)

| | vorher | Regeln, Kraft 0,5 | **Regeln, Kraft 0,67** | echt |
|---|---|---|---|---|
| Tore je Spiel | 2,74 | 2,79 (+0,05 ± 0,09) | 2,63 (−0,12 ± 0,10) | 2,63 |
| Chancenwert je Spiel | 1,95 | 1,93 (−0,03 ± 0,04) | 1,88 (−0,07 ± 0,04) | |
| Spiele mit 0–1 Tor | 21,6 % | 21,8 % | 29,0 % | 26,3 % |
| Spiele mit 5 und mehr Toren | 13,5 % | 14,1 % | 13,3 % | 13,0 % |
| Unentschieden | 25,0 % | 25,4 % | 23,8 % | 26,5 % |
| Schüsse | 15,6 | 15,5 | 15,3 | |

Echt: 1.517 Spiele der Premier League, La Liga, Serie A und Ligue 1 (Saison 2015/16),
[StatsBomb Open Data](https://github.com/statsbomb/open-data).

Tordifferenz je Spiel, vorher → Regeln mit Kraft 0,67 (je ± 0,15) und Änderung der Chancenwert-Differenz (± 0,08):

| | Tore | Chancenwert |
|---|---|---|
| Ausgewogen | +0,21 → +0,27 | +0,07 |
| Offensiv | +0,13 → +0,28 | −0,07 |
| Konter | −0,08 → −0,41 | −0,06 |
| Flügelspiel | −0,24 → −0,12 | +0,05 |
| Kurzpass | −0,18 → −0,08 | +0,06 |
| Pressing | +0,21 → +0,28 | +0,09 |
| Mauern | −0,05 → −0,22 | −0,15 |

- Konter und Mauern werden eher schwächer. Beim Chancenwert ist das für Konter nicht belegt, für Mauern knapp (in beiden Fassungen −0,15).
- Offensiv lag mit Kraft 0,5 um 0,60 Tore je Spiel besser, ohne bessere Chancen. In 48 neuen Spielen (Kraft 0,67) war davon nichts übrig (−0,12 ± 0,40).

## 6. Verworfen: Abstand zum eigenen Ballführenden

Mitspieler stehen 36 % der Zeit höchstens 5 m am eigenen Ballführenden (echt 10 %). Ihr Zielplatz liegt meist weit genug weg, auf dem Weg dorthin
laufen sie aber an ihm vorbei oder neben ihm her. Versuch: Wer sich anbietet, weicht unterwegs aus (bis 9 m Abstand, nicht auf den letzten 35 m).

| 504 gleiche Paarungen | vorher | alle weichen aus | nur Spieler neben und hinter dem Ball |
|---|---|---|---|
| höchstens 5 m am Ballführenden (24 Spiele) | 36 % | 26 % | 28 % |
| Tore je Spiel | 2,63 | 2,50 (−0,13 ± 0,09) | 2,43 (−0,20 ± 0,09) |
| Chancenwert je Spiel | 1,88 | 1,75 (−0,12 ± 0,03) | 1,82 (−0,05 ± 0,04) |
| Spiele mit 5 und mehr Toren | 13,3 % | 10,7 % | 9,3 % |

Beide Fassungen kosten Tore und torreiche Spiele und sind nicht eingebaut. Ohne die Ausnahme vor dem Tor war der Verlust noch größer (24 Spiele: Chancenwert
−0,51 ± 0,14).

## 7. Konter und Mauern

Nachmessung mit neuen Paarungen (insgesamt 264 Spiele je Spielweise, ± 0,11): Konter −0,16 → −0,44 Tore je Spiel, Mauern +0,03 → −0,15. Der Wert für
Konter war zu schlecht getroffen: Über alle Messungen auf diesem Stand (1.000 Spiele je Spielweise, zum Teil dieselben Paarungen) sind es:

| | Tordifferenz | gewinnt / unentschieden / verliert % |
|---|---|---|
| Pressing | +0,35 | 46 / 22 / 32 |
| Offensiv | +0,28 | 45 / 22 / 33 |
| Ausgewogen | +0,20 | 44 / 25 / 32 |
| Flügelspiel | −0,04 | 36 / 25 / 38 |
| Kurzpass | −0,13 | 34 / 26 / 41 |
| Mauern | −0,19 | 33 / 27 / 40 |
| Konter | −0,21 | 34 / 23 / 43 |

Ursache des Rückstands: mehr Ballverluste im Mittelfeld (12–14 je Spiel, andere 9–11), danach öfter ein schneller Schuss des Gegners (24–27 %, andere
20–25 %), und der tiefe Block macht dessen Chancen nicht schlechter. Vier Gegenmittel, je 192 gleiche Paarungen, Änderung der Chancenwert-Differenz:

| | Konter (± 0,09) | Mauern (± 0,09) |
|---|---|---|
| überlaufene Mittelfeldspieler sprinten zurück | −0,01 | +0,01 |
| 3 s Nachsetzen nach Ballverlust | 0,00 | +0,15 |
| Angreifen ab der Mittellinie | −0,13 | +0,07 |
| sofortige Läufe in die Tiefe nach Ballgewinn (`TRANSITION`) | −0,07 | +0,11 |

Keines hilft klar, deshalb bleibt alles unverändert.
