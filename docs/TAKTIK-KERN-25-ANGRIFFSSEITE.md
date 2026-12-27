# Taktik-Kern 25: Trainerbefehl „Über links/rechts“ (2026-12-27)

Schalter `SIDE_FOCUS` (`src/sim/sidefocus.js`), nur Großfeld. Aus = bitgleich wie vorher.
**Nutzerentscheid 2026-12-27: an.** Test: `tests/angriffsseite.test.js`.

## 1. Frage und Befund

Beim Audit P2-11 fiel auf, dass der Befehl der eigenen Mannschaft schadet. Gemessen mit denselben Spielen ohne und mit Befehl (beide
Mannschaften Spielweise „Ausgewogen“, kein KI-Trainer, Mannschaft 0 mit Befehl, ± Standardfehler):

| Platz | Paare | Tordifferenz je Spiel | Chancenwert | Angriffe über die Befehlsseite (ohne Befehl) |
|---|---|---|---|---|
| **Großfeld (links und rechts)** | 768 | **−0,19 ± 0,07** | **−0,08 ± 0,03** | 53 % (19 %) |
| Sportplatz (links) | 96 | +0,50 ± 0,30 | +0,13 ± 0,11 | 50 % (24 %) |
| Rasenplatz (links) | 96 | −0,15 ± 0,30 | 0,00 ± 0,10 | 42 % (17 %) |
| Park (links) | 96 | +0,03 ± 0,24 | +0,04 ± 0,07 | 32 % (9 %) |
| Hinterhof (links) | 96 | −0,27 ± 0,29 | +0,05 ± 0,10 | 32 % (22 %) |

„Angriffe über die Seite“: Anteil der Eintritte ins letzte Drittel im äußeren Breitendrittel. Berichtigung: Die zuerst genannte Zahl „etwa ein
halbes Tor“ (je 96 Spiele) war zu hoch. Auf den kleineren Plätzen ist kein Schaden zu sehen, dort bleibt alles, wie es war.

Auf dem Großfeld kommen mit Befehl gleich viele Angriffe vorn an (14 je Spiel), aber es fallen 1,05 ± 0,14 Schüsse weniger (ohne Befehl 6,6).
Ein Angriff, der außen ins letzte Drittel kommt, endet zu 17–24 % mit einem Schuss, durch die Mitte zu 30 % (je 96 Spiele).

## 2. Welcher Teil schadet

Der Befehl wirkt an vier Stellen. Jeweils eine abgeschaltet (Großfeld, links, 192 Paare):

| Abgeschaltet | eigene Schüsse gegen „ohne Befehl“ | Befehlsseite |
|---|---|---|
| Stellung (Mittelfeld und Sturm rücken 13,6 m auf die Seite) | −0,46 ± 0,30 | 29 % |
| Laufweg des Ballführenden (nach außen bis 18 m vor dem Tor) | −0,40 ± 0,30 | 41 % |
| Freilaufen | −0,82 ± 0,32 | 51 % |
| Passwahl | −0,90 ± 0,30 | 50 % |

Stellung und Laufweg halten den Angriff bis kurz vor dem Strafraum an der Seite fest. Auf kleinen Plätzen ist dieser Weg kurz, auf dem
Großfeld lang.

## 3. Lösung

| Fassung (Großfeld, links und rechts, gegen dieselben Spiele ohne Befehl) | Paare | Tordifferenz | Chancenwert | eigene Schüsse | Befehlsseite |
|---|---|---|---|---|---|
| Befehl bisher | 768 | −0,19 ± 0,07 | −0,08 ± 0,03 | −1,05 ± 0,14 | 53 % |
| Stellung und Laufweg nur bis zum letzten Drittel | 480 | −0,06 ± 0,09 | +0,01 ± 0,03 | −0,26 ± 0,17 | 52 % |
| Laufweg frei | 576 | +0,07 ± 0,08 | −0,01 ± 0,03 | −0,38 ± 0,16 | 41 % |
| **Laufweg frei, Stellung nur bis zum letzten Drittel** | 384 | +0,11 ± 0,10 | +0,08 ± 0,04 | +0,02 ± 0,18 | 42 % |

Verworfen nach je 96 Paaren: nur die Stellung im letzten Drittel normal (−1,18 ± 0,43 Schüsse), Laufweg nur bis zum letzten Drittel (−0,98 ± 0,44),
Stürmer und ballferner Außen bleiben, wo sie sind (−1,40 ± 0,40).

Genommen ist die letzte Zeile der Tabelle. Direkt gegen den bisherigen Befehl (576 gleiche Spiele, einschließlich Abschnitt 4): Tordifferenz
+0,29 ± 0,08, Chancenwert +0,09 ± 0,03, eigene Schüsse +0,98 ± 0,16. Die Seite bleibt deutlich zu sehen: 42 statt 19 % der Angriffe.
Spiele mit höchstens einem Tor: 46 % mit dem bisherigen Befehl, 37 % jetzt, 43 % ohne Befehl.

Ohne Befehl ändert sich nichts (die Stellen werden nur mit `focus` ≠ 0 erreicht). KI-Trainer geben denselben Befehl, für sie gilt dasselbe.

## 4. Lohnt sich der Befehl gegen eine schwache Seite?

Außenverteidiger und Außen des Gegners auf der linken Angriffsseite in allen Werten um 0,25 schwächer, 192 Paare, Befehl „links“ gegen „ohne Befehl“:

| | Tordifferenz | Chancenwert |
|---|---|---|
| Befehl bisher | −0,23 ± 0,14 | −0,07 ± 0,06 |
| Befehl jetzt | +0,19 ± 0,15 | +0,01 ± 0,06 |

Der Befehl schadet nicht mehr. Ein Vorteil gegen eine schwache Seite ist nicht gesichert.

## 5. Offen

- Ein Angriff auf die schwache Seite des Gegners sollte sich spürbar lohnen. Dazu müssten Angriffe von außen gefährlicher werden (Flanke,
  Rückpass, Reinziehen); gehört zu Taktik-Kern 4D und zum Audit „mehr über außen“.
