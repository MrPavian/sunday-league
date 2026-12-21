# FIS 2.0 – 46: Warum Flügelspiel und Doppelpass nicht wirken (Ursachenanalyse, 2026-12-21)

Auftrag (Nutzer): „Gehen wir analytisch an die Sache, finde heraus, woran es liegt, warum man es nicht steuern kann.“ Vorher waren
sieben Bausteine für Flügelspiel und Doppelpass einzeln gemessen ohne Wirkung (Abschnitte 21–24 in FIS-2.0-45-ANGRIFF-2.md).
Alle Messungen Großfeld, Niveau 5, KI-Trainer aus, Skripte im Arbeitsordner (`shotctx`, `fargoal`, `stylepairs`, `matchup`).

## 1. Woher kommen die Tore? (120 Spiele, 2899 Schüsse)

| Herkunft des Schusses | Anteil | Tore je Schuss | Entfernung | Platz zum nächsten Gegner |
|---|---|---|---|---|
| ohne Pass (Dribbling, Abpraller, Standard) | 46 % | 13,7 % | 20,7 m | 2,9 m |
| nach Pass | 29 % | 10,5 % | 23,7 m | 3,3 m |
| nach Steilpass | 13 % | 13,4 % | 22,2 m | 4,2 m |
| nach Doppelpass | 4,5 % | 8,5 % | 24,9 m | **1,7 m** |
| Kopfball nach Flanke | 4,2 % | **4,9 %** (xG 11,4 %) | 8,8 m | 3,3 m |
| Fuß nach Flanke | 2,4 % | 31 % | 9,7 m | 4,0 m |

Tore je Schuss nach Entfernung (Tor dem letzten Schuss zugeschrieben): unter 16,5 m 22,8 %, 16,5–22 m 18,2 %, 22–30 m 5,6 %;
13,7 Schüsse je Spiel aus 22–30 m (57 % aller Schüsse). Opta (Premier League, Quelle in `actions.js`): im Strafraum 13–15 %,
von außerhalb 3–4 %. Aus 22–30 m gehen 57 % aufs Tor; bei 94 % der Fern-Tore griff der Torwart ein und wurde geschlagen
(Ballgeschwindigkeit ~25 m/s zählt in der Formel mehr als die Entfernung).

## 2. Gegenmittel-Matrix (je 200 Paare, Stil statt „ausgewogen“, gleicher Gegner)

| Gegner | Flügelspiel | Kurzpass | Konter |
|---|---|---|---|
| ausgewogen | Tore +0,03, Gegentore −0,20 | Tore −0,01, Gegentore −0,27* | – |
| mauert | Tore +0,06 | Tore −0,03, Gegentore −0,23* | **Tore +0,58*, Schüsse +3,8*** |
| presst hoch | Tore −0,03 | Tore −0,23 | Tore +0,27, Schüsse +2,1* |

Direktes Spiel mit frühem Abschluss ist das beste Angriffsmittel gegen jeden Gegner – auch gegen die Mauer, wo es real umgekehrt ist.
Kurzpass wirkt (weniger Gegentore), aber nur defensiv.

## 3. Geprüfte Ursachen

| Ursache | Befund | Versuch | Ergebnis |
|---|---|---|---|
| Fernschüsse zu gut | 16,5–22 m 18 %, 22–30 m 5,6 %, zu viele | `FAR_SHOT.keep` (Torwart schlägt Fernschüsse seltener) + `SHOT_RANGE.cap` 24 m | Fernschüsse 4,1 %, nur 5,3 je Spiel; Tore 3,00 → 2,86; Stile trotzdem ±0 (Flügel +0,07, Kurzpass −0,14) |
| Abwehr ohne Reaktionszeit | Manndeckung zielt jeden Schritt auf die aktuelle Stelle; Läufer nach Doppelpass hat 1,7 m Platz | `DEF_REACT` 0,4 s (dazu oben) | Flügel +0,05, Kurzpass −0,09 – ohne Wirkung |
| Kopfbälle zu schwach | 4,9 % statt xG 11,4 % | noch offen | – |

## 4. Schluss

Die Schalter für einzelne Laufwege und Pässe können nicht wirken, solange (a) direkter Abschluss aus der Distanz sich mehr lohnt als
Herausspielen und (b) das Angriffsspiel keinen Unterschied zwischen Gegnern macht (Mauer vs. hohe Linie). Die neuen Schalter
`FAR_SHOT` (actions.js) und `DEF_REACT` (ai/team.js) sind gebaut und aus (bitgleich). Lösungsplan: siehe ROADMAP 62.
