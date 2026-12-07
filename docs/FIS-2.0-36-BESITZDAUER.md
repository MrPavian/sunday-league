# FIS 2.0 – Ballbesitz länger machen: Diagnose

Stand 2026-12-07. Nutzerentscheid „Ballbesitz länger machen“ (nach `docs/FIS-2.0-35-ACHTER.md`). Nur Messung, kein Spielcode geändert.

## A. Druck bei Annahme und Pass (`recvdiag`, 30 Spiele je Format, „ausgewogen“)

| | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Pässe je Spiel | 129 | 134 | 190 | 213 |
| beim Pass: Gegner < 2 m | 77,7 % | 65,4 % | 55,2 % | 46,9 % |
| beim Pass: Gegner < 5 m läuft an | 83,3 % | 74,9 % | 67,6 % | 60,2 % |
| Druck kommt vom „Jäger“ | 84,5 % | 83,7 % | 85,5 % | 86,3 % |
| Ballverlust nach Annahme ohne Pass | 10,3 % | 13,9 % | 12,7 % | 15,5 % |

Echt (StatsBomb, Serie A): etwa 10,5 % der Pässe unter Druck. Im Spiel läuft fast jeden Ballempfänger sofort der nächste Gegner an.

## B. Weniger Ballverluste beim Dribbeln reichen nicht (`posdiag`, 60 Spiele je Format)
`BLOCK.release` bzw. `PRESS_RESIST` (früher entscheiden, `docs/FIS-2.0-31-BALLVERLUSTE.md`): mehr Pässe je geordnetem Ballbesitz
(Großfeld 2,5 → 2,8 bzw. 3,1), aber gleich viele Ballbesitze (≈ 130 je Spiel) und gleich lange (≈ 8 s) – die Verluste verlagern sich
auf den Passempfänger („im Zweikampf verloren“ Großfeld 39,8 → 38,8 bzw. 50,4 %). Tore: Großfeld 2,42 → 2,05 bzw. 1,88.

## C. Weniger Druck: Mittelfeldblock `BLOCK` (aus; Abwehr stellt nur, Anlaufen bei Auslösern, `docs/FIS-2.0-24-BLOCK.md`)

| Großfeld (5er / 7er / 9er in Klammern) | heute | `BLOCK` | `BLOCK` + `release` + `flight` |
|---|---|---|---|
| beim Pass Gegner < 2 m | 46,9 % | 30,6 % | 13,2 % (23,0 / 15,7 / 17,3) |
| Ballbesitze je Spiel | 131,8 | 115,7 | 121,5 |
| davon ≥ 4 s / Dauer geordnet | 43,0 % / 8,2 s | 46,4 % / 9,1 s | 46,2 % / 8,6 s |
| Pässe je geordnetem Ballbesitz | 2,5 | 2,7 | 2,9 (4,1 / 3,4 / 2,7) |
| geordnet: im Zweikampf verloren | 39,8 % | 36,1 % | 42,6 % |
| Tore je Spiel (`posdiag`) | 2,42 (3,05 / 2,60 / 2,75) | 1,93 (2,32 / 2,37 / 2,32) | 1,82 (2,25 / 1,85 / 2,70) |

## D. Folgerung
Realistischer Druck (`BLOCK` + `release` + `flight`: 13 % der Pässe mit Gegner < 2 m, echt etwa 10,5 %) macht das Spiel ruhiger und
passsicherer, kostet aber Tore in allen Formaten (Großfeld etwa − 0,6, 7er − 0,75), weil die meisten Tore nach Ballgewinnen fallen.
Nutzerentscheid 2026-12-07: „Block an, Tore anders holen“ – `BLOCK` + `release` + `flight` wird die Mess-Basis; darauf werden
Schichten gesucht, die die Chancen im geordneten Angriff heben. Eingeschaltet wird erst nach breiter Messung und Nutzer-OK.

## E. Angriffsschichten auf der Block-Basis (`BLOCK` + `release` + `flight`)
`goaldiag` 60 Spiele je Format, Tore 5er / 7er / 9er / Großfeld:

| Zusatz | Tore | Großfeld: Schüsse aus dem Strafraum |
|---|---|---|
| keiner (Basis) | 2,25 / 1,85 / 2,70 / 1,82 | 27,8 % |
| `MID_RUN` | – / – / – / 1,90 | 28,4 % |
| `CROSS_WAIT` | – / – / – / 1,87 | 32,7 % |
| `ATTACK_SET.box` | 2,15 / 1,63 / 2,37 / 1,92 | 30,1 % |
| `ATTACK_SET.ahead` | 2,47 / 1,57 / 2,00 / 1,77 | 27,9 % |
| `WING_PLAY` + `high` | – / – / – / 1,52 | 29,9 % |
| `SHOT_RANGE` 25 m | – / – / 2,48 / 2,02 | 42,6 % |
| `BOX_ATTACK` | – / – / – / 2,22 | 30,6 % |

(– = Schicht wirkt nur auf dem Großfeld bzw. auf großen Plätzen, Wert wie Basis.) Gegenprobe Großfeld mit `hdrdiag` je 200 Spiele:

| | Tore | Kopfballtore | Ecken | Schüsse |
|---|---|---|---|---|
| Basis | 2,06 | 0,040 | 2,35 | 16,1 |
| `BOX_ATTACK` | 1,86 | 0,055 | 2,41 | 15,6 |
| `BOX_ATTACK` + `SHOT_RANGE` 25 | 2,02 | 0,020 | 1,25 | 12,8 |
| dazu `MID_RUN` | 2,17 | 0,035 | 1,17 | 12,7 |

Keine Schicht holt die Tore zurück (Unterschiede im Rauschen); die Torquote je Schuss passt schon (Basis 16,1 Schüsse für 2,06 Tore,
7,8 je Tor; echt 8,1–9,0). Mit weniger Ballgewinnen gibt es weniger Abschlüsse. Der einzige gemessene Hebel, der die Verhältnisse nicht
verzerrt, ist die Spielzeit (`docs/BALANCING-QA-12-V4-ATTACK.md` Abschnitt 4: Tore wachsen etwa mit der Spieldauer).

## F. Breite Messung (`qa-fis`, 550 Spiele je Format, gegen den Stand mit `DEEP_PASS`)

| Format | Tore „ausgewogen“: heute / `BLOCK` / `BLOCK` + `release` + `flight` | Tore „effekt“ | Pässe je Ballbesitz „ausgewogen“ |
|---|---|---|---|
| 5er | 1,80 / 1,40 / 1,03 | 2,15 / 1,80 / 1,30 | 1,58 / 1,74 / 2,21 |
| 7er | 1,67 / 0,97 / 1,03 | 2,43 / 1,27 / 1,40 | 1,51 / 1,70 / 2,35 |
| 9er | 1,23 / 1,03 / 1,37 | 3,02 / 2,65 / 2,63 | 1,66 / 1,77 / 1,96 |
| Großfeld | 1,50 / 1,03 / 0,83 | 3,70 / 2,88 / 2,98 | 1,95 / 2,19 / 2,25 |

Beide Stufen kosten in der breiten Messung mehr Tore als in der Vorabmessung (`posdiag` 60 Spiele), vor allem auf dem 7er und dem
Großfeld. Nutzerentscheid 2026-12-07 nach der vollen Stufe: „Noch nicht“; die sanftere Stufe hilft kaum. Beide bleiben aus.
