# Taktik-Kern 35: Einzelaufgaben und Standards (ROADMAP 68)

Schalter `TASKS` (`src/sim/tasks.js`), aus = bitgleich wie vorher. Ab dem Rasenplatz (7 gegen 7); auf den kleinen Plätzen gibt es eigene
Vorgaben (Doku 33). Kein Regler je Spieler, nur wenige klare Entscheidungen. Alle Zahlen sind Spielwerte.

## 1. Die drei Teile

| Teil | Wo | Was passiert |
|---|---|---|
| Ihren Besten zustellen (`watch:star`) | Spielplan, auch während des Spiels | Unser bester Zweikämpfer mit Tempo aus Abwehr oder Mittelfeld nimmt ihren stärksten Mann in Mittelfeld oder Sturm, 1,2 m torseitig, das ganze Spiel. Fällt er aus, übernimmt der nächste. |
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

### Ihren Besten zustellen

(wird noch gemessen)
