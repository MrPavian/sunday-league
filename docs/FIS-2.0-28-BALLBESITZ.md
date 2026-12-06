# FIS 2.0 – Ballbesitzspiel (Teil A)

Stand 2026-12-06. Nutzerentscheid „A, dann B dann C, dann weiter“ zum Vorschlag aus `docs/FIS-2.0-27-ROLLENSPIEL.md` Abschnitt E:
erst das Ballbesitzspiel, dann Außenverteidiger und Torwart, dann Zwischenstand aller Schalter.

## A. Vergleichswerte
- Opta (Premier League): 2,84 (Brentford) bis 5,1 (Man City) Pässe je Spielzug aus dem Spiel; Spielzüge dauern im Mittel 9,6 s
  (theanalyst.com „Premier League teams still more direct 2025/26“, „Analysing Premier League playing styles 2024/25“).
- CIES Football Observatory 2020/21: Anteil der Rückpässe 29,6 % (österreichische Bundesliga) bis 36,5 % (Premier League).

## B. Befund (Werkzeug `possdiag`, 30 Spiele je Format, ausgewogen gegen ausgewogen)

| | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Ballbesitze aus dem Spiel je Spiel | 86,4 | 90,4 | 113,2 | 106,4 |
| Pässe je Ballbesitz | 0,66 | 0,75 | 0,77 | 0,99 |
| Dauer je Ballbesitz | 2,4 s | 2,8 s | 3,6 s | 4,9 s |
| Ballbesitze ohne Pass | 58 % | 53 % | 53 % | 46 % |
| Rückpässe (Raumverlust > 0 m) | 37,4 % | 30,8 % | 21,1 % | 25,7 % |

Ballbesitze ohne Pass: 32–51 % dauern länger als 1,5 s, zwei Drittel enden mit Ballverlust an den Gegner – der Ballführende dribbelt,
ohne abzuspielen. Vorhandene Schalter (`PRESS_RESIST`, `QUICK_PLAY`, `TRANSITION`, `BLOCK`, `BLOCK` + `PRESS_RESIST`) bringen höchstens
1,3 Pässe je Ballbesitz.

**Ursache gefunden:** 36–42 % der geplanten KI-Pässe verfallen ungespielt (6 Spiele je Platz, vorübergehender Zähler: Rasenplatz 366
verfallen gegen 641 gespielt, Großfeld 699 gegen 976). Der Auftrag läuft nach 0,3 s ab; ausgeführt wird er nur ohne die kurze Sperre nach
der Dribbel-Berührung (`kickCooldown`) – die Ausnahme davon galt bisher nur für den Schuss. Großfeld: 508 der 699 verfallenen Pässe
scheiterten an dieser Sperre, 143 an der Reichweite (Ball zu weit vorgelegt).

## C. Schicht `POSSESS` (`src/sim/possess.js`, Standard **aus**, alle Werte Spielwerte)
- `keep` (`src/sim/ai/decide.js`): Ist vor dem Ballführenden kein Raum (Gegner < 6 m im Kegel Richtung Tor), spielt er mit Chance `k` = 0,8
  einen sicheren Pass (freier Mitspieler 4–20 m, höchstens 10 m zurück, kein Gegner < 2,5 m, Passweg frei).
- `exec` (`src/sim/actions.js` tryExecute): Ein geplanter Pass aus dem eigenen Dribbling darf die Sperre überspringen, wie der Schuss.

Neu `tests/possess.test.js` mit 3 Tests: Schalter aus; `spaceAhead`/`safeOption`; `exec` spielt den geplanten Pass trotz Sperre (ohne
Schalter nicht). Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich).

## D. Messung (`possdiag`, 30 Spiele je Format)

| Variante | Pässe je Ballbesitz 5er / 7er / 9er / Großfeld | ohne Pass (Großfeld) | Tore 5er / 7er / 9er / Großfeld |
|---|---|---|---|
| aus | 0,66 / 0,75 / 0,77 / 0,99 | 46 % | 3,33 / 2,97 / 2,33 / 2,47 |
| `keep` | 0,83 / 0,86 / 0,83 / 0,99 | 47 % | 3,23 / 2,37 / 2,70 / 2,47 |
| `exec` | 0,80 / 0,85 / 0,86 / 1,15 | 44 % | 3,47 / 2,40 / 3,17 / 2,97 |
| `exec` + `keep` | 1,04 / 1,10 / 1,00 / 1,26 | 42 % | 3,17 / 2,63 / 3,07 / 2,23 |

Mit `exec` verfallen auf dem Großfeld noch rund 200 statt 699 geplante Pässe (6 Spiele), gespielt werden 1276 statt 976 (+31 %); die
übrigen scheitern meist an der Reichweite. Tore bei 30 Spielen schwanken um etwa ± 0,3.

## E. Ergebnis
- `exec` behebt einen echten Mangel (geplante Pässe verfielen) – Kandidat zum Einschalten, aber mit großer Wirkung aufs Spielbild
  (mehr Pässe, Regressionsbasis); Entscheidung im Zwischenstand (Teil C).
- Auch mit `exec` + `keep` bleibt es bei 1,0–1,3 Pässen je Ballbesitz (echt 2,8–5,1 je Spielzug). Weitere Grenzen: Passquote (Großfeld
  etwa 64–70 %) und Ballverluste beim Dribbeln. Beides bleibt offen.
- Alle Schalter aus; Code bleibt.

## F. Risiken
Mit Schalter aus keine.
