# Taktik-Kern – 03: Ist-Messung (2026-12-21, ROADMAP 63 Schritt 2)

Profil der sieben heutigen Spielweisen gegen „Ausgewogen“, Großfeld, Niveau 5, KI-Trainer aus, je 200 Spiele (Seiten im Wechsel),
mit dem eingeschalteten Schussmodell (`SHOT_VALUE`, `FAR_SHOT`). Messgrößen wie in `TAKTIK-KERN-01-ZIELBILD.md` Abschnitt 3
(Skript `profile` im Arbeitsordner; Großfeld: „hoher Ballgewinn“ = Beginn im gegnerischen Drittel, ≤ 35 m vor dem Tor). Werte je Spiel
für die Mannschaft mit der Spielweise; * = gesichert anders als „Ausgewogen“ (95 %).

| Spielweise | Ballbes. % | PPDA | hohe Ballgew. | davon Schuss | Aufbau-angr. (10+ P.) | Direktangr. | Konter | Tempo m/s | Blockhöhe m | Blocklänge m | Blockbreite m | Flanken | lange Bälle | Schüsse | xG | Tore | Gegentore |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ausgewogen | 49,6 | 3,63 | 1,26 | 0,43 | 0,06 | 6,2 | 2,17 | 6,5 | 48,4 | 45,3 | 40,5 | 4,0 | 18,1 | 10,1 | 1,47 | 1,46 | 1,65 |
| Offensiv | 49,0* | 3,54 | 1,73* | 0,53 | 0,05 | 6,6 | 2,42 | 6,6 | 51,8* | 41,0* | 41,1* | 5,3* | 17,3* | 11,4* | 1,52 | 1,25 | 1,64 |
| Konter | 47,8* | 3,75 | 1,60* | 0,60* | 0,03 | 7,4* | 3,09* | 7,1* | 48,3 | 47,7* | 38,6* | 4,4 | 32,9* | 13,2* | 1,81* | 1,82* | 1,46 |
| Flügelspiel | 49,6 | 3,62 | 1,60* | 0,51 | 0,04 | 6,1 | 2,15 | 6,6 | 48,6 | 45,1 | 43,0* | 5,9* | 20,6* | 9,8 | 1,43 | 1,55 | 1,32* |
| Kurzpass | 52,2* | 3,50 | 1,64* | 0,51 | 0,32* | 4,3* | 1,56* | 6,0* | 51,1* | 42,9* | 41,2* | 3,3* | 12,4* | 8,9* | 1,42 | 1,40 | 1,23* |
| Hohes Pressing | 50,0 | 3,24* | 1,72* | 0,44 | 0,05 | 5,8 | 2,06 | 6,5 | 53,5* | 39,4* | 40,4* | 4,5* | 17,9 | 10,6 | 1,56 | 1,43 | 1,71 |
| Mauern | 48,7* | 3,73 | 1,39 | 0,52 | 0,08 | 6,6 | 2,85* | 7,1* | 46,9* | 50,6* | 37,0* | 3,0* | 36,4* | 11,7* | 1,67* | 1,79* | 1,85 |

## Befunde gegen das Zielbild

1. **Kaum Unterschiede im Ballbesitz** (47,8–52,2 %). Ballbesitz-Spielweisen müssten klar darüber, tiefe Blöcke klar darunter liegen.
2. **Pressing kaum sichtbar:** PPDA 3,2–3,8 bei allen (Pressing nur −0,4); Blockhöhe Mauern 46,9 m gegen Pressing 53,5 m – nur 6,6 m
   Abstand (Bezug Premier League, Abwehraktionen vom eigenen Tor: tief ~38 m, hoch ~48–51 m, Recherche Abschnitt 7).
3. **Mauern ist nicht kompakt, sondern am längsten** (50,6 m; Mittelfeldblock WM 2022 ~28 m) – das Gegenteil eines tiefen Blocks.
   Alle Blöcke sind 39–51 m lang, also deutlich auseinandergezogen.
4. **Kein Aufbauspiel:** Ballbesitzphasen mit 10 oder mehr Pässen kommen praktisch nicht vor (Kurzpass 0,3 je Spiel).
5. **Lange Bälle sind die stärkste Angriffswaffe:** Die beiden Spielweisen mit doppelt so vielen langen Bällen (Konter 32,9, Mauern 36,4)
   schießen die meisten Tore (1,82 und 1,79 gegen 1,46) – auch „Mauern“ greift damit erfolgreicher an als „Ausgewogen“.
6. **Wirkungen, die stimmen:** Kurzpass und Flügelspiel kassieren weniger Gegentore; Flügelspiel flankt mehr, Pressing gewinnt den Ball
   höher (+0,5 hohe Ballgewinne), Kurzpass spielt mehr Aufbau und weniger lange Bälle.
7. **Angriffstempo** 6–7 m/s (Opta nennt für direkte Teams ~2 m/s; die Definitionen sind nicht gleich, Vergleich nur mit Vorsicht).

## Gegenmittel-Matrix 7 × 7

