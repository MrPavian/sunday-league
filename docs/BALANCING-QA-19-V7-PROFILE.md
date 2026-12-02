# Balancing & Simulation QA – 19. V7 PROFILE RELATIV ZUM NIVEAU

Stand 2026-12-02. Vorschlag V7 aus `docs/BALANCING-QA-05-PROPOSAL.md`, Problem I13 (S3). Nutzer 2026-12-02: „Weiter“; Basis der
Regressionsprüfung neu: „Annehmen, Basis neu“.

## 1. Problem

`sim/profiles.js` profilesOf leitet die Profile mit festen Schwellen aus den Werten ab (z. B. Spielmacher ab (Passen + Technik) / 2 >
0,64). Das Niveau (`sim/niveau.js`) hebt alle Technikwerte an – ab Niveau 3 überschreiten immer mehr Spieler die Schwellen, ab Niveau 5
ist fast jeder Spielmacher, und Teamplayer, Einzelkämpfer und Ballmagnet verschwinden (sie hängen am Unterschied Technik − Passen,
kommen aber gegen die großen Spielmacher- und Kämpferwerte nicht mehr unter die zwei Profile eines Spielers).

## 2. Umsetzung

`sim/profiles.js`: Schalter `PROFILE_NIVEAU` (an). Für einen Spieler mit Niveau > 1 rechnen die Schwellen gegen seine Werte ohne den
Aufschlag seines Niveaus (Technik, Passen, Schuss, Zweikampf, Kopfball je Aufschlag / (100 × Technikanteil der Position), wie beim
Anheben). Tempo und Ausdauer hebt das Niveau nicht; Torhüter haben keine Feldprofile. Das Profil beschreibt den Spieler so im Vergleich
zu seiner Liga. Spieler ohne Niveau (alte Spielstände, Testspiele) unverändert. `scripts/qa-extreme.mjs --profniv=0|1`.

## 3. Profilverteilung

300 Kader × 11 Spieler je Niveau (`generateTeam`, `lifted`), Stärkemodell 4:

| Niveau | Spielmacher | Ruhepol | Kämpfer | Teamplayer | Einzelkämpfer | Ballmagnet | Sprinter | Nervös |
|---|---|---|---|---|---|---|---|---|
| 1 | 11 % | 12 % | 11 % | 16 % | 17 % | 14 % | 9 % | 13 % |
| 3 aus → an | 42 → 11 % | 33 → 14 % | 15 → 11 % | 14 → 16 % | 13 → 17 % | 9 → 14 % | 9 → 9 % | 4 → 12 % |
| 5 aus → an | 83 → 11 % | 46 → 15 % | 31 → 11 % | 5 → 16 % | 3 → 17 % | 2 → 14 % | 9 → 9 % | 2 → 12 % |
| 8 aus → an | 89 → 11 % | 47 → 15 % | 43 → 11 % | 0 → 16 % | 0 → 17 % | 0 → 14 % | 7 → 9 % | 0 → 12 % |

## 4. Wirkung im Spiel

Großfeld, je Fall 400 Spiele (`qa-extreme.mjs`), Tordifferenz der Testmannschaft (SE ±0,09) und Tore je Spiel bei gleichen Kadern:

| | Niveau 5 aus | Niveau 5 an | Niveau 8 aus | Niveau 8 an |
|---|---|---|---|---|
| Tore je Spiel (gleich) | 2,50 | 2,63 | 3,13 | 3,13 |
| Technik +0,3 | +0,15 | +0,22 | +0,22 | +0,30 |
| Passen +0,3 | +0,16 | +0,17 | +0,07 | +0,24 |

Regressionsprüfung schnell gegen die Basis: 2 Warnungen, beide Großfeld Niveau 5 – Pässe je Spiel 168,2 → 160,5 (z −9,9),
Passquote 61,5 → 60,2 % (z −4,1); Tore 2,79 → 2,59 (z −1,6), Schüsse gleich. Erklärung: weniger Spielmacher – sie werden bevorzugt
angespielt (`sim/actions.js` +0,65 im Zielwert) und passen genauer (Streuung × 0,85). Gewollte Folge; Basis mit Freigabe neu
geschrieben (`tests/fixtures/qa-baseline.json`).

## 5. Prüfung

- vitest 1 690 / 1 690 grün (neu `tests/profileNiveau.test.js`, 3 Tests), Golden unverändert (Golden-Spiele ohne Niveau).
- Basis der Regressionsprüfung neu geschrieben (Freigabe 2026-12-02); keine anderen Teständerungen.
