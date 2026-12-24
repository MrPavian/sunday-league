# FIS 2.0 – Stürmer: Kopfball aufs Tor (`HEAD_SHOT`)

Stand 2026-12-07. ROADMAP „Verhalten der Spielerrollen“ Punkt 2 (Stürmer), Nutzerentscheid „Strafraum bei Flanken“, dann
„Kopfball-Qualität messen“.

## A. Ausgangslage
Läufe in den Strafraum, Timing, Flanke in den Lauf und weniger Malus im Kopfballduell wurden schon am 2026-12-03 je 400 Spiele gemessen
– ohne Wirkung (`docs/BALANCING-QA-25-I7-KOPFBALL.md`). Die Angreifer kommen an den Ball; es fehlen Kopfbälle aus der Nähe, und aus
9–16 m trifft kaum einer.

Heute (Großfeld, `hdrdiag` 200 Spiele): Kopfballtore 0,06 je Spiel (2,4 % der Tore). Angreifer-Kopfbälle ≤ 16 m 1,7 je Spiel, davon
0,55 aus 0–9 m. Kopfbälle Richtung Tor: Torwart hält 38 %, Gegner 31 %, daneben 17 %, Tor 7,5 %. Vergleich Opta: 4,0 Kopfball-Schüsse je
Spiel, 1,6 aufs Tor, Verwertung etwa 12 % – also rund 0,5 Kopfballtore je Spiel.

## B. Schicht `HEAD_SHOT` (`src/sim/headshot.js`, Standard **aus**, Spielwerte)
- `place`: Ziel quer bis `place` · halbe Torbreite (vorher fest höchstens 2,0 m neben der Tormitte).
- `keep`: Anteil des Flankentempos, der beim Kopfball bleibt (vorher 0,75).

Neu `tests/headshot.test.js` (2 Tests): Schalter aus; `place` lenkt Kopfbälle weiter in die Ecken. Schalter aus: bitgleich.

## C. Messung (Großfeld, `hdrdiag` je 200 Spiele)

| | Tore | Kopfballtore | Tor je Kopfball Richtung Tor | Torwart hält | Tore nach Ecke |
|---|---|---|---|---|---|
| aus | 2,52 | 0,060 (2,4 %) | 7,5 % | 37,9 % | 7,4 % |
| `place` 0,8 | 2,62 | 0,055 (2,1 %) | 7,1 % | 40,0 % | 6,9 % |
| `place` 0,95 | 2,47 | 0,080 (3,2 %) | 11,0 % | 33,7 % | 6,3 % |
| `keep` 0,9 | 2,50 | 0,075 (3,0 %) | 8,7 % | 39,0 % | 7,1 % |
| `keep` 1,0 | 2,53 | 0,085 (3,4 %) | 11,0 % | 38,0 % | 7,1 % |

200 Spiele ergeben nur 11–17 Kopfballtore; die Unterschiede liegen im Rauschen.

## D. Ergebnis
Bessere Kopfbälle allein heben die Kopfballtore höchstens um etwa 0,02 je Spiel – der Abstand zu rund 0,5 je Spiel bleibt. Es fehlen
Kopfball-Abschlüsse überhaupt (1,7 statt 4 je Spiel, kaum aus der Nähe), und das hängt an Flanken (7,5 je Spiel, Premier League 22,4)
und an Ecken (2,9 je Spiel, echt 9,6–10,3). `HEAD_SHOT` bleibt aus; der Code bleibt.

**Nachtrag 2026-12-24:** mit neuen Werten und Torwart-Anteil eingeschaltet, siehe `TAKTIK-KERN-10-KOPFBALL.md`.

## E. Risiken
Mit Schalter aus keine.
