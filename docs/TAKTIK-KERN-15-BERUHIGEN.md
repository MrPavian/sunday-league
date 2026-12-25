# Taktik-Kern 15 – Schnelle Schüsse nach Ballgewinn und „Ball beruhigen“ (2026-12-25)

Audit P1 Punkt 10, Rest aus `TAKTIK-KERN-13-AUFBAU.md` Abschnitt 7: Nach Ballgewinnen im Mittelfeld fällt in 18 % der Fälle binnen 10 s ein
Schuss, echt in 4 %. Nur Großfeld. Code: `src/sim/settle.js` (`SETTLE`), `src/sim/ai/decide.js`. Test: `tests/settle.test.js`.

Quellen für „echt“: [Metrica Sports Sample Data](https://github.com/metrica-sports/sample-data) (2 Spiele, 25 Bilder je Sekunde, alle Spieler
und der Ball), [StatsBomb Open Data](https://github.com/statsbomb/open-data) (80 Spitzenspiele). Nur zwei Spiele mit Laufwegen: die
Größenordnung ist belastbar, einzelne Nachkommastellen nicht.

## 1. Was nach einem Ballgewinn im Mittelfeld passiert

| | echt (172 Gewinne) | Spiel (rund 1.000) |
|---|---|---|
| Raumgewinn nach 2 / 5 / 10 s (Median) | 2,5 / 2,4 / 9,4 m | 7,9 / 22,2 / 35,7 m |
| Ballbesitz lebt noch nach 5 / 10 s | 55 / 37 % | 53 / 13 % |
| Gegner torseitig vom Ball nach 5 s | 7,3 | 5,0 |
| Tempo der Abwehr zum eigenen Tor nach 3 s | 0,6 m/s | 4,0 m/s |
| Mitspieler vor dem Ball nach 5 s | 4,7 | 2,2 |

In den ersten 5 s (Ballbesitze, die so lange dauern) bringen die Pässe im Spiel 13,8 m nach vorn, echt −0,9 m; am Fuß sind es 6,5 zu 2,7 m.
Pässe in den ersten 5 s nach hinten: Spiel 14 %, echt 31 %. Die Empfänger laufen dem Pass im Mittel mit 3,6 m/s nach vorn voraus.

**Ursache:** Echte Mannschaften entscheiden nach dem Gewinn, ob sie kontern oder erst Ruhe hineinbringen. Im Spiel geht es immer sofort nach
vorn, alle laufen mit, der Ballbesitz endet nach 6–8 s am Strafraum mit Schuss oder Verlust.

## 2. „Ball beruhigen“ für alle: gemessen und verworfen

Regel: Steht beim Gewinn genug Gegner torseitig, spielt der Ballführende den freiesten Mitspieler an, auch zurück. Prototyp mit drei Teilen
(Passwahl, langsamer Schritt am Ball, Mittelfeld bleibt hinter dem Ball), alle Spielweisen:

| Stufe | Tore | Spiele mit 0/1 Tor | Schüsse / Chancenwert | Schüsse nach 4+ Pässen | Schuss ≤ 10 s nach Gewinn | Spiele |
|---|---|---|---|---|---|---|
| ohne | 2,76 | 26 % | 17,4 / 2,48 | 36 % | 18,5 % | 192 |
| alle Teile, 6 s | 1,99 | 42 % | 12,5 / 1,82 | 47 % | 12,4 % | 144 |
| nur gegen einen Gegner mehr | 1,97 | 41 % | 13,1 / 1,86 | 44 % | 14,3 % | 96 |
| alle Teile, 3 s | 2,14 | 36 % | 13,9 / 1,99 | 45 % | 12,5 % | 96 |
| nur Passwahl, 3 s | 2,56 | 25 % | 14,5 / 2,07 | 45 % | 16,0 % | 96 |
| nur Mittelfeld bleibt hinten | 2,47 | 31 % | 16,5 / 2,36 | 35 % | 17,2 % | 96 |

Mit allen Teilen steht der Gegner beim Pass so weit weg wie echt (5,5 / 4,4 / 2,5 m, echt 4,8 / 4,2 / 2,7), aber jede ruhige Phase fehlt als
Angriffszeit. Der Ball rollt schon 435 von 480 s, an den Unterbrechungen ist nichts zu holen. **Der Abstand zu den echten 4 % ist zum
größten Teil der Preis des Formats 2 × 4 min:** gleich viele Tore in einem Bruchteil der Zeit gehen nur mit schnelleren Angriffen.

## 3. Nur für Kurzpassspiel

Die Spielweise lebt vom Ballbesitz, war zuletzt eher zu schwach (`TAKTIK-KERN-13` Abschnitt 4: −0,14) und kommt nur in einem Teil der Spiele
vor – ruhige und offene Spiele stehen nebeneinander. Direkte Duelle gegen die sechs anderen Spielweisen, Kader getauscht:

| Kurzpass | Tordifferenz | Pässe | Ballbesitz | Schüsse selbst : Gegner | Tore im Spiel | Spiele |
|---|---|---|---|---|---|---|
| vorher | −0,13 ± 0,07 | 137 | 52 % | 7,0 : 7,7 | 2,40 | 480 |
| **nur Passwahl, 3 s** | **+0,02 ± 0,06** | **152** | **54 %** | **6,6 : 6,8** | **2,22** | 480 |
| nur Passwahl, 6 s | −0,05 ± 0,08 | 161 | 55 % | 6,3 : 6,4 | 2,09 | 288 |
| alle Teile, 3 s | −0,17 ± 0,10 | 155 | 54 % | 6,0 : 6,9 | 2,15 | 192 |
| alle Teile, 6 s | −0,19 ± 0,10 | 168 | 56 % | 5,5 : 6,5 | 2,02 | 192 |

Gewählt: nur die Passwahl, 3 s – die einfachste Fassung und die beste. Der Code enthält nur diesen Teil.

## 4. Schlussprüfung (Code wie im Projekt)

Gemischte Spielweisen, 800 Spiele, gepaart mit dem Stand davor:

| | vorher | mit Regel | Unterschied (gepaart) |
|---|---|---|---|
| Tore je Spiel | 2,77 | 2,72 | −0,05 ± 0,04 |
| 0:0 | 5,6 % | 7,5 % | +1,9 ± 0,8 |
| 0 oder 1 Tor | 24,4 % | 25,8 % | +1,4 ± 1,3 |
| 5 und mehr Tore | 15,8 % | 15,2 % | −0,5 ± 0,7 |

- Die 573 Spiele ohne Kurzpass-Mannschaft sind bitgleich. In den 227 mit Kurzpass fallen 2,07 statt 2,25 Tore, 0:0 enden 33 statt 18.
- Kein Stil ändert sich gesichert (alle gepaart innerhalb ±0,1). Auch für Kurzpass ist der Zugewinn nur wahrscheinlich, nicht gesichert:
  direkte Duelle +0,15 ± 0,09 (Abschnitt 3), gemischte Spiele +0,05 ± 0,14.
- Eigene schnelle Schüsse (≤ 10 s nach Gewinn im Mittelfeld) der Kurzpass-Mannschaft 14,6 → 13,5 %, ihrer Gegner 17,8 → 16,5 %; Schüsse nach
  mindestens 4 Pässen 46 → 52 % (echt 57). 96 Spiele je Fassung, rund 1.200 Gewinne je Zeile: die Senkung ist kleiner als die Streuung.
- „Sicher spielen“ weiter +18 % Pässe (24 Spiele), Pressing-Hinweis 24 von 24. Volle Suite grün (1.986 Tests), nichts angepasst.

## 5. Entscheidung

**Eingeschaltet am 2026-12-25 (Nutzerentscheid), nur Kurzpass, nur Großfeld.**

Offen: Die schnellen Schüsse der übrigen Spielweisen bleiben (Abschnitt 2). Kurzpass-Spiele sind torärmer; bei der nächsten Änderung an
der Torzahl den Anteil 0:0 mit ansehen (7,5 %; echt ~7–9 %, Quelle in `TAKTIK-KERN-01`).
