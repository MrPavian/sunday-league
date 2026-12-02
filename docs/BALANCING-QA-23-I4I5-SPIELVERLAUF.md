# Balancing & Simulation QA – 23. I4/I5 SPIELVERLAUF (Diagnose)

Stand 2026-12-02. Punkte „Später“ aus `docs/BALANCING-QA-05-PROPOSAL.md`: I4 (Führungen zu sicher, S2) und I5 (Tore zu früh, S3),
nach V1–V10 neu gemessen. **Ergebnis: keine Spieländerung**, Schalter `FATIGUE_DEF` aus; Ursache eingegrenzt.

## 1. Nachmessung

`scripts/qa-league.mjs` (4 Karrieren Liga 1 × 8 Saisons, je 2 Karrieren Start Liga 3, 4, 5, 8 × 5 Saisons; 4 320 Spiele),
`scripts/qa-report.mjs --by=fmt`:

| Format | Tore 2. Halbzeit | Halbzeitführung S / U / N |
|---|---|---|
| alle | 45,5 % | 80 / 15 / 5 % |
| 5er | 45,3 % | 80 / 16 / 4 % |
| 7er | 45,4 % | 79 / 15 / 6 % |
| 9er | 44,0 % | 81 / 14 / 5 % |
| Großfeld | 45,0 % | 85 / 11 / 5 % |
| echte Ligen (Bericht 02) | 53–56 % | 69–74 / 17–21 / 8–10 % |

Torminuten je 15 Minuten (alle): 20,7 / 18,0 / 15,8 / 14,9 / 15,3 / 15,3 % – die meisten Tore am Anfang. Unverändert gegenüber
Bericht 02.

## 2. Versuche

Messskript nur im Arbeitsverzeichnis: KI gegen KI, zwei Grundkader angehoben, je 300 Spiele (SE des Anteils ±1,8 Punkte).

| Variante | Großfeld N5: Tore · 2. HZ · je 15 min | Parkplatz N1: Tore · 2. HZ · je 15 min |
|---|---|---|
| wie heute | 2,56 · 46,2 % · 19/17/17/17/15/14 | 2,30 · 46,2 % · 21/17/16/14/17/15 |
| ohne Müdigkeitsfehler (`STAMINA.skill` 0) | 3,26 · 47,2 % | 3,16 · 46,8 % |
| ohne Kraftverbrauch | 3,41 · 51,8 % · 15/17/15/17/17/18 | 3,15 · 48,3 % |
| `FATIGUE_DEF` k 0,2 | 2,56 · 47,5 % | 2,48 · 48,6 % |
| `FATIGUE_DEF` k 0,4 | 2,60 · 47,8 % | 2,42 · 45,5 % |
| `FATIGUE_DEF` k 1,0 | 2,52 · 45,0 % | 2,35 · 47,9 % |

`FATIGUE_DEF` (`sim/actions.js`, neu, aus): Müdigkeit senkt Stochern, Block und Ballklau des Verteidigers um k × (1 − Kraft) – bisher
traf Müdigkeit nur den Angriff. Ohne Wirkung über das Rauschen.

Tore in der 2. Halbzeit nach Spielstand (je Minute Simulationszeit, Großfeld / Parkplatz): zurück 0,121 / 0,282, Gleichstand 0,108 /
0,333, vorn 0,127 / 0,299 – die zurückliegende Mannschaft trifft nicht öfter. Aufrücken der zurückliegenden Mannschaft wurde schon
2026-11-21 gemessen und verworfen (`sim/plan.js` LATE: Ausgleiche wurden seltener).

## 3. Befund

- Treiber ist der Kraftverbrauch beim Laufen: Frische Spieler erzeugen mehr Tore, müde weniger – auf beiden Seiten gleich. Ohne
  Kraftverbrauch verschwindet der frühe Gipfel, und 52 % der Tore fallen nach der Pause (Großfeld), aber mit einem Drittel mehr Toren.
- Zweikämpfe sind nicht der Hebel. Was im echten Spiel spät Tore bringt (Abstimmung der Abwehr, Abstände, Rückwärtslaufen), steckt im
  Stellungsspiel (`sim/ai.js` LINES, ANTICIPATE) – dort ohne Messgrundlage zu drehen wäre geraten.

## 4. Offen

I4/I5 bleiben offen. Möglicher nächster Schritt mit Nutzerentscheid: Müdigkeit auf das Stellungsspiel der Abwehr (Reaktion beim
Vorausahnen, Linie halten) – eigener Schalter, mehrere Messrunden.
