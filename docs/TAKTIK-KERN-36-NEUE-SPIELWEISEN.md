# Taktik-Kern 36: Drei neue Spielweisen (ROADMAP 63)

Nutzerentscheid 2026-12-21: Gegenpressing, Langer Ball auf den Zielspieler, Positionsspiel. Zielbild in Doku 01, Quellen in Doku 02
(Abschnitte 3, 5, 6) und Doku 06. Schalter `NEW_STYLES` (`src/sim/newstyles.js`), aus = es gibt sie nicht, bitgleich wie vorher.
Nur auf dem Großfeld (11 gegen 11). Auf kleineren Plätzen gilt die nächstliegende alte Spielweise, und die Taktiktafel zeigt dort keine
Knöpfe dafür. Die KI-Trainer benutzen sie zunächst nicht. Alle Zahlen sind Spielwerte, wo keine Quelle steht.

## 1. Was die Mannschaft anders macht

| Spielweise | Mit Ball | Gegen den Ball | Auf kleinen Plätzen |
|---|---|---|---|
| Gegenpressing | nach vorn, kaum Querpässe | Nach einem Ballverlust gehen 5 s lang bis zu vier Mann zusätzlich mit: der Nächste auf den Ball, die übrigen in die Passwege zu den ballnahen Gegnern. Danach Mittelfeldblock. | Hohes Pressing |
| Langer Ball | Lange Bälle gehen auf den Stürmer, der am besten köpft und sich am besten behauptet, auch wenn er gedeckt ist. Solange der Ball fliegt, laufen drei Mitspieler um den Treffpunkt herum auf den zweiten Ball. | Mittelfeldblock | Ausgewogen |
| Positionsspiel | Die fünf Vordersten halten je eine der fünf Bahnen (zwei außen, zwei Halbräume, Mitte). Viele Pässe, wenig Risiko. | Hoher Block | Kurzpassspiel |

Zeitfenster 5 s: so zählt StatsBomb das Gegenpressing (Doku 02, Abschnitt 3). Vier Mann hinter dem Ball sind dort als wichtig belegt; im
Spiel sind es 4 s nach dem Ballverlust im Mittel 4,3 (6 Spiele, Startwerte 200–205).

Passung zum Platz (`fit.js`, Bonus wie bei den alten Spielweisen): Positionsspiel leidet auf nassem und holprigem Boden, der lange Ball
gewinnt dort, Gegenpressing leidet bei Hitze.

## 2. Messung

(läuft)
