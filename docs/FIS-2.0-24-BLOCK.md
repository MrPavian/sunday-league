# FIS 2.0 – Mittelfeldblock und Abspiel vor dem Kontakt (Teil 1 und 2)

Stand 2026-12-06. Nutzerentscheid „A“ zu `docs/FIS-2.0-23-DRUCK.md`: neues Abwehr- und Angriffsmodell gegen den zu hohen Druckanteil.

## A. Schicht `BLOCK` (`src/sim/block.js`, Standard **aus**, alle Werte Spielwerte)
- `hold` (Abwehr, `src/sim/ai/decide.js` Jäger): Außerhalb der Pressingzone und ohne Auslöser läuft der Jäger den Ballführenden nicht an,
  sondern stellt sich `gap` = 6 m torseitig vor den Ball. Auf dem Weg dorthin läuft er außen herum, nicht an den Ballführenden heran
  (Anteil der Bewegung auf ihn zu wird gestrichen, solange er näher als `gap` + 1 m ist). Pressingzone: Ball im eigenen letzten
  Drittel (`zone` = −1/3 der halben Länge), Stil „Mittelfeldpressing“ bis `mid` = 1/3, hohes Pressing überall. Auslöser: Ballführender an
  der Seitenlinie (`side` 0,8 der halben Breite), mit dem Rücken zur Spielrichtung (`turned`), Annahme verunglückt (`touch`, 0,6 s).
  Kommt der Ballführende auf ihn zu, gibt es den Zweikampf wie bisher.
- `flight` (Abwehr): wie `hold`, schon während eines gegnerischen Passes, wenn der Adressat den Ball vor dem Jäger erreicht.
- `release` (Angriff): Steht ein Gegner höchstens `front` = 4,5 m vor dem Ballführenden (Richtung Tor, Kegel `cone` 0,6), entscheidet er
  sofort (0,15 s) und gilt als bedrängt – meist Abspiel vor dem Kontakt. Nicht in Schusslage.

Neu `tests/block.test.js` mit 4 Tests: Schalter aus; Pressingzone; Auslöser Seitenlinie und Rücken; `release` erkennt den Gegner vor,
nicht hinter dem Ballführenden. Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich).

## B. Messung (`recvdiag`, 30 Spiele je Format, ausgewogen gegen ausgewogen; Maße wie in Bericht 23)

| Variante | Druck < 5 m (Verteidiger läuft an) | Druck < 2 m | Tore 5er / 7er / 9er / Großfeld | Zweikämpfe Großfeld | Pässe Großfeld |
|---|---|---|---|---|---|
| aus | 72–82 % | 49–69 % | 3,33 / 3,00 / 2,37 / 2,47 | 43,8 | 165 |
| `hold` (ohne Umweg-Regel) | 50–59 % | 33–38 % | 2,73 / 2,13 / 2,33 / 1,80 | 32,1 | 142 |
| `hold` mit `gap` 4 (ohne Umweg-Regel) | 49–60 % | 33–37 % | 2,47 / 2,43 / 2,50 / 1,80 | 30,1 | 148 |
| `release` | 80–88 % | 39–58 % | 3,53 / 2,40 / 2,90 / 2,30 | 43,1 | 183 |
| `release` mit `front` 3 | 78–87 % | 53–74 % | 3,60 / 2,47 / 2,70 / 2,43 | 49,9 | 173 |
| `hold` + `release` (ohne Umweg-Regel) | 51–61 % | 18–28 % | 2,77 / 1,90 / 2,13 / 2,07 | 29,8 | 187 |
| `hold` + `release` + `flight` (ohne Umweg-Regel) | 49–59 % | 19–25 % | 2,47 / 2,00 / 2,73 / 1,97 | 27,2 | 187 |
| `hold` + `release` + `flight` (mit Umweg-Regel) | 49–58 % | 18–25 % | 2,20 / 1,63 / 2,70 / 1,60 | 24,4 | 180 |
| dasselbe, Block nur in der gegnerischen Hälfte (`zone` 0) | 62–67 % | 29–37 % | 2,73 / 2,57 / 2,50 / 2,10 | 34,6 | 187 |

