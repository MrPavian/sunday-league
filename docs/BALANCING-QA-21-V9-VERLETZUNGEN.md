# Balancing & Simulation QA – 21. V9 VERLETZUNGEN

Stand 2026-12-02. Vorschlag V9 aus `docs/BALANCING-QA-05-PROPOSAL.md`, Problem I20 (S3). Nutzer 2026-12-02: „Weiter“.

## 1. Vergleichswert

Amateurfußball 17,56 Verletzungen je 1 000 Spielstunden (Gurau et al., J Clin Med 2023, 12(17):5569, Übersicht über 46 Studien),
also rund **0,026 je Spieler und 90-Minuten-Spiel** (hergeleitet, Bericht 09). Ligaspiele zeigen im Spiel 90 Minuten (`sim/minute.js`),
ein Einsatz entspricht also höchstens einem 90-Minuten-Spiel.

## 2. Nachmessung mit voller Spiellänge

Bericht 09 lief mit verkürzten Spielen (`duration 240`). Kopie von `scripts/qa-career.mjs` ohne Kürzung (nur im Arbeitsverzeichnis),
je 4 Karrieren (Seeds 11, 23, 37, 41) × 4 Saisons, Start Liga 1 bzw. per liftTo in Liga 5 und 9 (Aufstiegssaison ausgelassen).
Verletzungen je Einsatz:

| Start | verkürzt | volle Länge |
|---|---|---|
| Liga 1 | 0,043 | 0,043 |
| ab Liga 5 | 0,042 | **0,076** |
| ab Liga 9 | 0,029 | **0,071** |

## 3. Ursache

`sim/knocks.js` stepKnocks: Verletzungen ohne Gegnereinwirkung mit fester Chance je Minute **Simulationszeit**. Die Simulation dauert je
Platz 210 s (Parkplatz, Liga 1), 300 s (Rasenplatz), 480 s (Sportplatz), 600 s (Großfeld seit V4) – ein Spiel steht aber immer für
90 Fußballminuten. Auf dem Großfeld verletzten sich so fast dreimal so viele ohne Gegner wie in der Freizeitliga. Dazu kommen
Verletzungen nach Fouls (7 % je gepfiffenem Foul) und die Grundchance nach dem Spiel (`career/injuries.js` BASE_CHANCE 0,008).

## 4. Umsetzung

1. `sim/knocks.js` Schalter `KNOCK_PER_MATCH = { on, perMatch }`: Chance ohne Gegner je Spieler und **ganzes Spiel**, verteilt auf die
   Spielzeit. perMatch = Stand der Freizeitliga (0,0025 × 3,5 Minuten, hergeleitet). Ergebnis: 0,042 / 0,061 / 0,047 – weiter zu hoch,
   auch in Liga 1; die Grundchance allein (≈ 0,01 je Einsatz) reicht nicht.
2. `sim/knocks.js` Schalter `INJURY_SCALE = { on, k }`: ein Faktor auf alle drei Quellen (Foul, ohne Gegner, Grundchance), ihre Anteile
   bleiben. k ist ein Spielwert:

| k | Liga 1 | ab Liga 5 | ab Liga 9 | zusammen | Ø Ausfall |
|---|---|---|---|---|---|
| 1 | 0,042 | 0,061 | 0,047 | | |
| **0,5** | 0,021 | 0,023 | 0,030 | **0,025** (123 / 4 951) | 2,4–2,7 Wochen |
| 0,6 | 0,025 | 0,040 | 0,035 | 0,034 (169 / 4 942) | 2,4–2,9 Wochen |

Gewählt **k = 0,5** (am nächsten an 0,026). Je Zelle nur 29–75 Verletzungen – die Unterschiede zwischen den Ligen sind Rauschen.

## 5. Prüfung

- vitest 1 696: grün bis auf Golden (gewollt, neu geschrieben) und `tests/decisions36.test.js` („vorsichtig“ senkt Fouls, 6 Spiele:
  8 gegen 12 Fouls, Grenze unter dem 0,6-Fachen). Gegenprobe 40 Spiele: vorher 40 gegen 129 (0,31-fach), jetzt 38 gegen 125
  (0,30-fach) – Wirkung gleich. Mit Freigabe (Nutzer 2026-12-02) 12 statt 6 Spiele, Zeitgrenze 480 statt 240 s; danach grün.
- Neu `tests/injuryScale.test.js` (2 Tests).

## 6. Folgen

- Weniger Ausfälle: Kadergröße, Ersatzspieler und Physio-Berufe zählen etwas weniger (Vorschlag V9, Nebenwirkungen).
- Im Spiel bleiben seltener Spieler liegen; Auswechslungen wegen Verletzung werden seltener.
