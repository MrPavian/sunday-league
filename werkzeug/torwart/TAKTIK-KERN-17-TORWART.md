# Taktik-Kern 17: Torwart nach echten Schüssen (Audit P1 Punkt 9, Großfeld)

Schalter `KEEP` (`src/sim/keepreal.js`). Aus = bitgleich wie vorher. Kleinere Plätze sind nicht betroffen.

## 1. Vergleich mit echten Schüssen

Echt: [StatsBomb Open Data](https://github.com/statsbomb/open-data), 215 Spiele (WM 2022, EM 2024, erste 100 Spiele der Premier League 2015/16),
4.160 Fußschüsse aus dem Spiel, davon 1.360 aufs Tor. Spiel: 128 gemischte Spiele auf dem Großfeld, 2.039 Fußschüsse (Stand c9f96f5).

| Fußschüsse aufs Tor | echt | Spiel vorher |
|---|---|---|
| Trefferquote | 29 % | 28 % |
| Torwart höchstens 0,5 m neben der Schussbahn | 39 % | 14 % |
| Torwart mehr als 1,5 m neben der Schussbahn | 26 % | 58 % |
| Quote bei höchstens 0,5 m | 10 % | 33 % |
| Quote bei mehr als 2,5 m | 79 % | 24 % |

Die Gesamtquote stimmt, aber aus den falschen Gründen: Die Schützen treffen zu genau, und der Torwart gleicht das mit Paraden aus, die es
echt kaum gibt. Dazu kommen drei Fehler:

- **Stellung:** Bei Schüssen von der Seite (20–45°) steht er 1,5–3,0 m zu weit in der kurzen Ecke (echt 0,0–0,5 m), ab 18 m neben dem Pfosten.
- **Torwartwert:** Bei Schüssen bis 18 m ohne Wirkung. Größere Reichweite heißt früherer Kontakt, also öfter „noch in der Reaktionszeit“.
- **Paraden an Bällen, die ohnehin vorbeigehen:** 24 % aller Paraden.

## 2. Regel

- **Stellung** (`stand`): auf der Linie Ball–Tormitte, 2 m vor der Torlinie, bis 0,4 m zur kurzen Ecke, nie neben dem Tor.
- **Halten** (`judge`): Es zählt, wie weit der Torwart beim Abschuss neben der Schussbahn steht und wie weit der Ball bis zu ihm fliegt; hohe Bälle
  sind schwerer, Kopfbälle leichter. Hergeleitet aus 1.604 echten Schüssen aufs Tor (466 Tore):
  logit = −0,321 + 2,01 · Abstand (m) − 0,253 · Weg (m) + 0,997 (über 1,7 m) − 1,442 (Kopfball); Standardfehler 0,16 / 0,12 / 0,017 / 0,21 / 0,21.
  Der Torwartwert gegen den Schusswert ist ein Spielwert (`skill`). Bälle klar neben das Tor lässt er durch.
- **Zielbereich und Streuung der Schützen** (`aim`, `miss`): Spielwerte, eingemessen auf gleich viele Tore wie vorher.
