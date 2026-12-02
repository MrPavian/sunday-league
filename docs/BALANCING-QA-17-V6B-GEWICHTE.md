# Balancing & Simulation QA – 17. V6b GEWICHTE DER STÄRKEZAHL

Stand 2026-12-02. Vorschlag V6 (b) aus `docs/BALANCING-QA-05-PROPOSAL.md`, Problem I10 (S3). Nutzerentscheide 2026-12-02: neue
Gewichte für Anzeige **und** Anheben der Kader, nur für neue Karrieren; nach der Skalenmessung „voll umsetzen (Modell 4)“.

## 1. Messung: was ein Wert je Position bringt

`scripts/qa-attr-exp.mjs reg` (je Spiel zufällige Verschiebung ±0,25 je Position und Wert für beide Mannschaften, Regression der
Tordifferenz), Engine nach V6a, je 2 000 Spiele. Wirkung je +0,1 in Toren je Spiel (SE ±0,018; * = |t| ≥ 2):

| Wert | Großfeld N1 | Großfeld N5 | 7er N1 | | Wert | Großfeld N1 | Großfeld N5 | 7er N1 |
|---|---|---|---|---|---|---|---|---|
| Torwart: Torwartspiel | 0,129* | 0,144* | 0,125* | | Mittelfeld: Tempo | 0,094* | 0,053* | 0,069* |
| Abwehr: Zweikampf | 0,081* | 0,057* | 0,061* | | Mittelfeld: Zweikampf | 0,042* | 0,069* | 0,128* |
| Abwehr: Tempo | 0,050* | 0,069* | 0,029 | | Mittelfeld: Technik | 0,044* | 0,046* | 0,037 |
| Abwehr: Passen | 0,050* | 0,069* | 0,036 | | Mittelfeld: Passen | 0,034 | 0,019 | 0,059* |
| Abwehr: Kopfball | −0,005 | 0,007 | 0,005 | | Mittelfeld: Schuss | 0,017 | 0,034 | 0,063* |
| Abwehr: Ausdauer | 0,006 | 0,032 | 0,008 | | Mittelfeld: Körper | 0,053* | −0,004 | 0,040* |
| Sturm: Schuss | 0,095* | 0,118* | 0,094* | | Sturm: Tempo | 0,091* | 0,045* | 0,017 |
| Sturm: Technik | 0,046* | 0,031 | 0,047* | | Sturm: Zweikampf | 0,051* | 0,040* | 0,032 |
| Sturm: Körper | 0,028 | 0,039* | 0,043* | | Sturm: Kopfball | −0,029 | 0,006 | −0,016 |

Torwart Technik, Passen, Tempo, Körper: alle im Rauschen.

## 2. Neue Gewichte (`sim/generator.js` RATING_WEIGHTS_V3)

Mittel der drei Läufe, nur Werte mit |t| ≥ 2 im Mittel, Anteile auf 0,05 gerundet (hergeleitet):

| Position | heute (V1) | neu (V3) |
|---|---|---|
| Torwart | Torwartspiel 0,6, Passen, Tempo, Technik, Ausdauer je 0,1 | Torwartspiel 0,8 |
| Abwehr | Zweikampf 0,3, Kopfball, Tempo, Passen, Ausdauer je 0,15, Technik 0,1 | Zweikampf 0,4, Tempo 0,3, Passen 0,3 |
| Mittelfeld | Passen 0,25, Technik 0,25, Ausdauer 0,2, Zweikampf, Schuss, Tempo je 0,1 | Zweikampf 0,25, Tempo 0,2, Technik 0,15, Passen, Schuss, Körper je 0,1, Ausdauer 0,05 |
| Sturm | Schuss 0,3, Technik 0,2, Tempo 0,2, Kopfball, Passen, Ausdauer je 0,1 | Schuss 0,35, Tempo, Technik, Zweikampf, Körper je 0,15, Ausdauer 0,05 |

- Torwart 0,8 statt 1: so viel wie sein bisheriger Technikanteil (Torwartspiel 0,6 + Passen + Technik). Damit hebt das Niveau ihn
  genau wie bisher an, und seine Stärke wächst 1 : 1 mit dem Aufschlag.
- Vorhersage in den Regressionsspielen (r Stärkeunterschied ↔ Tordifferenz): V1 0,216 / 0,234 / 0,225, V2 0,231 / 0,221 / 0,254,
  V3 0,266 / 0,270 / 0,271 (in denselben Spielen hergeleitet, also etwas zu günstig).

## 3. Skala

Mittel des Spielerpools (25 000, ohne Zuschläge):

| Position | V1 | V3 ohne Ausgleich | r (V1, V3) |
|---|---|---|---|
| Abwehr | 45,8 | 45,1 | 0,96 |
| Mittelfeld | 46,7 | 42,4 | 0,96 |
| Torwart | 54,2 | 50,5 | 0,95 |
| Sturm | 45,9 | 46,0 | 0,96 |

