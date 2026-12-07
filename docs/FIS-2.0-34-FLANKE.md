# FIS 2.0 – Mittelfeld: Abnehmer bei Flanken (`CROSS_WAIT`)

Stand 2026-12-07. ROADMAP „Verhalten der Spielerrollen“ Punkt 3 (Mittelfeld), Nutzerentscheid „1 und 2“ (8er/10er im Zentrum und
Abnehmer bei Flanken). Vergleich mit echten Werten je Tor (`docs/FIS-2.0-33-MASSSTAB.md`).

## A. Diagnose (Großfeld, `widediag2` 80 Spiele, `hdrdiag` 200 Spiele)
- `WING_PLAY` (aus) mit `exec` neu gemessen: mehr Ballbesitz außen (27,5 → 33,7 %), Flanken 7,5 → 8,1, aber Tore 2,52 → 2,22 – bleibt aus.
- Kommt ein Mitspieler außen im letzten Drittel an den Ball (11,6 je Spiel; Ball etwa 21 m vor dem Tor), flankt er im Mittel nach
  0,63 s; nur 43 % sind dabei bedrängt.
- Der zweite Stürmer läuft richtig (Laufziel zu 88 % der Strafraum), wartet aber an der Abseitslinie: hinterster Verteidiger beim
  Eintritt außen 15 m, bei der Flanke 8,6 m vor dem Tor.
- Im Strafraum bei der Flanke (je Flanke): MS 0,78, 8er 0,23, ballferner Außen 0,16, sonst niemand; der 8er ist im Mittel 30 m, der
  ballferne Außen 34 m vom Tor entfernt.

## B. Schicht `CROSS_WAIT` (`src/sim/crosswait.js`, Standard **aus**, nur Großfeld, Spielwerte)
Unbedrängt (kein Gegner < 2,5 m) und mit weniger als `n` = 2 Mitspielern im Strafraum flankt er noch nicht – höchstens `max` s je Anlauf;
er spielt dann wie sonst weiter. Neu `tests/crosswait.test.js` (2 Tests). Schalter aus: bitgleich.

## C. Messung (Großfeld)

| | aus | `max` 1,5 s | `max` 2,5 s |
|---|---|---|---|
| Flanken je Spiel | 7,50 | 6,91 | 6,72 |
| Angreifer im Strafraum bei der Flanke | 1,17 | 1,39 | 1,43 |
| Zeit bis zur Flanke | 0,63 s | 0,60 s | 0,55 s |
| Kopfballtore je Spiel | 0,060 | 0,060 | 0,060 |
| Ecken je Spiel | 2,90 | 3,27 | 3,23 |
| Tore (`hdrdiag` 200 / `goaldiag` 60) | 2,52 / 2,42 | 2,44 / 2,43 | 2,44 / 2,50 |

## D. Ergebnis
Ohne Wirkung: Statt zu warten, spielt der Außen ab oder verliert den Ball; die Flanken, die kommen, kommen so schnell wie vorher. Die
Mitspieler sind zu weit weg (8er 27–30 m), als dass eine kurze Wartezeit hilft. `CROSS_WAIT` bleibt aus; der Code bleibt. Der
eigentliche Engpass ist das Nachrücken des Mittelfelds (8er) – nächster Teil.

## E. Risiken
Mit Schalter aus keine.
