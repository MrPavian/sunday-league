# FIS 2.0 – Phase 4 Gesamtintegration: Diagnose und lockere Deckung ballfern

Stand 2026-12-05. Nutzerauftrag „Weiter“ zum Vorschlag, Phase 4 (Masterprompt Abschnitt 25) vor die übrigen Spezialsysteme zu ziehen.

## A. Integrationsdiagnose (Werkzeug `integdiag`, 30 Spiele je Format, ausgewogen gegen ausgewogen, Stand mit `RUN_TIMING` und
`LINE_TRAP` an, alle übrigen FIS-Schichten wie im Code eingestellt)

| Prüfpunkt Masterprompt | Messgröße | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|---|
| Keine Ballknäuel | ≥ 4 Feldspieler im Umkreis 3 m (Zeitanteil) | 7,0 % | 3,9 % | 1,6 % | 1,2 % |
| | ≥ 6 Feldspieler im Umkreis 5 m (Zeitanteil) | 0,8 % | 0,9 % | 0,1 % | 0,1 % |
| | Feldspieler im Umkreis 5 m (Mittel) | 2,62 | 2,31 | 1,84 | 1,62 |
| Keine Laufwegkonflikte | Mitspielerpaare < 1,5 m abseits des Balls (je Bild) | 0,073 | 0,062 | 0,064 | 0,076 |
| Keine unrealistischen Positionswechsel | > halbe Platzlänge vom Systemplatz (Anteil) | 2,9 % | 3,4 % | 5,2 % | 2,7 % |
| Team- und Spieler-KI widersprechen sich nicht | läuft ≥ 1 s vom Auftrag weg (je Spiel) | 0,9 | 1,2 | 1,6 | 2,3 |
| Keine übermäßige Zahl an Einzelaktionen | Dribblings ≥ 2 s je Spiel | 11,7 | 20,1 | 35,9 | 43,3 |
| | Tricks/Täuschungen je Spiel | 3,5 | 4,6 | 6,6 | 10,1 |
| Kein künstlich perfektes Passspiel | Passquote (gezielt) | 73,8 % | 71,7 % | 69,4 % | 70,9 % |
| Keine übertriebene Pressingintensität | Pässe mit Gegner < 2 m | **66,2 %** | **66,1 %** | **57,2 %** | **56,7 %** |
| | Zweikämpfe je Spiel | 12,8 | 25,0 | 33,9 | 49,1 |
| Keine übermäßige Rechenlast | ms je Spiel | 1286 | 1674 | 2504 | 3475 |
| Alle Spielformate funktionieren | Tore / Schüsse je Spiel | 3,33 / 26,7 | 3,00 / 24,0 | 2,37 / 26,0 | 2,30 / 23,6 |

Bewertung: Unauffällig sind Ballknäuel, Laufwegkonflikte, Widersprüche Team- gegen Spieler-KI und Einzelaktionen. Die Passquote liegt
unter Profiniveau, ist also nicht künstlich perfekt. Auffällig ist allein die Pressingintensität: 57–66 % der Pässe mit Gegner unter 2 m
(Serie A etwa 10,5 % unter Druck, StatsBomb ab etwa 5 m; arXiv 2506.22119).

## B. Hypothese und Schicht `MARK_LOOSE` (`src/sim/ai/team.js`, Standard **aus**, Spielwerte)
Die Zonendeckung stellt jeden Gegner in der eigenen Zone mit 1,5 m Abstand zu (hohes Pressing 1 m), egal wie weit der Ball weg ist.
Bekommt er den Ball, wäre sein Bewacher sofort der Jäger. Mit Schalter: ballnah (Gegner höchstens `near` = 8 m vom Ball) eng wie bisher,
ballfern wächst der Abstand um `k` = 0,25 je Meter, höchstens auf `max` = 5 m.

Neu `tests/markloose.test.js` mit 2 Tests: Schalter aus; ballfern mehr Abstand.
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). vitest 1753/1753.

## C. Messung (12 Spiele je Format)

| | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Pässe mit Gegner < 2 m: aus / an / an mit `near` 5, `k` 0,5 | 66,2 / 64,1 / 68,1 % | 66,1 / 62,4 / 62,9 % | 57,2 / 55,4 / 58,2 % | 56,7 / 56,2 / 58,1 % |
| Passquote: aus / an | 73,8 / 73,9 % | 71,7 / 72,0 % | 69,4 / 68,2 % | 70,9 / 71,5 % |

## D. Ergebnis
- Die Hypothese ist widerlegt: Lockere Deckung ballfern senkt den Druckanteil kaum (0–4 Punkte). Der Druck entsteht nicht bei der
  Annahme, sondern danach: Der Ballführende hält den Ball (Bedenkzeit 0,4–0,8 s, Dribbling), während der Jäger heranläuft (Schritt 8e:
  Zeit vom Druck bis zum Pass 0,7–1,0 s). Früheres Abspielen (Schritt 9) senkte den Druck deutlich, kostete aber Abschlüsse.
- `MARK_LOOSE` bleibt aus; der Code bleibt drin (Nutzerentscheid E5).
- Offen für Phase 4: der Druckanteil. Kandidat ist die Bedenkzeit des Ballführenden ohne Druck (ein- und zweikontaktiges Spiel), nicht
  die Verteidigung.

## E. Risiken
Mit Schalter aus keine.

## F. Nachtrag 2026-12-06: aktiver Druck
Das Maß „Gegner unter 2 m beim Abspiel“ zählt auch Gegner, die nicht angreifen. Nachgemessen mit aktivem Druck wie bei StatsBomb (Gegner
läuft mit mehr als 1 m/s auf den Passgeber zu; `integdiag`, 30 Spiele je Format):

| | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Gegner < 2 m (bisheriges Maß) | 66,2 % | 66,1 % | 57,2 % | 56,7 % |
| aktiver Druck, Gegner < 5 m | 56,9 % | 56,4 % | 51,8 % | 52,7 % |
| aktiver Druck, Gegner < 2 m | 40,2 % | 37,8 % | 32,2 % | 32,7 % |
| Gegner < 2 m vor dem Passgeber | 59,0 % | 56,6 % | 47,6 % | 48,1 % |

Ergebnis: Auch mit aktivem Druck bis 5 m fallen 52–57 % der Pässe unter Druck, etwa fünfmal so viele wie in der Serie A (etwa 10,5 %,
StatsBomb ab etwa 5 m). Der hohe Druckanteil ist ein echter Befund, kein Artefakt des Maßes. Er bleibt offen; alle bisherigen einzelnen
Eingriffe (Schritte 8e, 9, `MARK_LOOSE`, `QUICK_PLAY`) senken ihn nicht ohne Nebenwirkung.
