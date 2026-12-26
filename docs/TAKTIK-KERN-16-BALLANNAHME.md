# Taktik-Kern 16 – Wahrnehmung: Ball annehmen und abbremsen vor dem Rückpass (2026-12-25)

Audit P1 Punkt 5 („Awareness: `PERCEPTION` mit Kern messen“). **Eingeschaltet 2026-12-26 (Nutzerentscheid).** Nur Großfeld. Code: `src/sim/takeball.js`
(`TAKE`), `src/sim/ai/decide.js`, `src/sim/actions.js`. Test: `tests/ballannahme.test.js`.

Quellen für „echt“: [Metrica Sports Sample Data](https://github.com/metrica-sports/sample-data) (2 Spiele, 25 Bilder je Sekunde, alle
Laufwege; 1.250 Pässe nach einer Annahme, 1.709 Pässe mit Laufrichtung). Zwei Spiele: Die Größenordnung ist belastbar, einzelne Punkte nicht.
Blickrichtungen enthalten die Daten nicht, deshalb wird mit der Laufrichtung verglichen.

## 1. Der alte Schalter `PERCEPTION`

Er wirkt nur auf Pässe, deren Empfänger erst beim Abspiel gewählt wird. Inzwischen haben 56 % der Pässe einen festen Empfänger
(Ballsicherung, Rollen, Strafraumpässe, Steilpässe) und laufen daran vorbei. Von diesen gehen 28 % an jemanden außerhalb des Blickfelds
(200°), von allen Pässen 20 % (48 Spiele). Eingeschaltet ändert er daran nichts (20 → 20 %). Er bleibt aus.

## 2. Was wirklich anders ist als echt

| | echt | Spiel vorher |
|---|---|---|
| Ball sofort weitergeleitet (binnen 0,3 s) | 21 % | 61 % |
| … Gegner unter 3 m / 3–5 / 5–8 / über 8 m | 59 / 36 / 19 / 5 % | 77 / 69 / 54 / 38 % |
| Zeit am Ball bis zum Pass (Median) | 1,2 s | 0,0 s |
| Pässe im Lauf (ab 2 m/s) über 100° nach hinten, Anteil an allen Pässen | 5,6 % | 13,3 % |
| … über 135° | 1,2 % | 5,1 % |

**Ursache:** Die Bedenkzeit eines Spielers lief schon ab, während der Ball noch zu ihm unterwegs war; beim ersten Kontakt spielte er sofort
weiter. Und beim Abspiel springt der Körper in die Passrichtung, egal wie schnell er gerade in die andere Richtung läuft.

## 3. Regel

- **Annehmen:** Beim ersten Kontakt entscheidet der Abstand des nächsten Gegners, ob direkt gespielt wird – mit den echten Anteilen aus der
  Tabelle. Sonst nimmt der Spieler den Ball mit und entscheidet nach 0,45–0,8 s (± 50 %). Kommt ein Gegner heran, entscheidet er früher
  (bestehende Regeln). Nicht in Schusslage, nicht als Wand beim Doppelpass.
- **Abbremsen:** Liegt das Ziel mehr als 110° neben der Laufrichtung, bremst er erst auf 1 m/s ab und spielt dann.

## 4. Varianten (Großfeld, gemischte Spielweisen, gleiche Paarungen)

| | Tore | Schüsse / Chancenwert | Pässe | direkt | nach hinten im Lauf | Spiele |
|---|---|---|---|---|---|---|
| vorher | 2,67 | 17,2 / 2,46 | 232 | 61 % | 13,3 % | 192 |
| **halbe Bedenkzeit und Abbremsen** | **2,61 (−0,06 ± 0,15)** | **17,7 / 2,49** | **208** | **39 %** | **6,8 %** | 192 |
| ganze Bedenkzeit (0,9–1,6 s) und Abbremsen | 2,94 (+0,27 ± 0,14) | 16,6 / 2,40 | 198 | 39 % | 7,0 % | 192 |
| dazu Übersicht: gute Spieler öfter direkt, kürzere Bedenkzeit | 2,69 (+0,02 ± 0,16) | 16,9 / 2,43 | 208 | 41 % | 6,7 % | 192 |
| nur Abbremsen, ab 2 m/s | 2,96 | 16,9 / 2,43 | 228 | – | – | 48 |
| nur „erst hinschauen“ (Schulterblick 0,3–0,6 je Sekunde, 0,4 s) | 2,94 | 18,0 / 2,55 | 218 | – | – | 48 |
| nach der Annahme nur gehen, ganze / halbe Bedenkzeit | 2,00 / 2,12 | 14,1 / 16,3 | 210 | 41 % | – | je 48 |

