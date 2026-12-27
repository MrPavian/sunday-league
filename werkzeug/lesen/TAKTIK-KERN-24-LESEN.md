# Taktik-Kern 24: Aufbau über außen und Gegner lesen (Audit P2-11, 2026-12-27)

Schalter `WIDE_OUT` (`src/sim/wideout.js`) und `READ_OPP` (`src/sim/readopp.js`), beide nur Großfeld, @@STATUS@@. Aus = bitgleich wie vorher.
Test: `tests/lesen_aussen.test.js`.

## 1. Frage und Befund

Der Gegner soll wiederkehrende Muster erkennen und sich nach und nach darauf einstellen. Zuerst gemessen: Welche Muster gibt es? Vergleich mit
20 Spielen der A-League 2024/25 ([SkillCorner Open Data](https://github.com/SkillCorner/opendata), 1 Hz) und 190 Spielen der Premier League
2015/16 ([StatsBomb Open Data](https://github.com/statsbomb/open-data)), gleiche Rechnung, 28 Spiele der Simulation:

| | Spiel | echt |
|---|---|---|
| Ball kommt durch die Mitte (±11,3 m) ins letzte Drittel | 74 % | 20 % (SkillCorner), 23 % (StatsBomb) |
| … neben dem Strafraum | 9 % | 53 % |
| Pässe aus der Mitte (mittlere Zone) wieder in die Mitte | 86 % | 48 % |
| Ball in der Mitte: Außen vorn, Lage zum Ball | 7 m dahinter | 12 m davor |
| … Außenverteidiger | 27 m dahinter | 5 m davor |
| Ball nach vorn (3–10 s Ballbesitz) | 3,6–3,9 m/s | 1,5–1,7 m/s |
| Wer vorn in der 1. Hälfte die meisten Bälle hatte: Anteil danach (gleichmäßig wären 10 %) | 23 % | 12 % |

Zwei Muster also: Alles läuft durch die Mitte, und es läuft über einen Mann. Eine Seite, die der Gegner lesen könnte, gibt es ohne Trainerbefehl kaum.

Ursachen für die Mitte: Der Ballführende suchte den freien Mann nur bis 16 m (`ai/decide.js`), anspielbare Außen stehen echt im Mittel 29 m
entfernt. Und der Ball geht doppelt so schnell nach vorn wie echt; das ist der Preis von 2 × 4 Minuten mit echter Torzahl, die Mannschaft kommt
nicht so schnell nach.

## 2. Aufbau über außen (`WIDE_OUT`)

Im Aufbau (vom eigenen Strafraum bis kurz hinter die Mittellinie) sucht der Ballführende den freien Mann außen bis 34 m weit, die Außen im
Mittelfeld bieten sich 12 m vor dem Ball an. Alle Werte sind Spielwerte.

| Fassung (168 gleiche Spiele, gegen vorher) | durch die Mitte | Tore | Spiele mit 5+ Toren |
|---|---|---|---|
| vorher | 76 % | 2,65 | 14,9 % |
| überall auf dem Feld, Außen und Außenverteidiger vor | 60 % | −0,29 ± 0,17 | 9,5 % |
| dasselbe, doppelt so oft, auch von außen nach außen | 55 % | −0,36 ± 0,15 | 6,5 % |
| nur im Aufbau, Außenverteidiger rücken mit auf | 65 % | −0,36 ± 0,17 | 8,9 % |
| **nur im Aufbau, ohne Außenverteidiger** | 68 % | −0,10 ± 0,17 | 13,1 % |
| nur die Außen höher | 70 % | +0,06 ± 0,15 | 11,9 % |

(Anteil durch die Mitte aus je 14 Spielen, etwa ± 2,5 Prozentpunkte.) Mehr Breite kostet Tore und gerade die torreichen Spiele. Die echte Breite
ist im kurzen Format deshalb nicht erreichbar, ohne die Torverteilung zu ändern, die bleiben soll (Nutzervorgabe).

Bestätigt mit allen 744 Paarungen: Tore 2,61 → 2,60 (−0,02 ± 0,08), Chancenwert −0,06 ± 0,03, 0–1 Tore 26,3 → 27,4 % (echt 26,3), 5+ Tore
12,0 → 13,0 % (echt 13,0), Unentschieden 25,3 → 23,7 % (echt 26,5).

## 3. Gegner lesen (`READ_OPP`)

Jede Mannschaft zählt mit, wer beim Gegner in ihrer Hälfte an den Ball kommt. Ab 8 gesehenen Ballaktionen wächst der Verdacht, voll ist er nach 36
(etwa eine Halbzeit) und wenn ein Mann 36 % der Aktionen hat (gleichmäßig wären 10 %). Der wichtigste Mann bekommt dann einen Sonderbewacher aus
Abwehr oder Mittelfeld: erst 4 m, später 1 m Abstand, torseitig und halb im Passweg.

| 48 Spiele, gleiche Paarungen | wichtigster Mann der 1. Hälfte danach |
|---|---|
| vorher | 21,4 ± 1,1 % |
| mit Sonderbewacher (vier Fassungen: schnell, langsam, mehr im Passweg, mit Seite) | 16,2 / 18,0 / 18,5 / 19,5 % |
| echt | 12 % |

Die Fassungen unterscheiden sich nicht gesichert; genommen ist die langsame, weil sich der Gegner nach und nach einstellen soll.

**Verworfen: den Block zur bevorzugten Seite schieben.** Greift eine Mannschaft auf Befehl „links“ an (Anteil links 37–39 %), änderte das
Verschieben daran nichts (danach 43 %). Der Befehl selbst kostet schon ohne Lerneffekt: Tordifferenz −0,67 ± 0,20 (48 Spiele, ohne Befehl −0,04).

@@ENDE@@
