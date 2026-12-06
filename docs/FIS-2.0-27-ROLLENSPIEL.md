# FIS 2.0 – Verhalten der Spielerrollen, Teil 1: Spielaufbau und Stürmer

Stand 2026-12-06. ROADMAP „Verhalten der Spielerrollen und Positionen“ Punkte 2–4, erster Teil; Nutzerauftrag „Gut weiter“ zum
Vorschlag aus `docs/FIS-2.0-26-ROLLEN.md`.

## A. Schicht `ROLE_PLAY` (`src/sim/roleplay.js`, Standard **aus**, alle Werte Spielwerte)
Nutzt die Feinrollen aus `src/sim/roles.js` (`roleOf`, je Spiel zwischengespeichert, alle 2 s neu).
- `layoff` (MS, `src/sim/ai/decide.js`): Mittelstürmer in der gegnerischen Hälfte ohne Schuss – steht ein Mitspieler frei neben oder
  hinter ihm (4–16 m, kein Gegner < 2,5 m, Passweg frei), legt er mit Chance `k` = 0,6 ab. Vorher prüfte die Passwahl nur Mitspieler
  vor dem Ball; vor dem Stürmer steht keiner, also dribbelte er.
- `six` (6, `src/sim/ai/support.js` anchor): Der 6er steht `sixBack` = 6 m tiefer.
- `build` (IV, TW; `src/sim/ai/support.js`, `src/sim/ai/team.js`, `src/sim/ai/keeper.js`): Hält der eigene Torwart den Ball, kommen die IV
  breit an die Strafraumgrenze (16 m, 0,45 der halben Breite); der Torwart sucht kurze Anspielstationen bis 25 m statt 16 m.

Neu `tests/roleplay.test.js` mit 4 Tests: Schalter aus; `roleOf` = Feinrolle; `six` (4-3-3) steht tiefer; `build` stellt die IV an die
Strafraumgrenze. Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich).

## B. Messung (Großfeld; `roldiag` 4 Systeme × 24 Spiele, `posdiag` 30 Spiele, `gkdiag` 12 Spiele 4-3-3)

| je Spieler und Spiel | aus | `layoff` | `six` | `build` |
|---|---|---|---|---|
| MS: Pässe / Ballkontakte / Dribblings ≥ 2 s | 5,6 / 80,0 / 5,58 | 7,5 / 73,3 / 5,16 | 5,7 / 75,6 / 5,18 | 5,3 / 73,7 / – |
| 6 / 8: Ballkontakte | 36,5 / 41,1 | 46,5 / 50,1 | 33,6 / 43,6 | 42,3 / 46,0 |
| 6: Abstand zum eigenen Tor im Ballbesitz | 48,6 m | 49,1 m | 43,4 m | – |
| IV: Pässe | 4,7 | 4,6 | 4,7 | 4,1 |
| Tore je Spiel (`posdiag`, Großfeld) | 2,47 | 2,73 | – | 1,97 |
| Strafraum mit Ball im geordneten Angriff | 4,5 % | 5,9 % | – | 5,6 % |

Tore bei 30 Spielen schwanken um etwa ± 0,3.

Torwartpässe (`gkdiag`): Alle kommen aus Standards (Abstoß, Abwurf). Ohne Schalter 75 % kürzer als 20 m (meist auf die IV), 25 % weiter
als 35 m; mit `build` 48 % unter 20 m, 51 % 20–35 m, 1 % lang, öfter auf die AV. Das `roldiag`-Maß „nach vorn > 5 m“ zählte kurze Pässe zur
IV an der Strafraumgrenze als „nach vorn“ – der Spielaufbau vom Torwart ist schon heute überwiegend kurz.

## C. Ergebnis
- `layoff`: Der Mittelstürmer passt öfter (5,6 → 7,5), das Mittelfeld kommt mehr an den Ball; Tore eher mehr (im Rauschen). Er dribbelt
  aber kaum weniger – das Verhältnis Pässe IV zu MS (echt etwa 4 : 1, FA) wird damit sogar ungünstiger. Kandidat zum Einschalten, aber
  nicht allein.
- `six`: wirkt wie gewollt (6er 5 m tiefer), sonst neutral.
- `build`: nicht nötig (Torwart spielt schon kurz), ohne lange Bälle unrealistisch – bleibt aus.
- Alle Schalter bleiben aus. Nächster Teil: Innenverteidiger und 6er als Verteiler (abspielen statt andribbeln), Stürmer bekommen den
  Ball seltener im Lauf aus der Tiefe und behaupten ihn öfter mit dem Rücken zum Tor.

