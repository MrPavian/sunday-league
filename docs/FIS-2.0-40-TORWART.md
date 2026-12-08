# FIS 2.0 – Torwart: Diagnose

Stand 2026-12-08. ROADMAP „Verhalten der Spielerrollen“ Punkt 5. Nur Messung, kein Spielcode geändert.

## A. Abschlüsse und Paraden (Großfeld, neues Messwerkzeug `keepdiag`, 60 Spiele „ausgewogen“)

| Abstand zum Tor | Schüsse je Spiel | aufs Tor | Paraden | Tor je Schuss |
|---|---|---|---|---|
| 0–6 m | 0,27 | 50 % | 62,5 % | 18,8 % |
| 6–11 m | 1,95 | 50 % | 60,3 % | 19,7 % |
| 11–16 m | 3,42 | 54 % | 58,6 % | 22,4 % |
| 16–25 m | 5,77 | 50 % | 77,0 % | 11,6 % |
| über 25 m | 8,45 | 49 % | 90,7 % | 4,5 % |
| gesamt | 19,9 | 50 % (10,0 aufs Tor) | **77,5 %** | 11,9 % |

Dazu: geblockt 10 %, Pfosten 2,4 %; Torwart ausgespielt 3,1 je Spiel; hohe Bälle gefangen 1,8 je Spiel.

## B. Vergleich (je Schuss, unabhängig von der Spieldauer; `docs/FIS-2.0-33-MASSSTAB.md`)
- Schüsse aufs Tor: Spiel 50 %; Premier League im langen Mittel etwa 45 %, 2023/24 etwa 50 % (premierleague.com).
- Paradenquote: Spiel 77,5 %; Premier League 2024/25 für die besten Torhüter 73,5–82,4 % (Opta Analyst bzw. premierleague.com,
  je nach Mindestspielzeit). Ein Liga-Mittel war nicht zu finden.
- Tor je Schuss: im Strafraum Spiel 19–22 %, echt 14,7 %; außerhalb (über 16,5 m) Spiel 4,5–11,6 %, echt 4,2 % (Opta Analyst 2024/25).
  Auffällig sind Schüsse aus 16–25 m: 11,6 % Tor je Schuss, Paraden dort nur 77 %.
- Eins-gegen-eins: FIFA Training Centre (U20-Frauen-WM) 30,6–34,7 % gehalten; im Spiel nicht sauber gezählt (`beaten` zählt nur das
  Ausspielen).

## C. Folgerung
Der Torwart liegt insgesamt im echten Bereich (Paradenquote, Anteil aufs Tor). Abweichung: Schüsse aus 11–25 m gehen zu oft rein. Ein
stärkerer Torwart dort senkt die Tore; der Nutzer hat entschieden, Tore nicht über Torwart-Stärke oder -Schwäche zu verschieben
(2026-12-07). Keine Änderung ohne Nutzerentscheid.
