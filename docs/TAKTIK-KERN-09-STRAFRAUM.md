# Taktik-Kern 09 – Öfter in den Strafraum (`BOX_PLAY`, 2026-12-24)

Nutzerauftrag 2026-12-24 „Ok weiter mit dem Strafraum“ (Audit P1 7b, ROADMAP 63 Teil D). Code: `src/sim/boxplay.js`, Blocken
`src/sim/actions.js` `SHOT_BLOCK`, Bewegung `src/render/player/animate.js` `legBlockLayer`. Nur Großfeld. Tests:
`tests/strafraum.test.js`, `tests/beinblock.test.js`.

## 1. Diagnose: echt gegen Spiel

Quelle: [StatsBomb Open Data](https://github.com/statsbomb/open-data), 80 Spitzenspiele (Premier League 2015/16, WM 2022, EM 2024),
Positionsbilder (360) aus 16 davon – nur Bilder, in denen der ganze Strafraum zu sehen ist (verzerrt zu Angriffen, die schon stehen).
Spiel: Großfeld, zufällige Spielweisen, 96 Spiele, Stand nach dem Abwehr-Paket.

| je 100 Ballbesitze | echt | Spiel |
|---|---|---|
| bis ins Angriffsdrittel | 62 | 39 |
| in den Strafraum | 13 | 4,2 |
| mit Schuss | 13 | 14,5 |
| Schüsse aus dem Strafraum | 60 % | 46 % |
| Tor je Schuss innen / außen | 15,9 / 3,5 % | 30 / 10 % |

| Ball 17–25 m vor dem Tor | echt | Spiel |
|---|---|---|
| Mitspieler im Strafraum | 1,5 | 0,35 |
| Gegner im Strafraum | 3,1 | 0,96 |
| letzte Abwehrlinie vor dem Tor | 12,6 m | 17,8 m |
| Mitspieler vor dem Ball | 3,3 | 1,5 |

| Weg ins Angriffsdrittel (Median) | echt | Spiel |
|---|---|---|
| Start 35–55 m vor dem Tor | 6,8 s | 2,4 s |
| Start 55–70 m | 11,5 s | 4,3 s |
| Start 70–90 m | 13,4 s | 7,1 s |

Bei 70 % der Schüsse aus dem Strafraum (echt) steht ein Verteidiger höchstens 1,2 m neben der Schussbahn, im Spiel bei 12 %; echt wird
27 % geblockt, im Spiel 1–2 %.

Ursachen: (1) `aiDecide` fragte zuerst nach dem Schuss, ohne ihn mit einem Mitspieler in besserer Lage zu vergleichen. (2) Der Ball ist
zwei- bis dreimal so schnell vorn wie echt – Mitspieler und Abwehr sind noch unterwegs, der Strafraum ist leer. (3) Die Kette bleibt zu
hoch, und die Abseitslinie hält die Stürmer vor dem Strafraum. (4) Der Absicherer lief einem Punkt 3,5 m vor dem fahrenden Ball
hinterher (5–6 m Rückstand) und stand nur in 13 % der Zeit in der Schussbahn. (5) Klärungen gingen nie ins Toraus.

Das Tempo (2) bleibt: Im 2 × 4-Minuten-Spiel würden echte Angriffsdauern die Tore etwa halbieren (hergeleitet aus Ballbesitzen je Spiel
80 statt 172). Deshalb werden die echten Anteile angenähert, nicht erreicht.

## 2. Bausteine

`pass`, `carry`, `shots` (Entscheidung), `fill` (Besetzung, je Spielweise 2–4 Leute), `drop` (Kette fällt mit, nahe Mittelfeldspieler
gehen hinter den Ball), `lane` (Schussbahn zustellen), `out` (Klärung zur Ecke nach echten Quoten) – Beschreibung und Werte im Kopf von
`src/sim/boxplay.js`. Dazu `SHOT_BLOCK`: Flache Schüsse, die höchstens 1 m an einem Verteidiger vorbeigehen, blockt er mit gestrecktem
Bein (so weit reicht das Bein im 3D-Bild); 35 % davon fälscht er ab (echt gehen 34 % der geblockten Schüsse ins Aus).

## 3. Verworfen (gemessen)

| Versuch | Ergebnis |
|---|---|
| Nachrücken, Kette aufrücken, Ballführer wartet (`CATCH_UP`, `BLOCK_UP`, `CARRY_WAIT`) dazu | keine bessere Besetzung (12 Spiele) |
| Besetzung schon ab 52 m, alle mit 4 Leuten | Konter +0,45 Tore je Spiel, 2,94 Tore |
| Besetzung ab 52 m, 2–4 Leute je Spielweise | 2,91–2,98 Tore, 20–22 % Spiele mit 0/1 Tor; Besetzung nicht besser als ab 38 m |
| ganzes Mittelfeld sprintet hinter den Ball | Kraft am Ende 63 → 55 % |
| hinterster Zentraler bleibt 12 m hinter dem Ball | 2,34 Tore, 34 % Spiele mit 0/1 Tor, Konter unverändert +0,36 |

## 4. Spielweisen

Mit besetztem Strafraum lebten „Konter“ (+0,37) und „Mauern“ (+0,27 Tore je Spiel) zu gut von schnellen Gegenstößen. `tactics.js`: Konter
`long` 0,55 → 0,3, `forward` 0,1 → 0,07, `tire` 0,95 → 1; Mauern `long` 0,6 → 0,45, `tire` 0,9 → 0,95. Einzeln gemessen (Konter gegen alle,
je 400 Spiele): weniger lange Bälle +0,41 → +0,17, normaler Kraftverbrauch → +0,30; Schussfreude, Aufrücken und lauernde Spitzen ohne
Wirkung, höhere Linie → +0,60. Die Werte gelten auf allen Plätzen; auf den sieben kleineren (je 400 Spiele vorher/nachher) fällt keine der
beiden aus dem Rahmen (Sportplatz Konter +0,44 → +0,35, Mauern +0,38 → −0,08; Tabelle je Platz: ROADMAP 75).

Befehle „Sicher“ und „Ball halten“: Für sie muss ein Pass in den Strafraum `minSafe` 0,15 wert sein – ohne das sank ihre Wirkung von +22 auf
+10 % Pässe (12 Spiele), damit wieder +22 %.

## 5. Ergebnis (eingeschaltet 2026-12-24, Nutzerentscheid)

Dieselben 800 Spiele, zufällige Spielweisen:

| | Version 173 | nur Abwehr-Paket | mit Strafraum |
|---|---|---|---|
| Tore (SD) | 2,71 (1,58) | 2,53 (1,52) | 2,66 (1,63) |
| 0:0 / 0 oder 1 Tor | 5,5 / 24,5 % | 8,4 / 27,1 % | 6,6 / 25,8 % |
| Remis | 22,1 % | 26,8 % | 22,4 % |
| Abstand 3+ / 4+ | 16,2 / 7,0 % | 15,8 / 4,5 % | 14,8 / 6,8 % |
| 5+ / 6+ Tore | 12,4 / 5,1 % | 11,9 / 2,9 % | 14,9 / 5,5 % |
| Außenseiter gewinnt | 26,9 % | 26,6 % | 28,9 % |

| Tordifferenz je Spiel (SE ~0,12) | Version 173 | nur Abwehr-Paket | mit Strafraum |
|---|---|---|---|
| Ausgewogen | −0,07 | −0,11 | −0,10 |
| Offensiv | −0,13 | +0,01 | −0,13 |
| Konter | +0,20 | −0,01 | +0,26 |
| Flügel | +0,09 | −0,10 | +0,03 |
| Kurzpass | +0,13 | −0,10 | −0,15 |
| Pressing | −0,22 | +0,22 | +0,16 |
| Mauern | −0,01 | +0,09 | −0,06 |

Szenen (96 Spiele; Fassung vor den letzten kleinen Änderungen an `driven` und `minSafe`):

| | Version 173 | nur Abwehr-Paket | mit Strafraum | echt |
|---|---|---|---|---|
| Schüsse je Spiel | 17,9 | 13,4 | 15,8 | 24 (172 Ballbesitze) |
| Schüsse aus dem Strafraum | 38 % | 46 % | 63 % | 60 % |
| Ballbesitze mit Eintritt in den Strafraum | 3,2 % | 4,2 % | 8,4 % | 13 % |
| Schüsse geblockt | 1 % | 1 % | 18 % | 27 % |
| Ecken je Spiel | 2,2 | 1,3 | 2,5 | 9,3 (172 Ballbesitze) |
| Tor je Schuss innen / außen | 26 / 8 % | 30 / 10 % | 24 / 4 % | 15,9 / 3,5 % |
| Gegner im Strafraum (Ball 17–25 m) | 0,7 | 1,0 | 2,3 | 3,1 |
| Mitspieler im Strafraum (Ball 17–25 m) | 0,3 | 0,35 | 0,55 | 1,5 |

Alle Ereignisse je Spiel verglichen (96 Spiele): Fouls, Karten, Abseits, Elfmeter (0,16 → 0,19) und Verletzungen unverändert; Kraft am Ende
60,6 → 57,8 %; 0,7 Wechsel mehr je Spiel.

Offen: Flanken und Kopfballtore (nächster Teil), Mitspieler rücken wegen des Tempos weiter zu spät nach.

Tests (Nutzerfreigaben 2026-12-24): 3 der 6 Vergleichsspiele in `golden.json` erneuert (Konter/Mauern auf Parkplatz, Ascheplatz, Halle);
`highlights.test.js` nimmt ab Startwert 5 das erste Spiel mit Tor (das feste endete 0:0). `attackset.test.js` schaltet `BOX_PLAY` für den
alten Schalter aus. Pässe in den Lauf rund um den Strafraum zählen nicht als Steilpass (`actions.js`, `temporein.test.js`).
