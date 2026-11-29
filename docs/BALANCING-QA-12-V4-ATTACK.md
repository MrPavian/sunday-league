# Balancing & Simulation QA – 12. V4 Torentstehung auf dem Großfeld (Abschnitt B)

Stand 2026-11-29. Freigabe: Nutzer 2026-11-29 (Abschnitt B; nach V1: „V1 aus, erst Angriff (V4)“). Befund I2 (Torarmut). **Alle
Schalter im Spiel aus.**

## 1. Wo Angriffe versanden

`scripts/qa-attack.mjs` (neu, nur Messung): je Mannschaft Ballbesitzphasen (Wechsel der letzten Berührung wie `sim/stats.js`),
Eintritte ins letzte Drittel und in den Strafraum, Seitenwechsel, Steilpässe, Flanken, Schüsse, Tore. Je Platz zwei verschiedene
Grundkader je Spiel (wie `scripts/qa-regress.mjs`). V1 aus: je 120 Spiele (240 Mannschaften); V1 an (pull 0,45): ebenso.

| Platz | V1 | Drittel-Eintritte | davon Strafraum | Schüsse je Strafraum-Eintritt | Schüsse | Tore | Seitenwechsel |
|---|---|---|---|---|---|---|---|
| 5er | aus | 21,5 | 62 % | 0,96 | 12,7 | 1,81 | 0,3 |
| 7er | aus | 23,4 | 63 % | 0,80 | 11,8 | 1,48 | 3,9 |
| Großfeld | aus | 20,3 | **50 %** | **0,68** | 6,9 | 0,75 | **0,8** |
| Großfeld | 0,45 | 15,1 | 43 % | 0,65 | 4,2 | 0,50 | 1,0 |

Schussorte auf dem Großfeld (27 091 Schüsse aus den Läufen nach B1, `docs/BALANCING-QA-04-ATTRIBUTES.md` 5): **32 % aus dem
Strafraum**, 46 % aus 25–30 m; Torquote im Strafraum 25 %, außerhalb 7,4 %. Premier League 2024/25 (Opta Analyst, „Premier League
2024/25 shot data“): 68 % aus dem Strafraum, Torquote 14,7 % bzw. 4,2 %. Schüsse je Mannschaft echt 11,6–13,0 (football-data.co.uk
2024/25, E0/D1/E3, selbst nachgerechnet), Engine 6,9.

## 2. Erster Parameter: Schussreichweite auf großen Plätzen (`SHOT_RANGE`, verworfen)

`sim/ai.js` BIG_RANGE_CAP = 30 m (seit 2026-10-16; im Code als Vergleich Premier League Ø 17,4 m Schussdistanz, CIES). Schalter
`SHOT_RANGE` (aus = 30 m). Großfeld je 160 Spiele, V1 aus / an:

| Reichweite | Tore je Mannschaft | Schüsse | aus dem Strafraum | Ø Distanz | Tore je Schuss | mit V1 0,45: Tore je Mannschaft |
|---|---|---|---|---|---|---|
| 30 (heute) | 0,77 ± 0,05 | 6,9 | 26 % | 22,2 m | 0,11 | 0,47 |
| 25 | 0,96 ± 0,06 | 5,9 | 31 % | 19,2 m | 0,16 | 0,48 |
| 22 | 1,03 ± 0,06 | 5,2 | 40 % | 17,2 m | 0,20 | 0,60 |
| 20 | 0,95 ± 0,06 | 4,6 | 50 % | 16,1 m | 0,20 | 0,62 |

9er-Sportplatz (halbe Länge 35 m, auch betroffen), je 160 Spiele: 30 m 1,15 ± 0,06 Tore je Mannschaft, 22 m 1,29 ± 0,07.

**Mit 22 m eingeschaltet** (Prüfung): Regressionsprüfung Großfeld Tore 1,81 → 2,07 je Spiel, Schüsse 14,0 → 10,4, Pässe +4 %;
Kleinfeld unverändert. Volle Tests: **3 von 1 670 rot** – Großfeld nur noch 0,75 Ecken je Spiel (Test: über 1,5), Kopfballtore
1,4 % (Test: mindestens 3 %), Einlaufen bei Ecken (zu wenige Ecken in 6 Spielen). Ecken entstehen auf dem Großfeld vor allem aus
abgefälschten Fernschüssen. Tests nicht abgeschwächt; **Schalter wieder aus** (Golden und alle Tests wie vorher).