- Gehen nach der Annahme wäre am echtesten (echt 2,4 m/s am Ball), kostet aber 0,7–0,9 Tore: wieder der Preis von 2 × 4 min. Verworfen.
- Die ganze Bedenkzeit bringt kaum mehr Zeit am Ball (Median 0,6 statt 0,5 s), aber weniger Pässe je Ballbesitz. Verworfen.
- **Übersicht macht keinen messbaren Unterschied:** Mannschaft mit hoher gegen Mannschaft mit niedriger Übersicht (0,62 gegen 0,36, sonst
  gleiche Kader, Seiten getauscht, je 96 Spiele): vorher +0,03 ± 0,18 Tore, mit der Regel −0,15 ± 0,16, mit dem Übersichts-Zusatz
  −0,06 ± 0,14. Der Zusatz ist deshalb nicht im Code. Echt ist der Zusammenhang zwischen Umschauen und angekommenem Pass „klein, aber positiv“
  ([Jordet u. a. 2020](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2020.553813/full), 27 Spieler der
  Premier League, im Mittel 0,44 Blicke je Sekunde).
- „Erst hinschauen“ kostet nichts, senkt die Pässe hinter das Blickfeld aber nur so weit wie das Abbremsen allein (13 zu 12 %).
  Echte Blicke dauern im Mittel 0,40 s ([Aksum u. a. 2021](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0244118)).

## 5. Schlussprüfung (Großfeld, gleiche Paarungen, je 800 Spiele, Startwerte 8000–8799)

| | ohne Regel | mit Regel | Unterschied |
|---|---|---|---|
| Tore je Spiel | 2,81 | 2,82 | +0,01 ± 0,08 |
| 0:0 | 8,0 % | 5,8 % | −2,3 ± 1,2 |
| höchstens ein Tor | 24,8 % | 23,6 % | −1,1 ± 2,1 |
| fünf Tore und mehr | 17,4 % | 15,6 % | −1,8 ± 1,8 |
| Unentschieden | 24,5 % | 22,0 % | −2,5 ± 2,1 |
| Außenseiter gewinnt | 28,4 % | 31,0 % | +2,6 ± 2,3 |
| Schüsse / Chancenwert | 17,4 / 2,50 | 17,4 / 2,48 | +0,1 ± 0,2 / −0,02 ± 0,03 |
| Pässe | 226 | 205 | −21 ± 1 |
| Passquote | 69,0 % | 69,4 % | +0,4 ± 0,2 |
| Schüsse nach vier und mehr Pässen | 34,5 % | 31,3 % | |

Tordifferenz je Spielweise, gepaart: ausgewogen −0,04 ± 0,19, offensiv −0,09 ± 0,20, Konter −0,28 ± 0,20, Flügelspiel +0,06 ± 0,16,
Kurzpass +0,10 ± 0,15, Pressing −0,06 ± 0,19, Mauern +0,26 ± 0,17. Keine davon ist über zwei Standardfehler; mit der Regel liegen alle
sieben zwischen −0,11 und +0,23 Toren je Spiel (vorher −0,19 bis +0,24).

Trainerbefehle (24 Spiele): „Sicher“ bringt 17 % mehr eigene Pässe (93 → 109, in 23 von 24 Spielen mehr), der Hinweis zum Pressing kommt
in jedem Spiel (1–4 Mal).

Alle Tests mit der Regel: zwei von rund 1.990 knapp rot, beide auf wenigen Spielen. Mit je 96 Startwerten nachgespielt:

| Befehl | ohne Regel | mit Regel |
|---|---|---|
| „Tempo rein“: Steilpässe je Spiel ohne → mit Befehlswirkung | 3,49 → 5,54 (× 1,59 ± 0,10) | 2,72 → 4,83 (× 1,78 ± 0,12) |
| „Über außen“: Flanken ins Leere je Spiel | 0,76 → 0,21 (× 0,27 ± 0,08) | 0,73 → 0,30 (× 0,41 ± 0,09) |

Beide Befehle wirken weiter; der Unterschied zwischen den Ständen ist nicht gesichert (95 %: −0,10 … +0,50 bzw. −0,08 … +0,37). Tests angepasst
(Nutzerentscheid 2026-12-26): `temporein` 24 statt 8 Startwerte, `wideroute` 48 statt 24 Startwerte und höchstens 60 statt 50 % ins Leere.

## 6. Offen

- Direktspiel liegt mit 39 % noch über echt (21 %), die Zeit am Ball mit 0,5 s unter echt (1,2 s): Mehr kostet Pässe oder Tore (Abschnitt 4).
- Rund 21 Pässe weniger je Spiel, Schüsse nach vier und mehr Pässen 34,5 → 31,3 % (echt 57 %).
- Der Wert Übersicht hat weiterhin keine messbare Wirkung auf das Ergebnis.
