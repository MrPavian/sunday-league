# FIS 2.0 – Schritt 6: Wahrnehmung und eine Passentscheidung (erste Scheibe)

Stand 2026-12-03. Nutzerauftrag „Weiter“. Konzept: `docs/FIS-2.0-01-ARCHITEKTUR.md` 6.1–6.3; Kompendium 1.2, 6.3, 16.1.

## A. Problem
Die Passwahl der KI kannte jede Position exakt (Audit Abschnitt 7 Punkt 1, Kompendium 16.1 „keine Allwissenheit“); Entscheidung
und Ausführung lagen in einer Funktion (`actions.js pass()`).

## B. Ist-Zustand
`pass()` bewertete alle Mitspieler im Blickkegel (`cone`, Standard 0,45 ≈ ±63°) gegen alle Gegner und führte dann aus.

## C. Lösung
1. **Entscheidung getrennt (bitgleich):** Die Zielwahl steht jetzt in `sim/options.js choosePassTarget` – Code unverändert, nur die
   Listen der Mitspieler und Gegner kommen herein. `pass()` führt aus (Richtung, Tempo, Streuung). Mit allen Spielern als Listen
   ist das Spiel bitgleich (Prüfsumme 8 Plätze × 2 Seeds).
2. **Wahrnehmung (Schalter `PERCEPTION`, aus):** `sim/perception.js` – nur KI-Feldspieler, nur Pässe ohne festen Adressaten:
   Blickfeld 200° und Reichweite 25–55 m nach Übersicht (`vision`); was hinter ihm ist, kennt er nur vom letzten Schulterblick
   (alle 0,4–1,2 s nach Übersicht, unter Druck seltener; Stelle von damals, höchstens 2 s alt); Gesehenes wird mit einer Chance
   übersehen (mehr bei Entfernung, wenig Übersicht, Druck, Sichtbehinderung). Zufall aus eigenem Hash (E1). Alle Werte
   Modellannahmen.

## D. Änderungen
Neu `src/sim/options.js`, `src/sim/perception.js`, `tests/perception.test.js`. `src/sim/actions.js` (Zielwahl ausgelagert,
`passRisk` nimmt eine Gegnerliste), `src/sim/ai/team.js` (Positionsgedächtnis hinter `PERCEPTION.on`).

## E. Tests
Neu `tests/perception.test.js` (3). vitest voll: 1 704 / 1 704 grün (Schalter aus). Golden unverändert.

## F. Messung (`qa-fis`, 550 Spiele je Format, gegen die Basis aus Schritt 2)

**Wahrnehmung allein:**

| Format | A: Spielmacher +0,3 gegen −0,3 (Pässe / Passquote) Basis → an | Passquote ausgewogen (B) | Rechenzeit |
|---|---|---|---|
| 5er | +4,4 / +7,4 → +3,8 / +6,0 | 66,9 → 61,2 % (!!) | −5 % |
| 7er | +5,6 / +10,8 → +4,9 / +12,7 | 65,6 → 65,6 % | −5 % |
| 9er | +4,0 / +11,0 → +2,4 / +12,2 | 61,6 → 61,7 % | +5 % |
| Großfeld | +3,8 / +7,0 → +3,5 / +6,9 | 62,0 → 61,2 % | +9 % |

Die Wahrnehmung macht den Unterschied zwischen gutem und schwachem Spielmacher **nicht** größer. Grund (abgeleitet aus dem Code):
Die Passwahl schaut ohnehin nur in einen Kegel von etwa ±63° nach vorn (`cone`), das Blickfeld von 200° schränkt dort nichts ein;
die Übersehens-Chance ist mit den gewählten Werten klein (z. B. 9 % bei 15 m, mittlere Übersicht, ohne Druck).

**Wahrnehmung + Gegenpressing mit Zweikampf + Passweg zustellen** (Schritt 5 neu gemessen), Test D – Passquote des Gegners gegen
hohes Pressing (Kurzpass):

| Format | Basis | nur Schritt 5 | + Wahrnehmung | unter Druck: Basis → + Wahrnehmung |
|---|---|---|---|---|
| 5er | 61,6 % | 59,5 % | **58,4 % (!!)** | 56,7 → 50,8 % (!) |
| 7er | 64,4 % | 61,5 % | **59,4 % (!!)** | 57,5 → 51,3 % (!!) |
| 9er | 62,0 % | 60,0 % | 60,7 % | 56,7 → 54,5 % |
| Großfeld | 60,7 % | 61,1 % | 59,3 % | 53,1 → 52,9 % |

Rückgewinn < 5 s (F) unverändert (Großfeld 33 → 35 %), Tore im Rauschen. Rechenzeit Großfeld +8 %.

