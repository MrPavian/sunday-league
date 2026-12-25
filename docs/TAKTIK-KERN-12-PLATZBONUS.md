# Taktik-Kern 12 – Platzbonus auf dem Großfeld und die Stärke von „Konter“ (2026-12-25)

Anlass: Nach `LOSS_RISK` (`TAKTIK-KERN-11`) lag Konter bei +0,40 Toren je Spiel. Code: `src/sim/fit.js` (`conditions().big`).
Test: `tests/coach.test.js`.

## 1. Bestätigung

Direkte Duelle: Konter gegen die sechs anderen Spielweisen, neue Kader, jede Paarung zweimal mit getauschten Kadern (Kaderstärke hebt sich auf).
864 Spiele: **+0,33 ± 0,06 Tore je Spiel**, 45 % Siege, 31 % Niederlagen. Schüsse gleich (8,3 zu 8,1), Chancenwert gleich (1,40 zu 1,37, 300
Spiele), Tore 1,54 zu 1,22 – der Chancenwert kennt die Spielerwerte nicht.

## 2. Ursache

`applyFit` gibt allen Spielern eines Teams ±0,025 auf alle Werte, wenn die Spielweise zum Platz passt. „Viel Platz im Rücken des Gegners“
(Konter) und „Breiter Platz“ (Flügelspiel) galten ab 22 m halber Länge. Auf dem Großfeld war das ein Bonus in jedem Spiel.

| Tordifferenz je Spiel | mit Bonus | ohne | Unterschied, gepaart |
|---|---|---|---|
| Konter (864 Spiele) | +0,33 ± 0,06 | **+0,19 ± 0,06** | −0,14 ± 0,08 |
| Flügelspiel (384 Spiele) | +0,07 ± 0,08 | **−0,15 ± 0,09** | −0,22 ± 0,13 |

Konter ohne Bonus je Gegner (144 Spiele, ± 0,15): Pressing +0,49, Flügel +0,40, Ausgewogen +0,30, Kurzpass +0,10, Offensiv −0,03,
Mauern −0,12. Vorn bleibt Konter vor allem gegen hohes Pressing, das passt zum Zielbild (`TAKTIK-KERN-01`, Gegenmittel).

## 3. Lösung

**Übernommen am 2026-12-25 (Nutzerentscheid).** `big` gilt nicht mehr auf dem Großfeld (auch Stadion und Großfeld mit Tribüne). Rasenplatz (7er) und Sportplatz (9er) behalten den Bonus bis
zur Messung je Platz (ROADMAP 75).

## 4. Verworfene Erklärung

„Konter lässt zwei Stürmer vorn, der Gegner sichert nur mit zwei Verteidigern ab“: Alle Spielweisen lassen ähnlich oft zwei Mann an der
Mittellinie (2 Spiele je Spielweise: Konter 33 %, die anderen 32–71 % der Zeit bei Ball tief in ihrer Hälfte). Kein Alleinstellungsmerkmal,
nicht weiterverfolgt.

## 5. Kleine Plätze: Bestätigung

Dieselbe Messung auf den anderen Plätzen: Spielweise gegen die sechs anderen, neue Kader (Seeds ab 600000), jede Paarung zweimal mit
getauschten Kadern, 480 Spiele je Zeile und Stufe. Tordifferenz je Spiel, Fehler ± 0,07–0,09; das Vorzeichen des Bonus steht in Klammern.

| Platz, Spielweise | 0,025 (vorher) | **0,010** | ohne |
|---|---|---|---|
| Asche, Kurzpass (−) | −0,65 | **−0,28** | −0,14 |
| Asche, Konter (+) | +0,17 | **−0,01** | −0,19 |
| Asche, Mauern (+) | +0,35 | **+0,05** | −0,05 |
| Rasenplatz, Konter (+) | +0,11 | **−0,07** | −0,19 |
| Rasenplatz, Flügelspiel (+) | +0,26 | **+0,10** | −0,18 |
| Sportplatz, Konter (+) | +0,33 | **+0,17** | +0,05 |
| Sportplatz, Flügelspiel (+) | −0,50 | **−0,52** | −0,71 |
| Park, Offensiv (+) | +0,38 | **+0,27** | |
| Park, Konter (+) | +0,26 | **−0,06** | |
| Hinterhof, Kurzpass (+) | +0,28 | **+0,14** | |
| Hinterhof, Offensiv (+) | +0,53 | **+0,24** | |

Mit 0,025 war der Bonus 0,2–0,5 Tore je Spiel wert, bei rund 3,7 Toren ein großer Teil jedes Spiels. Mit 0,010 bleibt er spürbar (im Mittel
rund 0,15 Tore), die Spielweisen rücken bis auf Kurzpass auf Asche (die Taktiktafel warnt davor) und Flügelspiel auf dem Sportplatz auf
etwa ±0,25 zusammen.

## 6. Lösung für die kleinen Plätze

`PITCH_BONUS` in `fit.js`: 0,010 statt 0,025 (Spielwert, gemessen). Gilt überall, auch bei Nässe, Hitze und Wind.
**Übernommen am 2026-12-25 (Nutzerentscheid).** Mit Nutzer-OK eines der sechs Vergleichsspiele in `golden.json` erneuert (Ascheplatz, Flügelspiel
gegen Mauern: 0:1 → 1:3, weil Mauern dort weniger Bonus bekommt), die anderen fünf unverändert.

## 7. Offen

- **Flügelspiel auf dem Sportplatz (9 gegen 9)** ist auch ohne Bonus sehr schwach (−0,71 ± 0,08). Ursache liegt in der Spielweise selbst;
  behoben in `TAKTIK-KERN-14-FLUEGEL-9ER.md`.
