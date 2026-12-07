# FIS 2.0 – Mittelfeld: Der 8er rückt nach (`MID_RUN`)

Stand 2026-12-07. ROADMAP „Verhalten der Spielerrollen“ Punkt 3 (Mittelfeld), Nutzerentscheid „1 und 2“.

## A. Diagnose
Bei einer Flanke ist der 8er im Mittel 27–30 m vom Tor entfernt, im Strafraum 0,23 je Flanke (`docs/FIS-2.0-34-FLANKE.md`). Sein Laufziel
liegt im Ballbesitz 2 m vor dem Ball (`src/sim/ai/support.js` anchor), er bekommt aber den Auftrag „anbieten“ (Trab) und hängt hinterher
(`roldiag`: im Ballbesitz 6 m hinter dem Ball).

## B. Schicht `MID_RUN` (`src/sim/midrun.js`, Standard **aus**, nur Großfeld, Spielwerte)
Ball im letzten Drittel: Der dem Strafraum nächste 8er (nicht der Ballführende) sprintet hinein – 12 m vor das Tor, halbe Torbreite zur
ballfernen Seite – mit dem Auftrag „Lauf“. Die Abseitsgrenze gilt weiter. Neu `tests/midrun.test.js` (2 Tests). Schalter aus: bitgleich.

## C. Messung (Großfeld)

| | aus | `MID_RUN` |
|---|---|---|
| 8er im Strafraum je Flanke / Abstand zum Tor (`widediag2`, 80 Spiele) | 0,23 / 30 m | 0,35 / 26 m |
| Angreifer im Strafraum bei der Flanke | 1,17 | 1,31 |
| 8er im Ballbesitz vor dem Ball (`roldiag`, 4 Systeme × 12) | −6,1 m | −5,9 m |
| Kopfballtore je Spiel (`hdrdiag`, 200 Spiele) | 0,060 | 0,075 |
| Tore (`hdrdiag` 200 / `goaldiag` 60) | 2,52 / 2,42 | 2,46 / 2,22 |
| MS: Schüsse / Tore je Spiel (`roldiag`) | 2,72 / 0,33 | 2,47 / 0,24 |

## D. Ergebnis
Kaum Wirkung: Der Ball ist im letzten Drittel nur kurz (Flanke nach 0,6 s), der 8er kommt aus 25–30 m nicht rechtzeitig. Tore eher
weniger (im Rauschen). `MID_RUN` bleibt aus; der Code bleibt.

Gemeinsamer Befund aus `WING_PLAY`, `CROSS_WAIT`, `MID_RUN`, `ATTACK_SET` und `BOX_ATTACK`: Mehr Spieler nach vorn zu schicken ändert
wenig, weil Angriffe im letzten Drittel sehr kurz sind und die meisten Tore nach Ballgewinnen fallen (Großfeld 66 % ≤ 10 s). Die
Laufwege allein sind nicht der Engpass.

## E. Risiken
Mit Schalter aus keine.