## G. Ergebnis
- Entscheidung und Ausführung des Passes sind getrennt – bitgleich, Grundlage für alles Weitere.
- Mit Wahrnehmung **wirkt Pressing erstmals auf den Gegner**: auf 5er und 7er sinkt seine Passquote gegen Pressing um 3–5 Punkte,
  unter Druck um 6 Punkte (mehr als 3 Standardfehler). Auf 9er und Großfeld noch nicht.
- Der Unterschied gute/schwache Übersicht ist noch nicht sichtbar größer.
- Beide Schalter bleiben aus, bis die Wirkung auch auf dem Großfeld und beim Spielmacher (Test A) sichtbar ist.

## H. Risiken und nächste Teilschritte (je ein Parameter, gemessen)
1. Übersehens-Chance (`miss`) stärker – bestimmt, wie viel Übersicht ausmacht.
2. Auch die Entscheidung *ob* gepasst wird (`ai/decide.js` freier Mann, Steilpass) über die Wahrnehmung, nicht nur *wohin*.
3. Druck nicht nur auf die Streuung, sondern auf die Bedenkzeit (Kompendium 1.2: weniger Zeit zur Verarbeitung).
Rechenzeit mit Schritt 5 + 6 zusammen: Großfeld +8 % (Budget E2: +20 % je Schicht, +50 % gesamt).

## Teil 2 (Nutzerauftrag 2026-12-03 „Ja“: die drei Teilschritte aus H, je einzeln gemessen)

Neue Unterschalter in `PERCEPTION` (Standard aus, Spielwerte):
- `decide`: Auch *ob* gepasst wird, richtet sich nach der Wahrnehmung (`ai/decide.js`: freier Mann und Steilpass
  `throughTarget` sehen nur `perceiveAll`, nicht alle Spieler).
- `rush`: Druck verkürzt die Bedenkzeit, `decideTimer · (1 − rush · Druck)`.
- `miss` (vorhanden) stärker: 0,25 → 0,6.

Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). vitest 1707/1707.

Messung (`qa-fis`, 550 Spiele je Format, jeweils Wahrnehmung an + genau eine Änderung; Fehler = Standardfehler):

| Format | Spielmacher-Abstand Passquote (A): Basis / Wahrn. / miss 0,6 / decide / rush 0,5 | Gegner-Passquote gegen Pressing (D, kurz): gleiche Reihenfolge | Rechenzeit miss / decide / rush |
|---|---|---|---|
| 5er | 7,4 / 6,0 / 9,1 / 7,6 / 7,8 (±3) | 63,1 / 60,2 / 59,5 / 58,2 / 59,8 % (±1) | +1 / +3 / +1 % |
| 7er | 10,8 / 12,7 / 13,4 / 10,3 / 13,7 (±3) | 64,4 / 60,4 / 62,4 / 60,7 / 62,1 % | −1 / +2 / +1 % |
| 9er | 11,0 / 12,2 / 6,8 / **21,1** / 18,7 (±3,5) | 62,0 / 61,2 / 59,7 / 59,7 / 60,5 % | +7 / +15 / +9 % |
| Großfeld | 7,0 / 6,9 / 10,6 / 10,7 / 9,4 (±3) | 60,7 / 59,1 / 60,6 / 58,6 / 59,5 % | +13 / +16 / +12 % |

(Rechenzeit gegen die Basis aus Schritt 2; die Messmaschine ist geteilt, ±5 % sind Rauschen.)

## G2. Ergebnis Teil 2
- Keiner der drei Teilschritte vergrößert den Abstand guter/schwacher Spielmacher **in allen Formaten**. Einzelwerte springen
  (9er `decide` +10 Punkte, etwa 2 Standardfehler), drehen aber in anderen Formaten (7er gleich, 9er `miss` sogar kleiner) –
  das ist Rauschen, keine Wirkung.
- Die Gegner-Passquote gegen Pressing liegt mit jedem Teilschritt etwa dort, wo sie mit Wahrnehmung allein lag (−1…5 Punkte gegen
  die Basis); keiner legt sichtbar etwas drauf.
- Ballbesitz bleibt kurz (1,1–1,4 Pässe je Besitz, B), mit jedem Schalter.
- Nach der Regel bleiben `decide`, `rush` und `miss = 0,25` wie sie sind (aus bzw. alter Wert). Rechenzeit `decide` Großfeld +16 %
  (unter Budget E2), aber ohne Ertrag nicht gerechtfertigt.

Abgeleitet (Hypothese, nicht gemessen): Die Passwahl ist nicht der Engpass. Ballbesitz endet nach gut einem Pass unabhängig davon,
was der Ballführende sieht – also eher in Ausführung, Annahme, Laufwegen ohne Ball oder Zweikampf nach dem Pass. Das muss vor
weiteren Entscheidungsschichten gemessen werden (wie endet ein Ballbesitz?), sonst baut FIS 2.0 auf der falschen Stelle.
