# FIS 2.0 – Pressingauslöser (Schritt 8c)

Stand 2026-12-04. Nutzerauftrag „Ok weiter“ nach Schritt 8b.

## A. Problem
Masterprompt Abschnitt 11 verlangt Pressingauslöser: Rückpass, Rückpass zum Torwart, schlechte Annahme, langsamer Pass, Annahme
mit dem Rücken zum Spielfeld, Ball an der Seitenlinie. Im Spiel gibt es keine. Gegenpressing und „Passweg zustellen“ aus Schritt 5
sind gebaut, aber aus (`INTENT.on = false`), weil sie keine zusätzlichen Ballgewinne brachten. Ein erster Versuch mit Auslösern
(2026-11-20) schickte nach der Annahme den zweiten und dritten Mann drauf und blieb ohne Wirkung.

## B. Lösung (Teilschicht `INTENT.trigger` in `src/sim/intent.js`, Standard **aus**, alle Werte Spielwerte)
- Erkennen:
  - Beim Abspiel des Gegners (`m.pass`): Rückpass (Ball läuft schneller als 2 m/s Richtung seines eigenen Tores), langsamer Pass
    (< `slow` = 7 m/s), Empfänger an der Seitenlinie (> `side` = 0,8 der halben Breite), Empfänger mit dem Rücken zum Spielfeld.
  - Zusätzlich verunglückte Annahme (`miscontrol`, markiert über `p.badTouchAt`).
- Handeln: Die `n` = 2 Nächsten im Umkreis `radius` = 0,3 · halbe Länge laufen sofort auf den Empfänger (Sprint, Zweikampf erlaubt
  wie beim Gegenpressing `cp`). Das gilt für `window` = 1,5 s, bis der Ball gewonnen ist oder der Empfänger weiterspielt.
- Anders als 2026-11-20 starten sie schon beim Pass.

## C. Änderungen
- `src/sim/intent.js`: `INTENT.trigger`, `pressTrigger`.
- `src/sim/actions.js`: zwei Zeilen `p.badTouchAt` bei `miscontrol`.
- Neu `tests/presstrigger.test.js` mit 3 Tests: Schalter aus, Rückpass, langsamer gegen scharfen Pass.

## D. Tests
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). vitest 1728/1728.

## E. Messung (Auslöser allein: `INTENT.on`, Gegenpressing und Passweg aus; `qa-fis` 550 Spiele je Format, `qa-poss` 60 Spiele)
Auslöser je Spiel (ein Probespiel): Rasenplatz 68, Großfeld 85. Am häufigsten Rückpass, Rücken zum Spielfeld und verunglückte Annahme.

Test D (Kurzpass-Gegner gegen Pressing; ± Standardfehler) und Rechenzeit:

| Format | hohe Ballgewinne: Basis / Auslöser | Passquote Gegner: Basis / Auslöser | Tore B: Basis / Auslöser | Rechenzeit |
|---|---|---|---|---|
| 5er | 3,13 / 3,27 (± 0,4) | 60,9 / 59,2 % (± 1,2) | 1,57 / 1,90 | −1 % |
| 7er | 3,57 / **2,70** (± 0,4) | 63,4 / 63,9 % | 1,40 / 1,77 | +2 % |
| 9er | 6,23 / **5,03** (± 0,5) | 61,0 / 60,5 % | 1,23 / 1,17 | +12 % |
| Großfeld | 4,97 / **6,23** (± 0,5) | 62,1 / 60,5 % | 1,50 / 1,27 | +12 % |

Ende der Ballbesitze (`qa-poss`, Anteil, ± 0,3…0,8): Zweikampf 1,9 / 2,0 · 5,6 / 5,5 · 6,5 / 6,0 · 9,7 / 9,5; Pass abgefangen
+0,5 bis +1,3 Punkte (je Format unter 2 Standardfehlern). Determinismus (H) ja.

## F. Ergebnis
- Keine gleichgerichtete Wirkung: Hohe Ballgewinne steigen auf dem Großfeld (+1,3), fallen im 7er und 9er (−0,9 / −1,2), jeweils
  um mehr als 2 Standardfehler. Zweikampf-Ballverluste bleiben gleich. Tore uneinheitlich.
- Rechenzeit bis +12 %.
- Wie 2026-11-20: Die Auslöser ändern das Verhalten (mehr Spieler laufen an), aber nicht den Ertrag. Die Teilschicht bleibt aus;
  der Code bleibt drin (Nutzerentscheid E5).
- Vermutete Ursache (nicht gemessen): Der Empfänger spielt unter Druck ab („Ablegen“, `CARRY_SAFE.lay`) oder schirmt ab, bevor
  der zweite Mann ankommt. Der Zweikampf gewinnt den Ball selten, weil der Ballführende geschützt ist (`shielded`, `PINGPONG`).
  Ein Auslöser bringt also nur dann etwas, wenn der Druck auch zu Fehlern führt (Passgenauigkeit unter Druck, Wahrnehmung).
  Das ist eine Frage für Schritt 9 (Einzelaktionen, Pressingresistenz).

## G. Risiken
Mit Schalter aus keine.
