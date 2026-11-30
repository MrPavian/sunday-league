# Balancing & Simulation QA – 14. V2 DOMINANTE SPIELWEISE AUF DEM KLEINFELD

Stand 2026-11-30. Vorschlag V2 aus `docs/BALANCING-QA-05-PROPOSAL.md`, Problem I16 (S1). Diagnose 2026-11-29, Umsetzung
2026-11-30 nach Nutzerentscheid „Nur zum freien Stürmer“.

## 1. Ausgangslage

Regressionsbasis nach V4 (`tests/fixtures/qa-baseline.json`): 5er tief / Mauern +0,54 ± 0,17, 7er Konter +0,78 ± 0,16 Tore je
Spiel, beide schlagen jede andere Spielweise. Neu seit V4: Großfeld Ballbesitz +0,44 ± 0,15 (vorher +0,22), ebenfalls gegen alle.

## 2. Messung (`scripts/qa-style-diag.mjs`)

Testmannschaft spielt den Stil, Gegner „ausgewogen“; beide aus demselben Kader (Niveau 1), gleiches System, KI-Trainer aus, Seiten
im Wechsel. Varianten: **voll** (Stil wie im Spiel), **kontrolle** (beide ausgewogen), **ohne_X** (ein Stilwert auf den Wert von
„ausgewogen“). Je Platz 300 Kader × 2 Seiten = 600 Spiele je Variante, gepaart mit „voll“ (gleicher Kader und Seed).

Tordifferenz der Testmannschaft (Mittel ± SE; Δ = Unterschied zu „voll“, gepaart):

| Variante | 5er Mauern | Δ | 7er Konter | Δ |
|---|---|---|---|---|
| voll | **+0,36 ± 0,07** | – | **+0,45 ± 0,07** | – |
| kontrolle | 0,00 | −0,36 ± 0,11 | 0,00 | −0,45 ± 0,10 |
| ohne_long (lange Bälle 0,6 / 0,55 → 0,1) | +0,11 | **−0,25 ± 0,10** | +0,31 | **−0,14 ± 0,10** |
| ohne_compact | +0,31 | −0,05 ± 0,10 | +0,25 | **−0,20 ± 0,10** |
| ohne_cross | +0,28 | −0,08 ± 0,04 | +0,36 | −0,08 ± 0,05 |
| ohne_width | +0,38 | +0,02 | +0,37 | −0,07 |
| ohne_passRate | +0,39 | +0,03 | +0,41 | −0,04 |
| ohne_shortPass | +0,32 | −0,04 | +0,57 | +0,13 ± 0,07 |
| ohne_tire / fwdHold / forward / shoot | +0,40 … +0,45 | +0,04 … +0,09 | +0,46 … +0,53 | +0,01 … +0,08 |
| ohne_push | +0,51 | +0,15 ± 0,10 | +0,47 | +0,02 |
| ohne_line (tiefe Linie → 0) | +0,81 | **+0,45 ± 0,11** | +0,81 | **+0,36 ± 0,10** |

Chancen (xG Test − Gegner): 5er voll +0,20, ohne_long −0,08; 7er voll +0,45, ohne_long +0,11.

## 3. Befund

- **Treiber ist der lange Ball auf die Spitze** (`sim/ai.js`, „Konter und Mauern: aus der eigenen Hälfte lang auf die Spitze“):
  ohne ihn verschwinden im 5er rund 70 % des Vorteils und fast der ganze xG-Vorsprung, im 7er gut 30 % der Tore und drei Viertel
  des xG-Vorsprungs. Im 7er trägt die Kompaktheit einen zweiten Teil.
