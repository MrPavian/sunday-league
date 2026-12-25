# Taktik-Kern 13 – Ruhigerer Aufbau (2026-12-25)

Audit P1 Punkt 10, Nutzerentscheid 2026-12-25. Anlass: `TAKTIK-KERN-11`, Abschnitt 4 (zu viele schnelle Schüsse nach Ballgewinnen).
Quelle für „echt“: [StatsBomb Open Data](https://github.com/statsbomb/open-data), 80 Spitzenspiele, Positionen aus 16 Spielen (360-Daten).
Nur Großfeld.

## 1. Echt gegen Spiel

| | echt | Spiel vorher (192 Spiele) |
|---|---|---|
| Schüsse in den ersten 10 s des Ballbesitzes | 35 % | 71 % |
| Schüsse nach 20 s und mehr | 42 % | 1 % |
| Schüsse nach mindestens 4 Pässen | 57 % | 28 % |
| Dauer und Pässe je Ballbesitz nach Ballgewinn (echt) / alle (Spiel) | 22 s, 5,9 | 6,4 s, 2,1 |

Ganz erreichbar sind die echten Werte im Format 2 × 4 min nicht: Bei 22 s je Ballbesitz gäbe es nur gut 20 Ballbesitze je Spiel.

## 2. Ursachen

**Flache Pässe über 16 m wurden angehoben** (`actions.js` `pass`: `vy` 3,5, Start 18 m/s). Flache Pässe zu freien Mitspielern (kein Gegner
unter 5 m, Abfangrisiko < 0,02; 24 Spiele): 13–17 m 92 % angekommen, 17–21 m 73 %. Der Ball sprang auf, lief mit 11–14 m/s meist 0,7–2,5 m
am Empfänger vorbei und in gut der Hälfte der Fälle ins Aus. Echt sind 80–84 % der Pässe über 16–24 m flach, 95 % davon kommen an.

**Abspiel erst unter Druck.** Abstand des nächsten Gegners (Median, eigenes Drittel / Mittelfeld / Angriffsdrittel):

| | echt | Spiel |
|---|---|---|
| bei der Ballannahme | 9,8 / 6,7 / 4,2 m | 6,5 / 5,5 / 3,6 m |
| beim flachen Pass | 4,8 / 4,2 / 2,7 m | 1,7 / 2,1 / 2,3 m |

Zeit am Ball bis zum Pass (Median): echt 1,3 / 1,2 / 1,1 s, Spiel 0,7 / 0,7 / 0,0 s – die Spieler halten den Ball nicht zu lang, sie werden
enger gestellt und spielen unbedrängt selten ab.

## 3. Teile

**`PASS_FLAT`** (`actions.js`): Ab 16 m bleibt der Pass am Boden; Anstoß so, dass er mit 9,8 m/s ankommt wie der 16-m-Pass (hergeleitet, kein
Sprung an der Grenze). Mittleres Tempo über 18 / 22 / 26 m: 12,9 / 13,5 / 14,1 m/s, echt 12,8 / 13,7 / 14,4. Zum freien Mitspieler über
17–21 m kommen damit 91 % an.

**`TACTIC_CORE.secure`** (`tacticcore.js`, Teil B1 aus `TAKTIK-KERN-05` Abschnitt 4): Kommt ein Gegner heran, spielt der Ballführende den
sicheren freien Mitspieler an. Jetzt nur in den Phasen Aufbau und Vorwärtsspiel, nicht direkt nach dem Ballgewinn.

## 4. Messung

192 Spiele je Stand (Tore ± 0,12):

| | vorher | nur `PASS_FLAT` | beide Teile | echt |
|---|---|---|---|---|
| Tore / Schüsse / Chancenwert | 2,76 / 16,6 / 2,50 | 2,86 / 17,6 / 2,53 | 2,76 / 17,4 / 2,48 | |
| Schüsse in den ersten 10 s | 71 % | 67 % | 66 % | 35 % |
| Schüsse nach mindestens 4 Pässen | 28 % | 32 % | 36 % | 57 % |
| Pässe je Ballbesitz / Ballbesitze | 2,09 / 80 | 2,25 / 78 | 2,57 / 75 | |
| Schuss binnen 10 s nach Ballgewinn im Mittelfeld | 16,4 % | 17,9 % | 18,5 % | 4 % |

1.600 gleiche Paarungen, beide Teile gegen vorher (gepaarter Fehler):

| | vorher | nachher | Unterschied |
|---|---|---|---|
| Tore je Spiel | 2,70 | 2,78 | +0,08 ± 0,05 |
| 0:0 / Spiele mit 0 oder 1 Tor | 7,3 / 24,8 % | 6,3 / 24,3 % | −1,0 ± 0,9 / −0,5 ± 1,5 |
| Spiele mit 5 und mehr Toren | 14,1 % | 15,4 % | +1,3 ± 1,2 |
| mindestens 3 Tore Abstand | 13,6 % | 15,9 % | +2,4 ± 1,2 |
| Schwächerer Kader gewinnt | 26,2 % | 24,5 % | |

Spielweisen, um die Kaderstärke bereinigt (± 0,08): Ausgewogen +0,01, Offensiv +0,02, Konter +0,01, Flügelspiel −0,18, Kurzpass −0,14,
Pressing +0,09, Mauern +0,20. Mauern zusätzlich im Duell mit getauschten Kadern (384 Spiele): +0,19 → +0,01 ± 0,08, also nicht stärker.

Trainerbefehle wirken weiter (24 Spiele): „Sicher“ bringt 17,6 % mehr Pässe (vorher 21,1 %), der Pressing-Hinweis kommt in 24 von 24 Spielen
(vorher 22).

**Nicht erreicht:** Die schnellen Schüsse nach Ballgewinnen im Mittelfeld sind nicht seltener geworden (Anlass dieser Arbeit, Abschnitt
„Offen“).

## 5. Verworfen (gemessen)

| Variante | Ergebnis |
|---|---|
| `secure` auch direkt nach dem Ballgewinn (`umschalten`) | Chancenwert 2,28, Schüsse 15,8 (48 Spiele) |
| `QUICK_PLAY.circ` mit Reichweite 28 m | 1,98 Tore, Chancenwert 2,22 |
| freier Mitspieler bis 28 m statt 25 m | kein klarer Gewinn, mit `secure` Chancenwert 2,16 |
| `TACTIC_CORE.press` dazu | mit `secure` Chancenwert 2,22 |
| Sichern nach Ballgewinn gegen mindestens 8 Mann hinter dem Ball | schnelle Schüsse 13,9 → 13,6 %, Chancenwert 2,33 (192 Spiele) |

## 6. Entscheidung

**Beide Teile eingeschaltet am 2026-12-25 (Nutzerentscheid).** Nur Großfeld, alle anderen Plätze bitgleich.

Test geändert (Nutzer-OK 2026-12-25): `tests/fluegelumbau.test.js` spielt 20 statt 12 Spiele und verlangt mehr als 100 statt 60 Flanken. Ohne
die Flügel-Regel gab es mit ruhigerem Aufbau in 12 Spielen nur noch 16 Flanken ins leere Zentrum (Grenze: mehr als 18, unverändert); in 20
Spielen 31 ohne und 10 mit Regel, 125 Flanken.

## 7. Offen

- ~~Schuss binnen 10 s nach Ballgewinn im Mittelfeld: 18 % statt echt 4 %.~~ Untersucht in `TAKTIK-KERN-15-BERUHIGEN.md`: größtenteils der
  Preis des Formats 2 × 4 min; „Ball beruhigen“ nur für Kurzpass.
- Gegner stehen bei der Ballannahme enger als echt (Abschnitt 2): Laufwege und Abstände ohne Ball.
