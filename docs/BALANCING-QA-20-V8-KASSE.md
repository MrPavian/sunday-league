# Balancing & Simulation QA – 20. V8 LEERE KASSE

Stand 2026-12-02. Vorschlag V8 aus `docs/BALANCING-QA-05-PROPOSAL.md`, Problem I19 (S3). Nutzerentscheide 2026-12-02: „Je nach
Schwierigkeitsgrad ein Mix aus 1, 2, 3“; „Es sollte auch im normalen Schwierigkeitsgrad irgendwann zu Punktabzug und Entlassung
kommen“; Zulassung: „Stilllegen blockiert“.

## 1. Problem

`career/facilities.js` weeklyFacilities buchte die Nebenkosten der Ausbauten jede Woche, auch ins Minus und ohne Folge (gemessen bis
−564 662 €, Bericht 09 Abschnitt 4) – sonst gilt im Spiel „Schulden gibt es nicht“ (`career/staff.js`, `career/president.js`).

## 2. Regel (`career/debt.js`, Schalter `CASH_RULE`, an)

| Schwierigkeitsgrad | Reicht die Kasse nicht für die Nebenkosten … |
|---|---|
| Entspannt (und Normal in Spielständen ohne Vorstand) | Der teuerste Ausbau wird stillgelegt (keine Wirkung, keine Kosten), bis die Kasse alle Nebenkosten für 4 Wochen trägt. |
| Normal | Der Vorstand gleicht die Kasse auf 0 aus, Vertrauen −4 je Zuschuss (Entlassung über das Vertrauen, `career/pressure.js`). Ab dem 4. Zuschuss einer Saison zusätzlich je Zuschuss 1 Punkt Abzug. |
| Hart | Die Kasse darf ins Minus. Je Woche im Minus Stimmung −0,02 und Vertrauen −3; Käufe und Ausbau prüfen die Kasse ohnehin (gesperrt). Je 8 Wochen am Stück im Minus 3 Punkte Abzug. |

Alle Größen sind Spielwerte (nicht recherchiert). Punktabzug: `career.deductions[Saison][Verein]`, `career/career.js` table zieht ihn
ab (Zeile `deducted`), Chronik und Handy-Nachricht.

**Zulassung** (`career/license.js`): Ein stillgelegter Ausbau zählt nicht – ein stillgelegtes Stadion oder Flutlicht blockiert den
Aufstieg ab der Regionalliga (Nutzerentscheid). Die Liste nennt ihn mit „– stillgelegt, die Kasse trägt die Nebenkosten nicht“. Ein
stillgelegtes Stadion senkt auch die Zuschauerplätze. Die laufende Liga verliert man dadurch nicht.

## 3. Messung

`scripts/qa-career.mjs … 4 11 --start=6` (Startweg liftTo mit allen Ausbauten bis zur Profi-Arena, Nebenkosten 76 174 € je Saison –
der Weg, auf dem I19 gefunden wurde), Schwierigkeitsgrad Normal:

| Saison | Liga | Platz | Kasse Anfang → Ende | tiefster Stand | Zuschüsse („sonstiges“) |
|---|---|---|---|---|---|
| 2 | 6 | 5 | 8 052 → 300 | −284 | 66 223 € |
| 3 | 6 | 8 | 300 → 0 | −275 | 69 477 € |
| 4 | 5 | 8 | 0 → 30 | −204 | 69 313 € |
| 5 | 4 | 1 | 30 → 150 | −35 | 74 882 € |

Vorher: −38 000 … −76 000 € je Saison ohne Folge. Jetzt bleibt die Kasse bei 0 (kurz unter 0 nur zwischen zwei Buchungen einer Woche),
der Vorstand zahlt, Punktabzug und Vertrauensverlust führen zu Abstiegen.

## 4. Prüfung

- vitest 1 696 / 1 696 grün (neu `tests/debt.test.js`, 6 Tests), Golden unverändert. Keine Teständerungen.
