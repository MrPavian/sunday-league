# Balancing & Simulation QA – 25. I7/I14 KOPFBALL AUF DEM GROSSFELD (Diagnose)

Stand 2026-12-03. Punkte „Später“ aus `docs/BALANCING-QA-05-PROPOSAL.md`: I7 (Kopfball-Abschlüsse selten) und I14 (Kopfball ohne Wirkung).
Nutzerentscheide 2026-12-03: nur Großfeld, dann „Strafraum-Läufe bauen“. **Ergebnis: keine Spieländerung**, drei Schalter aus.

## 1. Vergleich

Premier League: 13,3 % (2019/20, Tiefstwert) bis 19,3 % (2010/11, Höchstwert) aller Tore per Kopf (Opta, premierleague.com
„Season trends: Headed goals drop despite rise of target men“ und „What are the biggest trends from 2025/26 so far?“). Verwertung von
Kopfbällen 9,6 % (The Analyst, „Chances created from headers more valuable than you think“). Für Amateure keine Zahl; Ziel 10–15 %
(Spielwert, unter den Profis).

## 2. Befund (Großfeld, Niveau 5, 400 Spiele, KI gegen KI)

| | je Spiel |
|---|---|
| Tore / davon Kopf | 2,58 / 0,09 (3,5 %) |
| Flanken (davon hoch) | 7,6 (5,1) |
| Kopfbälle / aufs Tor | 9,3 / 1,01 |
| Tor je Kopfball aufs Tor | 8,9 % (echt ≈ 9,6 %) |

Was aus einer Flanke wird: Angreifer köpft aufs Tor 10 %, Angreifer köpft weg vom Tor 15 %, Verteidiger köpft 9 %, Torwart 13 %,
Angreifer am Fuß 12 %, Verteidiger am Fuß 13 %, Aus oder kein Kontakt 26 %. Eine Flanke fliegt im Median 1,5 s und landet 8,5 m vor der
Grundlinie, 6 m neben der Mitte; der nächste Angreifer ist dann noch 5 m weg.

## 3. Versuche (alle Schalter jetzt **aus**)

| Schalter | Wirkung | Kopfballtore je Spiel | Kopfbälle aufs Tor |
|---|---|---|---|
| ohne | | 0,09 | 1,01 |
| `BIG_CROSS` ×1,5 (`sim/ai.js`) | häufiger flanken | 0,07 | 0,98 |
| `BIG_CROSS` ×2,5 | Flanken 7,6 → 9,9 | 0,09 | 1,13 |
| `HEAD_REACH` +2 m (`sim/actions.js`) | aufs Tor köpfen bis 15 m | 0,08 | 1,24 |
| `HEAD_REACH` +4 m | bis 17 m | 0,08 | 1,45 |
| `BOX_ATTACK` n 2 / 3 (`sim/ai.js`) | Läufe in die Zonen erster/zweiter Pfosten, Elfmeterpunkt | 0,07 / 0,09 | 1,12 / 1,10 |
| `BOX_ATTACK` + Flanke auf erreichbare Zone | | 0,08 / 0,09 | 1,11 / 1,02 |
| `BOX_ATTACK` mit Lückensuche n 2 / 3 (Nutzerhinweis: Räume suchen, in Schnittstellen sprinten) | freie Stelle 4–12 m vor dem Tor, vor der Flanke onside, Flanke auf den freiesten Läufer | 0,07 / 0,07 | 1,10 / 0,93 |

Je 400 Spiele; keiner bewegt die Kopfballtore über das Rauschen.

## 4. Wo es scheitert

20 Spiele ohne Schalter: 135 Flanken, 108 mit Ball in Kopfhöhe (1,3–2,7 m), bei 53 ein Angreifer näher als 1 m, 44 Kopfbälle von
Angreifern (≈ 2,2 je Spiel). Die Angreifer kommen an den Ball – die Bewegung ist nicht der Engpass. Nur gut die Hälfte ihrer Kopfbälle
geht aufs Tor (≈ 1,0 je Spiel): der Rest wird gestreift oder verfehlt (`HEAD_CLEAN`, unter Bedrängnis × 0,6). Saubere Kopfbälle aufs
Tor werden zu 8,9 % verwandelt.

## 5. Malus bei Flanken (Nutzerentscheid 2026-12-03 „Malus bei Flanken senken“)

`CROSS_DUEL` (`sim/actions.js`, aus): Bei Flanken aus dem Spiel auf dem Großfeld gilt statt 0,6 ein eigener Faktor im Kopfballduell;
Ecken (bis 4 s) bleiben. Zusammen mit `BOX_ATTACK` n 2, je 400 Spiele:

| | Tore | Kopfballtore | Kopfbälle aufs Tor | Tor aus Ecke |
|---|---|---|---|---|
| ohne | 2,58 | 0,09 (3,5 %) | 1,01 | 7,0 % |
| Faktor 0,8 | 2,33 | 0,07 (3,1 %) | 1,11 | 6,7 % |
| Faktor 1,0 (kein Malus) | 2,34 | 0,07 (3,1 %) | 1,13 | 6,9 % |

Der Schalter greift (in 10 Spielen bei 32 von 93 Kopfbällen), ändert aber fast nichts – der Malus ist nicht der Engpass. Mit
`BOX_ATTACK` fallen insgesamt eher weniger Tore (2,33 statt 2,58; Mittelfeldspieler verlassen ihre Räume).

