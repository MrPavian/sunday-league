# FIS 2.0 – Vergleichsmaßstab: echte Werte auf die gespielte Zeit heruntergerechnet

Stand 2026-12-07. Nutzerhinweis: „rechne bitte den Durchschnitt runter. Wir werden ja kaum die Werte eines echten Spiels erreichen,
wenn wir nicht 90 min simulieren.“

## A. Spielzeit
Ein Spiel dauert in der Simulation (`src/sim/match.js` `matchDuration`, Einstellung „kurz“): 5er 240 s, 7er 300 s, 9er 480 s,
Großfeld 600 s (2 × 300 s). Die Spieler laufen in echtem Tempo. Ein Großfeld-Spiel entspricht also 10 Minuten Fußball, ein echtes
Spiel 90 Minuten – Faktor 1/9 (hergeleitet). Nicht berücksichtigt: In echten Spielen ist der Ball nur einen Teil der 90 Minuten im Spiel;
die Simulation hat kürzere Unterbrechungen. Beides verschiebt den Faktor, ohne die Richtung zu ändern.

## B. Großfeld je 10 Minuten (hergeleitet aus den Quellen) und je Tor

| | echt je Spiel (Quelle) | echt je 10 min | Spiel je 10 min | Spiel / echt | echt je Tor | Spiel je Tor |
|---|---|---|---|---|---|---|
| Tore | 2,88 (Ligen 2024/25, `docs/BALANCING-QA-12-V4-ATTACK.md`) | 0,32 | 2,5 | 7,8 × | – | – |
| Schüsse | 23,2–26,0 (11,6–13,0 je Mannschaft, football-data.co.uk) | 2,6–2,9 | 18,7–20,0 | 7 × | 8,1–9,0 | 7,5–8,0 |
| Flanken aus dem Spiel | 22,4 (Premier League, Opta) | 2,5 | 7,5 | 3,0 × | 7,8 | 3,0 |
| Ecken | 9,6–10,3 (football-data.co.uk) | 1,1 | 2,9 | 2,6 × | 3,3–3,6 | 1,2 |
| Kopfball-Schüsse | 4,0 (Opta) | 0,44 | 1,7 (Angreifer ≤ 16 m) | 3,8 × | 1,4 | 0,7 |

## C. Folgerung
- Je Minute passiert im Spiel alles häufiger als echt – Tore und Schüsse etwa 7–8-mal, Flanken und Ecken nur etwa 3-mal. Das ist
  gewollt (kurzes Spiel, trotzdem genug Tore); absolute Profiwerte je Spiel sind deshalb kein Ziel.
- Der dauerunabhängige Vergleich ist **je Tor** (bzw. je Schuss): Schüsse je Tor passen (7,5–8,0 gegen 8,1–9,0). Flanken je Tor
  (3,0 gegen 7,8), Ecken je Tor (1,2 gegen 3,3–3,6) und Kopfball-Schüsse je Tor (0,7 gegen 1,4) liegen bei etwa der Hälfte bis einem
  Drittel – daher die wenigen Kopfballtore.
- Künftige Vergleiche mit echten Werten in den FIS-Berichten: je Tor oder je Schuss, oder je 10 Minuten mit dem Faktor aus A.
