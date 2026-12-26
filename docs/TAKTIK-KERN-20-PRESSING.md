# Taktik-Kern 20: Pressing und Fallenlassen je Spielweise (Audit P1 Punkt 7, 2026-12-26)

Schalter `TACTIC_CORE.press` (`src/sim/tacticcore.js` `coreHold`, Bewegung in `src/sim/ai/decide.js`), nur Großfeld,
**eingeschaltet (Nutzerentscheid 2026-12-26)**. Aus = bitgleich wie vorher.
Test: `tests/taktikkern.test.js` (A2).

## 1. Ausgangslage (336 Spiele, 48 je Spielweise)

Verglichen mit 190 Spielen der Premier League 2015/16 ([StatsBomb Open Data](https://github.com/statsbomb/open-data)) und den Laufwegen aus zwei
Spielen ([Metrica Sports Sample Data](https://github.com/metrica-sports/sample-data)).

| | echt | Spiel | Quelle |
|---|---|---|---|
| Ballgewinne höchstens 35 m vor dem gegnerischen Tor | 12,0 % (Mannschaften 9,1–14,6) | 10,6 % (Konter 8,0 … Pressing 14,5) | StatsBomb |
| Verlust im letzten Drittel, Ball binnen 5 s zurück | 33,9 % | 28,6 % | StatsBomb |
| Verlust im letzten Drittel: Ball nach 5 s weiter vorn um | 16 m | 26 m | StatsBomb |
| Verlust in der gegn. Hälfte: Gegner schießt binnen 15 s | 1,6 % | 17,1 % | StatsBomb |
| Feldspieler hinter dem Ball beim Verlust im letzten Drittel | 7,6 | 8,0 | Metrica |
| Gegner ≤ 3 m am Ballführenden, 0–3 s nach dem Ballwechsel | 38 % | 53 % | Metrica |
| … 3–8 s | 32 % | 54 % | Metrica |
| … über 8 s, Mittelfeld | 23 % | 49 % | Metrica |

- **Absicherung stimmt:** genug Spieler hinter dem Ball, die letzten zwei stehen ähnlich hoch.
- **Keine Spielweise ließ sich fallen.** Der Jäger lief den Ballführenden immer an, auch bei Mauern und Konter (84 % der engen Momente).
- Der erste Pass nach dem Ballgewinn ist nicht die Ursache: 7,6 m nach vorn (echt 8,1), über 10 m nach vorn 44 % (echt 43).
- Metrica sind nur zwei Spiele: Die Richtung ist belastbar, einzelne Punkte nicht. Beim Raumgewinn nach Ballverlust wichen sie ab (7 statt 16 m).
- Viele Schüsse nach Ballgewinn sind zum Teil gewollt: 2 × 4 Minuten mit knapp drei Toren.

## 2. Regel

- **Nachsetzen:** Nach einem Ballverlust greift der Jäger `counter` Sekunden an: Pressing 6, Offensiv und Kurzpass 4, Ausgewogen und Flügelspiel 3,
  Konter 1, Mauern 0. Danach stellt er.
- **Stellen:** 6 m torseitig vor dem Ball, bis der Ball die Pressinglinie `line` der Spielweise erreicht (Pressing überall, Offensiv hoher Block,
  Ausgewogen/Kurzpass/Flügelspiel eigene Hälfte, Konter/Mauern eigenes Drittel).
- **Auslöser** heben das Stellen auf: Ball an der Seitenlinie, Ballführender mit dem Rücken zur Spielrichtung, verunglückte Annahme.

Alle Werte sind Spielwerte nach dem Zielbild (`TAKTIK-KERN-01`).

## 3. Fassungen (je 48 Paarungen und Spielweise)

| Fassung | Ergebnis |
|---|---|
| A: nur Pressinglinie, erst nach dem Umschalten (6 s) | kleine Wirkung, weil die Phase „Umschalten“ fast die Hälfte der Zeit ausmacht |
| B: nur Konter und Mauern | kaum messbar |
| **C: A + begrenztes Nachsetzen** | wirkt, siehe unten |
| D: C + Abstand schon beim Pass (`BLOCK.flight`) | kein klarer Vorteil gegenüber C, verworfen |

## 4. Ergebnis Fassung C (504 gleiche Paarungen, jede Spielweise 72-mal gegen die anderen)

| | Pässe des Gegners je Abwehraktion | hohe Ballgewinne % | Gegner ≤ 3 m am Ball, Mitte % |
|---|---|---|---|
| Pressing | 4,0 → 4,1 | 14,5 → 12,8 | 43 → 42 |
| Offensiv | 4,9 → 5,0 | 12,4 → 11,5 | 43 → 43 |
| Ausgewogen | 5,0 → 5,0 | 10,0 → 11,0 | 43 → 39 |
| Kurzpass | 3,9 → 4,4 | 9,9 → 9,1 | 49 → 44 |
| Flügelspiel | 4,9 → 5,3 | 9,2 → 8,7 | 43 → 39 |
| **Konter** | **4,8 → 6,2** | **8,8 → 6,1** | **45 → 34** |
| **Mauern** | **4,9 → 7,0** | **9,5 → 7,4** | **44 → 35** |

Tore je Spiel 2,71 → 2,74 (+0,04 ± 0,09), 0–1 Tore 25,0 → 21,6 %, 5 und mehr Tore 15,1 → 13,5 %, Schüsse 15,7 → 15,6.

Tordifferenz je Spielweise gegen die anderen (144 Spiele je Spielweise, ± 0,12 bis 0,17):

| | Ausgewogen | Offensiv | Konter | Flügelspiel | Kurzpass | Pressing | Mauern |
|---|---|---|---|---|---|---|---|
| ohne | −0,08 | −0,07 | +0,24 | −0,12 | −0,24 | +0,16 | +0,12 |
| mit | +0,21 | +0,13 | −0,08 | −0,24 | −0,18 | +0,21 | −0,05 |

Die Spielweisen liegen damit ähnlich eng beieinander wie vorher; einzelne Unterschiede sind bei dieser Zahl nicht gesichert.

## 5. Tests

Neu: zwei Prüfungen in `tests/taktikkern.test.js`. Mit Nutzer-OK berichtigt: `tests/keeper.test.js` prüfte die Hände des Torwarts auf dem Großfeld mit
6 m (`keeperBox`), erlaubt ist dort der ganze Strafraum (`penaltyBox`, 16,5 m, `pitch.js` `keeperSweep.handsInBox`). Mit der Regel fing er einmal 6,75 m vor der Linie.

## 6. Offen

- Der Ballführende wird weiter enger angegangen als echt (Mitte 34–44 %, echt etwa 26 %).
- Nach einem Ballgewinn ist der Gegner weiter schneller vorn als echt.
- Mann- gegen Zonenpressing und Restverteidigung je Spielweise (die Absicherung ist heute schon realistisch).
