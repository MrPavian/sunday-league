# FIS 2.0 – Läufe und Abseitslinie (Schritt 8b)

Stand 2026-12-04. Nutzerauftrag „Einschalten und weiter mit 8b“. Abseits gibt es nur auf dem Großfeld; alle drei Teile wirken nur
dort (`pitch.offside`).

## A. Problem (Diagnose, Großfeld, 240 Spiele, Abseitsregel nach Schritt 8a an)
8,7 Abseitsstellungen je Spiel werden bestraft (7,5 gepfiffen, 1,3 übersehen). Bezug aus I23: Bundesliga etwa 2,4 je Mannschaft;
Zielband des Nutzers 4–5 gepfiffen je Spiel.

| Merkmal beim Abspiel | Anteil |
|---|---|
| Er war selbst das Passziel | 78 % |
| davon Steilpass | 24 % |
| stand schon ≥ 2 s hinter der Linie | 36 % (1–2 s: 18 %) |
| lief gerade zurück (Tempo zum Tor < 0) | 36 % |
| Rolle Stürmer | 99 % |

Ursachen:
- Die Abseitserkennung des Passgebers (`OFFSIDE_SENSE`) gibt es nur beim Steilpass, nicht bei der normalen Passwahl.
- Beim Freilaufen (`supportSpot`) liegt der Ankerpunkt vor der Linie, die Kandidatenpunkte gehen aber bis 5 m weiter nach vorn.
  Mit der Vorwärtswertung landet der Stürmer hinter der Linie und bleibt dort 1,0–1,4 s, bis er neu wählt.

## B. Lösung (Schalter `RUNS` in neu `src/sim/runs.js`, Standard **aus**)
- `hold`: Freilaufen wählt keinen Punkt hinter der Abseitslinie (Linie − `OFFSIDE_MARGIN`). Ausnahme ist der getimte Lauf in den
  Strafraum. Wer im Abseits steht, wählt sofort neu.
- `back`: Wer im Ballbesitz im Abseits steht und dessen Ziel dahinter liegt, sprintet zurück.
- `sense`: Bei der Passwahl erkennt der KI-Passgeber eine klare Abseitsstellung mit Chance `see` = 0,85 und spielt dort nicht hin.
  Das ist derselbe Spielwert wie `OFFSIDE_SENSE`. Er gilt nicht für Pässe auf Ansage und nicht für den Menschen.
- Abseitslinie wie `offside.js`: vorletzter Gegner (Torwart mitgezählt), mindestens Ball und Mittellinie (`offsideLineX`,
  `offsideNow`).

## C. Änderungen
- Neu `src/sim/runs.js`.
- Je eine Stelle in `src/sim/ai/support.js` (zwei Zeilen), `src/sim/ai/decide.js` und `src/sim/options.js`.
- Neu `tests/runs.test.js` mit 5 Tests: Schalter aus, Abseitslinie, hold, back, sense.

## D. Tests
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). vitest 1724/1725: `system_switch.test.js` „Spieler laufen ihre
neuen Positionen an“ lief im Gesamtlauf in die Zeitgrenze von 120 s (kein Prüffehler); allein bestanden in 105 s. Der Test liegt
knapp an der Grenze und wird unter Last zu langsam – unabhängig von diesem Schritt (Schalter aus, bitgleich). Zeitgrenze nicht
geändert (Nutzerregel).

## E. Messung (Großfeld, 240 Spiele je Lauf, Niveau 5, ausgewogen; je Teilschalter allein)

| Lauf | Abseits gepfiffen je Spiel | übersehen | Tore je Spiel (± 0,11) | Schüsse | Pässe | Steilpässe | Rechenzeit |
|---|---|---|---|---|---|---|---|
| Basis | 7,46 | 1,27 | 2,49 | 22,2 | 157,8 | 14,2 | 179 s |
| hold | **2,92** | 0,58 | **2,83** | 24,5 | 161,5 | 11,3 | 194 s |
| back | 7,08 | 1,28 | 2,55 | 22,1 | 157,5 | 13,7 | 182 s |
| sense | **3,86** | 0,70 | 2,54 | 22,4 | 158,0 | 14,1 | 159 s |
| hold + sense | 1,80 | 0,39 | 2,65 | 24,4 | – | – | 170 s |

Mit `hold` stehen nur noch 26 % statt 36 % der Abseitsstehenden ≥ 2 s hinter der Linie. Mit `sense` steigt der Anteil der
Steilpässe unter den Abseitspfiffen von 24 % auf 45 %; die normalen Pässe auf Abseitsstehende fallen weg. Rechenzeit: Schwankung
durch Last (Basis 179 s), keine Teilschicht über +20 %.

## F. Ergebnis
- **hold** behebt die Ursache (Stürmer parken nicht mehr hinter der Linie): Abseits 7,5 → 2,9 je Spiel, dazu mehr Schüsse (+2,2) und
  Tore (+0,34, etwa 3 Standardfehler), weniger Steilpässe. Liegt unter dem Zielband 4–5.
- **sense** senkt Abseits auf 3,9 je Spiel, ohne Tore oder Schüsse zu verändern. Liegt knapp unter dem Zielband.
- **back** wirkt kaum (−0,4). Verworfen (bleibt aus, Code bleibt).
- Beide zusammen (1,8) liegen deutlich unter dem Zielband.
- Ohne Nutzerentscheid bleibt alles aus.

## G. Risiken
Mit Schalter aus keine. `hold` ändert das Angriffsspiel auf dem Großfeld spürbar (mehr Schüsse und Tore). Golden enthält kein
Großfeld; `qa-regress` Großfeld wäre vor dem Einschalten zu prüfen.

## Nachtrag 2026-12-04: alle drei eingeschaltet (Nutzerentscheid „3 und die Abseitssituationen dann auf die Roadmap“)
`RUNS = { on: true, hold: true, back: true, sense: true }`. Test „Standard“ in `runs.test.js` auf den neuen Standard umgestellt.
Prüfsumme ändert sich nur auf dem Großfeld; Golden (ohne Großfeld) gleich.

`qa-regress` Großfeld gegen die Basis: Tore 2,80 (Basis 2,81, ok); Warnungen Schüsse 21,6 → 23,0, Pässe 160,6 → 164,9,
Passquote 63,0 → 65,8 % (weniger Pässe ins Abseits); Hinweis Heimsiege 35,9 → 44,4 % (z 2,2; Auswärtssiege 40,0 → 33,8, z −1,6;
bei 320 Spielen ein Ausreißer im Rahmen mehrerer Prüfgrößen, Heimvorteil-Tore 0,17 ± 0,11). Basis-Dateien unverändert
(Neuschreiben braucht Nutzerfreigabe).

Abseitszahl (etwa 1,8 je Spiel) liegt unter dem Zielband 4–5 – steht als offener Punkt auf der ROADMAP.

Mitgefunden: `tests/analytics.test.js` (Spieldaten gegen Spielprotokoll) schlug im Großfeld-Spiel Seed 7403 um einen Pass fehl.
Ursache (vorher schon da, durch den anderen Spielverlauf sichtbar): Der Passgeber lag nach dem Pass verletzt und wurde ausgewechselt,
bevor der Pass entschieden war; `analytics.js` fand ihn nicht mehr und zählte den Pass nicht, `matchlog.js` schon. Behoben in
`analytics.js` (zählt für die Mannschaft und den ausgewechselten Spieler). Nur Mitschrift, das Spiel bleibt gleich.
