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

## D. Risiken
Mit Schalter aus keine.
