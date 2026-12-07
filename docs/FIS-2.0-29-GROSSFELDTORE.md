# FIS 2.0 – Großfeld-Tore: Diagnose

Stand 2026-12-07. Nutzerauftrag zu Teil C: „Tore auf dem Großfeld muss anders angehoben werden“ (nicht über weniger Druck oder
Torwartschwäche). Nur Messung, kein Spielcode geändert.

## A. Wirkung der neuen Schalter (`goaldiag`/`posdiag`, Großfeld, 60 Spiele „ausgewogen“ gegen „ausgewogen“)

| Großfeld | vorher (Schalter aus) | jetzt (`exec`, `layoff`, `six`) |
|---|---|---|
| Tore je Spiel | 2,48 | 2,23 |
| Schüsse je Spiel | 23,1 | 19,8 |
| Schüsse aus dem Strafraum | 24,7 % | 25,6 % |
| Torquote je Schuss | 10,8 % | 11,3 % |
| Strafraum-Betretungen mit Ball je Spiel | 11,8 | 10,4 |
| Geordneter Angriff (≥ 4 s): erreicht Strafraum mit Ball | 4,8 % | 4,6 % |
| Geordneter Angriff: Ende mit Schuss | 24,7 % | 20,3 % |
| Geordneter Angriff: Pässe je Besitz | 1,9 | 2,6 |
| Tore nach Standard (≤ 8 s) | 44,3 % | 33,6 % |

Die Torquote je Schuss bleibt gleich. Es fehlen Abschlüsse: Mehr Pässe kosten Zeit, und die Spielzeit ist gerafft (2 × 300 s). Schon
`docs/BALANCING-QA-12-V4-ATTACK.md` Abschnitt 4 fand: „Es fehlen Spielzüge, nicht Qualität.“

## B. Hauptbefund: Abschlüsse von zu weit weg
- Nur 25 % der Schüsse fallen im Strafraum. Premier League 2023/24: 33,1 % der Schüsse (ohne Elfmeter) von außerhalb, also etwa 67 %
  aus dem Strafraum (Opta, premierleague.com). Torquote im Strafraum 14,7 %, außerhalb 4,2 % (Opta Analyst, 2024/25).
- Die KI schießt auf großen Plätzen bis 30 m (`BIG_RANGE_CAP`, `src/sim/ai/decide.js`), mit dem Ball am Fuß kommt sie selten in den
  Strafraum: geordnete Angriffe erreichen ihn nur in 4,6 %.

## C. Gegenprobe Schussreichweite (`SHOT_RANGE`, aus; Großfeld, `goaldiag` 60 Spiele, `hdrdiag` 200 Spiele)

| Reichweite | Tore | Schüsse | aus dem Strafraum | Torquote | Strafraum-Betretungen | Ecken | Kopfballtore |
|---|---|---|---|---|---|---|---|
| 30 m (heute) | 2,23 | 19,8 | 25,6 % | 11,3 % | 10,4 | 3,15 | 2,6 % |
| 25 m | 2,45 | 16,1 | 29,8 % | 15,2 % | 10,2 | 1,29 | 1,1 % |
| 22 m | 2,50 | 13,2 | 38,1 % | 19,0 % | 10,2 | 0,90 | 1,9 % |

Wie am 2026-11-29: Kürzere Reichweite hebt die Tore etwas, aber die Ecken brechen ein (sie entstehen auf dem Großfeld vor allem aus
abgefälschten Fernschüssen), Kopfballtore sinken, die Torquote je Schuss wird zu hoch. Die Strafraum-Betretungen ändern sich nicht –
statt zu schießen, verliert der Ballführende den Ball. `SHOT_RANGE` allein bleibt aus.

## D. Folgerung
Der Hebel ist die Chancenerarbeitung: Der Ball muss öfter in den Strafraum, dann erst kann die Reichweite sinken. Ein geordneter Angriff
endet auf dem Großfeld zu 39 % mit Ballverlust im Zweikampf oder Dribbling. Die Pass-Bonusse in den Strafraum (`ATTACK_SET.box`/`ahead`)
brachten nichts (`docs/FIS-2.0-25-ANGRIFF.md`): Die letzte Linie steht etwa 19 m vor dem Tor, also vor dem Strafraum – wer an ihr lauert,
steht draußen. In den Strafraum führt nur der Raum hinter der Kette: Pass in die Tiefe mit getimtem Lauf, Dribbling am Verteidiger
vorbei, Doppelpass. Steilpässe gibt es schon 22 je Spiel (Großfeld, jetzt); zu messen ist, wie viele davon ankommen und in den
Strafraum führen. Danach die Reichweite zusammen damit.