Ohne Ausgleich lagen alle Vereine 2,0–2,7 Punkte tiefer. Ligaziele (`sim/niveau.js` NIVEAU_TARGET), Pokal, Europapokal und
Entwicklung sind in der alten Skala geeicht. Darum **Ausgleich je Position** `RATING_OFFSET_V3` (Torwart +3,7, Abwehr +0,7,
Mittelfeld +4,3, Sturm 0; hergeleitet): Das Mittel jeder Position bleibt, nur die Reihenfolge darin ändert sich.

Vereinsstärke (Ø der Besten im Format, `career/pyramid.js` defStrength) je Liga, Modell 3 → 4: Freizeitliga 55,5 → 55,4,
Bezirksliga 87,9 → 87,7, Oberliga 130,6 → 130,2, 1. Liga 187,0 → 186,8 – höchstens 0,6 Punkte Unterschied.

## 4. Anheben

`sim/niveau.js`: Aufschlag je Niveau verteilt auf die Technikwerte nach ihrem Anteil an der Stärke (`techShare`). Anteil V1 → V3:
Torwart 0,8 → 0,8, Abwehr 0,7 → 0,7, **Mittelfeld 0,7 → 0,6**, Sturm 0,7 → 0,65. Im Spiel steigen darum Mittelfeld- und
Sturmspieler je Niveau stärker in ihren Technikwerten (Oberliga, Aufschlag 74,5: Mittelfeld +1,24 statt +1,06, Sturm +1,15 statt
+1,06) – bei allen Vereinen gleich, die Stärkezahl trifft ihr Ziel wie bisher (Abschnitt 3).

**Profis** (Bundespokal, Europapokal): Ihr Zuschlag lag fest auf allen Technikwerten mit Anteil 0,7 (`pokal.js profiDelta`,
`europa.js`). Mit V3 standen sie dadurch rund 4 Punkte unter ihrem Ziel (Zweitligist 178,9 → 174,8, Erstligist 193,7 → 189,1 im
Schnitt der besten 11), obwohl sie im Spiel gleich stark waren – das Schnellmodell gab Amateuren mehr Chancen (6,6 % statt 5,1 %).
Nutzerentscheid 2026-12-02: im Modell 4 Zuschlag nach dem Anteil der Position wie beim Niveau. Danach 178,3 / 192,8.

## 5. Wirkung je Stärkepunkt

1 200 Kreispokalspiele (Liga 2–5, Engine, Modell 4), Stärkeunterschied nach Modell 3 und 4 in denselben Spielen, Poisson-Fit wie
`scripts/pokal-calibrate.mjs`:

| | Tore je Punkt | Heim | Log-Likelihood | r (Unterschied, Tordifferenz) |
|---|---|---|---|---|
| Modell 3 | 0,0275 | 0,20 | −948,9 | 0,713 |
| Modell 4 | 0,0275 | 0,20 | −947,5 | 0,713 |

Gleiche Steigung: Schnellmodelle (QUICK, SLOPE) gelten weiter. Bei echten Kadern sagt die neue Zahl kaum besser voraus (wie
Konzept Spielerstärke 11.6: Zufall und Spielverlauf überwiegen); sie ordnet aber innerhalb einer Position nach dem, was wirkt.

## 6. Umsetzung

- `sim/generator.js`: `RATING_WEIGHTS_V3`, `RATING_OFFSET_V3`, `RATING_MODEL`, `weightsFor(model)`, `useRatingModel(model)`;
  `ratePlayer(p, max, model)`.
- `sim/niveau.js`: `lifted`, `liftedAt`, `liftedTo` mit Modell; Speicher je Modell.
- `career/career.js`: `STRENGTH_MODEL = 4` (nur neue Karrieren); `createCareer` und `migrateCareer` setzen das Modell der Karriere;
  `playerOf` rechnet mit ihm. Alte Spielstände (Modell 1–3) rechnen unverändert.
- `career/pyramid.js`: Vereinsstärke je Modell gespeichert.
- `career/pokal.js` `profiDelta`, `career/europa.js`: Profi-Zuschlag im Modell 4 nach dem Anteil der Position (Abschnitt 4).
- `sim/generator.js` `generatePlayer`: Grundstärke der Pool-Spieler immer mit den alten Gewichten (der Pool gilt für alle
  Spielstände; ab Modell 3 rechnen `playerOf` und `lifted` neu). Erster Lauf ohne das: `tests/pyramid.test.js` rot (alte
  Spielstände bekamen Stärken nach V3).
- Alle Abfragen „Modell ≥ 3“ gelten für Modell 4 mit.

## 7. Prüfung

- vitest 1 687 / 1 687 grün (mit I22, Bericht 18), Golden unverändert (Engine ohne Karriere rechnet weiter mit Modell 3).
- Gefunden: Bundespokal-Außenseiterchance der Engine 0,5–1 % statt 3–5 % – älter als V6b, Problem I22, Bericht 18.
- Keine Teständerungen.
