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

Gegenmittel-Matrix 7 × 7 (je 120 Spiele): läuft, Ergebnis folgt in diesem Dokument.
