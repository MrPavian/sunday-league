# FIS 2.0 – Druckanteil: Wo der Druck entsteht (Diagnose)

Stand 2026-12-06. Nutzerauftrag „Weiter“ zum Vorschlag C aus `docs/FIS-2.0-22-FLUEGEL.md` (Kopfball zurückstellen, offene Punkte aus dem
Abschlussaudit angehen). Gewählt: Druckanteil (Großfeld-Tore liegen mit 2,49 je Spiel knapp unter dem echten Band 2,6–3,2, Bericht
BALANCING-QA-12 Abschnitt 5; der Druckanteil ist rund fünffach zu hoch). Es wurde kein Spielcode geändert.

## A. Werkzeug
`recvdiag` (Scratch, 30 Spiele je Format, ausgewogen gegen ausgewogen): Jeder angekommene Pass (Annahme) und der nächste Pass desselben
Spielers. Gemessen werden drei Maße:
- relativ: Gegner < 5 m, Abstand schrumpft mit mehr als 1 m/s;
- Verteidiger: Gegner < 5 m läuft selbst mit mehr als 1 m/s auf den Ballführenden zu (wie StatsBomb, aktives Pressing);
- Abstand: Gegner < 2 m.

## B. Befund (ohne Änderung)

| | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Annahme: Verteidiger-Druck relativ < 5 m | 65 % | 48 % | 43 % | 35 % |
| Annahme: nächster Gegner (Mittel) | 3,7 m | 5,0 m | 5,7 m | 6,6 m |
| Zeit Annahme → Pass | 1,06 s | 1,26 s | 1,64 s | 1,63 s |
| Frei angenommen → beim Pass unter Druck (relativ) | 77 % | 69 % | 67 % | 64 % |
| Pass: Verteidiger läuft an, < 5 m | 82 % | 75 % | 74 % | 72 % |
| Pass: Verteidiger läuft an, < 2 m | 69 % | 60 % | 52 % | 49 % |
| Druck beim Pass durch den Jäger / die Absicherung (`cover`) | 77 / 21 % | 83 / 14 % | 79 / 18 % | 81 / 18 % |

- Der hohe Druck ist kein Messeffekt: Auch nach dem strengeren Maß (Verteidiger läuft selbst an) sind es 72–82 % (Serie A etwa 10,5 %,
  StatsBomb; arXiv 2506.22119).
- Wer frei annimmt, wird in der Zeit bis zum Pass (1,2–1,8 s) fast immer angelaufen. Den Druck macht zu vier Fünfteln der Jäger, der
  jeden Ballführenden angeht.

## C. Proben mit vorhandenen Schaltern (alle bleiben aus)

| Probe | Pass: Verteidiger < 5 m | Pass: Verteidiger < 2 m | Zeit bis Pass | Annahmen je Spiel (Großfeld) | Ballverlust nach Annahme |
|---|---|---|---|---|---|
| ohne | 72–82 % | 49–69 % | 1,1–1,6 s | 106 | 15–23 % |
| `PRESS_BASE` (stellen, 3 m) | relativ 61–66 % | – | 1,3–1,9 s | 106 | 10–22 % |
| `PRESS_BASE` 6 m, `flight` | relativ 62–71 % | – | 1,7–2,2 s | 101 | 12–20 % |
| `PRESS_BASE` 6 m, `flight`, Pressing nur im eigenen letzten Viertel (`block`/`mid` −0,5) | 37–49 % | 24–29 % | 2,4–3,7 s | 75 | 5–13 % |
| `PRESS_RESIST` (früh abspielen) | 86–91 % | 25–51 % | 0,6–1,0 s | 138 | – |
| `PRESS_RESIST` + `PRESS_BASE` 6 m | 73–76 % | 20–34 % | 0,9–1,3 s | 132 | – |
| `PRESS_RESIST` + `PRESS_BASE` 6 m, Pressing nur im letzten Viertel | 56–64 % | 12–14 % | 1,1–1,9 s | 119 | 2–6 % |

- Verteidigung allein: Selbst fast ohne Pressing bleiben 37–49 % – der Ballführende dribbelt dann so lange (2,4–3,7 s statt 1,1–1,6 s),
  bis er auf den stehenden Verteidiger trifft. Es kommen 30 % weniger Pässe an.
- Angriff allein (`PRESS_RESIST`): Er spielt früher ab, aber genau dann, wenn ein Verteidiger anläuft – darum steigt der Anteil unter 5 m.
- Beides zusammen senkt den Druck aus nächster Nähe (< 2 m) auf 12–14 %, unter 5 m bleiben 56–64 %. Ballverluste nach der Annahme
  fallen auf 2–6 % – das Spiel würde harmlos.

## D. Ergebnis
- Der Druckanteil ist eine Folge der Grundregel „ein Jäger geht immer auf den Ball“ zusammen mit „der Ballführende dribbelt bis zum Kontakt“.
  Ein einzelner Schalter auf einer Seite senkt ihn nicht; beide zusammen nur auf Kosten der Ballgewinne.
- Ein realistischer Druckanteil braucht ein neues Abwehrmodell (Mittelfeldblock, der Räume hält und nur bei Auslösern anläuft) und
  gleichzeitig ein Angriffsmodell, das vor dem Kontakt abspielt, wenn vorn kein Raum ist. Das ändert das Spielbild auf allen Plätzen
  grundlegend – Entscheidung des Nutzers.

## E. Risiken
Keine (nur Messung).
