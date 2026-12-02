# Balancing & Simulation QA – 18. I22 AMATEURE GEGEN PROFIS IM BUNDESPOKAL

Stand 2026-12-02. Gefunden bei V6b (Bericht 17): `tests/pokal2.test.js` prüft die Außenseiterchance im Schnellmodell gegen eine ältere
Engine-Messung. Nutzerentscheid 2026-12-02: als nächsten Schritt nach V6b, zusammen committen.

## 1. Befund

`scripts/bundespokal-calibrate.mjs <Spiele> oberliga <Klasse>` (Oberligist ≈ 125 mit Heimrecht gegen Profi, KI gegen KI, Großfeld).
Vorgabe im Code (`career/bundespokal.js`): Amateur kommt in 3–5 % der Spiele weiter. Geeicht waren 5,5 % / 3,0 % (je 200 Spiele).

| Stand | gegen Zweitligist weiter | gegen Erstligist weiter | Tore Amateur : Profi |
|---|---|---|---|
| Eichung (vor V1–V6a) | 5,5 % | 3,0 % | 0,33 : 2,64 / 0,20 : 2,76 |
| heute, Stärkemodell 3 (je 200) | 0,5 % | 1,0 % | 0,34 : 4,33 / 0,24 : 5,00 |
| heute, Stärkemodell 4 (je 200) | 0,5 % | 0,5 % | 0,45 : 4,42 / 0,33 : 5,50 |
| Modell 4, Halbzeiten wie früher (`PITCH_HALVES` aus) | 3,0 % | 1,0 % | 0,34 : 2,93 / 0,17 : 3,57 |

Ursache: die längeren Halbzeiten auf dem Großfeld (V4, Bericht 12) – mehr Spielzeit, der Favorit setzt sich sicherer durch. Nicht
V6b (Modell 3 und 4 gleich).

## 2. Umsetzung: Rotation der Profis

Die Halbzeiten bleiben. Profis lassen gegen Amateure im Pokal Stammkräfte draußen: `career/pokal.js` Schalter
`BUND_ROTATION = { on, share }` – ihr Zuschlag über dem Oberliga-Niveau (129) sinkt im Bundespokal um den Anteil `share`
(`profiDelta`, Gegner des eigenen Vereins; in den übrigen Spielen der Runde `playFieldRound` bei Profi gegen Amateur). Nur
Stärkemodell ≥ 3, nicht im Europapokal und nicht in den Profiligen. `share` ist ein Spielwert (Messung unten).

Erst gemessen als fester Abzug (je 300 Spiele):

| Abzug | Profi (Ø beste 11) | gegen Zweitligist | gegen Erstligist |
|---|---|---|---|
| 10 Punkte | 166 / 181 | 3,7 % | 0,3 % |
| 20 Punkte | 156 / 171 | 4,7 % | 2,3 % |
| 30 Punkte | 146 / 161 | 11,7 % | 3,7 % |

Ein fester Abzug trifft nie beide zugleich (Zweitligist bei ≈ 20, Erstligist bei ≈ 30); als Anteil des Zuschlags ergibt sich beides:
Anteil 0,5 = 21 Punkte (Zweitligist) / 28,5 Punkte (Erstligist). Messung mit 0,5 (je 400 Spiele): **6,3 % / 3,0 %**, Profi 155 / 162,
Tore 0,84 : 3,44 / 0,64 : 4,22. Zusammen mit den nahen Werten oben (20 bzw. 30 Punkte) 5,6 % / 3,3 % aus je 700 Spielen.
Gewählt: **share 0,5** (hergeleitet; im Zielband bzw. knapp darüber, Erstligist bleibt schwerer).

## 3. Schnellmodell

Spiele, die der Mensch nicht selbst spielt, rechnet `QUICK_BUND3.perPoint` (Poisson, Tore ≈ 1,4 · exp(± perPoint · Unterschied)).
Gemessen mit der Logik aus `tests/pokal2.test.js` (40 Seeds × 120 Würfe je Klasse):

| perPoint | gegen Zweitligist | gegen Erstligist |
|---|---|---|
| 0,020 (bisher) | 21,9 % | 14,3 % |
| 0,028 | 10,5 % | 5,6 % |
| 0,032 | 7,1 % | 3,5 % |
| 0,033 | 6,9 % | 3,0 % |
| **0,034** | **5,9 %** | **2,7 %** |
| 0,035 | 5,4 % | 2,1 % |

Gewählt 0,034 (nächster Wert zur Engine 6,3 % / 3,0 %). Gilt auch für Profi gegen Profi in den übrigen Spielen der Runde (dort war die
Engine mit den längeren Halbzeiten ohnehin steiler).

## 4. Prüfung

- vitest 1 687 / 1 687 grün (mit V6b), Golden unverändert. `tests/pokal2.test.js` (Schnellmodell nahe der Messung, unter 6 %) ohne
  Änderung grün: 5,9 % / 2,7 %.
- Keine Teständerungen. Die Kommentare im Test nennen noch die alte Eichung (5,5 % / 3,0 %); der Abstand zur neuen Messung
  (6,3 % / 3,0 %) liegt in der Toleranz.

## 5. Offen

- Alte Spielstände (Stärkemodell 1–2) rechnen ohne Rotation; sie haben die längeren Halbzeiten ebenfalls.
