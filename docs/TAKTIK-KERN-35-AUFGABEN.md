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

(steht noch aus)
