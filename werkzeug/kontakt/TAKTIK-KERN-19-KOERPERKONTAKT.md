# Taktik-Kern 19: Körperkontakt (Audit P1 Punkt 8, 2026-12-26)

Schalter `CONTACT` (`src/sim/contact.js`), alle Plätze. Aus = bitgleich wie vorher. Test: `tests/koerperkontakt.test.js`.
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

## 4. Kleinere Plätze (je 192 Paarungen, 9000–9191)

| | Tore ohne → mit | Chancenwert | Gegner näher als 0,6 m (je Spieler und Stunde) |
|---|---|---|---|
| Sportplatz (9 gegen 9) | 3,82 → 3,86 (+0,05 ± 0,18) | −0,03 ± 0,07 | 239 → 72 |
| Rasenplatz (7 gegen 7) | 3,73 → 3,73 (0,00 ± 0,20) | −0,04 ± 0,08 | 310 → 129 |
| Asche (5 gegen 5) | 3,21 → 3,07 (−0,14 ± 0,16) | −0,18 ± 0,07 | 441 → 211 |
| Parkplatz (5 gegen 5) | 2,44 → 2,34 (−0,09 ± 0,15) | −0,25 ± 0,05 | 511 → 257 |
