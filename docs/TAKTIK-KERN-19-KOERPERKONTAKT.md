# Taktik-Kern 19: Körperkontakt (Audit P1 Punkt 8, 2026-12-26)

Schalter `CONTACT` (`src/sim/contact.js`), alle Plätze, **eingeschaltet (Nutzerentscheid 2026-12-26)**. Aus = bitgleich wie vorher. Test: `tests/koerperkontakt.test.js`.
Darstellung: `src/render/reactions.js` `bumpPlan`, `src/render/MatchView.js`.

## 1. Ausgangslage

- **Zusammenstöße hatten keine Folgen.** Überlappten sich zwei Spieler, wurden sie nur auseinandergeschoben; das Tempo blieb. Nach einem Aufprall mit
  über 5 m/s liefen beide gleich schnell weiter (28,9 Fälle je Spiel abseits des Balls). Die Kraft eines Spielers spielte dabei keine Rolle.
- **Die Spieler liefen ständig ineinander.** Vergleich mit den Laufwegen aus zwei echten Spielen
  ([Metrica Sports Sample Data](https://github.com/metrica-sports/sample-data), 25 Bilder je Sekunde, 112 min mit Ball im Spiel), Großfeld:

| nur bei laufendem Ball | echt | vorher | mit Regel |
|---|---|---|---|
| Gegner näher als 0,6 m, je Spieler und Stunde | 47 / 50 | 137 | 41 |
| Mitspieler näher als 0,6 m | 10 / 11 | 42 | 11 |
| Tempo aufeinander zu unter 1 m, am Ball (Median / 90 %) | 2,1–2,2 / 3,9–5,0 m/s | 4,0 / 7,2 | 2,8 / 5,6 |
| … abseits des Balls (Median / 90 %) | 1,3–1,5 / 3,3–3,6 m/s | 3,8 / 7,1 | 1,4 / 3,6 |

Zwei Spiele: Die Größenordnung ist belastbar, einzelne Punkte nicht. Zum Vergleich zählt eine Videostudie über 50 Spiele rund 28 Berührungen des
Oberkörpers je Spieler und Stunde ([Faude u. a. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC8863802)).

## 2. Regel

- **Abstand halten** (`room`): Wer ohne Ball läuft, läuft höchstens so schnell auf andere zu, dass er in `tau` 0,4 s bis auf `gap` 0,6 m heran ist, und geht
  seitlich vorbei. Nicht näher als 2,5 m am Ball und nicht vor dem ruhenden Ball.
- **Stellen** (`jockey`): Am Ball bremst der Verteidiger vor dem Ballführenden ab (`tauBall` 0,35 s, `gapBall` 0,4 m). Freie Bälle holt er weiter mit
  vollem Tempo.
- **Zusammenstoß** (`bump`): Das Tempo aufeinander zu geht verloren (Impulserhaltung, unelastisch, hergeleitet), der Kräftigere verliert weniger. Ab
  1,5 m/s kommt man kurz aus dem Tritt: 0,12 s je m/s Stoß nur 40 % Antritt und halbe Ballführung.
- **Bild:** Ab 0,8 m/s Stoß taumelt der Getroffene in die Richtung des Stoßes. Nur die Haltung, Ort und Drehung kommen aus der Simulation.

Abstände und Zeiten sind Spielwerte, eingemessen auf die Tabelle oben; Wirkung des Stoßes (`stag`, `slow`, `grip`, `mass`) Spielwerte.
Torhüter sind ausgenommen.

## 3. Ergebnis Großfeld (816 gleiche Paarungen, 10000–10815)

| je Spiel | ohne | mit | gepaart |
|---|---|---|---|
| Tore | 2,84 | 2,74 | −0,11 ± 0,08 |
| Chancenwert | 2,04 | 2,00 | −0,04 ± 0,03 |
| 0:0 | 5,5 % | 6,7 % | +1,2 ± 1,2 |
| 0 oder 1 Tor | 22,7 % | 25,3 % | +2,6 ± 2,0 |
| fünf Tore und mehr | 17,5 % | 13,6 % | −3,9 ± 1,7 |
| Unentschieden | 24,3 % | 23,2 % | −1,1 ± 2,1 |
| Außenseiter gewinnt | 33,0 % | 30,2 % | −2,8 ± 2,3 |
| Schüsse | 16,1 | 15,6 | −0,5 ± 0,2 |
| Passquote | 69,9 % | 70,3 % | +0,5 ± 0,2 |

Tordifferenz je Spielweise, gepaart: ausgewogen +0,04 ± 0,16, offensiv +0,12 ± 0,19, Konter −0,03 ± 0,17, Flügelspiel +0,17 ± 0,17, Kurzpass
−0,26 ± 0,17, Pressing −0,12 ± 0,18, Mauern +0,09 ± 0,18.

## 4. Kleinere Plätze (gleiche Paarungen ab 9000)

| | Tore ohne → mit | Chancenwert | Außenseiter gewinnt | Gegner näher als 0,6 m (je Spieler und Stunde) |
|---|---|---|---|---|
| Sportplatz (9 gegen 9), 576 | 3,86 → 3,87 (+0,01 ± 0,11) | −0,02 ± 0,04 | 26,7 → 32,3 % | 239 → 72 |
| Rasenplatz (7 gegen 7), 576 | 3,81 → 3,62 (−0,19 ± 0,11) | −0,14 ± 0,04 | 28,1 → 29,3 % | 310 → 129 |
| Asche (5 gegen 5), 576 | 3,30 → 3,21 (−0,09 ± 0,10) | −0,12 ± 0,04 | 29,5 → 26,4 % | 441 → 211 |
| Parkplatz (5 gegen 5), 192 | 2,44 → 2,34 (−0,09 ± 0,15) | −0,25 ± 0,05 | 24,5 → 25,5 % | 511 → 257 |

Tordifferenz je Spielweise ohne → mit (je 133–157 Spiele, ± 0,17):

| | Sportplatz | Rasenplatz | Asche |
|---|---|---|---|
| ausgewogen | −0,01 → −0,24 | −0,31 → +0,14 | +0,47 → −0,10 |
| offensiv | −0,13 → +0,18 | +0,04 → +0,24 | +0,23 → +0,45 |
| Konter | −0,02 → +0,44 | −0,24 → −0,23 | −0,35 → +0,12 |
| Flügelspiel | +0,03 → −0,05 | +0,14 → +0,19 | −0,18 → −0,54 |
| Kurzpass | +0,38 → −0,04 | +0,34 → +0,26 | −0,42 → −0,19 |
| Pressing | −0,18 → −0,28 | +0,12 → +0,01 | +0,10 → +0,24 |
| Mauern | −0,10 → +0,06 | −0,13 → −0,68 | +0,14 → +0,03 |

Der größte Ausschlag (Mauern auf dem Rasenplatz) hat sich nicht bestätigt: 288 neue Spiele nur mit Mauern gegen alle anderen brachten −0,28 ohne und
−0,20 mit Regel (gepaart +0,08 ± 0,15, Chancenwert −0,11 ± 0,06). Flügelspiel auf Asche (−0,37 ± 0,19) ist nicht gezielt nachgemessen.

## 5. Nebenwirkungen (Großfeld, neue Startwerte)

| | ohne | mit |
|---|---|---|
| „Tempo raus“: Pässe je Ballbesitz (40 Spiele) | +24 ± 5 % | +24 ± 4 % |
| „Tief stehen“: Pässe (40 Spiele) | +16 ± 2 % | +14 ± 2 % |
| „Sicher“: Pässe (48 Spiele) | +12 ± 3 % | +16 ± 2 % |
| `BOX_PLAY`: Schüsse aus dem Strafraum (48 Spiele) | +28 ± 10 % | +30 ± 9 % |
| Flügelspiel: Flanken je Spiel (48 Spiele zu 600 s) | 5,3 | 4,9 (−0,4 ± 0,5) |
| Fänge des Torwarts je Spiel (Parkplatz, Park, Halle, 36 Spiele) | 1,3 | 1,6 |
