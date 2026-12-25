# Taktik-Kern 11 – Konterrisiko in der Passwahl (`LOSS_RISK`, 2026-12-24, eingeschaltet 2026-12-25)

Audit P1 Punkt 6, Vorlage: Essenz-Papier Kap. 10.2 (`TAKTIK-KERN-07`): Nutzen = Raumgewinn + Sicherheit − Verlustrisiko − **Konterrisiko**.
Code: `src/sim/lossrisk.js`, `src/sim/options.js`. Nur Großfeld. Test: `tests/konterrisiko.test.js`.

## 1. Echt gegen Spiel

Quelle: [StatsBomb Open Data](https://github.com/statsbomb/open-data), 80 Spitzenspiele, auf 80 Ballbesitze umgerechnet. Spiel: 200 Spiele.

| Fehlpass, Ort des Verlusts | echt je 80 Ballbesitze | Spiel | Schuss des Gegners ≤ 10 s: echt | Spiel |
|---|---|---|---|---|
| eigenes Drittel zentral | 2,0 | 2,4 | 15 % | 53 % |
| eigenes Drittel außen | 2,7 | 2,6 | 8 % | 24 % |
| Mittelfeld zentral | 14,1 | 14,2 | 3 % | 17 % |
| Mittelfeld außen | 11,9 | 4,6 | 1,6 % | 9 % |
| Angriffsdrittel | 36,6 | 16,2 | 0,3 % | 3 % |

Hinten und im Mittelfeld gehen also etwa gleich viele Pässe verloren wie echt; die Folgen sind viel schwerer. Ein Teil davon ist das kurze
Format (80 Ballbesitze in 8 Minuten, echt 174 in 90 Minuten – alles muss schneller gehen).

Passquote (kurz < 13 m, mittel 13–26 m, lang darüber; echt < 15 / 15–30 yd): mittlere Pässe aus dem eigenen Drittel 73 % (echt 92 %), aus
dem Mittelfeld 77 % (echt 91 %).

**Wahl des Mitspielers** (52 Spiele, flache Pässe in den Fuß): 27,6 Pässe je Spiel gehen durch einen zugestellten Weg (Abfangmodell ≥ 0,3)
oder zu einem gedeckten Mitspieler (< 2 m), obwohl ein anderer sicher frei steht – 3,3 hinten, 17,5 im Mittelfeld, 6,8 vorn (mit einer oder
mehr sicheren Stationen). Davon gehen rund 30 % verloren, von den sicheren Pässen rund 11 %. `options.js` wog das Risiko überall gleich.

## 2. Lösung

Beim Bewerten jedes Mitspielers kostet die Verlustgefahr (Abfangmodell plus halbe Deckung am Ziel) zusätzlich `k` mal die Gefahr des Ortes
auf halbem Passweg. Die Gefahr gilt **nur in der eigenen Hälfte**: voll ab der Mitte des eigenen Drittels (zentral 1, außen 0,46 nach der
Tabelle oben, Spiel; echt gleiche Reihenfolge), bis zur Mittellinie auslaufend. `k` 8 und `mark` 0,5 sind Spielwerte.

| 200 Spiele, gleiche Paarungen | vorher | überall gewichtet (verworfen) | **nur hinten** |
|---|---|---|---|
| riskant trotz sicherer Station: hinten / Mittelfeld / vorn | 3,4 / 16,4 / 7,2 | 0,7 / 11,7 / 6,9 | **1,2 / 15,8 / 7,5** |
| Ballverluste durch Pässe | 40,0 | 38,9 | **39,0** |
| danach Schuss ≤ 10 s | 5,12 | 4,79 | **5,09** |
| Schüsse / xG | 16,8 / 2,45 | 16,3 / 2,40 | **16,9 / 2,46** |

| 1.600 Spiele, gleiche Paarungen (SE der Differenz) | vorher | überall gewichtet (verworfen) | **nur hinten** |
|---|---|---|---|
| Tore (0,05) | 2,77 | 2,64 | **2,73** |
| 0:0 / 0–1 Tore % (0,9 / 1,4) | 6,8 / 24,3 | 6,8 / 25,1 | **7,9 / 24,1** |
| 5+ / 6+ Tore % (1,2 / 0,8) | 15,4 / 6,5 | 12,9 / 5,5 | **14,8 / 5,8** |
| Außenseitersiege % | 25,2 | 25,3 | **23,9** |

Spielweisen (Tordifferenz je Spiel, SE 0,09, Veränderung ± 0,11): Konter +0,21 → +0,40, Pressing +0,10 → −0,09, Flügel +0,17 → +0,01, die
anderen ± 0,1. Keine Veränderung einzeln gesichert (höchstens 1,9 SE), Konter bleibt die stärkste Spielweise und ist zu beobachten.

Befehle (24 Spiele): „Sicher“ +21,1 % Pässe (vorher +20,5), Pressing-Hinweis in 22 von 24 Spielen (vorher 23).

**Eingeschaltet am 2026-12-25 (Nutzerentscheid).** Mit Zustimmung geänderte Tests: `tests/strafraum.test.js` (8 statt 4 Spiele, Schwelle
+5 statt +10 Punkte, Zeitlimit 480 s; Wirkung von `BOX_PLAY` über 32 Spiele 50 → 61 %, die alte Schwelle lag am Messwert) und
`tests/highlights.test.js` (sucht ein Spiel, dessen erstes Tor beim Vorauslaufen fällt; im bisherigen Spiel fällt es jetzt kurz nach einer
Lagekarte live).

## 3. Verworfen (gemessen)

| Versuch | Ergebnis |
|---|---|
| Gefahr auch im Mittelfeld und vorn (0,32 / 0,05) | 1.600 Spiele: Tore −0,12 ± 0,05, Spiele mit 5+ Toren −2,4 ± 1,2 Punkte – Vorsicht im Mittelfeld kostet Chancen |
| `k` 3 / 16 statt 8 (überall gewichtet, 52 Spiele) | 3: im Mittelfeld noch 13,9 riskante Pässe; 16: 10,5, Verluste wie bei 8 |
| Leute hinter dem Ball als Faktor (0–4 Mann 24 %, 5–7 17 %, 8–10 9 % Schuss ≤ 10 s nach Ballgewinn im Mittelfeld) | 200 Spiele: 4,82 statt 4,79 schnelle Schüsse, Verluste gleich – ohne Nutzen, entfernt |

## 4. Weitere Funde (offen)

- **Schnelle Schüsse nach Ballgewinn im Mittelfeld:** im Spiel 16,5 % ≤ 10 s, echt 4,0 % (echte Ballbesitze dauern 22 s mit 5,9 Pässen).
  Auch gegen acht und mehr Mann hinter dem Ball noch 9 %. Das ist die Hauptquelle der schnellen Schüsse, nicht die Passwahl.
- Ballgewinne nahe am gegnerischen Tor: 7,2 je Spiel; die meisten sind zweite Bälle nach Paraden und Kopfbällen, die StatsBomb zum selben
  Angriff zählt – deshalb nicht direkt mit echt (2,0) vergleichbar.
- Befreiungsschläge: 2,3 je Spiel aus dem eigenen Drittel, die meisten landen noch dort beim Gegner (echt gehen 16–28 % ins Seitenaus, 1–11 %
  zur Ecke; Raumgewinn im Mittel 11–12 m).
