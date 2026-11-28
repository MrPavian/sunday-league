# Balancing & Simulation QA – 9. Wirtschaft und Spielerentwicklung (Phase 7)

Stand 2026-11-28, Code-Stand `d44dfed`. Abschnitt A: nur gemessen, **nichts am Spielcode geändert**.

## 1. Messung

- `scripts/qa-career.mjs` (neu): Karriere ohne Eingriffe wie `scripts/qa-league.mjs` (keine Aufstellung, keine Käufe, kein Ausbau,
  Ereignisse unbeantwortet), Spiele verkürzt wie `scripts/longrun.mjs` (duration 240), Speichern und Laden je Spieltag. Je Saison:
  Kader (Alter, Stärke, Einsätze), neue Verletzungen, Karriereenden, Kasse und Buchungen nach Art (Zuordnung aus longrun übernommen,
  je Spieltag gezählt – das Kassenbuch hält nur 60 Einträge, `career/finances.js`), Stärke der CPU-Kader, Marktpreise
  (`career/transfers.js` priceOf, 40 Spieler je Saison).
- Läufe: Liga 1 8 Karrieren × 15 Saisons; Start Liga 5 und 9 (`--start`, liftTo wie qa-league) je 4 × 8 Saisons; Kassen-Nachmessung
  2 × 4 (Liga 1) + 4 × 4 (Liga 5) + 2 × 4 (Liga 9). **Zusammen 232 Saisons.**
- `scripts/development-check.mjs` (vorhanden, unverändert) für Liga 1, 5, 8, je 60 Karrieren (8 Saisons Vorbereitung mit
  Spielpraxis); Zielwerte des Nutzers vom 2026-10-23 stehen im Skript.
- **[Code]** Spielerentwicklung (`career/career.js` developPlayers), Karriereende (`career/youth.js` retirements) und Verletzungen
  (`career/injuries.js` rollInjuries) gelten nur für den eigenen Verein. CPU-Kader entwickeln sich nicht einzeln.
- Grenze: ohne Eingriffe holt der Verein niemanden – der Kader altert (Liga 1: Ø 34,2 Jahre, 49 % ab 35). Kassenwerte gelten für
  einen passiven Verein; die Kasse mit aktivem Spiel ist laut `career/facilities.js` mit `scripts/longrun.mjs --bot` geeicht und
  hier nicht neu gemessen.

## 2. Spielerentwicklung

`development-check.mjs`, Zuwachs der Stärke über 8 Saisons je Altersgruppe zu Beginn (Durchbruch = mindestens 7 über dem Mittel,
fest = höchstens +3):

| Liga | 16–20: Ø / Durchbruch / fest | 21–23 Ø | 24–29 Ø | 30–34 Ø | 35+ Ø |
|---|---|---|---|---|---|
| 1 Freizeitliga | **+6,8** / **2,9 %** / **18,8 %** | +3,3 | −1,3 | −8,7 | −11,6 |
| 5 Bezirksliga | +13,4 / **22,1 %** / 15,2 % | +7,6 | +1,0 | −9,4 | −11,6 |
| 8 Oberliga | +21,9 / 40,0 % / 9,7 % | +13,9 | +3,2 | −10,6 | −13,5 |
| Ziel (Nutzer 2026-10-23) | Liga 1 ≈ +8, Bezirksliga ≈ +14; Durchbruch 5–10 %; fest 10–15 % | | | | |

- Mittel nahe am Ziel (Liga 1 etwas darunter). Die Streuung passt nicht: In Liga 1 zu wenige Durchbrüche und zu viele feste, in der
  Bezirksliga viermal so viele Durchbrüche wie gewollt (Oberliga ohne Zielwert). Problemliste I21.
- Abbau ab 30 deutlich (−9 bis −11 über 8 Saisons), Junge zu schnell stark? Nein in Liga 1; in Liga 5/8 wachsen Einzelne bis +38 / +57.
- Je Saison (qa-career, eigener Kader): 16–20 +1,9 bis +3,3; 24–29 +0,3 bis +1,0; 30–33 −0,3; ab 34 −1,3 bis −1,4.

## 3. Karriereende und Verletzungen

