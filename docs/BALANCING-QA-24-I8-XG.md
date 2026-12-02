# Balancing & Simulation QA – 24. I8 xG NEU GEEICHT

Stand 2026-12-02. Punkt „Später“ aus `docs/BALANCING-QA-05-PROPOSAL.md`: I8 (S3), xG-Modell überschätzt (Tore je xG 0,70–0,87,
Bericht 02). Neu eichen, weil die Auswertung (AFS, `sim/analytics.js`, `ui/analyticsView.js` Urteil „trifft über/unter Erwartung“,
`intel/` Ratschläge und Gegnerprofile) darauf baut.

## 1. Messung

Messskript nur im Arbeitsverzeichnis: KI gegen KI, zwei Grundkader angehoben auf das Niveau des Platzes, je 200 Spiele, xG aus
`sim/chances.js` (createChanceLog/feedChances wie `tests/xg38.test.js`), Tore ohne Eigentore und Elfmeterschießen.

| Platz (Niveau) | xG je Spiel | Tore je Spiel | Tore je xG (SE) |
|---|---|---|---|
| Parkplatz (1) | 2,67 | 2,35 | 0,88 (±0,04) |
| Hinterhof (1) | 3,18 | 3,41 | 1,07 (±0,04) |
| Park (1) | 1,98 | 2,13 | 1,07 (±0,05) |
| Ascheplatz (1) | 3,44 | 3,37 | 0,98 (±0,04) |
| Halle (1) | 2,68 | 2,73 | 1,02 (±0,04) |
| Rasenplatz (2) | 3,00 | 2,69 | 0,90 (±0,04) |
| Sportplatz (4) | 3,39 | 2,60 | 0,77 (±0,03) |
| Großfeld (5) | 3,04 | 2,62 | 0,86 (±0,04) |

## 2. Änderung

`XG.pitch` (Korrektur je Platz im Logit) für die vier Plätze außerhalb von 2 SE, aus dem Verhältnis hergeleitet (Δ ≈ 1,1 × ln(Tore/xG)):
Parkplatz −0,14 (neu), Rasenplatz −0,12 (neu), Sportplatz −0,29 (neu), Großfeld 0,3 → 0,14. Dieselben Spiele nachgerechnet:

| Platz | Tore je xG vorher → nachher |
|---|---|
| Parkplatz | 0,88 → 0,99 |
| Rasenplatz | 0,90 → 0,99 |
| Sportplatz | 0,77 → 0,96 |
| Großfeld | 0,86 → 0,98 |

xG wirkt nicht auf das Spiel (gleiche Tore in beiden Läufen); nur Anzeige, Auswertung und Ratschläge.

## 3. Prüfung

- vitest 1 698 / 1 698 grün (u. a. `tests/xg38.test.js`), Golden unverändert. Keine Teständerungen.
