# Taktik-Kern 35: Einzelaufgaben und Standards (ROADMAP 68)

Schalter `TASKS` (`src/sim/tasks.js`), eingeschaltet (Nutzer-OK 2026-12-31); aus = bitgleich wie vorher. Ab dem Rasenplatz (7 gegen 7); auf den kleinen Plätzen gibt es eigene
Vorgaben (Doku 33). Kein Regler je Spieler, nur wenige klare Entscheidungen. Alle Zahlen sind Spielwerte.

## 1. Die drei Teile

| Teil | Wo | Was passiert |
|---|---|---|
| Stürmer zustellen (`watch:star`) | Spielplan, auch während des Spiels | Unser Verteidiger mit dem besten Zweikampf und Tempo nimmt ihren stärksten Stürmer, 1,2 m torseitig, das ganze Spiel. Fällt er aus, übernimmt der nächste. |
| Einstudierte Ecke (`corner:near/far/short`) | Spielplan, auch während des Spiels | Drei von vier Ecken gehen auf den ersten Pfosten, den langen Pfosten oder kurz; die übrigen entscheidet der Schütze wie bisher. |
| Feste Schützen (`club.tactic.takers`) | Taktiktafel im Vereinsheim | Elfmeter, Freistöße in Tornähe, Ecken. Steht der Gewählte nicht auf dem Platz oder liegt er am Boden, entscheidet die Mannschaft wie bisher: beim Elfmeter der Beste, sonst der Nächste. |

Ein erster Versuch mit der vorhandenen Schicht `READ_OPP` (Doku 24) taugte nicht: Der Bewacher wechselte in 200 s 37-mal und stand im Mittel
8 m entfernt. Deshalb hat die Aufgabe jetzt ein fester Mann.

## 2. Messung

KI gegen KI, je Platz 200 Spielpaare mit demselben Startwert, einmal mit und einmal ohne die Vorgabe für eine Mannschaft (2026-12-31).
Tordifferenz mit Standardfehler.

| Vorgabe | Großfeld | Rasenplatz (7) | Sportplatz (9) |
|---|---|---|---|
| Ecke erster Pfosten | +0,07 ± 0,10 | +0,15 ± 0,12 | +0,07 ± 0,12 |
| Ecke langer Pfosten | +0,03 ± 0,11 | −0,03 ± 0,09 | −0,05 ± 0,11 |
| Ecke kurz | 0,00 ± 0,11 | +0,01 ± 0,15 | +0,10 ± 0,14 |
| Feste Schützen (der Beste) | −0,04 ± 0,10 | −0,07 ± 0,13 | −0,01 ± 0,12 |

**Ecken:** Auf das Ergebnis wirkt keine Vorgabe messbar, die Verteilung der Tore bleibt gleich. Was nach der Ecke passiert, ändert sich:
Kurz gespielt führt häufiger zum Schuss (Großfeld 12 → 16 %, Rasenplatz 34 → 44 %, Sportplatz 23 → 35 %) und auf den kleineren Plätzen häufiger zum Tor
(7,4 → 12,4 % und 6,2 → 10,3 % der Ecken). Auf den langen Pfosten kommt seltener ein Schuss zustande (Rasenplatz 34 → 22 %, Sportplatz 23 → 18 %).

**Schützen:** Ohne Wahl nimmt die Mannschaft den Besten schon selbst; wer denselben wählt, ändert nichts. Der Regler wirkt nur, wenn der Trainer
jemand anderen will (Lauf, Torjägerkanone, Ersatz schonen).

### Stürmer zustellen

Sechs Fassungen, je Platz 120 bis 200 Spielpaare. Tordifferenz mit Standardfehler:

| Fassung | Großfeld | Rasenplatz (7) | Sportplatz (9) |
|---|---|---|---|
| Ihr Bester aus Mittelfeld oder Sturm, unser bester Zweikämpfer (erster Bau) | −0,02 ± 0,15 | −0,14 ± 0,16 | −0,27 ± 0,18 |
| Dazu passt der Bewacher zur Rolle (120 Paare) | −0,07 ± 0,19 | −0,05 ± 0,20 | +0,06 ± 0,24 |
| Erster Bau, aber nur in der eigenen Hälfte | −0,20 ± 0,13 | −0,13 ± 0,16 | −0,05 ± 0,16 |
| Beides zusammen | −0,26 ± 0,13 | +0,09 ± 0,16 | +0,03 ± 0,18 |
| Mittelfeldspieler erst nahe am eigenen Tor | +0,08 ± 0,13 | −0,02 ± 0,15 | −0,23 ± 0,17 |
| **Nur Stürmer, Verteidiger zuerst (gebaut)** | +0,01 ± 0,13 | +0,04 ± 0,16 | −0,12 ± 0,18 |

**Ursache:** Einen Stürmer zu begleiten schadet nicht, einem Mittelfeldspieler nachzulaufen schon, vermutlich weil der Bewacher dann seinen Raum
verlässt. Auf dem Großfeld kosteten drei der ersten vier Fassungen gesichert 0,22 bis 0,24 Gegentore je Spiel, die gebaute nicht (+0,08 ± 0,09).

**Ergebnis der gebauten Fassung:** Kein messbarer Einfluss auf Sieg oder Niederlage, die Verteilung der Tore bleibt (Großfeld 0–1 Tore 31 → 28 %, fünf und
mehr 7 → 10 %; Rasenplatz 14 → 16 und 27 → 30 %; Sportplatz 11 → 10 und 34 → 33 %). Der Gegner schießt auf dem Rasenplatz seltener (−1,5 ± 0,3 je Spiel),
auf dem Sportplatz öfter (+1,1 ± 0,4), ohne dass mehr Tore fallen.

**Der Stürmer selbst** (Arbeitsstand `stuermerziel.mjs`, je Platz 60 weitere Spielpaare; Mittel je Spiel ohne → mit Vorgabe, Unterschied mit Standardfehler):

| | Großfeld | Rasenplatz (7) | Sportplatz (9) |
|---|---|---|---|
| Ballkontakte | 20,0 → 16,1 (−4,0 ± 0,8) | 23,7 → 21,0 (−2,6 ± 1,0) | 23,1 → 20,0 (−3,1 ± 0,9) |
| Schüsse | 1,9 → 1,6 (−0,3 ± 0,3) | 6,9 → 5,4 (−1,6 ± 0,5) | 4,4 → 3,7 (−0,7 ± 0,4) |
| Tore | 0,33 → 0,38 (+0,05 ± 0,10) | 1,03 → 0,55 (−0,48 ± 0,19) | 0,83 → 0,58 (−0,25 ± 0,13) |
| Tore seiner Mannschaft | 1,00 → 1,08 (+0,08 ± 0,18) | 1,87 → 1,62 (−0,25 ± 0,27) | 1,95 → 1,83 (−0,12 ± 0,22) |

Gesichert ist auf allen drei Plätzen nur, dass er seltener an den Ball kommt; das steht im Hinweis zum Befehl. Seltener zu schießen ist auf
Rasen- und Sportplatz gesichert, seltener zu treffen nur auf dem Rasenplatz. Auf dem Großfeld ist beides nicht nachzuweisen.
