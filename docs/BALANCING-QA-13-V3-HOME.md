# Balancing & Simulation QA – 13. V3 HEIMVORTEIL

Stand 2026-11-29. Vorschlag V3 aus `docs/BALANCING-QA-05-PROPOSAL.md`, Problem I3 (S2). Nutzerentscheide 2026-11-29: „Ja, etwa
+0,3 Tore wie Poisson“; Wirkweg „Platzgewöhnung“; nach dem ersten Versuch „Bonus auf alle Werte“.

## 1. Ausgangslage

Die Engine hatte keinen Heimvorteil: `m.homeTeam` steuerte nur Sprecher, Kurve und Ton. Die Poisson-Ligen (Hintergrundspiele)
rechnen schon mit +0,3 Toren (`QUICK.home`). Echte Ligen (football-data, siehe Bericht 01): Heim 1,59 / Gast 1,29 Tore, H / U / A
43,5 / 25,7 / 30,8 %.

Gemessen ohne Bonus (Ligaläufe `scripts/qa-league.mjs`, Ligen 1 / 2 / 4 / 5, Seeds 11 / 23 / 37, je 3 Saisons, nur Spiele ohne
eigenen Verein, Code-Stand nach V4):

| Format | Spiele | Heim − Gast (Tore) | H / U / A % |
|---|---|---|---|
| 5er | 360 | +0,08 ± 0,10 | 37 / 24 / 38 |
| 7er | 450 | −0,05 ± 0,09 | 41 / 18 / 40 |
| 9er | 450 | +0,04 ± 0,10 | 41 / 24 / 36 |
| Großfeld | 360 | +0,12 ± 0,10 | 40 / 30 / 30 |
| alle | 1 620 | **+0,04 ± 0,05** | 40 / 24 / 36 |

## 2. Erster Versuch: nur Ballkontrolle und Passen (verworfen)

Bonus auf Technik und Passen in `sim/skill.js` `vs()`. Bei +0,05 und +0,1 lag der Heimvorteil auf allen Plätzen im Rauschen
(±0,1 Tore, kein Trend; Großfeld bei +0,1: −0,04 ± 0,11). Grund: Technik und Passen wirken in der Engine kaum (Bericht 04
Abschnitt 6.1: je +0,1 nur +0,02–0,04 bzw. ≈ 0 Tore; Befunde I10, I18). Für +0,3 Tore bräuchte es einen Bonus um 0,6. Dem Nutzer
vorgelegt, Entscheid: Bonus auf alle Werte.

## 3. Umsetzung

- `sim/skill.js`: Schalter `HOME_EDGE = { on: true, bonus: 0.035 }`, `homeEdgeAttrs(attrs)` hebt jeden Wert außer der
  Spielintelligenz (`MIND_SET`) um `bonus`. Deckel wie alle Boni über `bonusAttr` (Fehler B1: Werte über 1 bleiben).
- `sim/match.js`: `createMatch` setzt `venueHome: null` (neutral); `setVenueHome(m, team)` setzt den Gastgeber und hebt Startelf und
  Bank, nur einmal je Spiel.
- Gastgeber gesetzt in: Liga (`career/career.js`), Relegation (`career/relegation.js`), Pokale (`career/pokal.js`) und Europapokal
  (`career/europa.js`). Nicht im Endspiel am neutralen Ort (`tie.neutral`), im Turnier an einem Ort (`career/tournament.js`), bei
  Länderspielturnieren (`career/nationalteams.js`, Turnierstadion), Testspielen und Altherren-Spielen.
- Nebenbefund behoben: In Relegation und Pokalen außer dem Bundespokal wurde `m.homeTeam` nicht gesetzt; spielte der eigene Verein
  auswärts, galt er für Sprecher und Kurve als Gastgeber.
- `bonus` ist ein **Spielwert**, hergeleitet aus der Einstellmessung (Abschnitt 4).

## 4. Einstellung (`--home=Wert` in `scripts/qa-league.mjs`)

Gleiche Läufe wie Abschnitt 1 (Karrieren laufen je Bonus auseinander, daher ungepaart):

| Bonus | 5er | 7er | 9er | Großfeld | alle | H / U / A % (alle) |
|---|---|---|---|---|---|---|
| 0 | +0,08 | −0,05 | +0,04 | +0,12 | +0,04 ± 0,05 | 40 / 24 / 36 |
| 0,03 | +0,17 | +0,34 | +0,25 | +0,38 | +0,27 ± 0,05 | 44 / 23 / 33 |
| 0,06 | +0,56 | +0,72 | +0,43 | +0,50 | +0,55 ± 0,05 | 50 / 23 / 27 |

Annähernd linear, rund +0,085 Tore je 0,01 Bonus. Für +0,3 Tore: **0,035** (Interpolation).

## 5. Bestätigung mit 0,035

Gleiche Läufe, Schalter an (Standard):

| Format | Spiele | Heim − Gast (Tore) | Heim / Gast Tore | H / U / A % |
|---|---|---|---|---|
| 5er | 585 | +0,34 ± 0,07 | 1,55 / 1,22 | 44 / 24 / 32 |
| 7er | 225 | +0,13 ± 0,13 | 1,58 / 1,44 | 40 / 20 / 39 |
| 9er | 450 | +0,42 ± 0,10 | 1,49 / 1,07 | 45 / 22 / 33 |
| Großfeld | 360 | +0,31 ± 0,10 | 1,20 / 0,89 | 44 / 26 / 30 |
| **alle** | 1 620 | **+0,33 ± 0,05** | 1,46 / 1,13 | **44 / 23 / 33** (echt 43,5 / 25,7 / 30,8) |

Nebenwirkungen gemessen (gleiche Läufe, gegen Bonus 0): r Stärke–Tordifferenz 0,446 → 0,446, Tore je Spiel 2,57 → 2,59,
Remis 23,8 → 23,4 %. Die Formate streuen innerhalb von gut 2 Standardfehlern um das Mittel; der 7er hat die wenigsten Spiele.

## 6. Prüfung

- vitest 1 675 / 1 675 grün (neu `tests/homeEdge.test.js`, 5 Tests), Golden unverändert (Golden-Spiele haben keinen Gastgeber).
- Regressionsprüfung schnell: 0 Warnungen (ein erster Lauf meldete 5er-Laufzeit +32 %, Wiederholung +13 % – Messrauschen); E2E 87 / 87.
- Die Regressionsprüfung selbst (`scripts/qa-regress.mjs`) baut Spiele ohne Karriere – dort neutral, ihre Basis bleibt gültig bis auf
  den Ligateil.

## 7. Offen

- Publikum und Schiedsrichter-Neigung bleiben ohne Spielwirkung (bewusst ein Wirkweg).
- Wird V6 (Technik wirksamer, I18/I10) umgesetzt, den Bonus neu messen.
