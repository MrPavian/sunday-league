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

## 5. Offen

- Bonus und Malus ±0,025 auf den anderen Plätzen: Auf dem Ascheplatz (Kurzpass −, Konter +) lagen genau diese beiden am Rand (−0,58 / +0,46,
  400 Spiele). Prüfen, ob der Wert für alle Plätze zu groß ist (ROADMAP 75).
