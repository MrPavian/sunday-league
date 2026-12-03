# FIS 2.0 – Schritt 5: Spielphasen und Mannschaftsabsicht (erste Scheibe)

Stand 2026-12-03. Nutzerauftrag „Ja, Schritt 5“. Konzept: `docs/FIS-2.0-01-ARCHITEKTUR.md` Abschnitte 5, 7, 12; Kompendium 7.3, 8.2.

## A. Problem
Masterprompt-Messung D (Schritt 2): Pressing ist aktiver, schadet dem Gegner aber nicht; nach Ballverlust ist man 0,7 s „raus“
(`CAUGHT_TIME`), Gegenpressing gibt es nicht; die Mannschaft kennt keine Spielphase.

## B. Ist-Zustand
`ai/team.js updateTactics` vergibt je Schritt Jäger, Absicherer, zweiten Presser, Zonendeckung. Ballverlust wird in `m.lostAt`
gemerkt, aber nur für `CAUGHT_TIME` genutzt.

## C. Lösung (alles hinter `INTENT.on`, Standard **aus**)
- `sim/intent.js`: Phase je Mannschaft – BESITZ, GEWINN (< 3 s nach Ballgewinn), VERLUST (< 3 s nach Ballverlust), GEGNER
  (Spielwerte win/loss). Teilschichten gegen den Ball:
  - `counterpress` (Kompendium 8.2 „Gegenpressing“): in VERLUST gehen die 2 Nächsten im Umkreis 0,25 · halbe Länge (außer dem Jäger)
    einen Meter torseitig auf den Ball. Modell, Werte gewählt.
  - `lane` (Kompendium 7.3 „dritter Spieler schließt Passweg“): bei Pressing stellt ein Mittelfeldspieler/Stürmer den Passweg zum
    gefährlichsten freien Gegner (6–18 m vom Ball, am weitesten Richtung unseres Tores) bei 45 % des Wegs zu. Modell.
- `sim/coord.js`: Aufgabe bleibt beim Zuständigen, bis sie abläuft (Passweg: 0,6 s) oder er sie nicht mehr erfüllen kann.
- `scripts/qa-fis.mjs --set=…`: Schalter für einen Messlauf (auch in den Arbeitsprozessen).

## D. Änderungen
Neu `src/sim/intent.js`, `src/sim/coord.js`, `tests/intent.test.js`; `src/sim/ai/team.js` (zwei Aufrufe hinter `INTENT.on`);
`scripts/qa-fis.mjs` (`--set`, Basis nur ohne `--set`).

## E. Tests
Neu `tests/intent.test.js` (3 Tests: Phasenwechsel, Schalter aus, Aufgaben mit Dauer). Golden, `roles.test.js` grün.

## F. Messung (`qa-fis`, je Teilschicht allein gegen die Basis aus Schritt 2, 550 Spiele je Format)

**Schalter aus:** Prüfsumme 8 Plätze × 2 Seeds gleich wie vor Schritt 5 (bitgleich).

**Gegenpressing allein** (`lane.on = false`), Kontrollspiele ausgewogen gegen ausgewogen (Test F):

| Format | Gegendruck nach Ballverlust | Zeit bis 3 am Ball | Rückgewinn < 5 s | Abschluss < 10 s nach Gewinn | Rechenzeit |
|---|---|---|---|---|---|
| 5er | 24 → 33 % | 4,6 → 4,1 s | 50 → 49 % | 48 → 45 % | +1 % |
| 7er | 34 → 45 % | 4,4 → 3,9 s | 47 → 45 % | 39 → 38 % | +5 % |
| 9er | 32 → 46 % | 4,5 → 3,8 s | 42 → 42 % | 30 → 32 % | +5 % |
| Großfeld | 47 → 64 % | 4,1 → 3,1 s | 33 → 35 % | 20 → 19 % | +11 % |

Tore, xG, Passquoten: im Rauschen (Großfeld E schwach 0,55 → 0,13 Tore, ! – Einzelwert, nicht in den anderen Formaten).

