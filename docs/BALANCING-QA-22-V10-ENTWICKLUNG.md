# Balancing & Simulation QA – 22. V10 STREUUNG DER ENTWICKLUNG

Stand 2026-12-02. Vorschlag V10 aus `docs/BALANCING-QA-05-PROPOSAL.md`, Problem I21 (S3). Nutzerentscheide 2026-12-02: „Streuung
angleichen“, dann „Ziel relativ zur Liga“, „Talentanteile senken“, „Messgröße: Median“. **Ergebnis: keine Spieländerung**, beide
Schalter aus; das Problem liegt in der Messgröße.

## 1. Ausgangslage (Stärkemodell 4)

`scripts/development-check.mjs` (60 Karrieren je Liga, 8 Saisons, je 8 Einsätze), 16- bis 20-Jährige. Vorgabe (Nutzer 2026-10-23):
Durchbruch = mindestens 7 über dem Schnitt (Ziel 5–10 %), fest = höchstens +3 (Ziel 10–15 %).

| Liga | Ø | Durchbruch (+7) | fest (≤ +3) |
|---|---|---|---|
| 1 | +6,5 | 2,9 % | 21,7 % |
| 5 | +12,9 | 20,7 % | 17,2 % |
| 8 | +21,6 | 39,3 % | 10,3 % |

Der Zuwachs wächst mit der Liga (`leagueGrowth` × `eloScale`: 0,57 / 1 / 2,05), mit ihm die Streuung – gegen feste 7 Punkte unten zu
wenige, oben zu viele Durchbrüche.

## 2. Versuche (alle Schalter in `career/development.js`, jetzt **aus**)

| Versuch | Liga 1 | Liga 3 | Liga 5 | Liga 8 | Messgröße |
|---|---|---|---|---|---|
| ohne | 2,9 % | 11,8 % | 20,7 % | 39,3 % | +7 |
| `DEV_SPREAD` Abweichung ∝ (Ligafaktor)^−0,5 | 5,8 % | | 20,7 % | 33,1 % | +7 |
| `DEV_SPREAD` gleiche Punkte wie Ligafaktor 0,8 | 5,8 % | | 15,9 % | 31,0 % | +7 |
| ohne | 24,6 % | 14,7 % | 20,7 % | 11,0 % | ≥ 1,5 × Ø |
| `DEV_SPREAD` Faktor 0,6 auf allen Stufen | 21,7 % | 19,6 % | 16,6 % | 9,7 % | ≥ 1,5 × Ø |
| `TALENT_SHARES` 3 % / 7 % statt 5 % / 15 % | 24,6 % | 27,5 % | 20,0 % | 9,0 % | ≥ 1,5 × Ø |
| ohne | 30,4 % | 29,4 % | 20,7 % | 11,0 % | ≥ 1,5 × Median |

`DEV_SPREAD` staucht die Abweichungen der Talente und den Sprung beim Durchbruch; `TALENT_SHARES` senkt die Anteile großer Talente
(nur neue Karrieren). Beide ändern die Anteile kaum oder nur im Rauschen (n 69–145 je Liga, SE ±3–5 Punkte).

## 3. Befund

- Aufschlüsselung (Liga 1 / 5, Messgröße 1,5 × Ø): zwei Drittel der „Durchbrüche“ sind Spieler mit normalem Talent und normalem Typ
  (Liga 1: 12 von 17, Liga 5: 22 von 29). Rund 30 % stagnieren, sind begrenzt oder ausgereizt und ziehen den Schnitt nach unten –
  wer sich normal entwickelt, liegt schnell über dem 1,5-Fachen.
- In Liga 1 ist der Schnitt +6; das 1,5-Fache sind +9, also 3 ganze Stärkepunkte mehr. Eine relative Grenze misst unten vor allem
  das Runden der Stärke auf ganze Zahlen.
- Median und Schnitt liegen fast gleich (6 / 6,5; 13 / 12,9; 23 / 21,6).

## 4. Offen

I21 bleibt offen: Für eine Spieländerung fehlt eine Messgröße, die auf allen Stufen dasselbe bedeutet. Möglich: Perzentile
(z. B. obere 10 % gegen den Median in Ligaabständen) oder die Entwicklungstypen selbst neu einstellen (größerer Eingriff).

## 5. Prüfung

vitest Entwicklung und Golden grün, Spielverhalten unverändert (beide Schalter aus).
