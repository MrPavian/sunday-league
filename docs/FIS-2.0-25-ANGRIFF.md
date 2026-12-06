# FIS 2.0 – Angriff gegen den geordneten Gegner (Diagnose und erste Schalter)

Stand 2026-12-06. Nutzerentscheid „A“ zu `docs/FIS-2.0-24-BLOCK.md` Abschnitt E: eigenes Vorhaben „Angriff gegen geordneten Gegner“,
damit `BLOCK` die Tore nicht mehr kostet.

## A. Diagnose (Werkzeug `posdiag`, 30 Spiele je Format, ausgewogen gegen ausgewogen)
Zeitmaß: Die Spieler laufen in echtem Tempo, die Spielzeit ist gerafft (Großfeld zwei Halbzeiten zu 300 s). Bei 114–145 Ballbesitzen je
Spiel dauert ein Besitz im Mittel nur wenige Sekunden. „Geordneter Angriff“ = Ballbesitz ab 4 s.

| | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Ballbesitze je Spiel | 113,8 | 117,3 | 144,7 | 135,4 |
| davon ab 4 s | 15 % | 21 % | 30 % | 40 % |
| Tore aus geordnetem Angriff, ohne / mit `BLOCK` | 0,83 / 1,03 | 0,97 / 0,87 | 1,17 / 1,03 | 1,30 / 1,03 |
| Tore direkt nach Ballgewinn (Besitz < 4 s), ohne / mit | 2,23 / 1,33 | 1,83 / 1,03 | 1,00 / 0,60 | 1,07 / 0,63 |
| geordneter Angriff: Strafraum mit Ball erreicht | 75 % | 41 % | 23 % | 4,5 % |
| geordneter Angriff: Ende im Zweikampf | 23 % | 25 % | 32 % | 40 % |

`BLOCK` kostet die Tore direkt nach Ballgewinnen (weniger Ballgewinne); die Tore aus geordnetem Angriff bleiben etwa gleich.

Großfeld, Eintritt ins Angriffsdrittel (12 Spiele): Ball 25 m vor dem Tor, letzte Linie 19 m vor dem Tor (also vor dem Strafraum);
0,74–0,79 Mitspieler vor dem Ball gegen 3,6 Gegner. In 74 % der Fälle bringt ein Stürmer selbst den Ball, der zweite Stürmer steht etwa
auf Ballhöhe. In Einzelszenen (`fwddbg`) stehen die Stürmer meist schon an der letzten Linie – vorn fehlt Raum, nicht Stellung.

## B. Schicht `ATTACK_SET` (`src/sim/attack.js`, Standard **aus**, alle Werte Spielwerte)
- `box`: Ball im Angriffsdrittel, auch zentral – Stürmer laufen in den Strafraum (`src/sim/ai/support.js` anchor); freier Mitspieler im
  Strafraum zählt beim Pass `bonus` = 0,5 mehr (`src/sim/options.js`).
- `ahead`: Ball in der gegnerischen Hälfte – Stürmer ohne Ball an der letzten Linie; Gegner in der Nähe schrecken beim Freilaufen nur
  halb so stark ab.

Neu `tests/attackset.test.js` mit 3 Tests: Schalter aus; Strafraum-Prüfung `inBox`; `box` schickt den Stürmer bei zentralem Ball in den
Strafraum. Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich).

## C. Messung (30 Spiele je Format; `BLOCK` = `hold` + `release` + `flight`, `relZone` 0,33)

| Variante | Strafraum erreicht (geordnet) | Tore geordnet | Tore nach Ballgewinn | Tore gesamt 5er / 7er / 9er / Großfeld |
|---|---|---|---|---|
| aus | 75 / 41 / 23 / 4,5 % | 0,83 / 0,97 / 1,17 / 1,30 | 2,23 / 1,83 / 1,00 / 1,07 | 3,33 / 2,97 / 2,33 / 2,47 |
| `box` | 75 / 45 / 23 / 5,2 % | 1,00 / 0,70 / 1,17 / 1,13 | 2,63 / 1,80 / 1,07 / 1,20 | 3,80 / 2,77 / 2,90 / 2,53 |
| `BLOCK` + `box` | 78 / 44 / 18 / 4,2 % | 1,30 / 1,27 / 1,30 / 0,73 | 1,53 / 1,00 / 0,87 / 0,57 | 2,97 / 2,37 / 2,63 / 1,43 |
| `ahead` | 74 / 45 / 22 / 5,4 % | 1,00 / 1,07 / 1,00 / 1,23 | 2,23 / 1,87 / 1,27 / 1,17 | 3,53 / 3,10 / 2,87 / 2,60 |
| `BLOCK` + `ahead` | 82 / 43 / 18 / 5,2 % | 0,97 / 0,80 / 1,00 / 0,77 | 1,53 / 1,13 / 1,10 / 1,00 | 2,57 / 2,27 / 2,67 / 1,93 |

Tore bei 30 Spielen schwanken um etwa ± 0,3. Keiner der beiden Schalter bringt den Ball auf dem Großfeld öfter in den Strafraum.

## D. Ergebnis und nächster Hebel
- `ATTACK_SET` bleibt aus; der Code bleibt drin.
- Die letzte Linie steht auf dem Großfeld rund 19 m vor dem Tor, also vor dem Strafraum. Wer an der Linie lauert, steht außerhalb.
  In den Strafraum führt nur der Raum hinter der Kette: Pass in die Tiefe mit getimtem Lauf, Dribbling am Verteidiger vorbei,
  Doppelpass. Das sind die nächsten Kandidaten; jeder ist ein eigener Schritt.

## E. Risiken
Mit Schalter aus keine.
