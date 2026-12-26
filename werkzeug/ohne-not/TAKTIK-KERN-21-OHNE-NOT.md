# Taktik-Kern 21: Was Spieler nicht tun sollen (Audit P1 Punkt 6 Rest, 2026-12-26)

Schalter `NEED` (`src/sim/need.js`, Bewegung in `src/sim/ai/decide.js`), nur Großfeld, **aus** (Nutzerentscheid offen). Aus = bitgleich.
Test: `tests/ohnenot.test.js`. Grundlage: Realism Spec 2.0 Kap. 5 („Negative Decision System“).

## 1. Ausgangslage (24 Spiele gegen zwei echte Spiele, [Metrica Sports](https://github.com/metrica-sports/sample-data))

| | echt | Spiel |
|---|---|---|
| über 20 km/h, obwohl der Ball mehr als 25 m weg ist (mit / gegen den Ball) | 1,2 / 1,3 % | 22,0 / 27,5 % |
| mittleres Tempo (mit / gegen den Ball) | 2,2 / 2,4 m/s | 4,1 / 4,0 m/s |
| Kehrtwenden je Spieler und Minute | 0,02 | 4,1 |
| Mitspieler höchstens 5 m am eigenen Ballführenden | 10 % der Zeit | 36 % |
| zwei laufen auf denselben Fleck, je 100 Augenblicke (mit / gegen den Ball) | 1,3 / 3,5 | 9,4 / 19,2 |
| mindestens zwei Gegner höchstens 5 m am Ballführenden | 12 % | 33 % |
| Abstand vom eigenen Platz, Median (mit / gegen den Ball) | 8,5 / 6,2 m | 5,0 / 5,6 m |

- Echte Spieler laufen umso ruhiger, je weiter der Ball weg ist (gegen den Ball 2,8 m/s bei 5–10 m, 1,8 m/s über 40 m). Im Spiel laufen alle
  überall etwa gleich schnell.
- Ihren Platz halten die Spieler gut. Zwei echte Spiele sind wenig: Die Richtung ist belastbar, einzelne Punkte nicht.

## 2. Regeln

- **Nicht rennen, wo Laufen reicht** (`pace`): Ab 10 m vom Ball zählt, wann der Platz gebraucht wird (ab 30 m erst in 4 s). Tempo = Weg / Zeit.
  Ausnahmen: geschlagener Verteidiger, Läufe in Strafraum und Tiefe.
- **Nicht hin und her** (`turn`): Wer weg vom Ball umkehren müsste, läuft erst 0,8 s aus.

Alle Werte sind Spielwerte. Verworfen, weil ohne Wirkung: Strafe für Freilaufplätze entgegen der Laufrichtung und für Plätze nah am eigenen
Ballführenden.

## 3. Ergebnis der einzelnen Regeln (24 Spiele)

| | heute | nur `pace` | nur `turn` | beide |
|---|---|---|---|---|
| rennt fern vom Ball, mit / gegen den Ball % | 22,0 / 27,5 | 7,0 / 10,8 | 23,1 / 27,8 | 6,3 / 10,0 |
| Kehrtwenden je Spieler und Minute | 4,1 | 3,0 | 2,5 | 2,0 |
| mittleres Tempo m/s, mit / gegen den Ball | 4,1 / 4,0 | 3,6 / 3,6 | 4,1 / 4,0 | 3,5 / 3,6 |

(„beide“ einschließlich der zwei verworfenen Regeln gemessen.)

## 4. Tore und Spielweisen (504 gleiche Paarungen, jede Spielweise 72-mal gegen die anderen)

Tore je Spiel 2,74 → 2,79 (+0,05 ± 0,09), 0–1 Tore 21,6 → 21,8 %, 5 und mehr Tore 13,5 → 14,1 %, Schüsse 15,6 → 15,5, Chancenwert −0,03 ± 0,04.

## 5. Ermüdung

Wer weniger rennt, wird weniger müde. Rückgang der Läufe über 5 m/s, letzte gegen erste 15 % der Spielzeit (32 Spiele je Stufe, Streuung
± 5 Punkte; Ziel −20 %, Nutzerentscheid 2026-12-22):

| `STAMINA_FIT.k.grossfeld` | ohne Regeln 0,5 | mit Regeln 0,5 | 0,65 | 0,7 | 0,8 |
|---|---|---|---|---|---|
| Rückgang | −30 % | −2 % | −16 % | −27 % | −30 % |

Beim Einschalten von `NEED` gehört deshalb `STAMINA_FIT.k.grossfeld = 0.67` dazu.
