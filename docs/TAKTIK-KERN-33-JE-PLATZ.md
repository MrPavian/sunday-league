# Taktik-Kern 33: Taktik je Platzgröße – Messung und Vorschlag (ROADMAP 75, 2026-12-31)

Auftrag: Jedes Spielfeld für sich messen. Manche Spielweisen fallen auf kleinen Plätzen weg, dafür kommen dort andere Vorgaben dazu.

## 1. Messung

Stand d79012f. Sieben Plätze, alle 21 Paarungen der sieben Spielweisen, beide Seiten getauscht, je Platz 1.512 Spiele mit gleich starken Kadern
(432 Spiele je Spielweise). Tordifferenz je Spiel, Fehler ± 0,07–0,11. **Fett:** mehr als drei Fehler von null, `*`: mehr als zwei.

| Platz | Tore je Spiel | 0–1 Tor | 5+ Tore | Ausgewogen | Offensiv | Konter | Flügelspiel | Kurzpass | Pressing | Mauern |
|---|---|---|---|---|---|---|---|---|---|---|
| Hinterhof (4 gegen 4) | 3,79 | 11 % | 32 % | +0,12 | +0,22* | +0,11 | **−0,35** | +0,12 | −0,18 | −0,04 |
| Parkplatz | 2,50 | 29 % | 12 % | +0,10 | +0,17* | −0,15 | −0,11 | −0,07 | +0,23* | −0,17* |
| Halle | 2,59 | 27 % | 13 % | −0,02 | +0,16 | +0,04 | **−0,22** | −0,00 | +0,18* | −0,13 |
| Park | 2,15 | 37 % | 7 % | +0,09 | +0,11 | −0,03 | −0,02 | −0,06 | −0,05 | −0,05 |
| Ascheplatz | 3,48 | 14 % | 27 % | +0,05 | +0,18 | +0,02 | −0,25* | +0,21* | +0,05 | −0,26* |
| Rasenplatz | 3,60 | 13 % | 29 % | +0,01 | +0,01 | −0,21* | −0,06 | **+0,35** | +0,04 | −0,15 |
| Sportplatz (9 gegen 9) | 3,89 | 12 % | 36 % | +0,08 | **−0,34** | +0,00 | −0,08 | +0,22* | −0,19 | **+0,31** |

- **Die meisten Spielweisen sind auf den meisten Plätzen ausgeglichen** (Ziel: höchstens etwa ±0,2). Die Auffälligkeiten der ersten Messung vom
  2026-12-24 (Kurzpass auf Asche −0,58, Konter auf Asche +0,46) sind mit dem kleineren Platzbonus verschwunden.
- **Flügelspiel verliert auf den engen Plätzen mit Mauern:** im Hinterhof gegen alle sechs anderen (wenigste Schüsse, wenigste angekommene Pässe),
  in der Halle ebenso. Auf dem Parkplatz, auch mit Banden, fällt es weniger ab (−0,11). Auf Asche ist es ebenfalls zu schwach.
- **Zu stark:** Kurzpass auf dem Rasenplatz (gewinnt gegen alle sechs anderen), Mauern auf dem Sportplatz (+0,73 gegen Offensiv).
- **Zu schwach:** Offensiv auf dem Sportplatz.

## 2. Was echte Kleinfeldmannschaften machen

Futsal ist die am besten untersuchte kleine Form (5 gegen 5, Halle). Für Bolzplatz und Hinterhof gibt es keine Zahlen.

| Beobachtung | Quelle |
|---|---|
| Vier Grundordnungen: 1-3, 3-1, 2-2 und 4-0; keine ist klar besser | [FIFA, Futsal-WM 2021](https://fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/attacking-phase.php) |
| Torwart als fünfter Feldspieler: WM 2024 74,5 % mehr Einsätze als 2021, Tor in 5,9 % der Situationen (2021: 1 %) | [FIFA, Futsal-WM 2024](https://www.fifatrainingcentre.com/en/game/tournaments/ffwc/2024/understanding-fifa-futsal-world-cup-2024-in-5-key-observations.php) |
| Hohes Pressing 40,4 % weniger Zeit, tiefer Block 15,2 % mehr | ebenda |
| Direktabschlüsse sind 40,9 % der Tore, Standards 22,4 % | ebenda |

## 3. Vorschlag

Jeder Teil bekommt einen Schalter, zuerst aus, und wird einzeln gemessen. Die Verteilung der Ergebnisse (Tabelle oben) soll bleiben, wie sie ist.

1. **Weglassen:** Flügelspiel im Hinterhof und in der Halle nicht anbieten. KI-Trainer und alte Spielstände mit Flügelspiel spielen dort Ausgewogen.
   Gebaut, ausgeschaltet (`tactics.js` `STYLE_SITES`, `tests/taktikplatz.test.js`): Auf der Taktiktafel ist Flügelspiel dann gesperrt und erklärt, die
   eigene Einstellung bleibt für die anderen Plätze erhalten.
2. **Nachstellen:** Kurzpass auf dem Rasenplatz abschwächen; Mauern und Offensiv auf dem Sportplatz angleichen; Flügelspiel auf Asche stärken.
3. **Neu, nur auf kleinen Plätzen** (höchstens 5 gegen 5), als Trainerbefehl oder Vorgabe:
   - *Torwart mit nach vorn* bei Rückstand (heute erst ganz am Ende des Spiels, `LATE.gkUp`)
   - *Mann gegen Mann* über den ganzen Platz
   - *Über die Bande* spielen, wo es Mauern gibt
   - *Draufhalten* aus der Distanz
4. **Aufstieg als Lernweg:** Der Co-Trainer erklärt beim Wechsel auf den größeren Platz, was wegfällt und was dazukommt.
