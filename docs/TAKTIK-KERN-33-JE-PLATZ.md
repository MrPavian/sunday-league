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

Alle Teile sind seit dem 2026-12-31 eingeschaltet (Nutzer-OK). Jeder Teil hat einen Schalter und wurde einzeln gemessen. Die Verteilung der Ergebnisse (Tabelle oben) soll bleiben, wie sie ist.

1. **Weglassen:** Flügelspiel im Hinterhof und in der Halle nicht anbieten. KI-Trainer und alte Spielstände mit Flügelspiel spielen dort Ausgewogen.
   Eingeschaltet (`tactics.js` `STYLE_SITES`, `tests/taktikplatz.test.js`): Auf der Taktiktafel ist Flügelspiel dann gesperrt und erklärt, die
   eigene Einstellung bleibt für die anderen Plätze erhalten.
2. **Nachstellen:** gemessen, keine Änderung vorgeschlagen, siehe Abschnitt 4.
3. **Neu, nur auf kleinen Plätzen** (höchstens 5 gegen 5): vier Vorgaben, eingeschaltet (`plan.js` `SMALL_ORDERS`), siehe Abschnitt 5.
4. **Aufstieg als Lernweg:** eingeschaltet (`career/pitchlesson.js` `PITCH_LESSON`, `tests/platzlektion.test.js`). Wechselt mit der Liga die
   Spielerzahl, nennt der Co-Trainer in der Gruppe, was auf der Taktiktafel wegfällt und was dazukommt. Die Liste kommt aus denselben Regeln wie die
   Tafel. Eingestellte Vorgaben bleiben gespeichert und gelten wieder, sobald der Platz sie hergibt.

## 4. Werte je Platz nachstellen

Je Fassung 432 Spiele (gegen alle sechs anderen Spielweisen, beide Seiten), dieselben Startwerte vorher und nachher.

| Platz, Spielweise | Änderung | vorher | nachher | Unterschied |
|---|---|---|---|---|
| Ascheplatz, Flügelspiel | weniger breit und weniger Flanken | −0,25 | +0,04 | +0,30 ± 0,11 |
| dasselbe mit neuen Startwerten | | −0,10 | +0,01 | +0,12 ± 0,12 |
| Rasenplatz, Kurzpass | drei Einzelwerte und zwei Verbindungen | +0,35 | +0,29 bis +0,41 | bestenfalls −0,06 ± 0,11 |
| Sportplatz, Mauern | höher stehen, weniger lange Bälle, beides | +0,31 | +0,17 bis +0,24 | bestenfalls −0,15 ± 0,11, beides −0,07 ± 0,12 |
| Sportplatz, Offensiv | tiefere Abwehr, weniger nachrücken, beides | −0,34 | −0,26 bis −0,22 | bestenfalls +0,13 ± 0,14 |

Nichts davon ist gesichert. Der Gewinn beim Flügelspiel auf Asche schrumpfte mit neuen Spielen auf weniger als die Hälfte, und auch der Ausgangswert
war dort schon kleiner. Die Sonderwerte sind deshalb wieder ausgebaut.

Die drei anderen Ausreißer mit neuen Startwerten (je 432 Spiele, unveränderte Spielweisen):

| Platz, Spielweise | erste Messung | neue Startwerte |
|---|---|---|
| Rasenplatz, Kurzpass | +0,35 | +0,28 ± 0,20 |
| Sportplatz, Mauern | +0,31 | +0,09 ± 0,20 |
| Sportplatz, Offensiv | −0,34 | −0,16 ± 0,19 |

Mauern und Offensiv waren also zum größten Teil Zufall. Übrig bleibt ein kleiner Vorteil für Kurzpass auf dem Rasenplatz, den keine der
Fassungen oben gesichert kleiner macht. Alle drei bleiben, wie sie sind.

## 5. Vier Vorgaben für kleine Plätze

Je Fassung 200 Spiele, eine Mannschaft spielt das ganze Spiel mit der Vorgabe. Unterschied in der Tordifferenz zu denselben Startwerten ohne Vorgabe.

| Vorgabe | was sie macht |
|---|---|
| Über die Bande | Pässe und Schüsse über die Mauer, wenn der direkte Weg zu ist. Nur Hinterhof und Parkplatz, in der Halle spielen alle so |
| Draufhalten | 3 m weiter weg schießen, seltener noch einmal abspielen |
| Mann gegen Mann | jeder nimmt seinen Gegenspieler über den ganzen Platz, einer sichert ab, kostet Kraft wie „Hoch pressen“ |
| Torwart spielt mit | bei Ballbesitz bis an die Mittellinie, dafür ist das Tor leer |

| Tordifferenz je Spiel (± 0,10–0,18) | Hinterhof | Parkplatz | Halle | Ascheplatz |
|---|---|---|---|---|
| Über die Bande | −0,04 | +0,10 | – | – |
| Draufhalten | +0,04 | nicht gemessen | −0,02 | +0,11 |
| Mann gegen Mann | −0,04 | +0,01 | +0,07 bis +0,11 | −0,01 bis +0,17 |
| Torwart spielt mit | +0,07 | nicht gemessen | +0,01 | −0,06 |

- **Alle vier sind ausgeglichen**, keine ist ein Dauersieger. Auf dem Park gelten sie auch, dort ist nicht gemessen.
- **Mann gegen Mann** bringt mehr Schüsse (Halle +3, Asche +1 je Spiel) und etwas mehr Tore auf beiden Seiten, kostet dafür Kraft. Verworfene
  Fassungen: Der Absicherer deckt mit (Hinterhof −0,45), 1,2 m Abstand ohne Kraftverlust (Asche +0,62, Halle +0,38) und mit Kraftverlust (Asche +0,32).
- **Über die Bande:** Verworfen ist die Fassung, die auch bei nur engem Weg über die Mauer spielte (Hinterhof −0,33, Halle −0,23).
- **Torwart spielt mit:** Er steht 5 bis 12 % der Spielzeit vorn.
- KI-Trainer benutzen die vier Vorgaben nicht.