Folgerung: Weniger Fernschüsse allein verschieben das Problem (weniger Ecken, weniger Kopfbälle, zu hohe Torquote je Schuss). Die
eigentliche Lücke ist die Chancenerarbeitung: zu wenige Strafraum-Eintritte und kaum Seitenwechsel auf dem großen Platz.

## 3. Weitere Parameter (verworfen, aus dem Code entfernt)

Großfeld je 160 Spiele (V1 aus / V1 0,45), Tore je Mannschaft:

| Versuch | Parameter | Seitenwechsel | Flanken | Tore (V1 aus) | Tore (V1 an) |
|---|---|---|---|---|---|
| heute | – | 0,78 | 2,29 | 0,77 ± 0,05 | 0,47 ± 0,04 |
| Passweg relativ zur Platzlänge | Strafe je Meter × min(1, 39 / halbe Länge) | 0,88 | 2,20 | 0,81 ± 0,05 | 0,44 ± 0,04 |
| ebenso | × min(1, 26 / halbe Länge) | 1,03 | 2,39 | 0,81 ± 0,05 | 0,48 ± 0,04 |
| Bonus freier Mann außen | `WIDE_OPEN` 0,55 → 1,0 | 1,01 | 2,11 | 0,82 ± 0,05 | 0,47 ± 0,04 |
| ebenso | → 1,5 | 1,59 | 2,42 | 0,91 ± 0,05 | 0,43 ± 0,04 |

Flankenraum (außen, Tornähe wie `sim/ai.js` deepWide): Großfeld 4,9 Eintritte je Mannschaft, 7er 8,9; Flanken je Eintritt 0,46 bzw.
0,35. Echte Vergleichswerte: Ecken 9,6–10,3 je Spiel (football-data.co.uk 2024/25 E0/D1/E3, selbst nachgerechnet; Engine Großfeld
2,6); Flanken aus dem Spiel ≈ 11 je Mannschaft (Premier League, 22,4 je Spiel nach sieben Spieltagen 2024/25, premierleague.com).

## 4. Ursache: Spieldauer gegen Platzgröße

`sim/match.js` HALF_BY_PITCH (Einstellung „kurz“): Großfeld 2 × 180 s, 7er 2 × 150 s, 5er 2 × 120 s – der Großfeld-Platz ist aber
doppelt so lang wie der 7er (halbe Länge 52,5 gegen 26 m). Ein Angriff braucht dort etwa doppelt so lange; es passen nur halb so viele
in ein Spiel. Großfeld je 160 Spiele:

| Spieldauer | Tore je Spiel | Schüsse je Mannschaft | Strafraum-Eintritte | Flanken | Tore je Schuss |
|---|---|---|---|---|---|
| 360 s („kurz“, Standard) | 1,54 | 6,9 | 10,2 | 2,3 | 0,11 |
| 540 s („mittel“) | 2,11 | 10,6 | 15,5 | 3,7 | 0,10 |
| 900 s („lang“) | 3,36 | 17,6 | 26,5 | 6,7 | 0,10 |
| 900 s, V1 0,45 | 1,98 | 10,3 | 16,0 | 4,3 | 0,10 |
| echte Ligen | 2,88 | 11,6–13,0 | – | ≈ 11 | 0,11–0,12 |

Die Torquote je Schuss stimmt bei jeder Dauer; es fehlen Spielzüge, nicht Qualität. Die Torzahl der Ligaspiele hängt damit von der
Einstellung „Spieldauer“ ab (`career/career.js` prepareMatch ohne eigene Dauer → `matchDuration` mit `MATCH.length`). Gleiches gilt
für die Kleinfelder (dort ist „kurz“ schon passend; „lang“ ergäbe das 2,5-Fache). Entscheidung des Nutzers nötig (Bericht 2026-11-29).
