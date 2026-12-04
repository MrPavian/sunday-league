# FIS 2.0 – Raum- und Druckmodell

Stand 2026-12-04. Nutzerauftrag „Ok weiter“ (Schritt 7 nach der Ballbesitz-Diagnose: größte Lücke „Pass abgefangen“ 16–21 %).

## A. Problem
Abgefangene Pässe beenden 16–21 % aller Ballbesitze (davon flache Pässe 11–15 Punkte). Freilaufen (`ai/support.js supportSpot`)
und Passwahl (`options.js`) kennen keinen „Raum“: wer zuerst an einem Punkt ist, fließt nicht ein.

## B. Lösung (Modell, alles hinter `SPACE.on`, Standard **aus**, Spielwerte)
Neu `src/sim/space.js`:
- Ankunftszeit = Reaktion (0,45 s bei Antizipation 0 … 0,15 s bei 1) + Weg / Höchsttempo; Bewegung in Richtung des Punkts macht
  während der Reaktion schon Weg gut.
- Kontrolle eines Punkts = logistische Funktion von (schnellste Gegner-Ankunft − eigene) / k, k = 0,4 s.
  Idee nach den Ankunftszeit-Modellen der Raumkontrolle (Spearman „pitch control“), Formel vereinfacht, Werte Modellannahmen.
- Nur auf Kandidatenpunkten, kein Raster.
- `support` – Gewicht beim Freilaufen: Punkte, die das eigene Team zuerst erreicht, werden bevorzugt.
- `options` – Gewicht bei der Passwahl: Kontrolle am Annahmepunkt (Empfänger 0,35 s vorausgerechnet, eigene Zeit = max(Laufzeit
  des Empfängers, Ballflugzeit)), nur flache Pässe, nicht zum Torwart, nur wahrgenommene Gegner.

## C. Änderungen
Neu `src/sim/space.js`, `tests/space.test.js` (3 Tests: Schalter aus, Ankunftszeit, Kontrolle). Je eine Zeile in
`src/sim/ai/support.js` und `src/sim/options.js`.

## D. Tests
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). vitest 1713/1713.

## E. Messung (je Teilschalter allein; `qa-poss` 60 Spiele, `qa-fis` 550 Spiele je Format; Basis = heutiger Stand mit Ablegen)

Pass abgefangen (Anteil aller Ballbesitze, ± 0,4…0,7) und flache Pässe angekommen (%):

| Format | Abgefangen: Basis / support 2 / options 1 | Flach angekommen: Basis / support / options |
|---|---|---|
| 5er | 21,2 / 21,2 / 19,9 | 80,2 / 82,7 / 80,7 |
| 7er | 18,0 / 17,9 / 18,7 | 76,6 / 78,4 / 76,0 |
| 9er | 16,7 / 17,0 / 16,0 | 77,8 / 79,1 / 78,5 |
| Großfeld | 16,2 / 15,7 / 15,6 | 79,8 / 80,8 / 81,9 |

`qa-fis` B (ausgewogen) und Rechenzeit:

| Format | Pässe je Besitz (± 0,04) | Tore je Spiel (± 0,2…0,3) | Rechenzeit support / options |
|---|---|---|---|
| 5er | 1,30 / 1,37 / 1,23 | 1,57 / 1,60 / 2,37 | +12 / +7 % |
| 7er | 1,29 / 1,45 / 1,39 | 1,40 / 1,30 / 1,17 | +11 / +10 % |
| 9er | 1,33 / 1,34 / 1,32 | 1,23 / 1,33 / 1,33 | −1 / −8 % |
| Großfeld | 1,47 / 1,46 / 1,52 | 1,47 / 1,17 / 1,40 | +4 / −2 % |

Weitere Auffälligkeit: support 2 senkt im 5er die Tore bei Test E (Wirkung) von 2,67 auf 1,67 (über 2 Standardfehler).
Determinismus (H) ja. Spielmacher-Abstand (A) und Pressing (D) im Rauschen.

## F. Ergebnis
- **Ziel verfehlt:** Abgefangene Pässe gehen mit keinem Teilschalter in allen Formaten zurück (Änderungen im Rauschen,
  Richtung wechselt).
- **support** verbessert die Quote flacher Pässe überall leicht (+1…2,5 Punkte) und verlängert im 5er/7er die Besitze,
  kostet aber bis +12 % Rechenzeit und senkt im 5er-Test E die Tore. Kein klarer Gewinn.
- **options** zeigt keine gleichgerichtete Wirkung (5er Tore +0,8, 7er −0,2).
- Beide bleiben aus (Nutzerregel: Schichten ohne klare Wirkung bleiben aus, Code bleibt drin, E5).
- Vermutete Ursache: Abfangen entscheidet sich auf der Passlinie (Gegner im Passweg während des Ballflugs), nicht am
  Annahmepunkt; die Passwahl prüft den Passweg schon. Das Raummodell ist als Baustein für Schritt 8 (Läufe in die Tiefe,
  Pressing-Auslöser) nutzbar.

## G. Risiken
Keine, Schalter aus und bitgleich. Basis-Dateien unverändert.
