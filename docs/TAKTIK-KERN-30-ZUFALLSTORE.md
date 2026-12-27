# Taktik-Kern 30: Zufallstore (2026-12-27)

Audit P2-13: Wie viele Tore haben ein Zufallselement? Schalter `GRAZE` (`src/sim/actions.js`), aus = bitgleich wie vorher, nur Großfeld. Test
`tests/gestreift.test.js`.

## 1. Echt gegen Spiel

Lames (2018) hat 1.931 Tore der Bundesliga und der Premier League 2011/12 nach sechs Merkmalen ausgewertet: 47,0 % haben mindestens eines.
[Studie](https://link.springer.com/article/10.1007/s12662-018-0518-z), Einzelwerte aus der
[Zusammenfassung von Keith Lyons](https://keithlyons.me/2018/04/30/chance-and-goal-scoring-in-association-football/). Wunderlich, Seck und Memmert
(2021) kommen bei 7.263 Toren auf [46 %](https://www.eurekalert.org/news-releases/898563).

Die genauen Definitionen waren nicht frei lesbar. Die Zuordnung im Spiel ist deshalb eine Annahme, und der Vergleich ist grob:

- Fernschuss: von außerhalb des Strafraums.
- Abpraller: höchstens 3 s nach einem eigenen Schuss, der geblockt oder gehalten wurde oder an Pfosten oder Latte ging.
- Abwehr legt vor: Vor dem Torschützen war ein Gegner am Ball (höchstens 4 s), oder Eigentor.

Großfeld, KI gegen KI, je 1152 gleiche Spiele:

| Anteil der Tore | echt | vorher | mit `GRAZE` |
|---|---|---|---|
| Abwehr legt vor | 22,5 % | 14,6 % | 15,3 % |
| Fernschuss | 13,1 % | 12,3 % | 12,1 % |
| Abpraller | 9,5 % | 11,5 % | 11,0 % |
| Pfosten oder Latte | 5,2 % | 3,5 % | 3,8 % |
| abgefälscht | 4,8 % | 0,1 % | 5,2 % |
| Torwart dran | 2,5 % | 0,8 % | 0,7 % |
| mindestens eines | 47,0 % | 34,0 % | 36,9 % |

## 2. Ursache und Lösung

Fernschüsse, Abpraller und Pfostentore passen ungefähr. Abgefälschte Tore gab es nicht: Ein Block stoppt den Schuss oder lenkt ihn am Tor
vorbei (`deflect`), nie hinein.

Mit `GRAZE` kommt der Verteidiger bei 35 % der flachen Blocks nur mit der Fußspitze dran: Der Ball fliegt bis zu 15 Grad anders, 5 bis 30 %
langsamer und etwas höher oder flacher weiter. Der Torwart steht dann oft falsch. Es bleibt der Schuss des Schützen, daneben gibt es Ecke.
Alle Werte sind Spielwerte, eingestellt auf den echten Anteil abgefälschter Tore.

In 3D streckt der Verteidiger das Bein in den Schuss, dazu kommen das Blockgeräusch und eine eigene Zeile im Kommentar.

## 3. Verteilung der Ergebnisse

Dieselben 1152 Spielpaare. Echt: 13.572 Spiele der 1. und 2. Bundesliga und der Premier League (2014/15 bis 2024/25) sowie der 3. Liga (bis
2020/21), ausgezählt aus den freien Daten von [openfootball](https://github.com/openfootball/football.json).

| | echt | vorher | mit `GRAZE` | Unterschied |
|---|---|---|---|---|
| Tore je Spiel | 2,83 | 2,18 | 2,23 | +0,05 ± 0,10 |
| 0 oder 1 Tor | 22,0 % | 35,9 % | 33,4 % | −2,4 ± 3,3 |
| 5 und mehr Tore | 15,5 % | 7,5 % | 7,9 % | +0,4 ± 2,0 |
| Remis | 25,8 % | 31,3 % | 29,2 % | −2,1 ± 3,4 |
| knapp (Remis oder ein Tor Unterschied) | 61,4 % | 73,0 % | 68,3 % | **−4,7 ± 3,2** |
| drei und mehr Tore Unterschied | 16,8 % | 8,7 % | 10,3 % | +1,7 ± 2,1 |

Knappe Spiele werden seltener. Das zeigte sich in beiden Hälften der Messung (−4,3 und −5,0). Eine klare Ursache haben die Daten nicht geliefert.
Mit 68 % sind knappe Spiele immer noch häufiger als in echt. Eingeschaltet mit Nutzer-OK (2026-12-27) in Kenntnis dieses Rückgangs.

## 4. Offen

- Insgesamt haben 37 % der Tore ein Zufallselement, echt 47 %. Es fehlen vor allem Vorlagen der Abwehr (Fehlpässe und missglückte Klärungen vor dem
  eigenen Tor); wie die Studie sie genau zählt, ist nicht bekannt.
- Kopfbälle und kleinere Plätze: kein Streifen, wie bisher.