Tore bei 30 Spielen schwanken um etwa ± 0,3.

Beobachtungen:
- Druck aus nächster Nähe (< 2 m) sinkt mit `hold` + `release` auf etwa ein Drittel. Unter 5 m bleibt rund die Hälfte – davon zu 62–78 %
  durch den Jäger: 15–35 % der Pässe fallen im eigenen letzten Drittel des Verteidigers (dort wird weiter gepresst, 81–87 % unter Druck), und auch
  der stellende Jäger bewegt sich beim Verschieben mit mehr als 1 m/s auf den Ballführenden zu (Maß zählt jede Annäherung).
- `release` allein macht das Spiel schneller (mehr Pässe), senkt den Druck aber nicht – abgespielt wird genau dann, wenn einer anläuft.
- Weniger Druck kostet Tore: Mit Block bis ins letzte Drittel fallen sie deutlich (Großfeld 2,47 → 1,60, 7er 3,00 → 1,63); mit Block nur
  in der gegnerischen Hälfte weniger (Großfeld 2,10). Zweikämpfe und Ballverluste nach der Annahme sinken stark.

## C. Ergebnis und offene Entscheidung
- `BLOCK` bleibt vorerst aus; der Code bleibt drin.
- Der Zielkonflikt ist eindeutig: Druckanteil gegen Tore und Ballgewinne. Ein Teil 3 müsste die Tore zurückholen (Angriff gegen einen
  stehenden Block: Pass in die Tiefe, Doppelpass, Dribbling in freie Räume) – sonst wird das Spiel ruhiger und torärmer. Wie weit der
  Druck sinken soll, ist eine Nutzerentscheidung.

## E. Teil 3: Angriff gegen den stehenden Block (Nutzerentscheid „A“, erster Durchgang)
Werkzeug `goaldiag` (30 Spiele je Format): Woher kommen Schüsse und Tore?

| | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Schüsse ohne / mit `BLOCK` | 26,7 / 21,0 | 24,0 / 18,4 | 26,0 / 22,8 | 23,3 / 18,0 |
| Schüsse ≤ 10 s nach Ballgewinn (ohne `BLOCK`) | 89 % | 86 % | 78 % | 63 % |
| Ballgewinne je Spiel ohne / mit | 56,4 / 50,6 | 62,1 / 50,3 | 78,8 / 67,5 | 75,8 / 64,7 |
| Strafraumbetretungen ohne / mit | 63,8 / 68,1 | 42,6 / 37,8 | 26,4 / 20,5 | 11,9 / 7,8 |
| gelungene Dribblings ohne / mit | 3,5 / 2,0 | 4,6 / 1,9 | 6,6 / 4,2 | 10,1 / 4,3 |

Befund: Fast alle Schüsse entstehen kurz nach einem Ballgewinn. Weniger Druck heißt weniger Ballgewinne und damit weniger Schüsse; der
Angriff gegen eine geordnete Abwehr ist schwach (weniger Strafraumbetretungen, halb so viele gelungene Dribblings).

Proben (alle aus):
- `relZone` 0,33 (`release` nur außerhalb des Angriffsdrittels; vorn bleibt das Eins-gegen-eins): Tore 2,50 / 2,00 / 2,00 / 1,73,
  Dribblings Großfeld 4,3 → 6,0, Druck < 2 m unverändert 18–26 %.
- dazu `gap` 3,5 m (näher stellen): Tore 2,63 / 1,90 / 2,70 / 2,03, Schüsse weiter 20–28 % unter dem Stand ohne `BLOCK`.

Ergebnis: Ein einzelner Hebel holt die Tore nicht zurück. Nötig wäre ein stärkerer Angriff gegen den geordneten Gegner (Spielverlagerung
auf die freie Seite, Pass in die Tiefe hinter die Kette, Doppelpass am Strafraum, Eins-gegen-eins im Angriffsdrittel) – ein eigenes
Vorhaben über mehrere Schritte.

## D. Risiken
Mit Schalter aus keine.