**Passweg zustellen allein** (`counterpress.on = false`), Test D Großfeld: Passquote des Gegners gegen Pressing 60,7 → 61,1 %
(Kurzpass), 60,6 → 59,9 % (direkt); hohe Ballgewinne 4,8 → 4,6; Tore unverändert. 7er: 64,4 → 61,5 % (!), sonst gleich.
Rechenzeit +3 bis +10 %.

## G. Ergebnis
Beide Teilschichten verändern das **Verhalten** messbar (Gegendruck schneller und häufiger, Passweg besetzt), aber nicht den
**Ertrag**: kein Ballgewinn mehr, kein Fehler mehr beim Gegner. Nach der Regel (Schicht ohne Wirkung bleibt aus) bleibt
`INTENT.on = false`.

Vermutete Ursache (Hypothese, nicht gemessen): Den Ball gewinnen kann heute nur der **Jäger** (`ai/decide.js chooseTackle` läuft
nur für ihn); weitere Spieler setzen nur über die Streuung beim Pass unter Druck (`profiles.js pressureChaos`, nächster Gegner
< 2,2 m) zu, und der Passgeber umgeht einen zugestellten Weg, weil er alle Mitspieler kennt (`actions.js pass()`, allwissend).
Druck wirkt also erst, wenn (a) Wahrnehmung und Entscheidung unter Druck schlechter werden (Schritt 6) und (b) ein zweiter Mann
den Zweikampf annehmen darf.

## H. Risiken
Mit Schalter an: Großfeld bis +11 % Rechenzeit (Budget E2: ≤ +20 %). Gegenpressing heute starr (immer), Kompendium 8.3 verlangt
eine Wahl zwischen Gegenpressing, Verzögern und Rückzug – kommt mit der nächsten Teilschicht.

## Teil 2 (Nutzerentscheid 2026-12-03 „Zweiter Mann darf angreifen“)

Neue Teilschalter in `INTENT.counterpress` (beide aus):
- `duel`: Gegenpresser dürfen den Zweikampf annehmen wie der Jäger (`ai/decide.js`, Feld `cp` am Auftrag; ohne Schalter fehlt es).
- `choose` (Kompendium 8.2/8.3): Gegenpressing nur außerhalb des eigenen Drittels, nicht bei tiefem Stil (Linie ≤ −0,1) und nur bei
  lokaler Gleich- oder Überzahl am Ball; sonst verzögert der Jäger, die anderen ziehen sich zurück (wie vorher).

Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). Messung (`qa-fis`, Gegenpressing ohne Passweg-Schicht, Test F):

| Format | Rückgewinn < 5 s: Basis / Gegenpressing / + Zweikampf / + Wahl | Gegendruck: Basis / + Zweikampf / + Wahl | Rechenzeit + Zweikampf / + Wahl |
|---|---|---|---|
| 5er | 50 / 49 / 49 / 50 % | 24 / 31 / 29 % | +3 / +5 % |
| 7er | 47 / 45 / 48 / 46 % | 34 / 45 / 40 % | −1 / +2 % |
| 9er | 42 / 42 / 42 / 41 % | 32 / 46 / 42 % | +4 / +4 % |
| Großfeld | 33 / 35 / 35 / 33 % | 47 / 63 / 56 % | +10 / +8 % |

Tore, xG und Passquote des Gegners bleiben im Rauschen.

**Ergebnis Teil 2:** Auch mit Zweikampf für den zweiten Mann gewinnt die Mannschaft den Ball nach Verlust nicht öfter zurück; die Wahl
(Kompendium 8.3) senkt den Gegendruck auf ein plausibles Maß, ohne Ertrag. Die erste Hypothese (nur der Jäger darf angreifen)
erklärt den fehlenden Ertrag also nicht. Bleibt: Der Ballführende sieht und umgeht jeden Druck (allwissende Passwahl,
`actions.js pass()`), und Druck macht seine Entscheidung nicht schlechter – das ist Schritt 6 (Wahrnehmung, eine Passentscheidung).
`INTENT` bleibt aus; nach Schritt 6 wird Schritt 5 mit denselben Läufen neu gemessen.
