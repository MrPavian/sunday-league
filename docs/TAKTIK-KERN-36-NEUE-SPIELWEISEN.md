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

**Bahnen im Positionsspiel** (je 5 Spiele Großfeld, eigener Ball seit 3 s in der gegnerischen Hälfte; Spieler ab 25 m hinter dem Ball):

| | belegte Bahnen | alle fünf besetzt | enger als 6 m am Mitspieler |
|---|---|---|---|
| Ausgewogen | 3,98 | 15 % | 33 % |
| Kurzpassspiel | 3,91 | 16 % | 37 % |
| Positionsspiel, erste Fassung | 4,03 | 26 % | 30 % |
| Positionsspiel, `keep` 0,15 | 4,15 | 32 % | 28 % |
| **Positionsspiel, `keep` 0,4 (gebaut)** | **4,28** | **41 %** | **26 %** |

In der ersten Fassung zog das Freilaufen die Spieler wieder aus ihrer Bahn. Jetzt kommen sie dem Ball in ihrer Bahn entgegen.

**Langer Ball** (je 4 Spiele): 14,0 statt 7,3 lange Bälle je Spiel bei Ausgewogen, davon 75 % auf den Zielspieler.

**Gegenpressing** (6 Spiele): 3 s nach dem Ballverlust sind 3,6 Mann auf den Ball oder in die Passwege geschickt, bei Ausgewogen 0,6. Im Umkreis von
8 m um den Ball stehen 2,2 statt 1,5 eigene Feldspieler.

**Stärke gegen die sieben alten Spielweisen:** läuft (420 Spiele je neue Spielweise).
