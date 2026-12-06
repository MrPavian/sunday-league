# FIS 2.0 – Kopfball und Flügelspiel auf dem Großfeld (I7/I14)

Stand 2026-12-06. Nutzerauftrag „Ja weiter“ zum Vorschlag aus dem Abschlussaudit (`docs/FIS-2.0-21-ABSCHLUSSAUDIT.md`): Kopfballtore
Großfeld (I7/I14, Ziel 10–15 %). Vorgeschichte: `docs/BALANCING-QA-25-I7-KOPFBALL.md` (sieben Schalter ohne Wirkung).

## A. Vergleichswerte (Premier League, Opta)
- 4,0 Kopfballschüsse je Spiel, 1,6 davon aufs Tor (2023/24; 2024/25 4,1 / 1,7) – theanalyst.com „Premier League fewer headed goals 2024/25“.
- Kopfballtore 13,3–19,3 % aller Tore (premierleague.com „Season trends: Headed goals drop despite rise of target men“).
- Verwertung von Kopfballschüssen etwa 12 % (2020/21, premierleague.com).
- 22,4 Flanken aus dem Spiel je Spiel (premierleague.com „Talking Tactics“, Saison nicht genannt); 2003/04 noch 42.

## B. Befund (Werkzeug `hdrdiag`, Großfeld N5, 400 Spiele, KI gegen KI, Stand mit `RUN_TIMING` und `LINE_TRAP`)

| | Spiel | Premier League |
|---|---|---|
| Tore je Spiel | 2,43 | – |
| Kopfballtore | 0,052 je Spiel (2,2 %) | 13–19 % |
| Flanken je Spiel | 8,3 | 22,4 (nur aus dem Spiel) |
| Kopfbälle der Angreifer aufs Tor (bis 16 m) | 1,1 je Spiel | 4,0 Kopfballschüsse |

Kopfbälle der Angreifer in der gegnerischen Hälfte nach Abstand zum Tor:

| Abstand | je Spiel | sauber getroffen | aufs Tor | Tor je Kopfball aufs Tor |
|---|---|---|---|---|
| 0–6 m | 0,13 | 73 % | 0,10 | 10,5 % |
| 6–9 m | 0,61 | 60 % | 0,36 | 9,1 % |
| 9–12 m | 0,75 | 68 % | 0,49 | 2,0 % |
| 12–16 m | 0,78 | 69 % | 0,14 | 1,7 % |
| > 16 m | 2,88 | 76 % | 0,02 | 0 % |

Kopfball aufs Tor: Tor 5 %, Torwart hält 40 %, Gegner klärt 33 %, daneben 17 %. Erstkontakt nach Flanke: Angreifer köpft 27 %,
Angreifer am Fuß 10 %, Verteidiger 24 %, Torwart 13 %, keiner/aus 27 %.

Die Lücke liegt vor allem in der Menge: Es gibt etwa ein Drittel der Flanken und ein Viertel der Kopfballschüsse.

## C. Wo die Flanken fehlen (Werkzeug `widediag`, 200 Spiele)
- 47 Ballbesitze je Spiel in den letzten 31 m, davon nur 14,5 außen (31 %). Außen: Flanke 29 %, Pass quer/zurück 26 %, verloren 28 %,
  Pass nach vorn 12 %, Schuss 4 %.
- Mehr Flankenneigung (`BIG_CROSS` ×2,5): 8,4 → 10,1 Flanken – mehr geht nicht, weil der Ball zu selten außen ankommt.
- `widepos` (12 Spiele): Ist der Ball in der gegnerischen Hälfte, steht nur in 23 % der Momente ein Mitspieler außen vor dem Ball
  (frei: 15 %). Die Außen im Mittelfeld stehen im Mittel 10,5 m **hinter** dem Ball, obwohl ihr Laufziel 2 m davor liegt: Sie kommen beim
  Aufrücken nicht mit.

## D. Schicht `WING_PLAY` (`src/sim/wing.js`, Standard **aus**, nur Großfeld, alle Werte Spielwerte)
- `pass`: Pass auf einen freien Mitspieler außen vorn zählt `bonus` mehr (`src/sim/options.js`).
- `carry`: Wer vorn außen den Ball hat, bleibt außen und geht zur Grundlinie (`src/sim/ai/decide.js` carryIntent).
- `high`: Ball weiter vorn als `at` = −0,3 halbe Länge – die Außen im Mittelfeld stehen `push` m vor dem Ball (`src/sim/ai/support.js`
  anchor; Abseitslinie wie bisher).

Neu `tests/wingplay.test.js` mit 3 Tests: Schalter aus; `high` verschiebt den Ankerpunkt auf dem Großfeld; auf dem Rasenplatz ohne
Wirkung. Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich).

## E. Messung (`hdrdiag` je 200 Spiele, Großfeld N5)

| Variante | Tore | Kopfballtore | Flanken | Ballbesitze außen vorn |
|---|---|---|---|---|
| aus | 2,44 | 0,070 | 8,4 | 14,5 |
| `pass` Zuschlag 0,5 | 2,27 | 0,050 | 8,4 | 14,5 |
| `pass` Zuschlag 1,0 | 2,29 | 0,060 | 7,7 | 14,6 |
| `carry` | 2,43 | 0,105 | 8,2 | 14,2 |
| `high` 8 m | 2,42 | 0,100 | 8,6 | – |
| `high` 14 m | 2,33 | 0,075 | 9,0 | – |
| `high` 14 m + `pass` | 2,59 | 0,110 | 9,0 | – |
| alle drei, `high` 14 m (400 Spiele) | 2,34 | 0,065 | 9,0 | 16,9 |

Ausgangslage mit 400 Spielen: Kopfballtore 0,052. Ein Unterschied von 0,03 liegt bei 200 Spielen im Rauschen (rund 10–20 Kopfballtore je Lauf).
Selbst der Zuschlag 5 für `pass` (Probe, 24 Spiele) ändert die Ballbesitze außen nicht (15,8 statt 15,7). Mit `high` steht öfter ein Außen vor dem Ball
(23 → 31 % bei 8 m, 38 % bei 14 m), daraus werden aber kaum mehr Flanken.

## F. Ergebnis
- `WING_PLAY` bleibt aus; der Code bleibt drin (Nutzerentscheid E5).
- Zusammen mit Bericht 25 sind jetzt zehn Eingriffe an Flanke, Lauf, Kopfball und Flügelspiel ohne Wirkung. Die Kopfballtore hängen an der Zahl der
  Flanken, und die hängt am Spielaufbau insgesamt (der Angriff läuft zu 69 % zentral; die Außen kommen nicht nach).
- Offen: I7/I14. Denkbare nächste Hebel: Grundordnung im Ballbesitz (Außen starten schon im Aufbau hoch, eigenes Laufmodell für
  Flügelläufe) oder die Verwertung der Kopfbälle aus 9–12 m (2 %; über alle Abstände echt etwa 12 %, Abschnitt A). Beides größere Eingriffe – Entscheidung des Nutzers.

## G. Risiken
Mit Schalter aus keine.
