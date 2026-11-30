# Balancing & Simulation QA – 10. REGRESSION TEST PLAN

Stand 2026-11-29. Dauerhafte, automatische Prüfung der Simulation nach Änderungen an Engine oder Balancing. **Gebaut 2026-11-29**
(Freigabe Abschnitt B, Nutzer 2026-11-29) als `scripts/qa-regress.mjs`, Basis `tests/fixtures/qa-baseline.json` (neu geschrieben 2026-11-30 nach V2 `LONG_FREE`, davor 2026-11-29 nach V4 `PITCH_HALVES`, jeweils mit Freigabe des Nutzers; erste Basis: Stand vor V1).
Jede Änderung aus dem Vorschlag (`docs/BALANCING-QA-05-PROPOSAL.md`) wird daran gemessen.

**Gebaut – Abweichungen vom Plan unten:** Schnellstufe 3 Formate × 320 Spiele (gemessen 4–4,5 min), Vollstufe zusätzlich Taktik
(je 1 200 Spiele), Spielertypen (1 920) und vier Extremfälle (je 160 Kader-Seiten) – gemessen 44 min, seit V4 (längere Halbzeiten Großfeld/9er) 81 min. Je Spiel zwei verschiedene
Kader, Mannschaft 0 mit zufälligem Stärkeunterschied ±0,1 (wie `qa-tactics.mjs`), damit r Stärke–Tordifferenz messbar ist.
Taktik-Warnung nur, wenn die beste Spielweise jede andere schlägt **und** mindestens 3 Standardfehler vorn liegt. Unterzahl-Warnung,
wenn |Wirkung| unter 2 Standardfehlern. Wiederholbarkeit geprüft: zweiter Lauf gegen die Basis, alle z = 0,0.
Aufruf: `node scripts/qa-regress.mjs` (schnell), `--full`, `--strict`, `--json=…`; `--write-baseline` nur mit Freigabe.
Bekannte Warnungen der Basis: Taktik 5er/7er (I16), Unterzahl Großfeld (I17).

## 1. Was es schon gibt (nicht ersetzen)

| Prüfung | Was sie sichert | Wann |
|---|---|---|
| `tests/golden.js` + `tests/fixtures/golden.json` | Bit-genaues Verhalten einzelner Spiele | jeder Testlauf; neu nur bei gewollter Änderung |
| vitest (alle Tests) | Regeln, Funktionen, Einzelwirkungen | jede Änderung |
| `scripts/e2e/run.mjs` (87 Browser-Prüfungen) | Bedienung | vor Lieferung |
| `scripts/check-fast.mjs` | Tests zu geänderten Dateien | laufende Arbeit |

Was fehlt: eine Prüfung der **Statistik vieler Spiele**. Golden meldet jede Änderung als Bruch – auch gewollte; die neue Prüfung soll
umgekehrt nur **auffällige** Abweichungen melden und nichts blockieren.

## 2. Vorschlag: `scripts/qa-regress.mjs`

Ein Skript, das die Messskripte aus Abschnitt A mit **festen Seeds** und kleinen Spielzahlen aufruft, Kennzahlen gegen eine gespeicherte
Basis (`tests/fixtures/qa-baseline.json`, nur mit Freigabe neu geschrieben) vergleicht und einen Bericht schreibt: grün / Hinweis /
Warnung je Kennzahl, mit Wert, Basis und Abstand in Standardfehlern. Rückgabewert immer 0 (meldet, blockiert nicht); `--strict` für
eine bewusste Prüfung vor einer Lieferung.

### Stufen (gemessene Laufzeiten, 4 Kerne)

| Stufe | Inhalt | Spiele | Dauer (hergeleitet aus Abschnitt A) |
|---|---|---|---|
| schnell | Liga 1 (5er) 2 Saisons, 7er und Großfeld je 160 Spiele aus festen Kadern | ≈ 800 | ≈ 10 min |
| voll | wie Abschnitt A verkleinert: qa-league 3 Formate × 2 Seeds, qa-tactics je 1 200, qa-extreme 6 Fälle × 80, qa-attr-exp reg 1 000 | ≈ 8 000 | ≈ 1,5 h |

Grundlage der Dauer: Großfeld ≈ 2,3 s je Spiel und Prozess, 5er ≈ 0,5 s (Läufe aus Phase 4 und 6). Läuft im Hintergrund mit langer
Zeitgrenze (der erste E2E-Lauf ist an der 1-h-Grenze abgebrochen).

### Kennzahlen und Warnschwellen

Schwellen in Standardfehlern (SE) der Basis, nicht in festen Prozenten – so passen sie sich der Spielzahl an. **Hinweis** ab 2 SE,
**Warnung** ab 3 SE. Zusätzlich feste Plausibilitätsgrenzen (Orientierung an echten Ligen, Spielwerte):

| Bereich | Kennzahl | Quelle (Skript) | feste Grenze (Warnung) |
|---|---|---|---|
| Tore | Tore je Spiel, 0:0-Anteil, Anteil ≥ 5 Tore, Torverteilung (χ² gegen Basis) | qa-league | 11er unter 1,2 oder über 3,5 Tore |
| Ergebnisse | Sieg / Remis / Niederlage, Heim / Gast | qa-league | Remis über 40 % |
| Stärke | r Stärke–Tordifferenz, Favorit ≥ 10 Punkte S / U / N | qa-league | r unter 0,2 oder über 0,6 |
| Spielfluss | Pässe, Passquote, Schüsse, Fouls, Karten | qa-league | Passquote ±10 Prozentpunkte zur Basis |
| Taktik | beste Spielweise je Format und ob sie alle anderen schlägt | qa-tactics | eine Spielweise schlägt alle (I16) |
| Spielertypen | Tordifferenz der 12 Typen bei gleicher Stärke | qa-attr-exp types | ein Typ über ±0,4 |
| Werte | Wirkung je +0,1 (Regression) | qa-attr-exp reg | ein Wert negativ mit |t| ≥ 3 |
| Extremfälle | Unterzahl, drei Niveaus stärker, Fitness 60 % | qa-extreme | Unterzahl ohne Wirkung (|Δ| < 2 SE) |
| Laufzeit | ms je Spielschritt, Gesamtdauer | alle (`end`-Zeilen) | +25 % zur Basis |
| Speicher | Größe des Spielstands je Saison | qa-career / longrun | +25 % zur Basis |

### Umgang mit Meldungen

- Eine Warnung nach einer **gewollten** Änderung wird im Balancing-Changelog begründet und die Basis mit Freigabe neu geschrieben.
- Eine Warnung ohne gewollte Änderung ist ein Fehlerverdacht: Ursache suchen, nicht Schwelle ändern.
- Schwellen, Seeds und Spielzahlen ändern sich nur mit Freigabe des Nutzers (wie bei den bestehenden Tests).

## 3. Später: Advanced Football System

Die Prüfung liest die vorhandenen Analysewerte (`sim/analytics.js`: Drittel, Pressingpässe, Packing, zweite Bälle) schon mit; ein
Kennzahlenblock „Zusammenhang mit Erfolg“ (r gegen Punkte) kann ohne Engine-Umbau ergänzt werden, sobald AFS-Kennzahlen
dazukommen. Neue Kennzahlen werden dafür nicht vorab gebaut.
