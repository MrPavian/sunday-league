# Balancing & Simulation QA – 11. V1 Zonendeckung ballorientiert (Abschnitt B)

Stand 2026-11-29. Freigabe: Nutzer 2026-11-29 (Abschnitt B, Reihenfolge wie Vorschlag). Befund I15, Vorschlag V1
(`docs/BALANCING-QA-05-PROPOSAL.md`). **Schalter im Spiel aus** – Golden 6/6 unverändert.

## 1. Erster Parameter: Breite des Verschiebens (verworfen)

`sim/ai.js` anchor ohne Ball, Breite `ball.z · 0,32`. Messung `scripts/qa-mind-diag.mjs` (Varianten Kontrolle und „nur Zug zum Ball“,
80 Kader × 2 Seiten je Wert und Platz): Der Vorteil des zusätzlichen Zugs bleibt bei jeder Breite gleich.

| Breite | Großfeld: Vorteil Zug Tordiff. / xG gegen / Schüsse gegen | 7er: Tordiff. / xG gegen / Schüsse gegen |
|---|---|---|
| 0,32 (heute, Diagnose 160 Kader) | +0,44 ± 0,10 / −0,33 / −2,6 | +0,48 ± 0,14 / −0,38 / −2,6 |
| 0,5 | +0,28 ± 0,14 / −0,36 ± 0,05 / −2,7 ± 0,3 | +0,54 ± 0,20 / −0,34 ± 0,06 / −2,2 ± 0,4 |
| 0,7 | +0,41 ± 0,15 / −0,33 ± 0,05 / −2,4 ± 0,3 | +0,56 ± 0,17 / −0,23 ± 0,06 / −2,0 ± 0,4 |
| 1,0 | +0,48 ± 0,15 / −0,35 ± 0,05 / −2,4 ± 0,3 | +0,72 ± 0,18 / −0,27 ± 0,06 / −1,9 ± 0,4 |

Die Breite ist nicht die Ursache; der Parameter wurde wieder entfernt (1 920 Spiele).

## 2. Zweiter Parameter: Zug aller Zielpunkte zum Ball (`ZONE_SHIFT.pull`)

Ohne Ball rückt jeder Zielpunkt (Raum und Gegenspieler, `sim/ai.js` updateTactics, vor der Spielintelligenz) um den Anteil `pull` des
Wegs zum Ball – wie der Fehler „Stellungsspiel“, aber für alle und als Grundverhalten. Beide Mannschaften mit gleichem `pull`.
Je Wert und Platz 80 Kader × 2 Varianten × 2 Seiten = 320 Spiele, zusammen **1 920 Spiele**.

| pull | Großfeld: Tore je Mannschaft / xG / Schüsse | zusätzlicher Zug: Tordiff. / xG gegen | 7er: Tore je Mannschaft / Schüsse | zusätzlicher Zug: Tordiff. / xG gegen |
|---|---|---|---|---|
| aus (Diagnose) | 0,83 / 0,97 / 7,2 | +0,44 / −0,33 | 1,48 / 12,1 | +0,48 / −0,38 |
| 0,15 | 0,79 / 0,97 / 7,1 | +0,26 ± 0,14 / −0,30 ± 0,05 | 1,29 / 11,6 | +0,88 ± 0,17 / −0,45 ± 0,06 |
| 0,3 | 0,56 / 0,72 / 5,7 | +0,04 ± 0,12 / −0,12 ± 0,05 | 1,28 / 11,2 | +0,45 ± 0,18 / −0,17 ± 0,06 |
| 0,45 | **0,45 / 0,61 / 4,4** | **−0,04 ± 0,11 / +0,05 ± 0,05** | 1,27 / 10,1 | **+0,04 ± 0,19 / +0,05 ± 0,06** |

- **Ziel erreicht bei pull 0,45:** zusätzlicher Zug zum Ball bringt auf beiden Plätzen nichts mehr – die Deckung steht so
  ballorientiert, wie es in dieser Engine am besten verteidigt.
- **Nebenwirkung groß:** Auf dem Großfeld fallen nur noch 0,9 Tore je Spiel (vorher 1,66, echt 2,88), 4,4 Schüsse je Mannschaft.
  Im 7er sinken die Tore weniger (2,96 → 2,54). Der Angriff nutzt den Raum auf der ballfernen Seite nicht (kein Gegenstück zum
  Verschieben, z. B. Seitenwechsel) – I2 (Torarmut) wird deutlich schlimmer.
- Folgerung: V1 allein darf so nicht ins Spiel. Entscheidung des Nutzers nötig (Abschnitt 3).

## 3. Entscheidung

Nutzer 2026-11-29: **„V1 aus, erst Angriff (V4)“.** Schalter `ZONE_SHIFT.on` bleibt aus. Zuerst wird untersucht, warum der Angriff
die ballferne Seite nicht nutzt (V4); danach V1 mit pull 0,45 neu messen und beides zusammen einschalten. Alle 1 670 Tests grün mit
Schalter aus.
