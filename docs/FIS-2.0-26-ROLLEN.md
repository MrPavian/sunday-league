# FIS 2.0 – Verhalten der Spielerrollen: Diagnose je Feinrolle

Stand 2026-12-06. ROADMAP „Verhalten der Spielerrollen und Positionen“ Punkt 1 (Nutzerauftrag 2026-12-06, „Ja weiter“). Nur Messung, kein
Spielcode geändert.

## A. Werkzeug
`roldiag` (Scratch): je Feinrolle aus `src/sim/roles.js` (zu Spielbeginn), KI gegen KI, beide Mannschaften „ausgewogen“ im gleichen
System. Großfeld Niveau 5, Systeme 4-4-2, 4-3-3, 4-2-3-1, 3-5-2 je 24 Spiele; Rasenplatz (7er) Niveau 1, alle vier 7er-Systeme je 24
Spiele. Werte je Spieler und Spiel (Spielzeit gerafft: Großfeld 600 s, die Spieler laufen in echtem Tempo – Summen sind darum nicht mit
90 Minuten vergleichbar, Verhältnisse zwischen den Rollen schon). „Ballkontakte“ = touch-Ereignisse (jede Berührung beim Dribbeln zählt).

## B. Großfeld

| | TW | IV | AV | 6 | 8 | 10 | FL | MS | FS |
|---|---|---|---|---|---|---|---|---|---|
| Ballbesitz: vor dem Ball (m) | −52,9 | −22,0 | −21,8 | −5,2 | −5,5 | −0,7 | −4,2 | 15,4 | 14,7 |
| Ballbesitz: Abstand zum eigenen Tor (m) | 0,8 | 32,0 | 32,2 | 48,6 | 48,8 | 52,1 | 49,3 | 69,3 | 69,5 |
| Ballbesitz: \|z\| / halbe Breite | 0,08 | 0,23 | 0,57 | 0,17 | 0,32 | 0,12 | 0,69 | 0,17 | 0,63 |
| Laufweg je Spiel (m) | 390 | 1657 | 1807 | 1532 | 1396 | 1516 | 1556 | 1167 | 1133 |
| Ballkontakte | 0,3 | 27,1 | 18,1 | 36,5 | 41,1 | 68,1 | 72,4 | 80,0 | 66,1 |
| Pässe | 7,7 | 4,7 | 3,2 | 4,8 | 4,6 | 7,3 | 5,5 | 5,6 | 4,7 |
| davon nach vorn (> 5 m) | 74 % | 72 % | 63 % | 55 % | 57 % | 44 % | 48 % | 28 % | 28 % |
| Flanken | 0 | 0 | 0 | 0,10 | 0,20 | 0,21 | 0,52 | 0,44 | 0,90 |
| Dribblings ≥ 2 s | 0 | 2,98 | 2,32 | 2,65 | 2,89 | 3,94 | 4,33 | 5,58 | 4,15 |
| Ballverluste | 0,74 | 1,94 | 1,22 | 2,38 | 2,05 | 3,92 | 2,46 | 4,38 | 2,68 |
| Zweikämpfe (Tackling) | 0 | 1,86 | 1,38 | 1,81 | 1,38 | 2,10 | 1,49 | 1,45 | 0,88 |
| Ballgewinne | 3,61 | 3,63 | 2,28 | 2,78 | 2,40 | 3,79 | 1,69 | 1,92 | 0,95 |
| Kopfbälle | 0 | 0,31 | 0,16 | 0,22 | 0,21 | 0,33 | 0,15 | 0,39 | 0,33 |
| Schüsse | 0 | 0,01 | 0,01 | 0,63 | 0,27 | 1,15 | 0,12 | 2,85 | 0,51 |
| Tore | 0 | 0,002 | 0,007 | 0,078 | 0,035 | 0,104 | 0,014 | 0,330 | 0,073 |
| TW: Paraden/Fänge / 1-gegen-1 verloren | 6,05 / 1,60 | | | | | | | | |

## C. 7er (Rasenplatz)

| | TW | IV | 8 | FL | MS |
|---|---|---|---|---|---|
| Ballbesitz: vor dem Ball (m) | −24,0 | −11,6 | −1,2 | −1,4 | 10,0 |
| Ballkontakte | 0,6 | 28,4 | 43,5 | 50,6 | 51,8 |
| Pässe | 6,0 | 6,0 | 6,2 | 7,5 | 5,4 |
| davon nach vorn | 41 % | 57 % | 46 % | 36 % | 14 % |
| Dribblings ≥ 2 s | 0 | 2,63 | 3,20 | 4,17 | 2,93 |
| Ballverluste | 1,11 | 2,54 | 3,85 | 3,91 | 4,29 |
| Schüsse / Tore | 0 / 0 | 0,12 / 0,023 | 1,39 / 0,163 | 0,39 / 0,083 | 2,75 / 0,372 |
| TW: Paraden/Fänge / 1-gegen-1 verloren | 3,39 / 1,30 | | | | |

## D. Vergleich und Befunde
Vergleichswerte: Innenverteidiger spielen in der Premier League im Schnitt fast viermal so viele Pässe wie Mittelstürmer (FA,
„Playing position impact on in-possession core skills“); Stats Perform: Innenverteidiger etwa 40 Pässe je 90 Minuten.

1. **Stürmer sind die Ballführenden.** Großfeld: MS mit den meisten Ballkontakten (80), den meisten Dribblings (5,6) und Ballverlusten
   (4,4), und sie passen öfter als Innenverteidiger (5,6 gegen 4,7; echt etwa ein Viertel). Passt zu Bericht 25: 74 % der Bälle bringt
   ein Stürmer selbst ins Angriffsdrittel.
2. **Spielaufbau über die Abwehr fehlt.** IV passen wenig (4,7), stehen im Ballbesitz 22 m hinter dem Ball; der Torwart schlägt
   74 % seiner Pässe nach vorn.
3. **6 und 8 unterscheiden sich nicht.** Gleiche Tiefe (48,6 / 48,8 m vom eigenen Tor), ähnliche Werte; der 10er steht nur 3,5 m höher
   und ist im Ballbesitz auf Ballhöhe (−0,7 m).
4. **Außenverteidiger flanken nie** (0,00 je Spiel), Breite 0,57 – Hinterlaufen ohne Abschluss.
5. **Torwart:** 1,6 verlorene 1-gegen-1 je Spiel gegen 6,1 Paraden/Fänge auf dem Großfeld (7er 1,3 gegen 3,4).
6. Kopfbälle sind über alle Rollen selten (höchstens 0,39 je Spieler und Spiel).

## E. Nächster Schritt (Vorschlag)
Erste Rollen-Teilschicht: **Spielaufbau und Stürmer** – Ball läuft über IV und 6 (anbieten, verteilen), Stürmer halten die Tiefe und
legen ab statt zu dribbeln (Wandspieler), 6 tiefer als 8. Schalter aus, einzeln messen mit `roldiag`, `posdiag`, `recvdiag`.
