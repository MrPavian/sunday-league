# Balancing & Simulation QA – 15. V5 UNTERZAHL OHNE WIRKUNG

Stand 2026-11-30. Vorschlag V5 aus `docs/BALANCING-QA-05-PROPOSAL.md`, Problem I17 (S2). Nutzerentscheid 2026-11-30: beide Ansätze,
„mehr Laufarbeit in Unterzahl“ (Teil 1, dieser Stand) und „Überzahl sucht den freien Mann“ (Teil 2, folgt), nacheinander mit eigenem
Schalter gemessen.

## 1. Ausgangslage

Echte Bezugsgröße: Mannschaft mit Rot gewinnt / spielt remis / verliert 19 / 24 / 57 %, Tordifferenz rund −0,87 (Bericht 08).
Im Spiel (`scripts/qa-extreme.mjs`, Niveau 1, je Fall 400 Spiele, SE ±0,09; Tordifferenz der Mannschaft in Unterzahl):

| Platz | Mittelfeldspieler ab Anpfiff | Verteidiger | Stürmer | zwei Spieler |
|---|---|---|---|---|
| Ascheplatz (5er) | −1,15 | −1,13 | −1,32 | −2,72 |
| Rasenplatz (7er) | −0,24 | −0,68 | −0,85 | −1,14 |
| Sportplatz (9er) | −0,26 | −0,50 | −0,46 | −0,69 |
| Großfeld (11er) | **+0,06** | −0,20 | −0,43 | −0,53 |

Neu in `qa-extreme.mjs`: Fälle `unterzahl_abwehr`, `unterzahl_sturm`, `unterzahl_zwei` (Rolle und Anzahl des Platzverweises) und
`--short=Faktor` (0 = aus) für die Einstellung.

## 2. Befund

- Nach dem Platzverweis rückt niemand nach (`sim/referee.js` nimmt den Spieler nur heraus); die Übrigen halten ihre Positionen.
- Fehlt ein Mittelfeldspieler, merkt man es auf dem großen Platz kaum: Der Raum ist ohnehin weit, Kraft kostet die Lücke nicht.
- Je kleiner das Feld und je weniger Spieler, desto größer der Anteil des Einzelnen – darum wirkt Rot im 5er bereits stark.

## 3. Umsetzung Teil 1: Unterzahl kostet Kraft

- `sim/actions.js`: Schalter `SHORT_HANDED = { on: true, drain: 1 }`, `shortHanded(m, team)` = Spieler weniger als der Gegner
  (Platzverweise gegeneinander gerechnet, nicht unter 0). Der Kraftverbrauch beim Laufen steigt um `drain` × diese Zahl.
- Begründung: Die Übrigen decken mehr Raum ab und laufen mehr (Spielwert; Größe per Messung eingestellt, Abschnitt 4).

## 4. Einstellung

Gleicher Aufbau wie Abschnitt 1, Mittelfeldspieler fehlt; Tordifferenz der Mannschaft in Unterzahl:

| Faktor | Großfeld ab Anpfiff | ab Halbzeit | Sportplatz ab Anpfiff | ab Halbzeit | Rasenplatz ab Anpfiff | ab Halbzeit | Ascheplatz ab Anpfiff | ab Halbzeit |
|---|---|---|---|---|---|---|---|---|
| aus | +0,06 | (+0,02, Bericht 08) | −0,26 | | −0,24 | | −1,15 | |
| 0,5 | −0,61 | −0,19 | −0,67 | −0,17 | −0,70 | −0,28 | −1,29 | −0,54 |
| **1** | **−0,80** | **−0,30** | **−0,81** | **−0,30** | **−0,68** | **−0,25** | **−1,36** | **−0,60** |
| 2 | −1,01 | −0,52 | −0,99 | −0,45 | −0,86 | −0,25 | −1,65 | −0,64 |

Großfeld Faktor 1 ab Anpfiff: Sieg / Remis / Niederlage 18 / 25 / 57 %, Schüsse 8,3 : 12,3 (aus: 10,6 : 10,8).
Gewählt: **1** (Spielwert, hergeleitet aus der Messung: trifft auf Groß- und Sportplatz den echten Wert −0,87 bei Rot ab Anpfiff
am besten, ohne den 5er stark zu verschärfen: −1,15 → −1,36).

## 5. Prüfung

- Regressionsprüfung (schnell) gegen die Basis nach V2: 0 Warnungen, 0 Hinweise.
- vitest 1 682 / 1 682 grün (neu `tests/shortHanded.test.js`, 3 Tests), Golden unverändert (Golden-Spiele ohne Platzverweis).
- Drei Tests kippten knapp (Schwellen lagen auf dem Mittelwert). Gegenprobe mit neuen Seeds, Schalter aus / an: 7er Ecken je
  Spiel (200 Spiele) 2,98 / 2,94; Großfeld Kopfballtor-Anteil (320 Spiele) 3,2 % / 3,2 % – kein echter Unterschied. Mit Freigabe
  (Bericht 06): `corners.test.js` 7er > 2,8 statt > 3, `headers.test.js` Großfeld > 2,5 % statt > 3 %, `corner_runin.test.js`
  450 statt 300 s.

## 6. Teil 2: Überzahl sucht den freien Mann (gemessen, Schalter aus)

- `sim/actions.js` `pass()`: Schalter `FREE_MAN = { on: false, radius: 3.5, bonus }`. Spielt die KI-Mannschaft in Überzahl, bekommt
  ein Mitspieler (nicht der Torwart) ohne Gegner näher als 3,5 m je Spieler Überzahl `bonus` auf die Passwertung (Radius wie beim
  freien Mann außen; zum Vergleich: dieser Bonus `WIDE_OPEN` ist 0,55).
- `scripts/qa-extreme.mjs --freeman=Bonus` (0 = aus). Messung mit Teil 1 (Faktor 1), sonst wie Abschnitt 4:

| Bonus | Großfeld ab Anpfiff | ab Halbzeit | Sportplatz | ab Halbzeit | Rasenplatz | ab Halbzeit | Ascheplatz | ab Halbzeit |
|---|---|---|---|---|---|---|---|---|
| aus | −0,80 | −0,30 | −0,81 | −0,30 | −0,68 | −0,25 | −1,36 | −0,60 |
| 0,3 | −0,65 | −0,24 | −0,77 | −0,28 | −0,66 | −0,29 | −1,37 | −0,65 |
| 0,6 | −0,78 | −0,30 | −0,69 | −0,36 | −0,71 | −0,32 | −1,33 | −0,60 |
| 1,2 | −0,87 | −0,28 | −0,75 | −0,33 | −0,64 | −0,44 | −1,37 | −0,66 |

- Befund: Alle Unterschiede liegen im Rauschen (SE ±0,08–0,10) und haben keine Richtung; Schüsse und Ballbesitz bleiben gleich.
  Die Mannschaft in Überzahl findet den freien Mann offenbar schon über die bestehende Passwertung (Passsicherheit, Deckung am
  Ziel). **Schalter aus**, Code bleibt für spätere Messungen. Spielverhalten unverändert (Golden gleich).

## 7. Offen

- Rot ab Halbzeit bleibt mit −0,30 schwächer als der echte Durchschnitt (der echte Wert mischt alle Zeitpunkte).
