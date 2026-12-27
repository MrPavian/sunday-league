# Taktik-Kern 23: Gegenspieler aufnehmen – Mann- und Raumdeckung (Audit P1-7, 2026-12-27)

Schalter `MAN_MARK` (`src/sim/manmark.js`), nur Großfeld, **eingeschaltet (Nutzerentscheid 2026-12-27)**. Aus = bitgleich wie vorher.
Test: `tests/deckung_mann.test.js`.

## 1. Ausgangslage

Jeder Verteidiger deckte nur den Gegner, der gerade bei seinem Raumpunkt stand; danach zogen die gemeinsame Linie und das Zurückfallen alle auf
eine Höhe. Eine Zuordnung zu einem Gegenspieler gab es nicht. Verglichen mit 20 Spielen der australischen A-League 2024/25 (Laufdaten von
[SkillCorner Open Data](https://github.com/SkillCorner/opendata), 1 Hz, geordnete Verteidigung ab 3 s nach dem Ballwechsel, gleiche Rechnung):

| | Spiel | echt |
|---|---|---|
| Ball im Angriffsdrittel: Angreifer im Strafraum ohne Gegner binnen 3 m | 56 % | 38 % |
| … ohne Gegner binnen 5 m | 27 % | 13 % |
| … nächster Gegner steht näher am Tor (torseitig) | 41 % | 69 % |
| Gegner baut im eigenen Drittel auf: Abstand zur Anspielstation (Mittel der Mediane) | 10,2 m | 6,5 m (je Mannschaft 5,6–7,3) |
| … Anspielstationen mit Gegner binnen 4 m | 15 % | 28 % |
| … nächster Gegner am Ballführenden | 6,2 m | 8,0 m |

Das Spiel jagte also mehr den Ball und deckte weniger den Mann. Spieler außerhalb des Fernsehbilds sind in den echten Daten geschätzt; im Strafraum
zählen nur Angreifer, die im Bild waren.

## 2. Lösung

- **Im eigenen Strafraum (`box`, alle Spielweisen):** Ball näher als 35 m am eigenen Tor – Abwehr- und Mittelfeldspieler nehmen den nächsten freien
  Angreifer vor dem Tor auf, 1,2 m torseitig und 0,4 s seines Laufs voraus, und bleiben bei ihm (`keep`).
- **Beim Aufbau des Gegners (`press`, je Spielweise):**

| Spielweise | Zugeteilte Spieler | Abstand | wo |
|---|---|---|---|
| Pressing | bis 7, zwei Verteidiger bleiben hinten | 1,5 m (eng am Mann) | ab 1/6 der gegnerischen Hälfte |
| Offensiv | bis 4, die Kette bleibt stehen | 4 m | gegnerisches Drittel |
| Kurzpass | bis 3, die Kette bleibt stehen | 5 m | gegnerisches Drittel |
| Ausgewogen, Flügelspiel, Konter, Mauern | keine | Raumdeckung wie bisher | – |

Alle Werte sind Spielwerte, gemessen gegen die Tabelle oben.

## 3. Weg dorthin (je 168 gleiche Spiele, Änderung gegen vorher)

| Fassung | Tore | xG | 0–1 Tore | 5+ Tore | |
|---|---|---|---|---|---|
| vorher | 2,58 | 1,87 | 29 % | 14 % | |
| nur Strafraum | −0,08 ± 0,16 | −0,11 ± 0,06 | 28 % | 11 % | kostet torreiche Spiele |
| Strafraum und ein Angreifer mehr (`fillN`) | −0,15 ± 0,16 | −0,15 ± 0,05 | 32 % | 14 % | kommt nicht im Strafraum an |
| nur Zustellen, alle Spielweisen | +0,55 ± 0,16 | +0,32 ± 0,07 | 13 % | 21 % | zu viele Tore |
| beides, alle Spielweisen, Abwehr geht mit | +0,68 ± 0,17 | +0,36 ± 0,06 | 15 % | 21 % | Löcher hinten |
| beides, alle Spielweisen, Kette bleibt | +0,29 ± 0,15 | +0,12 ± 0,06 | 18 % | 13 % | |
| **beides, Zustellen nur Pressing, Offensiv, Kurzpass** | +0,08 ± 0,16 | +0,02 ± 0,06 | 26 % | 15 % | Endfassung |

Die Abstände aller Spielweisen träfen die echten Werte, wenn alle zustellen; das kostet aber die knappen Spiele. Deshalb bleiben vier Spielweisen
beim Aufbau des Gegners lockerer als echt (9–11 m).

## 4. Ergebnis (744 gleiche Spiele)

| | vorher | mit Deckung | echt |
|---|---|---|---|
| Tore je Spiel | 2,62 | 2,61 (−0,00 ± 0,08) | 2,63 |
| xG je Spiel | 1,92 | 1,88 (−0,04 ± 0,03) | |
| 0 oder 1 Tor | 27,6 % | 26,3 % | 26,3 % |
| 5 und mehr Tore | 13,6 % | 12,0 % | 13,0 % |
| Unentschieden | 24,3 % | 25,3 % | 26,5 % |
| 1 Tor Abstand | 39,7 % | 39,4 % | 36,8 % |
| 4 und mehr Tore Abstand | 4,4 % | 4,8 % | 6,3 % |
| Angreifer im Strafraum ohne Gegner binnen 3 m (28 Spiele) | 56 % | 38 % | 38 % |
| torseitig (28 Spiele) | 41 % | 55 % | 69 % |

Stärke der Spielweisen (Tore je Spiel gegen alle anderen, ± 0,10–0,14): Pressing +0,54 → +0,29, Offensiv +0,33 → +0,46, Ausgewogen +0,22 → −0,03,
Kurzpass −0,09 → −0,32, Flügelspiel −0,07 → −0,26, **Konter −0,44 → −0,20, Mauern −0,27 → +0,03**. Nach xG liegen sie enger beieinander als vorher
(+0,57 … −0,28 → +0,43 … −0,20).

Nebenwirkungen (je 24 Spiele): Kraft am Ende 79 → 77 %, Fouls 3,8 → 3,6, Laufweg gleich; Mitspieler näher als 0,6 m 9,1 → 8,6 s je Spiel.

## 5. Nebenbefund: Angriffe enden zu früh

Ab 38 m vor dem Tor behält eine echte Mannschaft den Ball noch 9,9 s, im Spiel 4,5 s; nach 10 s sind echt 21 % der Angriffe noch im Gang, im Spiel 1 %.
Die Angreifer laufen dagegen rechtzeitig ein (nach 4 s 0,91 im Strafraum, echt 0,79). Zum Teil ist das gewollt: Ein Spiel dauert 2 × 4 min und hat
trotzdem 2,6 Tore, die Chancen kommen also gut zehnmal so dicht wie echt (`TAKTIK-KERN-05-KERN.md` Abschnitt 8). Länger gehaltene Angriffe kosteten
dort Chancen (B2 `secure.strict`: xG 0,77 → 0,49). Ein neuer Versuch gehört zu Teil 4D und müsste die Torverteilung halten.

## 6. Tests

Mit der neuen Deckung scheiterte ein Test knapp: `nachruecken` (Mittelfeld steht beim Führen näher am Ball, `PUSH_AHEAD`), Summe über 6 Spiele 48,25
gegen 48,11 m. Nachgemessen (48 Spiele): Das Nachrücken bringt −1,3 ± 0,2 m, mit alter Deckung −1,7 ± 0,2, Unterschied 0,35 ± 0,27 nicht gesichert.
Mit Zustimmung des Nutzers spielt der Test 12 statt 6 Spiele, die Bedingung bleibt.