| | Liga 1 | ab Liga 5 | ab Liga 9 (Liga 5–9) |
|---|---|---|---|
| Karriereenden je Saison | 0,17 | 1,04 | 0,46 |
| Alter beim Karriereende Ø (Spanne) | 40,0 (36–44) | 38,6 (36–46) | 37,8 (36–44) |
| Verletzungen je Einsatz | 0,054 | 0,041 | 0,037 |
| Ausfall Ø Wochen / Anteil ≥ 5 Wochen | 2,9 / 11 % | 2,8 / 12 % | 2,3 / 7 % |

- **[Code]** Karriereende nur ab 33 (wer kaum spielt) bzw. ab 36 mit fester Chance (`career/youth.js` retirementChance), nie bei
  Kadern am Mindestkader.
- Echte Vergleichswerte: Amateurfußball 17,56 Verletzungen je 1 000 Stunden im Spiel (Gurau et al., J Clin Med 2023, 12(17):5569,
  Übersicht über 46 Studien, Abstract; PMC10488230), also rund **0,026 je Spieler und 90-Minuten-Spiel** (hergeleitet). Das Spiel hat
  0,037–0,054 je Einsatz – bei kürzeren Spielzeiten im Freizeitbereich und verkürzten Messspielen (duration 240; Zusammenstöße im
  Spiel, `sim/knocks.js`, werden dadurch eher seltener). Etwa **zwei- bis dreimal so viele** wie echt (Problemliste I20). Für die
  Ausfalldauer bei Amateuren nennt die Quelle keine Verteilung.

## 4. Wirtschaft (Verein ohne Eingriffe)

| Liga | Saisons | Kasse Δ je Saison | größte Posten je Saison |
|---|---|---|---|
| 1 | 7 | +678 € | Beiträge +255, Getränke +186, Strafen +97 |
| 2 | 1 | −233 € | Spielbetrieb −600, Schiri/Platz −294, Getränke +468, Beiträge +240 |
| 4–9 (Start per liftTo) | 24 | −38 000 … −76 000 € | **Nebenkosten −76 174** (sonst Getränke +2 500 … +50 800, Spielbetrieb −1 500 … −22 000) |

- Die Nebenkosten ab Liga 4 sind ein **Messartefakt**: liftTo setzt für den Start alle Ausbauten bis zur Profi-Arena als gebaut
  (`scripts/balance-audit.mjs`, unverändert übernommen); deren Nebenkosten (Summe 5 441 € je Woche, `career/facilities.js`
  FACILITIES upkeep) laufen in jeder Liga. Die Wirtschaft höherer Ligen ist mit diesem Startweg nicht messbar.
- **Echter Befund dahinter [Code]:** `career/facilities.js` weeklyFacilities bucht die Nebenkosten ohne Untergrenze. Die Kasse kann
  damit beliebig ins Minus gehen (gemessen bis −564 662 €), ohne Folge – obwohl das Spiel sonst gilt „Schulden gibt es nicht“
  (`career/president.js`, `career/staff.js`). Das kann auch ohne liftTo eintreten, z. B. nach Abstiegen aus den Profiligen mit
  großem Stadion. Problemliste I19.
- Kleine Vereine: In Liga 1 wächst die Kasse auch ohne Eingriffe (+678 € je Saison); in Liga 2 sinkt sie ohne Einnahmen aus
  Sponsoren und Fest (−233 €).

## 5. Transferpreise und Leistungsdynamik

- Marktpreise (Ausbildungsentschädigung bzw. Ablöse): Liga 1 meist 0 € (113 von 4 800 Spielern kosten etwas, dann 250 €); ab Liga 5
  Ø 373 €, höchstens 500 €; Liga 5–9 Ø 54 787 €, höchstens 1 755 000 €. Bewertung offen – keine Quelle für Ablösen im Amateurbereich
  recherchiert.
- **[Code]** Gehälter erst ab Liga 9 (`career/contracts.js` CONTRACT, mit Quellen und Herleitung im Code); darunter
  Aufwandsentschädigung.
- Stärke-Spanne der Liga (beste 11, stärkster − schwächster Verein): Liga 1 12,1, ab Liga 5 14,8, Liga 5–9 34,7 Punkte.
