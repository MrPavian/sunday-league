# Taktik-Kern 26: Schiedsrichter – Stellungsspiel und Sicht (Audit P2-12, 2026-12-27)

Schalter `REF_VIEW` (`src/sim/refview.js`), alle Plätze mit Schiri (Halle, Rasen-, Sportplatz, Großfeld). Aus = bitgleich wie vorher. Teilschalter
`place` (Stellung) und `sight` (Sicht). Test: `tests/schiri_sicht.test.js`.

## 1. Befund (je 96 Spiele)

Der Schiri lief dem Ball auf einen Punkt 5 m schräg dahinter nach, durch Spieler und Ball hindurch, und sah Fouls auch durch andere Spieler.

| | Halle | Rasenplatz | Sportplatz | Großfeld |
|---|---|---|---|---|
| gelaufen je Spiel | 603 m | 1167 m | 2098 m | 2267 m |
| über 5 m/s | 18 % | 35 % | 53 % | 64 % |
| Ball näher als 2 m | 2,4 s | 4,2 s | 4,9 s | 3,7 s |
| Spieler näher als 0,7 m | 2,9 s | 6,0 s | 8,2 s | 7,1 s |

Verdeckte Sicht (ein Spieler auf der Linie, Großfeld 10 % der Foulszenen) änderte nichts: gesehen 53 % statt im Schnitt 70 %, nur weil er dann
weiter weg stand.

Echt: 9–12 km in 90 Minuten ([Übersicht aus 14 Studien](https://pmc.ncbi.nlm.nih.gov/articles/PMC11759383)), davon die Hälfte der Zeit gehend
und 15 % stehend ([Brasilien, 29 Spiele](https://pmc.ncbi.nlm.nih.gov/articles/PMC3761902)); die wenigsten Fehler im Mittelfeld aus 11–15 m,
Blickwinkel möglichst quer, nie weiter als 20 m weg ([Johansen & Erikstad 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC7820113) mit den dort
zitierten Arbeiten; eine davon fand keinen Einfluss des Blickwinkels).

## 2. Lösung

- **Stellung:** Dreimal je Sekunde vergleicht er zwölf Stellen rund um den Ball und seine eigene: richtiger Abstand, quer zum Zweikampf, freie
  Sicht, wenig Weg, auf der Diagonale, eher hinter dem Angriff, nicht in der Flugbahn des Balls. Er geht, trabt oder läuft je nach Weg, weicht
  Ball und Spielern aus und schaut im Lauf nach vorn, sonst zum Ball. Bei Ecken schaut er auf das Gedränge vor dem Tor.
- **Sicht:** Steht ein Spieler in der Sichtlinie, sinkt die Chance auf gut ein Drittel (0,35), beim Blick längs auf beide Spieler auf 0,7. `lift`
  (1,28) gleicht das aus, damit insgesamt gleich viele Fouls gepfiffen werden. Spielwerte.

## 3. Ergebnis (je 96 Spiele, vorher → nachher)

| | Halle | Rasenplatz | Sportplatz | Großfeld |
|---|---|---|---|---|
| gelaufen je Spiel | 603 → 358 m | 1167 → 794 m | 2098 → 1631 m | 2267 → 1771 m |
| über 5 m/s | 18 → 3 % | 35 → 12 % | 53 → 26 % | 64 → 31 % |
| Ball näher als 2 m | 2,4 → 1,8 s | 4,2 → 2,9 s | 4,9 → 2,5 s | 3,7 → 1,3 s |
| Fouls gesehen | 73 → 71 % | 76 → 75 % | 75 → 74 % | 70 → 75 % |
| … bei verdeckter Sicht | 60 → 27 % | 73 → 36 % | 53 → 39 % | 53 → 36 % |
| Pfiffe je Spiel (± 0,2) | 1,71 → 1,59 | 2,95 → 3,04 | 4,15 → 3,94 | 3,21 → 3,38 |
| Karten (± 0,1) | 0,48 → 0,50 | 0,78 → 0,80 | 1,14 → 1,24 | 0,98 → 0,97 |
| Elfmeter (± 0,05) | 0,09 → 0,08 | 0,10 → 0,10 | 0,12 → 0,09 | 0,26 → 0,24 |

Abstand zum Foul auf dem Großfeld im Mittel 11,2 → 12,9 m. Er läuft auf dem Großfeld je Minute immer noch etwa doppelt so viel wie echt; der
Ball ist im kurzen Spiel auch etwa doppelt so schnell unterwegs (Taktik-Kern 24).

## 4. Weiter (Nutzerwunsch 2026-12-27)

Assistenten an der Linie, vierter Offizieller und VAR in den höheren Ligen: Audit P2-12 (b) bis (d).