Je Feld 120 Spiele (Team A spielt die Zeilen-Spielweise, Team B die Spalten-Spielweise), Messskript `tk/profile.mjs --a --b --n=120`.
Angegeben ist der **Torabstand von A gegenüber dem Bezug**: (Tore − Gegentore) der Zeile minus (Tore − Gegentore) von „Ausgewogen“
gegen denselben Gegner. Das hebt eine Seitenverzerrung auf (Ausgewogen gegen Ausgewogen ergibt für A −0,23, Standardfehler 0,24,
nicht signifikant). `*` = signifikant (|z| ≥ 1,96; Standardfehler aus Toren und Gegentoren als unabhängig angenähert).

| A \ B | Ausgewogen | Offensiv | Konter | Flügel | Kurzpass | Pressing | Mauern | Mittel |
|---|---|---|---|---|---|---|---|---|
| Offensiv | −0,04 | +0,03 | −0,57* | −0,12 | −0,40 | −0,44 | −0,50* | −0,29 |
| Konter | +0,59* | +0,38 | −0,17 | +0,73* | +0,31 | +0,12 | +0,47 | +0,35 |
| Flügel | +0,42 | +0,16 | −0,35 | +0,58* | −0,06 | +0,05 | −0,03 | +0,11 |
| Kurzpass | +0,22 | +0,67* | +0,22 | +0,73* | −0,01 | +0,31 | +0,01 | +0,31 |
| Pressing | −0,02 | +0,01 | −0,42 | +0,07 | −0,30 | −0,25 | −0,30 | −0,17 |
| Mauern | +0,21 | +0,14 | −0,49* | +0,17 | +0,27 | −0,36 | −0,09 | −0,02 |

Nur 8 von 42 Feldern sind signifikant.

### Abgleich mit den Zielfeldern (Zielbild Abschnitt 2)

| Zielfeld | Ziel | Gemessen | Passt? |
|---|---|---|---|
| Kurzpass gegen Mauern | Stärke | +0,01 | nein |
| Flügel gegen Mauern | Stärke | −0,03 | nein |
| Konter gegen Offensiv | Stärke | +0,38 | Richtung ja, nicht signifikant |
| Konter gegen Pressing | Stärke | +0,12 | Richtung ja, nicht signifikant |
| Pressing gegen Ausgewogen | Stärke | −0,02 | nein |
| Pressing gegen Kurzpass | Stärke | −0,30 | nein (Gegenteil) |
| Offensiv gegen Mauern | Stärke | −0,50* | **nein, signifikant Gegenteil** |
| Mauern gegen Konter | Stärke | −0,49* | **nein, signifikant Gegenteil** |
| Kurzpass gegen Konter | Schwäche | +0,22 | nein |
| Flügel gegen Pressing | Schwäche | +0,05 | nein |
| Konter gegen Mauern | Schwäche | +0,47 | nein (Gegenteil) |
| Konter gegen Kurzpass | Schwäche | +0,31 | nein (Gegenteil) |
| Pressing gegen Konter | Schwäche | −0,42 | Richtung ja, nicht signifikant |
| Offensiv gegen Konter | Schwäche | −0,57* | **ja, signifikant** |
| Mauern gegen Flügel | Schwäche | +0,17 | nein |
| Mauern gegen Kurzpass | Schwäche | +0,27 | nein |

**4 von 16 Zielfeldern zeigen in die richtige Richtung, nur 1 davon signifikant; 2 sind signifikant falsch herum.**

### Befunde der Matrix

8. **Es gibt eine Rangfolge statt Gegenmittel:** Konter (+0,35) und Kurzpass (+0,31) sind gegen fast alle besser als der Bezug,
   Offensiv (−0,29) und Pressing (−0,17) gegen fast alle schlechter. Eine Spielweise ist „gut“ oder „schlecht“, nicht „gut gegen X“.
9. **Mauern hält Konter nicht auf** (−0,49*), Konter gewinnt gegen Mauern sogar (+0,47) – der tiefe Block nimmt keinen Raum weg
   (Befund 3: Block 50,6 m lang).
10. **Pressing kostet nur:** Gegentore 1,51–2,08 gegen jeden Gegner, aber kein Vorteil gegen Aufbau-Teams. Der höhere Ballgewinn
    (Befund 6) wird nicht in Tore umgesetzt; die Lücke hinter dem Pressing wird bestraft.
11. **Offensiv verliert gegen Mauern** (−0,50*): mehr Schüsse (13,2) bringen weniger als die Konter-Gegentore (1,93) kosten.

### Folgerung für Schritt 4 (Reihenfolge bestätigt)

Zuerst **gegen den Ball**: tiefer Block kompakt (Länge, Abstand zwischen den Ketten), Pressing mit Auslösern und Absicherung,
damit Mauern gegen Konter und Pressing gegen schwachen Aufbau wirken. Danach **Aufbau** (Kurzpass/Flügel gegen Mauern brauchen
Ballbesitzphasen, die es heute nicht gibt) und der **Wert langer Bälle**.

