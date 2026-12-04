# FIS 2.0 – Ball sichern beim Führen

Stand 2026-12-04. Nutzerauftrag „Weiter“ nach der Diagnose `docs/FIS-2.0-06b-BALLBESITZ.md` Teil 2.

## A. Problem
7–11 % aller Ballbesitze enden 0,2 s nach einer eigenen Berührung beim Führen: Ein Gegner steht schon in Reichweite, der
Ballführende legt den Ball trotzdem vor, der Gegner ist näher am Ball und nimmt ihn mit (`actions.js dribbleTouch`, „Gewühle“).

## B. Ist-Zustand
`ai/decide.js`: Bedrängt (Gegner < 2,2 m vor ihm) spielt er mit einer Chance nach Passwert ab; zugestellt (`carryIntent`, blocked)
bremst er ab und entscheidet früher, schirmt aber nur bei vorsichtigem Stil ab (risk < −0,3) und führt nie nach hinten.

## C. Lösung (alles hinter `CARRY_SAFE.on`, Standard **aus**, Spielwerte)
- `lay` – Ablegen: Abspielneigung unter Druck × lay (Obergrenze 0,95 wie vorher). Gemessen mit lay = 2.
- `turn` – Abdrehen: zugestellt dreht er vom nächsten Gegner weg, auch quer und zurück.
- `shield` – Abschirmen: zugestellt schirmt jeder ab (Tempo × 0,55, Körpermodell `STRENGTH_FX`).

## D. Änderungen
`src/sim/ai/decide.js` (`CARRY_SAFE`, drei Stellen), neu `tests/carrysafe.test.js` (3 Tests: Schalter aus, Abdrehen, Abschirmen).

## E. Tests
Schalter aus: Prüfsumme 8 Plätze × 2 Seeds gleich (bitgleich). vitest 1710/1710.

## F. Messung (je Teilschalter allein; `qa-poss` 60 Spiele, `qa-fis` 550 Spiele je Format)

Verlust beim Führen < 1 s (Anteil aller Ballbesitze, ± 0,4):

| Format | Basis | Ablegen | Abdrehen | Abschirmen |
|---|---|---|---|---|
| 5er | 10,0 | **8,0** | 10,0 | 12,9 |
| 7er | 8,3 | **7,2** | 11,3 | 11,7 |
| 9er | 6,5 | **5,7** | 9,6 | 8,8 |
| Großfeld | 7,7 | **6,7** | 10,0 | 8,4 |

Pässe je Ballbesitz (qa-fis B, ausgewogen, ± 0,04) und Tore je Spiel (± 0,2):

| Format | Pässe: Basis / Ablegen / Abdrehen / Abschirmen | Tore: Basis / Ablegen / Abdrehen / Abschirmen | Rechenzeit Abl. / Abdr. / Absch. |
|---|---|---|---|
| 5er | 1,16 / 1,30 / 1,81 / 1,17 | 1,97 / 1,57 / 1,20 / 1,30 | −3 / +9 / +2 % |
| 7er | 1,22 / 1,29 / 1,83 / 1,16 | 1,57 / 1,40 / 0,83 / 1,33 | −8 / +7 / +2 % |
| 9er | 1,28 / 1,33 / 1,47 / 1,23 | 1,67 / 1,23 / 1,40 / 1,40 | −2 / +16 / +1 % |
| Großfeld | 1,33 / 1,47 / 1,71 / 1,32 | 1,63 / 1,47 / 0,90 / 1,17 | +4 / +14 / +5 % |

Determinismus (H) in allen Läufen ja. Spielmacher-Abstand (A) und Pressing (D) in allen drei Läufen im Rauschen.

## G. Ergebnis
- **Ablegen** wirkt in allen Formaten in die gewünschte Richtung: 1–2 Punkte weniger Ballverluste beim Führen, längere Ballbesitze
  (+0,05 bis +0,14 Pässe). Ein Teil wandert zu abgefangenen Pässen (5er 18,4 → 21,2 %). Tore in allen Formaten etwas weniger
  (je Format unter 2 Standardfehlern, zusammen aber gleichgerichtet). Rechenzeit unverändert.
- **Abdrehen** verlängert Ballbesitze stark (bis 1,8 Pässe), verliert den Ball beim Führen aber nicht seltener, und die Tore brechen
  ein (Großfeld 1,63 → 0,90, 7er 1,57 → 0,83, mehr als 3 Standardfehler). Rechenzeit bis +16 %. Verworfen.
- **Abschirmen** macht es schlechter (mehr Verluste beim Führen, weniger Tore). Verworfen.
- Alle Teilschalter bleiben aus, bis der Nutzer über Ablegen entscheidet.

## H. Risiken
Ablegen senkt die Torzahl leicht; ob das Zielband (Tore je Spiel je Format) gehalten wird, muss vor dem Einschalten mit `qa-regress`
geprüft werden. Basis-Dateien bleiben unverändert.

## Nachtrag 2026-12-04: Ablegen eingeschaltet (Nutzerentscheid „Ja, neu schreiben“)
`CARRY_SAFE = { on: true, lay: 2, turn: false, shield: false }`. `qa-regress` gegen die alte Basis: Tore, Fouls, Karten, Heimvorteil,
Torverteilung in allen drei Formaten ohne Hinweis; Warnungen nur bei Pässen je Spiel (5er 92,9 → 105,6, 7er 106,4 → 115,1,
Großfeld 155,3 → 160,6) – die gewollte Wirkung. Golden-Fingerabdrücke und Regress-Basis neu geschrieben (Freigabe), `qa-fis`-Basis
bleibt die aus Schritt 2 (Vergleich über alle Schichten). Test `carrysafe.test.js` „Schalter ist aus“ auf den neuen Standard
umgestellt; die anderen beiden stellen den Standard nach dem Test wieder her.

Mitgefunden (durch den anderen Spielverlauf, Fehler war vorher schon da): `tests/halfway.test.js` – die KI schoss im Park einen
direkten Freistoß 0,3 m hinter der Mittellinie aufs Tor. `ai/setplays.js freeKickChoice` prüfte die Hälfte nicht (Mindestreichweite
17 m reicht auf kleinen Plätzen bis hinter die Mittellinie). Jetzt: direkter Freistoß (auch auf Ansage „direkt“) nur, wenn der Ball
mehr als FK_HALF = 1,5 m in der gegnerischen Hälfte liegt (Spielwert: der Schütze steht beim Schuss hinter dem Ball).