## 6. Kette jedes Angreifer-Kopfballs (Nutzerentscheid „Genaue Kette messen“)

400 Spiele, 2 070 Angreifer-Kopfbälle in der gegnerischen Hälfte (5,2 je Spiel; 1 264 davon über 16 m, meist nach langen Bällen):

| Abstand | Kopfbälle | aufs Tor | Tore | Tor je Kopfball aufs Tor |
|---|---|---|---|---|
| 0–6 m | 54 | 36 | 6 | 17 % |
| 6–9 m | 216 | 121 | 22 | 18 % |
| 9–12 m | 261 | 171 | 5 | 3 % |
| 12–16 m | 275 | 72 | 3 | 4 % |

Kopfbälle aufs Tor (403): Torwart hält 36 %, Gegner klärt 27 %, daneben 19 %, Tor 9 %. Aus der Nähe trifft das Spiel gut; es kommen zu
wenige Kopfbälle aus der Nähe zustande (StatsBomb: 95 % der Kopfbälle aus der Breite des Fünfers).

`BOX_ATTACK` mit Lücken nur 5–8 m vor dem Tor und höchstens 0,8 Torbreiten zur Seite (`depth`, `width`): Kopfballtore 0,10 (n 2) /
0,09 (n 3) je Spiel; die Kopfbälle rücken nicht näher (0–6 m 49, 6–9 m 240, 9–12 m 252, 12–16 m 221). Die Flanke landet dort, wohin
der Läufer läuft (`pass` mit `through`), wird aber vorher abgefangen oder auf dem Weg geköpft.

## 7. Weg jeder Flanke (Nutzerentscheid „Flugbahn verfolgen“)

200 Spiele je Lauf, Großfeld N5. Abstände zum Tor (Median):

| | Flanken | Schütze | Kopfhöhe erreicht | Landepunkt | Erstkontakt Angreifer / Verteidiger / Torwart / keiner |
|---|---|---|---|---|---|
| ohne Schalter | 1 480 | 31,8 m | 11,7 m | 13,8 m | 32 / 31 / 27 / 8 % |
| `BOX_ATTACK` nah (5–8 m) | 1 546 | 31,3 m | 11,1 m | 13,6 m | 28 / 31 / 29 / 11 % |
| dazu Flanke in die Lücke selbst | 1 486 | – | 9,2 m | 10,5 m | 23 / 26 / 41 / 8 % |

- Verteidiger kommen meist früh dran (Median 19 m vor dem Tor, flach); der Torwart meist am Boden (Höhe 0,1 m, 1,5 m vor dem Tor) –
  Flanken, die keiner erreicht und die ihm zurollen.
- Gefunden: Der Laufpunkt des Läufers ist bis zur Flanke auf die Abseitslinie gekürzt, die Flanke zielte darauf (Kopfhöhe 11–12 m).
  Mit dem Schalter geht sie jetzt in die Lücke selbst (`crossInto`, Abseits zählt beim Abspiel). Dann kommt sie bei 9,2 m auf
  Kopfhöhe – aber der Läufer ist zu spät, der Ball rollt zum Torwart (41 %). Kopfballtore 0,08 je Spiel, Tore 2,40.
- Abfangen in der Luft (`KEEPER_CLAIM`) ist ein früherer Nutzerentscheid (2026-10-29, weniger Kopfballtore in Kauf genommen).

## 8. Timing der Läufe (Nutzerentscheid „Timing der Läufe“; Hinweis: Stürmer startet auch mal zu früh, Abwehr stellt ins Abseits)

Gemessen: Der Ball ist nach 1,1 s auf Kopfhöhe, der Adressat dann im Median 3,5 m entfernt (≤ 1 m nur bei 5 % der Flanken).
`BOX_ATTACK.lead` (`sim/ai.js` timedCross, `sim/actions.js` tryExecute): Der Flankende holt lead s aus, die Läufer starten mit dem
Ansetzen in die Lücke ohne an der Abseitslinie zu warten (Reaktion gestreut, jitter 0,25 s), die Abwehr rückt mit Chance 0,2 heraus
(LINES-Schritt). Je 400 Spiele:

| | Tore | Kopfballtore | Kopfbälle aufs Tor | Flanken | Abseits | Tor aus Ecke |
|---|---|---|---|---|---|---|
| ohne | 2,58 | 0,09 | 1,01 | 7,6 | 10,5 | 7,0 % |
| lead 0,3 s | 2,42 | 0,07 | 1,00 | 7,1 | 10,3 | 6,7 % |
| lead 0,6 s | 2,58 | 0,07 | 1,08 | 6,5 | 10,0 | 7,7 % |

Ohne Wirkung. Nebenbefund: **10,5 Abseits je Spiel** auf dem Großfeld (Profis rund 3–5, Quelle noch zu prüfen) – eigener Punkt.

## 9. Offen

Die Engpässe liegen tiefer: Wer den hohen Ball zuerst erreicht (Torwart und Verteidiger nehmen 35 %), und wie oft ein Kopfball sauber
getroffen wird (`HEAD_CLEAN`, Bedrängnis-Faktor 0,6 „gewählt, nicht gemessen“). Beides wurde auf die Torquote nach Ecken eingemessen
(real 2–5 %) – eine Änderung dort wirkt auch auf Ecken. I7/I14 bleiben offen.
