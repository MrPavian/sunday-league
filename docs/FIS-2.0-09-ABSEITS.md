# FIS 2.0 – Abseits nach IFAB-Regel 11 (Schritt 8a)

Stand 2026-12-04. Nutzerauftrag „Ja“ zu Schritt 8; erster Teil: die drei Lücken der Abseitsregel aus
`docs/FIS-2.0-01-ARCHITEKTUR.md` (Zeile 9.3). Abseits gibt es nur auf dem Großfeld.

## A. Problem
`offside.js` prüft die Stellung nur beim Pass, und jede Berührung eines Gegners hebt sie auf. Nach IFAB-Regel 11 gilt dagegen:
- Jedes Spielen des Balls durch einen Mitspieler ist ein Prüfzeitpunkt, also auch Schuss und Kopfball. Ein Abpraller von Torwart,
  Pfosten oder Latte zu einem, der beim Schuss abseits stand, ist strafbar („Vorteil aus der Abseitsstellung“).
- Nur bewusstes Spielen eines Gegners hebt die Stellung auf. Abfälschen und Parade tun das nicht.
- Strafbar ist auch Eingreifen ohne Ballberührung: den Gegner um den Ball angreifen oder dem Torwart die Sicht versperren.

Dazu kam eine vierte Lücke aus dem Ablauf: Die neue Stellung wurde beim Pass sofort gesetzt. Wer direkt aus der Abseitsstellung
weiterspielte (Direktpass, Direktschuss), wurde nie geprüft.

## B. Lösung (alles hinter `OFFSIDE_LAW.on`, Standard **aus**)
- `on`: Die neue Stellung wird vorgemerkt (`m.offsideNext`) und erst nach der Prüfung der alten übernommen. Damit werden
  Direktpässe aus der Abseitsstellung erkannt.
- `shots`: Schuss und Kopfball setzen eine Stellung (Kopfball: alle drei Stellen in `actions.js`).
- `deflect`: Berührt ein Gegner den Ball per Abfälschen (`block`) oder Parade (`save`, auch gefangen), bleibt die Stellung.
- `interfere`:
  - (a) Ein Gegner spielt den Ball, während der Abseitsstehende höchstens `near` = 1,5 m vom Ball entfernt ist.
  - (b) Bei einem Tor aus einem Schuss stand einer im Abseits höchstens `vision` = 0,6 m neben der Linie Schütze–Torwart.
    Dann zählt das Tor nicht, es gibt einen indirekten Freistoß.
  - `near` und `vision` sind Spielwerte (Körperbreite plus Augenmaß).

Nicht abgebildet: bewusstes Handspiel des Gegners, Trickschuss des Menschen (`tricks.js`). Die Grenze von 6 s für eine Stellung
und der Schiri ohne Assistenten (`MISS` 15 %) bleiben wie vorher.

## C. Änderungen
- `src/sim/offside.js`: `OFFSIDE_LAW`, `judgeKick`, `checkLaw`, `offsideVision`. Die Ereignisse haben mit `on` die Felder
  `why` / `from` / `kept`.
- `src/sim/actions.js`: Ballabgabe und drei Kopfball-Stellen.
- `src/sim/match.js`: Tor-Ereignis.
- `src/sim/setpieces.js`: `m.offsideNext` wird zurückgesetzt.
- Neu `tests/offsidelaw.test.js` mit 7 Tests: Schalter aus, Direktpass, Abpraller nach Schuss, Kopfball, Abfälschen/Parade,
  Angreifen, Sichtlinie.

## D. Tests
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). Bestehende Abseits-Tests (`bezirksliga.test.js`) unverändert grün.
vitest 1720/1720.

## E. Messung (Großfeld, 240 Spiele je Lauf, Niveau 5, ausgewogen; Teilschalter einzeln zusätzlich zu `on`)

| Lauf | Abseits gepfiffen je Spiel | übersehen | davon neu erkannt | Tore je Spiel (± 0,11) |
|---|---|---|---|---|
| aus (heute) | 5,97 | 0,94 | – | 2,70 |
| on (Direktpass) | 6,64 | 1,05 | +0,67 | 2,63 |
| + shots | 6,67 | 1,08 | nach Kopfball 0,04 · nach Schuss 0,02 | 2,62 |
| + deflect | 6,92 | 1,15 | abgefälscht/pariert 0,20 | 2,50 |
| + interfere | 7,09 | 1,18 | Angreifen 0,41 · Sichtlinie 0,004 | 2,55 |

Rechenzeit gleich (150–180 s je Lauf, Schwankung durch Last). Tore: alle Änderungen unter 2 Standardfehlern, Richtung leicht nach unten.

## F. Ergebnis
- Alle vier Teile wirken wie beabsichtigt und sind regelgerecht.
- Zusammen kämen etwa 1,3 Abseitspfiffe je Spiel dazu, also rund 7,3 statt 6,0. Bezug aus I23: Bundesliga etwa 2,4 je
  Mannschaft, also rund 4,8 je Spiel.
- Mehr Regeltreue heißt hier mehr Pfiffe. Am meisten bringen Direktpass (+0,67) und Angreifen (+0,41).
- Abpraller nach Schuss und Kopfball sowie die Sichtlinie sind selten (zusammen unter 0,1 je Spiel).
- Ohne Nutzerentscheid bleibt der Schalter aus. Beim Einschalten wäre Golden neu zu schreiben, und die Abseitszahl sollte über die
  Läufe der Angreifer (Schritt 8b) wieder Richtung 4–5 gebracht werden, nicht über die Regel.

## G. Risiken
Mit Schalter aus keine. Mit Schalter an mehr Spielunterbrechungen auf dem Großfeld; „Angreifen“ hängt am Spielwert `near`.

## Nachtrag 2026-12-04: eingeschaltet (Nutzerentscheid „Einschalten und weiter mit 8b“)
`OFFSIDE_LAW = { on: true, shots: true, deflect: true, interfere: true }`. Test „Standard“ in `offsidelaw.test.js` auf den neuen
Standard umgestellt. Golden enthält kein Großfeld und bleibt gleich; Prüfsumme ändert sich nur auf dem Großfeld. `qa-regress`:
Großfeld ohne Hinweis (Tore 2,71 gegen Basis 2,81, z −0,8). Eine Warnung zur Laufzeit im 7er (+27 %), obwohl der 7er kein
Abseits hat und alle Werte genau gleich sind (z 0,0) – Last auf der Maschine, kein Effekt. Basis-Dateien unverändert.
vitest 1720/1720.
