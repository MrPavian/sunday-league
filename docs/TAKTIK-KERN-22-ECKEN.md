# Taktik-Kern 22: Ecken wie im echten Spiel (Audit P1 Punkt 7b, 2026-12-26)

Schalter `CORNER_SET` (`src/sim/cornerset.js`), nur Großfeld, **aus** (Nutzerentscheid offen). Aus = bitgleich wie vorher.
Test: `tests/ecken_echt.test.js`.

## 1. Ausgangslage

Die Abwehr war nur bei 15 % der hohen Ecken zuerst am Ball (echt 54 %), der Torwart bei 36 % (echt 12 %). Zwei Ursachen:

| | Spiel | echt | Quelle |
|---|---|---|---|
| Angreifer im Strafraum beim Tritt | 3,4 (3 aufgestellt) | 5,5 | Metrica |
| Verteidiger im Strafraum beim Tritt | 4,8 (4 aufgestellt) | 9,0 | Metrica |
| Zielpunkt vor der Torlinie | 2–3,5 m | Median 5,5 m (Hälfte 3,5–7,4) | StatsBomb |

Metrica: 15 weite Ecken in nur zwei Spielen ([Sample Data](https://github.com/metrica-sports/sample-data)), also grob. StatsBomb: 895 hohe Ecken in
120 Spielen ([Open Data](https://github.com/statsbomb/open-data)).

## 2. Lösung

- **Besetzung (`place`):** 5 Angreifer laufen ein, jedem steht ein Verteidiger gegenüber, 4 weitere decken Räume vor dem Tor.
- **Zielorte (`aim`):** erster Pfosten 35 %, Mitte 47 %, langer Pfosten 18 % der hohen Ecken, wie die echten Landepunkte. 20 % bleiben kurz.
- **Raumdecker (`guard`, `go`):** bleiben in ihrem Raum und greifen den Ball an, wenn er höchstens 4 m daneben herunterkommt (Spielwert).
- **Torwart (`claim`):** läuft Ecken nur noch bis 3,5 m vor der Linie entgegen, sonst 5,5 m (Spielwert).
- **Kopfball der Angreifer (`duel`):** 0,8 statt 0,6 im Gedränge (Spielwert), Grund siehe Abschnitt 4.

## 3. Hohe Ecken (je 144 gleiche Spiele)

| | bisher | neu, `duel` 0,6 | neu, `duel` 0,8 | neu, `duel` 1 | echt |
|---|---|---|---|---|---|
| Verteidiger im Strafraum | 4,8 | 8,9 | 8,9 | 8,9 | 9,0 |
| Abwehr zuerst am Ball | 15 % | 32 % | 30 % | 30 % | 54 % |
| Torwart zuerst am Ball | 36 % | 23 % | 23 % | 23 % | 12 % |
| Angreifer köpft zuerst aufs Tor | 19 % | 17 % | 21 % | 23 % | 17 % |
| keiner, aus | 17 % | 12 % | 12 % | 11 % | 1 % |
| Tor binnen 8 s | 9,5 % | 3,6 % | 6,9 % | 7,2 % | 3,5 % |
| Tore nach hohen Ecken je Spiel | 0,17 | 0,07 | 0,13 | 0,14 | 0,26 |

Stufen auf dem Weg dorthin (Abwehr / Torwart zuerst am Ball): nur Besetzung 10 / 47 %, nur Zielorte 21 / 25 %, beides 26 / 31 %, mit angreifenden
Raumdeckern 27 / 30 % (Umkreis 7 m: 31 / 29 %), mit Torwart bis 3,5 m 32 / 23 % (bis 2,5 m: 32 / 24 %).

## 4. Torverteilung (504 gleiche Paarungen, sieben Spielweisen)

Ein kurzes Spiel hat nur 1,9 hohe Ecken, ein echtes 7,5. Mit der echten Torquote je Ecke fallen deshalb zu wenige Tore nach Ecken je Spiel, und Spiele
mit vielen Toren werden seltener. Darum köpfen die Angreifer im Gedränge besser (`duel` 0,8).

| | bisher | neu, `duel` 0,6 | neu, `duel` 0,8 | echt (1.517 Spiele) |
|---|---|---|---|---|
| Tore je Spiel | 2,63 | 2,55 (−0,08 ± 0,07) | 2,59 (−0,04 ± 0,08) | 2,63 |
| 0–1 Tore | 29,0 % | 30,0 % | 30,0 % (+1,0 ± 2,3) | 26,3 % |
| 5 und mehr Tore | 13,3 % | 10,5 % | 11,1 % (−2,2 ± 1,6) | 13,0 % |
| Unentschieden | 23,8 % | 22,2 % | 21,0 % (−2,8 ± 2,2) | 26,5 % |
| ein Tor Abstand | 39,7 % | 43,7 % | 44,4 % (+4,8 ± 2,8) | 36,8 % |

Die Stärke der Spielweisen ändert sich nicht (Tordifferenz je Spielweise höchstens 1,1 Standardfehler). Keine der Änderungen mit `duel` 0,8 ist gesichert.
