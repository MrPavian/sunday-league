# Taktik-Kern 14 – Flügelspiel auf dem Sportplatz (9 gegen 9, 2026-12-25)

ROADMAP 75g, Nutzerentscheid 2026-12-25. Anlass: `TAKTIK-KERN-12-PLATZBONUS.md` Abschnitt 5 (Flügelspiel −0,5 Tore je Spiel, auch mit Bonus).
Code: `src/sim/wing.js` `wingRebuild`. Test: `tests/fluegelumbau.test.js`.

Alle Messungen: Flügelspiel gegen die sechs anderen Spielweisen, jede Paarung zweimal mit getauschten Kadern.

## 1. Diagnose (480 Spiele, je Spiel)

| | Flügelteam | Gegner |
|---|---|---|
| Schüsse | 11,5 | 16,3 |
| Tore | 1,38 | 1,90 |
| Flanken | 12,7 | 7,1 |
| davon ohne Mitspieler im Strafraum | 43 % | 17 % |
| Schuss in 4 s nach der Flanke | 12 % | 18 % |

Der Außen eines Flügelteams flankt in Tornähe zu 75 % sofort (`ai/decide.js`), auch wenn niemand im Strafraum steht. Auf dem Großfeld ist das
seit 2026-12-20 abgestellt (`WING_REBUILD.wait`, `FIS-2.0-45` Abschnitt 23), auf dem Sportplatz galt die Regel nicht.

## 2. Varianten

| | Tordifferenz | Schüsse selbst : Gegner | Spiele |
|---|---|---|---|
| vorher | −0,52 ± 0,08 | 11,5 : 16,3 | 480 |
| **Flanke nur mit Mitspieler im Strafraum (`wait`)** | **−0,17 ± 0,09** | **13,4 : 16,0** | 480 |
| `wait` und Breite 1,2 statt 1,35 | −0,39 ± 0,09 | 14,1 : 16,9 | 480 |
| `wait` und Breite 1,0 | −0,05 ± 0,15 | 15,6 : 16,0 | 192 |
| nur Breite 1,0 | −0,25 ± 0,13 | 13,6 : 16,8 | 192 |
| Flankenlust 0,5 und Breite 1,0 (wie „Ausgewogen“) | +0,03 ± 0,17 | 16,8 : 16,5 | 192 |

Mit `wait` gepaart +0,35 ± 0,11 Tore je Spiel; Flanken 12,7 → 10,3 (weiter klar mehr als der Gegner), ohne Abnehmer 43 → 15 %. Etwas weniger
Breite bringt zusätzlich nichts Gesichertes; Breite wie „Ausgewogen“ nähme der Spielweise ihr Gesicht. Beides verworfen.

## 3. Die übrigen Plätze (je 192 Spiele, mit `wait` − ohne)

Rasenplatz −0,19 ± 0,17, Asche +0,02 ± 0,17, Park +0,14 ± 0,11, Parkplatz −0,14 ± 0,13, Halle +0,14 ± 0,15, Hinterhof −0,18 ± 0,18. Keine
gesicherte Wirkung, dort wird nur 5–6-mal je Spiel geflankt. Die Regel gilt deshalb ab 9 gegen 9.

## 4. Entscheidung

**Übernommen am 2026-12-25 (Nutzerentscheid).** Volle Suite grün (1.984 Tests), keine Schwelle und kein Vergleichsspiel geändert; neu ist nur
die Prüfung, auf welchen Plätzen die Regel gilt.
