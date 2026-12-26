# Taktik-Kern 22: Ecken wie im echten Spiel (Audit P1 Punkt 7b, 2026-12-26)

Schalter `CORNER_SET` (`src/sim/cornerset.js`), nur Großfeld, **eingeschaltet (Nutzerentscheid 2026-12-26)**. Aus = bitgleich wie vorher.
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

- **Besetzung (`place`, `backs`):** 6 Angreifer laufen ein, darunter die zwei kopfballstärksten Verteidiger; jedem steht ein Verteidiger gegenüber,
  3 weitere decken Räume vor dem Tor. Auch in den echten Ecken bleibt meist nur ein Feldspieler weiter als 30 m vom Tor weg (Metrica).
- **Zielorte (`aim`):** erster Pfosten 35 %, Mitte 47 %, langer Pfosten 18 % der hohen Ecken, wie die echten Landepunkte. 20 % bleiben kurz.
- **Raumdecker (`guard`, `go`):** bleiben in ihrem Raum und greifen den Ball an, wenn er höchstens 4 m daneben herunterkommt (Spielwert).
- **Torwart (`claim`):** läuft Ecken nur noch bis 3,5 m vor der Linie entgegen, sonst 5,5 m (Spielwert).
- **Kopfball der Angreifer (`duel`):** 0,8 statt 0,6 im Gedränge (Spielwert), Grund siehe Abschnitt 4.

## 3. Hohe Ecken (je 144 gleiche Spiele)

Fassung A: 5 Angreifer ohne Verteidiger, 4 Raumdecker. Fassung B: 6 Angreifer mit zwei Verteidigern, 3 Raumdecker. **Endfassung:** wie B, aber die
Raumdecker stehen nicht mehr auf dem Platz eines Manndeckers (kleinster Abstand zweier Verteidiger 0,55 → 1,9 m, im Fünfer 5,0 → 3,0 Verteidiger,
echt 3,3).

| | bisher | A, `duel` 0,6 | A, `duel` 0,8 | B, `duel` 0,8 | **Endfassung** | echt |
|---|---|---|---|---|---|---|
| Angreifer im Strafraum | 3,4 | 4,0 | 4,0 | 6,1 | **6,1** | 5,5 |
| Verteidiger im Strafraum | 4,8 | 8,9 | 8,9 | 9,0 | **8,9** | 9,0 |
| Abwehr zuerst am Ball | 15 % | 32 % | 30 % | 32 % | **28 %** | 54 % |
| Torwart zuerst am Ball | 36 % | 23 % | 23 % | 23 % | **29 %** | 12 % |
| Angreifer köpft zuerst aufs Tor | 19 % | 17 % | 21 % | 23 % | **20 %** | 17 % |
| keiner, aus | 17 % | 12 % | 12 % | 10 % | **10 %** | 1 % |
| Tor binnen 8 s | 9,5 % | 3,6 % | 6,9 % | 9,0 % | **8,2 %** | 3,5 % |
| Tore nach hohen Ecken je Spiel | 0,17 | 0,07 | 0,13 | 0,17 | **0,17** | 0,26 |

Stufen auf dem Weg zu A (Abwehr / Torwart zuerst am Ball): nur Besetzung 10 / 47 %, nur Zielorte 21 / 25 %, beides 26 / 31 %, mit angreifenden
Raumdeckern 27 / 30 % (Umkreis 7 m: 31 / 29 %), mit Torwart bis 3,5 m 32 / 23 % (bis 2,5 m: 32 / 24 %).

## 4. Torverteilung (744 gleiche Paarungen, sieben Spielweisen)

Ein kurzes Spiel hat nur 1,9 hohe Ecken, ein echtes 7,5. Mit der echten Torquote je Ecke fallen deshalb zu wenige Tore nach Ecken je Spiel, und Spiele
mit vielen Toren werden seltener (Fassung A). Darum köpfen die Angreifer im Gedränge besser (`duel` 0,8), und zwei Verteidiger gehen mit (Fassung B).

| | bisher | A, `duel` 0,8 | B, `duel` 0,8 | **Endfassung** | echt (1.517 Spiele) |
|---|---|---|---|---|---|
| Tore je Spiel | 2,69 | 2,60 (−0,10 ± 0,06) | 2,67 | **2,62** (−0,08 ± 0,06) | 2,63 |
| 0–1 Tore | 27,6 % | 28,5 % | 25,9 % | **27,6 %** (0,0 ± 1,9) | 26,3 % |
| 5 und mehr Tore | 14,2 % | 11,6 % (−2,7 ± 1,4) | 14,2 % | **13,6 %** (−0,7 ± 1,3) | 13,0 % |
| Unentschieden | 22,2 % | 23,0 % | 24,6 % | **24,3 %** (+2,2 ± 2,0) | 26,5 % |
| ein Tor Abstand | 39,1 % | 41,4 % | 37,1 % | **39,7 %** (+0,5 ± 2,3) | 36,8 % |
| 4 und mehr Tore Abstand | 5,2 % | 5,1 % | 5,5 % | **4,4 %** (−0,8 ± 0,9) | 6,3 % |
| Chancenwert je Spiel | 1,89 | 1,82 (−0,08 ± 0,02) | 1,88 | **1,92** (+0,03 ± 0,02) | |

Die Endfassung hält die Verteilung, keine Änderung ist gesichert. Die Stärke der Spielweisen ändert sich nicht (Tordifferenz höchstens 1,2
Standardfehler). Offen: Die Abwehr ist weiter seltener zuerst am Ball als echt (28 gegen 54 %), der Torwart öfter (29 gegen 12 %).

## 5. Tests

Mit der neuen Ecke scheiterten drei Tests knapp, die keine Ecken prüfen. Nachgemessen (alte → neue Ecke): Befehl „Sicher“ +13,7 → +11,6 % Pässe
(96 Spiele, Unterschied −2,2 ± 1,6), „Tief stehen“ +13,9 → +12,2 % (48 Spiele, je ± 2,2), „Frei durch“ −66 → −65 % Abspiele (24 Spiele). Kein
Unterschied ist gesichert. Mit Zustimmung des Nutzers spielen sie mehr Spiele (`sicher`, `tiefstehen` 24 statt 14, `freidurch` 8 statt 4), die
Schwellen bleiben.
