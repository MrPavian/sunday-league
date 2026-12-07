# FIS 2.0 – Ballverluste des Ballführenden: Diagnose

Stand 2026-12-07. Roadmap „Großfeld-Tore anders anheben“: Ein geordneter Angriff endet auf dem Großfeld zu 39 % mit Ballverlust im
Zweikampf oder Dribbling (`docs/FIS-2.0-29-GROSSFELDTORE.md`). Nur Messung, kein Spielcode geändert.

## A. Wo und wie der Ball verloren geht (neues Messwerkzeug `lossdiag`, Großfeld, 40 Spiele „ausgewogen“, ganzes Feld)

| je Spiel | heute |
|---|---|
| Ballführungen (Dribbel-Phasen) | 184,6, im Mittel 0,96 s |
| Ende mit Pass / Schuss / Ballverlust | 79,4 / 7,6 / 8,4 % |
| Ballverluste | 15,5 (Grätsche 52 %, abgelaufen 35 %, Stochern 3 %) |
| Ort: Angriffs-, Mittel-, Abwehrdrittel | 26 / 58 / 16 % |
| beim Verlust: Gegner vor ihm / zwei Gegner ≤ 3 m | 85 / 30 % |
| beim Verlust: freie Mitspieler ≤ 25 m (Mittel) / keiner frei | 3,4 / 2,4 % |
| Zeit bis zum Verlust | 1,27 s (bis zum Pass 0,96 s) |

Befund: Der Ballführende dribbelt in den Gegner vor ihm hinein, obwohl im Mittel 3,4 Mitspieler frei stehen.

## B. Vorhandene Schalter, die früher entscheiden lassen (Großfeld; `lossdiag` 40, `goaldiag` 60 Spiele)

| Variante | Ballverluste je Spiel | Tore 5er / 7er / 9er / Großfeld | Großfeld: Schüsse aus dem Strafraum |
|---|---|---|---|
| heute | 15,5 | 3,32 / 2,78 / 2,82 / 2,42 | 30,2 % |
| `BLOCK.release` (Gegner im Weg nach vorn: jetzt entscheiden) | 5,4 | 3,27 / 2,25 / 2,27 / 2,05 | 28,8 % |
| `PRESS_RESIST` (Gegner kommt heran: jetzt entscheiden) | 3,7 | 2,15 / 2,08 / 2,20 / 1,88 | 28,9 % |
| beide | 3,8 | 2,45 / 1,95 / 2,03 / 1,82 | 27,6 % |

Beide Schalter senken die Ballverluste stark (auf ein Drittel bis ein Viertel), die Tore sinken aber in allen Formaten. Grund (wie in
`docs/FIS-2.0-24-BLOCK.md`): Die meisten Tore fallen kurz nach einem Ballgewinn (Großfeld 66 % ≤ 10 s); weniger Ballverluste heißen
weniger Konter. Schwankung bei 60 Spielen etwa ± 0,3.

## C. Folgerung
Weniger Ballverluste allein kosten Tore. Sie lohnen sich erst, wenn der geordnete Angriff selbst Chancen erarbeitet (Strafraum,
Abschluss aus dem Strafraum). Nutzerentscheid 2026-12-07: Schalter bleiben aus, weiter mit den Rollenpunkten; danach die
Ballverluste neu messen.