## E. Teil 2: Innenverteidiger und 6er als Verteiler (Nutzerauftrag „Gut weiter“)
`dist` (IV, 6; `src/sim/ai/decide.js`): In der eigenen Hälfte ohne Schuss spielt der Spieler mit Chance `kd` = 0,7 auf den am weitesten vorn
stehenden freien Mitspieler (4–25 m, höchstens 6 m zurück, kein Gegner < 2,5 m, Passweg frei), statt den Ball nach vorn zu tragen.

| je Spieler und Spiel (Großfeld, 4 Systeme × 24 Spiele) | aus | `dist` | `dist` + `layoff` |
|---|---|---|---|
| IV: Pässe / Ballkontakte / Dribblings ≥ 2 s | 4,7 / 27,1 / 2,98 | 5,0 / 17,1 / 2,61 | 5,1 / 16,5 / 2,51 |
| 6: Pässe / Ballkontakte | 4,8 / 36,5 | 5,6 / 32,0 | 6,5 / 39,9 |
| MS: Pässe | 5,6 | 5,8 | 7,4 |
| Verhältnis Pässe IV : MS (echt etwa 4 : 1, FA) | 0,84 | 0,86 | 0,69 |
| Tore je Spiel (`posdiag`, 30 Spiele) | 2,47 | 2,40 | 2,40 |

7er (`dist` + `layoff`): IV Pässe 6,0 → 7,0, MS 5,4 → 6,0.

Befund: Die IV spielen kaum mehr Pässe, weil sie den Ball selten bekommen (Ballkontakte sinken sogar). Der Ball läuft fast nur nach vorn,
zurück zu den IV wird kaum gespielt; Ballbesitze dauern im Mittel nur wenige Sekunden (`docs/FIS-2.0-25-ANGRIFF.md`). Das Rollenbild
hängt am Ballbesitzspiel insgesamt: Ball halten, zurück- und querspielen, neu aufbauen. `dist` bleibt aus.

## F. Teil B: Außenverteidiger und Torwart (Nutzerentscheid „A, dann B dann C“)
Befund: Das Aufrücken des Außenverteidigers (`overlap`, `src/sim/ai/support.js`) setzt ein Engagement über 0,15 voraus; im Stil
„ausgewogen“ ist es etwa 0 – der AV rückte nie auf und flankte nie. Rückt sein Laufziel vor, hängt er 15–25 m dahinter (Abwehrspieler
traben mit 75 % und sprinten erst ab 9 m Rückstand).

`fb` (`ROLE_PLAY`, aus): Ball in der gegnerischen Hälfte – der ballnahe AV rückt mit Anteil `fbJ` = 0,7 auf und läuft dabei wie bei einem
Lauf nach vorn (Sprint ab 3 m Rückstand). Neuer Test in `tests/roleplay.test.js`.

| Großfeld, 4 Systeme × 24 Spiele | aus | `fb` ohne Sprint | `fb` |
|---|---|---|---|
| AV: Abstand zum eigenen Tor im Ballbesitz | 32,2 m | 32,9 m | 34,4 m |
| AV: Flanken je Spiel | 0,00 | 0,03 | 0,05 |
| Flanken je Spiel (`hdrdiag`, 200 Spiele) | 8,39 | 7,96 | 8,71 |
| Tore je Spiel (`hdrdiag` / `possdiag`) | 2,44 / 2,47 | 2,40 / – | 2,45 / 2,07 |

Ergebnis: kaum Wirkung – die Angriffe dauern im Mittel nur wenige Sekunden, der AV kommt nicht an. `fb` bleibt aus.

Torwart: Vergleichswert FIFA Training Centre (U20-Frauen-WM): Torhüter halten 30,6 % (2022) bzw. 34,7 % (2024) der Eins-gegen-eins. Das
Spiel zählt nur das Hineinwerfen in die Füße (`beaten`, 1,6 je Spiel verloren gegen 6,1 Paraden/Fänge auf dem Großfeld), nicht alle
Eins-gegen-eins; ein sauberer Vergleich braucht eine eigene Zählung. Keine Änderung.

## D. Risiken
Mit Schalter aus keine.