- **Die tiefe Linie schadet** – ohne sie wäre der Stil noch stärker. Das tiefe Verteidigen ist also nicht die Ursache.
- Ursache im Code: Der lange Ball startet aus der eigenen Hälfte (x < 10 % der Halbfeldlänge) zu einem Stürmer, der nur 8 m weiter
  vorn stehen muss; eine Prüfung auf Deckung fehlt. Auf dem 5er (Halbfeld 20 m) landet ein solcher Ball fast immer direkt vor dem
  Tor, auf dem Großfeld (52,5 m) nicht – passend dazu ist Mauern dort nicht überlegen.
- Die Einzeleffekte addieren sich nicht genau (Wechselwirkungen); die Rangfolge ist aber auf beiden Plätzen gleich.

## 4. Umsetzung

- `sim/ai.js`: Schalter `LONG_FREE = { on: true, radius: 5 }`, `strikerFree(m, t)`: Der lange Ball geht nur zu einem Stürmer, bei
  dem kein Gegner (im Spiel, nicht am Boden) näher als `radius` steht. Sonst entscheidet der Ballführende wie bisher weiter (Flanke,
  Pass, Dribbling).
- `scripts/qa-style-diag.mjs --free=Radius` (0 = aus) für die Einstellung.

## 5. Einstellung des Radius

Gleicher Aufbau wie Abschnitt 2, nur „voll“ und „kontrolle“ (je 600 Spiele Kleinfeld, 200 Großfeld):

| Radius | 5er Mauern Tore | xG-Vorsprung | 7er Konter Tore | xG-Vorsprung | Großfeld Mauern | Großfeld Konter |
|---|---|---|---|---|---|---|
| aus | +0,36 | +0,20 | +0,45 | +0,45 | −0,10 | +0,30 |
| 2 m | +0,45 | +0,19 | +0,45 | +0,40 | | |
| 3 m | +0,17 | +0,11 | +0,45 | +0,36 | −0,18 | +0,18 |
| 4 m | +0,28 | +0,05 | +0,38 | +0,30 | | |
| 5 m | +0,30 | +0,06 | +0,23 | +0,23 | | |

Die Tore streuen um ±0,075 (SE); der xG-Vorsprung fällt mit dem Radius gleichmäßig. Erst ab 5 m sinkt der Vorteil auch im 7er.
Gewählt: **5 m** (Spielwert; hergeleitet: Ein hoher Ball über 15–20 m fliegt gut 1,5 s, ein Verteidiger läuft darin 6–9 m).

## 6. Prüfung

- Regressionsprüfung voll gegen die Basis nach V4:

| Format | vorher bester Stil | nachher bester Stil | schlägt alle? |
|---|---|---|---|
| 5er | tief +0,54 ± 0,17 | tief +0,48 ± 0,17 | ja → **nein** |
| 7er | Konter +0,78 ± 0,16 | Konter +0,36 ± 0,15 | ja → **nein** |
| Großfeld | Ballbesitz +0,44 ± 0,15 | Konter +0,10 ± 0,14 | ja → **nein** |

- Nebenwirkungen: 7er Schüsse 23,4 → 21,9 je Spiel (Warnung, z −4,8), Pässe 108,4 → 106,6 (Hinweis); sonst Tore, Remis, Karten,
  Torverteilung im Rahmen. Großfeld: weniger Ecken (6 Testspiele 26 → 17). Weitere Hinweise (Typen, Fitness 60 im 5er) im Rauschen
  der Volltabelle, Basis danach neu geschrieben (Nutzerfreigabe).
- vitest 1 679 / 1 679 grün (neu `tests/longFree.test.js`, 4 Tests), Golden neu geschrieben (gewollte Spieländerung).
- Teständerungen mit Freigabe (Bericht 06): habits 20 Seeds, switches Seed 10, corner_runin 300 s, combos Schwelle 1,1.

## 7. Offen

- 5er tief bleibt der beste Stil (+0,48), schlägt aber nicht mehr alle. Die Kompaktheit trägt im 7er einen zweiten Teil (Abschnitt 2).
- Ecken auf dem Großfeld beobachten (zu wenige, auch schon vorher).
