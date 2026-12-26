# Taktik-Kern 18: Mehr Flanken und Kopfbälle – gemessen, nicht übernommen (2026-12-26)

Großfeld. Am Spiel ist nichts geändert. Hier steht, was echt anders ist, was versucht wurde und warum es verworfen ist.

Quellen für „echt“: [StatsBomb Open Data](https://github.com/statsbomb/open-data), 120 Spiele (WM 2022, EM 2024, Premier League 2015/16), dazu
Standbilder aus 28–64 Spielen. Echte Spiele haben 171 Ballbesitze, unsere rund 75; Zahlen je Spiel sind deshalb auf 80 Ballbesitze umgerechnet.

## 1. Vergleich

| je 80 Ballbesitze | echt | Spiel |
|---|---|---|
| hohe Flanken | 8,1 | 3,3 |
| Ecken | 3,5 | 2,3 |
| Kopfbälle aufs Tor | 1,95 | 1,1–1,3 |
| Kopfballtore | 0,18 | 0,13 |
| Aktionen im letzten Drittel: Mitte / Halbraum / Flügel | 20 / 32 / 48 % | 73 / 16 / 11 % |

**Ursache:** Der Ball wechselt bei 2 × 4 min etwa alle 6 s den Besitzer. Die Abwehr steht deshalb selten (6,5 statt 9,7 Verteidiger hinter dem Ball),
und der Weg durch die Mitte ist offen. Echte Mannschaften spielen über außen, weil die Mitte zu ist.

## 2. Mehr Spiel über außen

816 gleiche Paarungen, Unterschied zum Stand `b5ce6d8`:

| je Spiel | Pässe nach außen, Laufwege, Flanke in den Lauf (8000–8815) | nur Laufwege und Flanke (10000–10815) |
|---|---|---|
| Kopfbälle aufs Tor | +0,28 ± 0,06 | −0,03 ± 0,05 |
| Kopfballtore | +0,04 ± 0,02 | +0,01 ± 0,02 |
| Tore | **−0,32 ± 0,07** | +0,09 ± 0,08 |
| Chancenwert | −0,21 ± 0,03 | 0,00 ± 0,03 |
| Spiele mit 0 oder 1 Tor | 18,4 → 27,0 % | 22,7 → 20,0 % |

Je 192 Paarungen: Jede Fassung mit zusätzlichen Pässen nach außen verliert Chancenwert (−0,17 bis −0,26 ± 0,07). Ohne sie gibt es nicht mehr
Kopfbälle. In allen geprüften Fassungen kosten mehr Kopfbälle also Tore.

Lehre: Aus 96 Paarungen sah die Fassung wie +0,14 Tore aus, aus 192 sahen die Laufwege wie +0,18 Kopfbälle aus. Beides war Zufall.

## 3. Torwart bei Ecken

Der Torwart fängt bei uns 35 % der hohen Ecken ab, echt sind es 12 % (895 Ecken). Die Vermutung, dadurch gingen Kopfbälle verloren, stimmt nicht:

| je Ecke | echt | Spiel | Torwart greift nur bei 30 % der Ecken ein, die er erreicht |
|---|---|---|---|
| Kopfbälle aufs Tor | 0,23 | 0,23 | 0,25 |
| Kopfballtore | 0,013 | 0,033 | 0,056 |
| Tor nach der Ecke | 3,5 % | 6,6 % | 8,2 % |
| erster Kontakt Abwehr | 54 % | 15 % | 14 % |

Die rechte Spalte stammt aus 96 Spielen (232 Ecken), ihr Unterschied zum heutigen Spiel ist nicht gesichert. 816 Paarungen (10000–10815) zeigen keine
Wirkung: Kopfbälle aufs Tor 0,00 ± 0,04, Kopfballtore +0,02 ± 0,02, Tore 0,00 ± 0,06, 0:0 +1,6 ± 1,0 %, keine Spielweise verschoben. **Verworfen**, der
Nutzerentscheid vom 2026-10-29 (`KEEPER_CLAIM`) bleibt.

Die Zahl der Kopfbälle je Ecke stimmt schon; zu wenige sind es, weil es weniger Ecken gibt. **Offen:** Bei Ecken ist die Abwehr zu selten zuerst am Ball
(15 statt 54 %), und aus Ecken fallen eher zu viele Tore.

## 4. Ebenfalls geprüft und verworfen

- Spieler schätzen Chancen nach dem neuen Chancenwert ein: nicht mehr Kopfbälle.
- Ballführer außen ziehen zu oft nach innen: stimmt nicht, 96 % bleiben außen.
- Freistöße hoch in den Strafraum: höchstens +0,02 Kopfbälle je Spiel (4,4 statt 12 Fouls je Spiel).
