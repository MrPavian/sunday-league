# FIS 2.0 – Angriff gegen geordneten Gegner, Teil 2 (#19): Diagnose

Stand 2026-12-16. Nutzerentscheid „Tiefere Diagnose“. Vorher: `docs/FIS-2.0-25-ANGRIFF.md` (6.12.), `docs/FIS-2.0-31-BALLVERLUSTE.md` (7.12.).
Neu im Code nur der Unterschalter `QUICK_PLAY.direct` (aus; `QUICK_PLAY` insgesamt aus, bitgleich).

## 1. Ist (posdiag, 60 Spiele je Format, ausgewogen gegen ausgewogen)

| | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| geordnete Ballbesitze (≥ 4 s) | 12 % | 18 % | 27 % | 39 % |
| davon Strafraum mit Ball erreicht | 73 % | 43 % | 18 % | 6,1 % (6.12.: 4,5 %) |
| Ende mit Ballverlust „Zweikampf“ (posdiag) | 23 % | 25 % | 33 % | 45 % |
| Tore aus geordnetem Angriff je Spiel | 0,75 | 0,92 | 1,07 | 1,53 (6.12.: 1,30) |

## 2. Woran geordnete Ballbesitze beim Gegner enden (`endsdiag`, 20 Spiele, letztes Ereignis ≤ 2 s davor)

| je Spiel (Anteil) | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Pass abgefangen / zu weit | 3,9 (55 %) | 6,0 (52 %) | 9,0 (42 %) | 9,8 (31 %) |
| beim Führen abgelaufen, ohne Zweikampf | 1,1 (16 %) | 1,8 (15 %) | 4,9 (23 %) | 9,4 (29 %) |
| Gegner grätscht / Zweikampf | 0,2 | 1,1 | 1,6 | 4,1 (13 %) |
| Gegner stochert | 1,1 | 1,6 | 3,0 | 3,4 (10 %) |
| eigener Kopfball verloren | – | 0,1 | 0,9 | 3,3 (10 %) |
| übrige (Kopfball Gegner, Verspringer, Luftloch, Block) | 0,8 | 1,2 | 2,2 | 2,2 |

„Zweikampf“ in posdiag heißt: verloren ≥ 3 s nach dem letzten eigenen Pass – also Dribbling, freie Bälle, Kopfbälle zusammen.

## 3. Die Entscheidung vor dem Dribbel-Verlust (Werkzeug im Scratch, 20 Spiele je Format)

Bei der letzten Entscheidung des Ballführenden vor dem Verlust (Großfeld; andere Formate ähnlich):
- bedrängt (Gegner < 2,2 m vor ihm) nur 15 %; nächster Gegner meist 2,2–7 m entfernt;
- frei vorn (Regel der KI: ≥ 3 m vor ihm oder außen, ≤ 16 m, Passweg frei) nur 17 %, irgendwo frei (3–16 m) 58 %;
- Pass/Schuss geplant 3 %; der Verlust kommt 0,25–0,6 s nach der Entscheidung, vor der nächsten.

Der Spieler dribbelt also weiter, weil vorn keiner frei ist, und der Gegner ist da, bevor er wieder entscheidet.

## 4. Geprüfte Eingriffe (posdiag 60 Spiele je Format; Tore gesamt 5er / 7er / 9er / Großfeld)

| Variante | Strafraum (geordnet) Großfeld | Tore geordnet Großfeld | Tore gesamt |
|---|---|---|---|
| heute | 6,1 % | 1,53 | 3,05 / 3,03 / 2,60 / 2,85 |
| `BLOCK.release` allein (Abspiel vor dem Kontakt) | 5,9 % | 1,62 | 3,02 / 3,05 / 2,17 / 2,83 |
| `PRESS_RESIST` (sofort entscheiden, wenn ein Gegner anläuft) | 5,5 % | 1,63 | 2,40 / 2,05 / 2,70 / 2,48 |
| `QUICK_PLAY.circ` (ohne Druck sicher quer/zurück) | 5,7 % | 1,52 | 3,27 / 2,85 / 3,12 / 2,97 |
| `circ` + `direct` (sicheren Mitspieler direkt anspielen) | 4,9 % | 1,13 | 3,42 / 2,60 / 3,07 / 2,73 |
| `circ` + `direct` + `PRESS_RESIST` | 5,4 % | 1,33 | 2,45 / 2,22 / 2,22 / 2,17 |

Befund zu `circ`: Ohne `direct` wirkte er nicht, weil ein freiwilliger KI-Pass (actions.js `pass`, `optional`) nur gespielt wird,
wenn die Zielbewertung ≥ 0,35 ist; die Bewertung hängt an der Blickrichtung (0,25 + 0,75 · Richtung), Pässe quer/zurück aus dem
Dribbling nach vorn bleiben darunter. Mit `direct` mehr und sicherere Pässe (+0,2 je Ballbesitz, Passquote +1–2 Punkte), aber nicht
weniger Dribbel-Verluste. Mit `PRESS_RESIST` dazu: Stochern Großfeld 3,4 → 1,3, Pass abgefangen 9,8 → 15,9, Tore in allen Formaten
weniger – Dribbel- gegen Passverluste getauscht wie am 7.12.

## 5. Ergebnis

Kein Eingriff an der Entscheidung des Ballführenden hilft: Weniger Dribbel-Verluste werden zu Passverlusten, und es fallen weniger
Tore (vor allem nach Ballgewinn). Der Engpass liegt vor der Entscheidung: vorn steht kaum einer frei (Eintritt ins Angriffsdrittel
Großfeld 0,86 Mitspieler vor dem Ball gegen 3,2 Gegner). Alle Schalter bleiben aus; der Code bleibt.

## 6. Angriffsordnung (Nutzerentscheid „Angriffsordnung bauen“)

Diagnose beim Eintritt ins Angriffsdrittel aus geordnetem Ballbesitz (≥ 4 s, 20 Spiele, Werkzeug im Scratch): Das Mittelfeld will vor
den Ball (Laufziel vor dem Ball 7er 80 %, Großfeld 62 %), steht aber dahinter (7er −4,0 m, Großfeld −12,9 m; vor dem Ball 16 % / 6 %),
15 m (Großfeld) hinter seinem Ziel, 23 % sprinten, Kraft im Mittel 0,49. Es kommt nicht hinterher; der Ballführende ist schneller.

| Schalter (aus) | Wirkung |
|---|---|
| `CATCH_UP` (Mittelfeld sprintet nach, Rückstand > 6 m, Kraft > 0,2) | Großfeld vor dem Ball 6 → 6 %, Sprintanteil 23 → 26 %; bei Eintritt erst 5,3 m/s |
| `CARRY_WAIT` (geordnet, < 2 Mitspieler vor ihm: Ball im Trab führen, höchstens 0,6) | 7er Mittelfeld vor dem Ball 16 → 26 %; Großfeld 6 → 7 %; Strafraum Großfeld 6,1 → 6,4 %; Enden gleich; Tore gesamt 3,05/3,03/2,60/2,85 → 3,23/3,07/3,00/2,25 |

Beide bleiben aus; der Code bleibt (`tests/nachruecken.test.js`). Auf dem Großfeld führt meist ein Stürmer den Ball ins Drittel (75 %),
das Mittelfeld kommt aus der Tiefe, nicht aus einem Lauf neben dem Ball.


## 7. Kraftverlauf nachgeeicht (`STAMINA_FIT`, an, Nutzerentscheid „Einschalten“)

Zielband: 35–45 % weniger schnelle Läufe in den letzten 15 % gegenüber den ersten 15 % des Spiels
([Mohr, Krustrup & Bangsbo 2003](https://read.qxmd.com/read/12848386), Eichung vom 30.10.). Gemessen (30 Spiele, ausgewogen, Läufe über
5 m/s) lag der Rückgang inzwischen bei 49 % (5er) bis 66 % (9er), im Mittelfeld bei 69–76 %. `STAMINA_FIT.k` multipliziert den Verbrauch je
Platz (Bisektion mit 16 Spielen je Schritt, zwei Nachprüfungen mit je 40 Spielen, Werte gemittelt; Rückgang streut um etwa ± 8 Punkte).

| Platz | k | Rückgang Nachprüfung 1 / 2 |
|---|---|---|
| Parkplatz | 0,75 | 49 / 53 % |
| Hinterhof | 0,75 | 30 / 33 % |
| Park | 0,78 | 46 / 33 % |
| Ascheplatz | 0,84 | 46 / 37 % |
| Rasenplatz | 0,62 | 47 / 47 % |
| Sportplatz | 0,65 | 46 / 42 % |
| Großfeld | 0,63 | 44 / 43 % |
| Halle | 0,69 | 37 % |

Breiter Vergleich (qa-fis, 550 Spiele je Format): nur zwei Größen mit |z| ≥ 3, beide 5er (`through` 2,93 → 1,67; `taskDist` 5,01 → 5,42);
Tore im Rauschen (|z| ≤ 1,9). Mittelfeld beim Eintritt ins Angriffsdrittel (20 Spiele): 7er −6,8 → −5,8 m hinter dem Ball, Großfeld
−14,6 → −12,3 m (vor dem Ball 7 → 9 %). Kraft ist also nicht die Hauptursache des Rückstands. Test: `tests/kraftverlauf.test.js`.

## 8. Vorausschauend nachrücken (`PUSH_AHEAD` in `ai/team.js`, an, Nutzerentscheid „Einschalten“)

Das Mittelfeld richtet sein Laufziel im Ballbesitz nach dem Ball in `t` = 1,5 s: beim eigenen Pass nach dem Adressaten, beim Führen nach
dem Tempo des Ballführenden (nur nach vorn, höchstens 10 m). Spielwerte.

| posdiag (60 Spiele je Format) | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Mitspieler vor dem Ball beim Eintritt ins Angriffsdrittel | 0,28 → 0,33 | 0,65 → 0,75 | 0,89 → 1,00 | 0,92 → 1,07 |
| Ende geordnet: Dribbel-/Zweikampfverlust | 27,4 → 23,0 % | 28,0 → 25,2 % | 32,6 → 32,4 % | 42,0 → 42,3 % |
| Ende geordnet: Schuss | 33,6 → 38,5 % | 24,3 → 26,9 % | 22,7 → 23,5 % | 20,1 → 20,4 % |
| Strafraum mit Ball | 75,0 → 74,4 % | 43,6 → 46,7 % | 18,1 → 20,5 % | 6,2 → 6,1 % |
| Tore gesamt je Spiel | 3,50 → 3,48 | 3,38 → 3,37 | 3,35 → 3,17 | 2,95 → 3,13 |

Mittelfeld beim Eintritt ins Angriffsdrittel (20 Spiele): 7er −5,8 → −4,6 m, Großfeld −12,3 → −10,2 m hinter dem Ball. Mit `t` = 3 s
nicht besser. Breit (qa-fis, 550 Spiele je Format): keine Größe über |z| 3,3, Grenzfälle in beide Richtungen, Tore im Rauschen.
Test: `tests/nachruecken.test.js`.

## 9. Ball behaupten, bis Hilfe kommt (`HOLD_WAIT` in `ai/decide.js`, aus)

Stürmer im Angriffsdrittel, geordneter Ballbesitz (≥ 4 s), Gegner bis 3 m vor ihm, kein Mitspieler aus Mittelfeld/Sturm in 8 m: Er
schirmt den Ball bis zu 2 s × Technik ab; der nächste Mitspieler rückt zum Ablegen nach (vorhandener Ablauf in `ai/team.js`).

| posdiag (60 Spiele je Format) | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Ende geordnet: Dribbel-/Zweikampfverlust | 23,0 → 23,9 % | 25,2 → 27,1 % | 32,4 → 34,4 % | 42,3 → 43,0 % |
| Strafraum mit Ball | 74,4 → 74,9 % | 46,7 → 47,3 % | 20,5 → 21,2 % | 6,1 → 7,1 % |
| Tore aus geordnetem Angriff je Spiel | 0,98 → 1,03 | 0,93 → 0,90 | 1,12 → 0,92 | 1,65 → 1,45 |
| Tore gesamt je Spiel | 3,48 → 3,45 | 3,37 → 3,58 | 3,17 → 3,02 | 3,13 → 2,80 |

Mit 3,5 s Wartezeit praktisch gleich. Mehr Ballverluste beim Behaupten, weniger Tore aus geordnetem Angriff (9er, Großfeld): bleibt aus,
der Code bleibt.

## 10. Block rückt auf (`BLOCK_UP` in `ai/team.js`, aus)

Ist (20 Spiele, geordneter Ballbesitz, Ball in der gegnerischen Hälfte): letzter Verteidiger 5er/7er/9er/Großfeld 10,8 / 13,9 / 21,2 /
31,5 m hinter dem Ball, Mannschaftslänge 13,3 / 19,8 / 31,0 / 41,9 m. Auf dem Großfeld liegt das im echten Bereich (Übersicht von
Rico-González, Pino-Ortega & Castellano: Mannschaftslänge 31–46 m, im Ballbesitz größer; vgl. [Castellano et al. 2013](https://ddd.uab.cat/pub/revpsidep/revpsidep_a2013v22n2/revpsidep_a2013v22n2p437.pdf)).
Mit Schalter steht die Abwehr im geordneten Ballbesitz `up` Meter weiter vorn (Laufziel und Absicherung). up = 6: Verteidiger Großfeld
31,5 → 29,0 m hinter dem Ball, Länge 41,9 → 39,4 m.

| posdiag (60 Spiele je Format) | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| Mitspieler vor dem Ball (Angriffsdrittel), aus / up 6 / up 12 | 0,33 / 0,33 / 0,33 | 0,75 / 0,80 / 0,79 | 1,00 / 1,03 / 1,04 | 1,07 / 1,09 / 1,10 |
| Tore aus geordnetem Angriff je Spiel | 0,98 / 0,90 / 0,77 | 0,93 / 0,75 / 0,65 | 1,12 / 1,23 / 1,32 | 1,65 / 1,48 / 1,73 |
| Tore gesamt je Spiel | 3,48 / 3,58 / 3,77 | 3,37 / 2,98 / 2,87 | 3,17 / 3,17 / 3,50 | 3,13 / 3,23 / 3,32 |

Kaum Wirkung aufs Nachrücken, Tore uneinheitlich: bleibt aus, der Code bleibt.

## 11. Führung und Aufholjagd (`LEAD` in `leadplay.js`, `CHASE` in `aicoach.js`, beide aus)

Echt gewinnt eine Halbzeitführung 69–74 %; im Spiel 76 / 75 / 82 / 80 % (5er / 7er / 9er / Großfeld, leaddiag 400 Paare, ohne
KI-Trainer). Belegt ist die Richtung: Führende haben weniger Ballbesitz und stehen tiefer ([Lago-Peñas & Dellal 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC3588697/)),
Zurückliegende verteidigen höher und gewinnen den Ball weiter vorn ([Fernandez-Navarro et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7104793/)).

| leaddiag (400 Paare), Halbzeitführung gewinnt % aus → an | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| LEAD Grundeinstellung (Rückzug + Verwalten) | 76,4 → 76,8 | 74,5 → 78,6 | 82,1 → 76,7 | 80,4 → 77,0 |
| LEAD nur Rückzug | 76,4 → 72,9 | 74,5 → 77,8 | 82,1 → 80,9 | 80,4 → 80,4 |
| LEAD Rückzug + Konterabsicherung | 76,4 → 75,7 | 74,5 → 80,7 | 82,1 → 76,7 | 80,4 → 81,5 |
| Versuch: jeder Zurückliegende ab Halbzeit Pressing hoch + Aufrücken | 76,4 → 72,1 | 74,5 → 72,4 | 82,1 → 76,3 | 80,4 → 71,7 |

LEAD mit Verwalten hebt den Ballbesitz des Führenden um 3–8 Punkte (falsche Richtung). Der automatische Versuch wirkte, aber nicht
jedes Team presst sofort (Nutzer). Darum `CHASE`: Der KI-Trainer entscheidet je Persönlichkeit, ob (Reaktionsfreude `react`), ab wann
(`at` 55–80 % der Spielzeit, bei 2+ Toren früher) und was (`plan`); dein Team stellt nie von selbst um; nach dem Ausgleich nimmt er die
Befehle zurück. Zeitpunkte und Pläne sind Spielwerte. leaddiag `--coach` (KI-Trainer beidseits, Persönlichkeit zufällig):

| leaddiag --coach (400 Paare), Halbzeitführung gewinnt % aus → an | 5er | 7er | 9er | Großfeld |
|---|---|---|---|---|
| CHASE, 1–3 Befehle je Persönlichkeit | 71,2 → 74,4 | 77,7 → 79,0 | 77,5 → 79,3 | 79,4 → 81,7 |
| CHASE, alle ab Halbzeit | 71,2 → 77,8 | 77,7 → 74,7 | 77,5 → 75,8 | 79,4 → 74,6 |
| CHASE, stärkerer Plan (2–4 Befehle) | 71,2 → 75,6 | 77,7 → 78,2 | 77,5 → 80,1 | 79,4 → 78,7 |
| dazu `react` +0,3 | 71,2 → 76,4 | 77,7 → 74,4 | 77,5 → 78,4 | 79,4 → 80,9 |

Keine gesicherte Wirkung (±7 Punkte). Diagnose (Scratch, Befehl je Arm ab Halbzeit für den Zurückliegenden, gepaart), Großfeld:
Pressing hoch Punkte 0,34 → 0,58, Tore für 0,70 → 0,95, Tore gegen 0,92 → 0,70, Konterschüsse gegen 3,2 → 2,1, Ballgewinne
Mitteldrittel 6,6 → 12,7; Aufrücken und Risiko ohne gesicherte Wirkung auf Tore; kein Befehl hebt den Ballbesitz. Pressing hoch
wirkt also stark, kostet aber nichts; Aufrücken wirkt kaum. Nächster Schritt: Befehle wirksam und mit Preis machen, dann CHASE neu
messen. LEAD und CHASE bleiben aus, der Code bleibt.

## 12. Frei durch (`BREAKAWAY` in `ai/decide.js`, an, Nutzerentscheid „Einschalten“)

Diagnose zu Abschnitt 11 (Scratch, Großfeld, Befehl für den Zurückliegenden ab der Halbzeit, gepaart): „Pressing hoch“ brachte mehr
Tore **und** weniger Gegentore, also keinen Preis. Echt verteidigen Zurückliegende höher und gewinnen den Ball weiter vorn
([Fernandez-Navarro et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7104793/)), dafür ist hinter der hohen Linie Platz.
Im Spiel spielte der Gegner gegen hohes Pressing 8,5 Steilpässe mehr (3,2 angekommen), aber ohne zusätzliche Schüsse. Verfolgung der
angenommenen Steilpässe (160 Spiele): torseitig im Mittel nur 1,1 Verteidiger, trotzdem 32 % Pass zurück und 21 % Schuss; ohne die
Ablage des Mittelstürmers (`ROLE_PLAY.layoff`) 20 % zurück, 32 % Schuss. Dazu trat der Ballführende erst ab Kraft 0,5 an.

Frei durch = gegnerische Hälfte, kein Feldspieler des Gegners torseitig (ab 1 m hinter ihm) im Streifen ± `wide` = 6 m.
Teil `pass`: kein Ablegen, kein Abspiel – mit dem Ball aufs Tor, die Schusswahl bleibt. Teil `run`: Antritt ab Kraft `minSt` = 0,15.
Beides Spielwerte.

| Großfeld, 200 Paare, Mannschaft 0 presst hoch (Differenz zu ohne Pressing) | vorher | nur pass | nur run | beide |
|---|---|---|---|---|
| Tore Pressende | +0,36 | +0,31 | +0,23 | +0,36 |
| Tore Gegner | −0,28 | −0,21 | −0,28 | −0,13 |
| Schüsse Gegner | −2,79 | −0,79 | −2,65 | −0,69 |

Steilpass-Verfolgung mit Schalter (gegen hohes Pressing): Pass zurück 32 → 23 %, Schuss 21 → 34 %. qa-fis (550 Spiele je Format):
Tore im Rauschen; mit |z| ≥ 3 kürzere Ballbesitze des Gegners pressender Teams (Pässe je Ballbesitz Großfeld 2,58 → 2,29),
9er weniger Steilpässe in Konter/Flügel. Test `tests/freidurch.test.js`: Abspiele aus „frei durch“ Großfeld 900 s 10 → 4.

## 13. Aufrücken wirksam (`PUSH_UP` in `ai/support.js`, aus) und Aufholjagd (`CHASE`, an, Nutzerentscheid „Einschalten“)

Aufrücken (Befehl das ganze Spiel, Großfeld, 200 Paare): Schwerpunkt im Ballbesitz +2,9 m, im Angriffsdrittel +0,23 Spieler,
Schüsse +1,2, Tore +0,20 (Rauschen), Konterschüsse gegen unverändert. Im Ballbesitz bestimmen Ballregeln die Lage (Mittelfeld ≥ 2 m
vor dem Ball, Abwehr ≤ 4 m dahinter). `PUSH_UP` lässt das Engagement (plan.js `commitment`) auch dort wirken (`mid` 6 m, `def` 4 m,
Spielwerte): im Angriffsdrittel +0,34 / +0,27 / +0,35 (nur mid / nur def / beide), Schwerpunkt weiter +3 m, Tore und Konter im
Rauschen. Grenze ist offenbar die Abseitslinie des Gegners, nicht die Ballregel. Bleibt aus, der Code bleibt.

CHASE mit `BREAKAWAY` an (leaddiag --coach, 400 Paare, Halbzeitführung gewinnt % aus → an): 5er 75,0 → 76,8, 7er 80,5 → 76,9,
9er 83,6 → 78,5 (gesichert), Großfeld 82,6 → 76,8 (Remis 10,0 → 17,4, gesichert; Tore je Spiel +0,20, gesichert); 1,0–1,3
Aufholjagd-Befehle je Spiel. Die Aufholjagd teilt das Budget des KI-Trainers (`MAX_CHANGES` 4 je Spiel, jede Umstellung und
Rücknahme zählt; Test `commands.test.js`). Vorher (ohne „frei durch“) keine Wirkung: Pressing hoch kostete nichts, also auch kein
Hebel für den Gegner. Eingeschaltet; Test `tests/aufholjagd.test.js`. Echt 69–74 % – auf den großen Feldern noch 2–5 Punkte darüber.

## 14. Wirkungstabelle aller Befehle (Großfeld) und „Sicher“ / „Ball halten“ (`SAFE_ORDER`, an, Nutzerentscheid „Einschalten“)

Messung: Mannschaft 0 spielt den Befehl das ganze Spiel, gleiche Seeds und Kader ohne Befehl (Scratch-Diagnose, 200 Paare,
Differenz an − aus, * = gesichert). Auffällig:

| Befehl | Tore | Schüsse | Passquote | Ballbesitz | Ballverluste | Urteil |
|---|---|---|---|---|---|---|
| Hoch pressen | +0,36* | +2,0* | −4,2* | +0,5* | +2,2* | wirkt |
| Ball halten | 0 | −0,6 | +1,3* | +0,9* | −0,2 | zu schwach |
| Sicher | −0,10 | −0,4 | −0,3 | +0,4* | +0,9* | wirkt nicht |
| Über außen | −0,63* | −3,0* | −2,7* | −0,3 | −1,3* | schadet |
| Kombinieren | −0,14 | −0,2 | −8,1* | −0,1 | +1,1* | schadet |
| Tempo raus / rein | +0,13 / +0,04 | +0,7* / +0,3 | +0,2 / 0 | −0,4 / −0,4* | +1,0* / −0,7 | nur Kraft |
| Mehr Risiko | +0,10 | +1,5* | −1,5* | −1,1* | +0,5 | wirkt |
| In die Tiefe / Konter / Direkt | +0,18 / +0,07 / +0,22 | +0,9* / +1,2* / +1,6* | −2,9* / −4,1* / −4,2* | −1,6* / −1,6* / −1,7* | | wirken |

Kein Befehl verschiebt den Ballbesitz um mehr als 1,7 Punkte.

`SAFE_ORDER` (`philosophy.js`): „Sicher“ und „Ball halten“ bekommen die Werkzeuge des Kurzpass-Stils (`keep`, `offer`, `safe`,
Abschnitt Team Intelligence), nur für die Mannschaft mit dem Befehl. Gemessen „Sicher“ (vorher → alle Teile; einzeln keep / offer /
safe): Passquote −0,3 → +4,0* (+1,4* / +2,7* / +1,4*), Pässe −2 → +20*, Ballbesitz +0,4 → +2,4*, Ballverluste +0,9* → −1,5*,
Schüsse Gegner −0,3 → −1,4*, Gegentore −0,17 → −0,27*, eigene Schüsse ±0. „Ball halten“: Passquote +1,3 → +4,8*, Ballbesitz
+0,9 → +3,1*, Gegentore −0,20 → −0,34*, Schüsse Gegner −0,6 → −1,7*. Eingeschaltet; Test `tests/sicher.test.js`.

## 15. „Über außen“ (`WIDE_ROUTE` in `ai/support.js`, an, Nutzerentscheid „Einschalten“)

Diagnose (Großfeld, Befehl das ganze Spiel, 200 Paare): Flanken +2,9*, Schüsse nach Flanke unverändert (0,68 → 0,67), übrige Schüsse
−3,0*, Tore −0,63*. Bei der eigenen Flanke standen 1,2 statt 2,0 Mitspieler im Strafraum. Zwei Ursachen: Der Kanal „außen“ zog alle
Anspielstationen nach außen, auch die Stürmer (`laneScore`); und bei Flankenwert > 0,7 flankte der Außen zu 75–80 % sofort, auch
ohne Abnehmer (`ai/decide.js`, zwei Zweige; nur der spitze Winkel wartete).

Teile (Spielwerte): `fwdBox` – Stürmer bleiben bei „außen“ zentral; `wait` – diese Flanken nur mit Mitspieler im Strafraum
(`crossTarget`). Gemessen (an − aus, Tore / Schüsse / Flanken / im Strafraum bei Flanke / Schüsse nach Flanke):

| Variante | Tore | Schüsse | Flanken | Strafraum | Schüsse nach Flanke |
|---|---|---|---|---|---|
| bisher | −0,63* | −3,0* | +2,9* | 1,2 | ±0 |
| nur fwdBox | −0,34* | −2,5* | +2,7* | 1,2 | +0,14 |
| nur wait | −0,05 | −1,2* | +0,6* | 2,05 | +0,10 |
| beide | +0,14 | −0,9* | +0,8* | 2,07 | +0,28* |

Überall eingeschaltet wirkte `wait` auch beim Stil „Flügel“ (Flankenwert 0,85), qa-fis: weniger, aber besser besetzte Flanken
(Großfeld 8,8 → 6,9, 9er 14,2 → 11,1), Tore im Rauschen; im kompletten Testlauf fielen dabei die hohen Flanken auf dem Großfeld
(`wing.test`) und drei knappe Schwellen. Nutzerentscheid „Nur beim Befehl“: `wait` gilt nur mit dem Befehl „Über außen“; ohne ihn
läuft das Spiel wie vorher (Prüfsumme mit Schalter aus bitgleich, an nur Spiele mit diesem Befehl des KI-Trainers verändert).
Offen: Flügelteams flanken noch zu selten. Eingeschaltet; Test `tests/wideroute.test.js` (Flanken ohne Abnehmer im Strafraum 34 % → 9 %).

## 16. „Kombinieren“ (`COMBO_ORDER` in `combos.js`, an, Nutzerentscheid „CA als Schalter, dann tiefer“)

Diagnose (Großfeld, Befehl das ganze Spiel, 200 Paare): Passquote −8,1*, Kombipässe +10,4*, Tore ±0. Die Kombipässe selbst kommen
besser an (52 → 67 %), die übrigen Pässe schlechter (Mittelfeld 70 → 56 %, Angriffsdrittel 55 → 42 %; 40 Paare nach Lage des
Passgebers). Ablation der Befehlsteile: nur `combo` × 2,3 −8,3*, `shortPass` +0,1, `fwdDrop` −0,2; im Code (Scratch-Kopien) nur das
Auslösen des Doppelpasses (`considerCombo`, `eager`) – ohne es −1,5; Rückspiel der Wand und Ablage/Rückpass ohne Wirkung. Mit dem
Befehl startete der Passgeber fast nach jedem Pass einen Lauf (Chance bis 0,9), auch im Mittelfeld und ohne Gegner vor sich.

Varianten (Passquote / Kombipässe / Tore): Gegner vor dem Passgeber nötig −4,1 / +5,5 / −0,17; Chance höchstens 0,5 −4,7 / +5,4 /
−0,26 (wirkt auch ohne Befehl); erst in der gegnerischen Hälfte −4,9 / +6,1 / −0,06; **beides (CA)** −2,3* / +3,3* / +0,01, Schüsse
+0,3 (Rauschen). `COMBO_ORDER` (`half`, `beat`, Spielwerte) gilt nur mit dem Befehl, nicht für den Stil Kurzpass, und nur auf dem Großfeld: Auf dem
Kleinfeld (Parkplatz, 324 Spiele) brachte der Befehl damit kaum mehr Doppelpässe als freies Spiel (`combos.test.js` verlangt das 1,6-Fache). Eingeschaltet;
Test `tests/kombinieren.test.js` (3 Spiele: Doppelpässe vor der Zone 14 → 0, danach 23 → 25). Offen: Doppelpässe führen selten zu
Abschlüssen – der Befehl schadet kaum noch, bringt aber noch keine Chancen.
Nachgemessen (Nutzerentscheid „So lassen“): Nach einem Rückpass im Doppelpass oder nach Ablage (40 Paare) bekommt der Läufer den Ball
in 59 %, Schuss ≤ 6 s 25 % (Angriffsdrittel 29 %, Mittelfeld 17 %), Ballverlust 67 %; der Läufer ist 32,5 m vom Tor, 1,2 Gegner
torseitig vor ihm. Doppelpass erst im Angriffsdrittel: Passquote ±0, Kombipässe nur +0,8, Tore +0,13 (Rauschen) – nicht übernommen.

## 17. „Tempo raus“ (`TEMPO_ORDER` in `philosophy.js`, an, Nutzerentscheid „Einschalten“, Test angepasst)

Wirkungstabelle (Abschnitt 14): Pässe −6,8*, Pässe je Ballbesitz −0,14*, Ballverluste +1,0*, nur Kraft +0,05*. Seltener abspielen
(`passRate` × 0,7) hieß mehr Dribbling, nicht ruhiger Aufbau. Teile (Spielwerte): `keepRate` – Abspielrate bleibt; `calm` – dazu die
Werkzeuge von „Sicher“ (Abschnitt 14). Gemessen (Großfeld, 200 Paare, an − aus; Ballbesitz / Passquote / Ballverluste / Gegentore /
eigene Schüsse): nur keepRate −0,5* / +1,0* / +0,5 / +0,02 / +0,7*; nur calm +1,7* / +3,2* / −1,4* / −0,28* / +1,0*; beide +2,1* /
+4,0* / −1,9* / −0,39* / +1,35*; Kraft weiter +0,05*. Eingeschaltet. Test: `orders.test.js` verlangte „Tempo raus spielt weniger ab“
(`passRate` kleiner) – mit Nutzerentscheid „Beide, Test anpassen“ jetzt `passRate` unverändert; neu `tests/tempo.test.js` (Pässe je
Ballbesitz 1,45 → 1,75 in 4 Spielen). „Tempo rein“ unverändert: ohne höhere Abspielrate, dafür mehr Zug nach vorn, Schüsse +0,8*,
sonst kaum anders.

## 18. Kontroll-Wirkungstabelle und „Konter absichern“ (`GUARD_ORDER` in `restdef.js`, an, Nutzerentscheid „+1 Verteidiger“)

Wirkungstabelle neu (Stand nach Abschnitt 17, Großfeld, 200 Paare je Befehl): Alle nicht umgebauten Befehle liefern exakt die Werte
aus Abschnitt 14 – die Umbauten stören sich nicht. Weiter schwach: „Konter absichern“, „Tief stehen“ (Konterschüsse gegen +0,74*,
Gegentore +0,15), „Tempo rein“.

„Konter absichern“ setzte nur `rest` 2 (`ai/support.js` `staysBack`: zwei Verteidiger rücken außen nicht mit); die Restverteidigung
(`REST`, Abschnitt Folgeauftrag 5) stellt aber für jede Mannschaft schon zwei Zusteller. Mit `GUARD_ORDER` stellen beim Befehl `extra`
Verteidiger mehr zu (Spielwert). Gemessen (an − aus; Gegentore / Gegner-Schüsse / Konterschüsse gegen / eigene Schüsse / Passquote):
vorher −0,16 / −0,55 / −0,08 / −0,12 / +0,5; extra 1 −0,31* / −1,6* / −1,1* / +0,5 / ±0; extra 2 −0,25* / −2,5* / −1,6* / +0,4 /
−0,1. Eingeschaltet mit 1; Test `tests/kontersichern.test.js`.

## 19. „Tief stehen“ (`DEEP_SAFE` in `philosophy.js`, an, Nutzerentscheid „Größerer Umbau“, dann „Einschalten“)

Wirkungstabelle: Linie nur 2 m tiefer (29,2 → 27,3 m vor dem eigenen Tor), Gegentore +0,15, Konterschüsse gegen +0,74*, eigene
Ballverluste im eigenen Drittel +0,68*. Varianten ohne Wirkung oder schlechter (an − aus; Gegentore / Gegner-Schüsse / Konterschüsse
gegen): Block zusammenschieben (`deepblock.js` `DEEP`) +0,01 / +0,28 / +1,3*, eigene Tore −0,37*; Linie 5 m tiefer (`line` ≤ −0,2)
+0,23 / +1,6* / +1,4*; beides +0,19 / +1,8* / +2,3*.

Diagnose (100 Paare, je Spiel aus → an): Gegner-Schüsse fast nur nach schnellen Ballgewinnen ≤ 10 s, vor allem in unserem Drittel
(2,4 → 3,1); aufgebaut > 10 s nur 1,6. Unsere Ballverluste im eigenen Drittel (3,9 → 4,5) meist < 3 s nach dem eigenen Gewinn (2,6 → 3,1)
und ohne Pass davor, letzte Aktion flacher Pass (1,27 → 1,55) oder Parade des Torwarts (0,89 → 1,07). Der Block hält, aber nach dem
Ballgewinn geht der Ball sofort wieder verloren.

`DEEP_SAFE`: Mit dem Befehl spielt die Mannschaft sicher heraus (Werkzeuge von „Sicher“, Abschnitt 14). Gemessen: Gegentore −0,28*,
Gegner-Schüsse −1,4*, Konterschüsse gegen −0,70*, Ballverluste im eigenen Drittel −0,67*, Ballbesitz +2,5*, Passquote +3,9*, eigene
Tore −0,14 (Rauschen). Mit tieferer Linie dazu: Gegentore ±0 – nicht übernommen. Eingeschaltet; Test `tests/tiefstehen.test.js`
(3 Spiele: Pässe 274 → 366).

## 20. „Tempo rein“ (`TEMPO_UP` in `philosophy.js`, an, Nutzerentscheid „Nur Tiefe“)

Wirkungstabelle (Abschnitt 18): Pässe +3,4*, sonst kaum Wirkung (Tore +0,04, Schüsse +0,28) – schneller entscheiden und öfter
abspielen hieß nur schneller quer spielen. Teile (Spielwerte): `fwd` – Zug nach vorn (`forward` +0,03); `through` – Lust auf den Pass
in die Tiefe (`through` mindestens 0,25). Gemessen (Großfeld, 200 Paare, an − aus; Schüsse / Tore / Gegentore / Steilpässe /
Ballbesitz mit Strafraum / Passquote): nur fwd +0,67* / +0,01 / −0,07 / −0,3 / +0,7 / −1,1*; nur through +0,99* / +0,23 / −0,16 /
+5,6* / +3,1* / −1,1*; beide +1,32* / +0,12 / −0,14 / +4,6* / +3,2* / −2,6*. Kraft bei allen −0,02–0,03* (wie vorher). Eingeschaltet
nur through; fwd ohne Nutzen entfernt. Test `tests/temporein.test.js` (4 Spiele: Steilpässe 24 → 38).

## 21. Flügelteams (`WING_TEAM` in `wing.js`, aus, Nutzerentscheid „Großer Umbau auf die Roadmap“)

Diagnose (Skript `wingdiag`, 40 Spiele Großfeld, Mannschaft 0 mit Stil Flügelspiel bzw. ausgewogen gegen ausgewogen; je Spiel):
Flanken 8,4 / 3,8; Ballführung außen im letzten Drittel (|z| > 0,55 halbe Breite) 5,7 / 5,9 s, im Halbraum 9,0 / 6,3 s, in der Mitte
5,2 / 6,7 s; Ballbesitze außen im letzten Drittel 12,7 / 9,7 (0,23 / 0,40 s lang), danach Flanke 31 / 26 %, Pass nach innen 8 / 13 %,
Ballverlust 20 / 20 %. Das Flügelteam flankt, sobald der Ball außen vorn ist – er kommt nur nicht öfter dorthin. Vergleich Premier
League: 22,4 Flanken aus dem Spiel je Spiel (premierleague.com „Talking Tactics“; ob je Team oder beide, nennt die Quelle nicht).

`WING_TEAM` (Spielwert-Schalter): die Teile von `WING_PLAY` (Abschnitt `docs/FIS-2.0-22-FLUEGEL.md`) nur für Mannschaften mit Stil
Flügelspiel oder Befehl „Über außen“. Gemessen (200 Paare, Stil Flügelspiel, an − aus; Flanken / Tore / Gegentore / Schüsse):
nur pass +0,23 / −0,15 / +0,07 / −0,50*; nur high +0,30 / −0,13 / −0,02 / −0,59*; beide +0,04 / +0,06 / −0,02 / −0,69*. Ohne Nutzen,
bleibt aus, Code bleibt. Ohne Schalter bitgleich. Großer Umbau als ROADMAP-Punkt 54.

## 22. Doppelpässe (`COMBO_ORDER.near`, `.drive` in `combos.js`, aus)

Diagnose (Skripte `combotrace`, `combotrace2`, 60 Spiele Großfeld, Befehl „Kombinieren“): 6,1 Rückpässe je Spiel (Doppelpass 4,9,
Ablage 1,2), davon kommen 60 % beim Läufer an. Angenommen im Mittel 30,6 m vor dem Tor: unter 16,5 m 8 %, 16,5–25 m 23 %,
25–35 m 40 %, weiter 30 %; Gegner torseitig (±8 m) 1,16. Erste Aktion des Läufers: Pass 65 %, Schuss 28 % (davon die Hälfte aus
25–35 m), Ballverlust 4 %.

Teile (Spielwerte, nur mit dem Befehl, nur Großfeld). Gemessen (200 Paare, Befehl in beiden Armen, an − aus; Tore / Schüsse /
Doppelpässe / Passquote):
- `near` – Doppelpass erst ab `from` · halbe Länge in der gegnerischen Hälfte: from 0,35 +0,14 / +0,05 / −2,8* / +2,7*; from 0,5
  −0,01 / −0,13 / −4,4* / +4,1*. Halbiert nur die Doppelpässe.
- `drive` – Läufer geht nach dem Rückpass aufs Tor (bis 35 m, kein Gegner näher als `free`, bis 3 s nach dem Rückpass; dazu merkt
  `actions.js` den Rückpass in `m.comboBack`): free 1,5 +0,01 / +0,10 / −0,3* / −0,1; free 2,5 −0,01 / −0,04 / −0,1 / −0,1.
Ohne Nutzen, beide aus, Code bleibt; ohne Schalter bitgleich. Großer Umbau als ROADMAP-Punkt 55.

## 23. Großer Umbau Flügelspiel (`WING_REBUILD` in `wing.js`, ROADMAP 54, Nutzerentscheid „Teil 1 einschalten“)

Diagnose (Skript `crossdiag`, 40 Spiele Großfeld, Mannschaft 0 mit Stil Flügelspiel bzw. ausgewogen gegen ausgewogen; je Spiel):
Flanken 8,4 / 3,8; ohne Mitspieler im Strafraum 44,5 % / 9,8 %; Herkunft 11–25 m vor der Grundlinie 59 % / 37 %, unter 11 m 34 % / 61 %;
Abnehmer im Strafraum je Flanke 1,2 / 2,2; erste Berührung durch den Gegner 53 % / 64 %; Schuss in 4 s danach 15,8 % / 28,8 %, Tor in
4 s 3,0 % / 5,9 %. Ursache: Beim Flankenwert des Stils > 0,7 flankt der Außen zu 75 % sofort (`ai/decide.js`), auch ohne Abnehmer – die
Abnehmer-Prüfung (`crossTarget`) galt bisher nur mit dem Befehl „Über außen“ (Abschnitt 15).

Teile (Spielwerte, nur Großfeld, nur Mannschaften mit Spielstil Flügelspiel – der Befehl „Über außen“ hat `WIDE_ROUTE`). Gemessen
(Skript `pairs`, 200 Paare, Stil Flügelspiel gegen ausgewogen, Seiten im Wechsel; an − aus):

| Teil | Tore | Gegentore | Schüsse | Flanken | ohne Abnehmer | Schüsse nach Flanke |
|---|---|---|---|---|---|---|
| `wait` – Flanke nur mit Abnehmer im Strafraum | +0,29* | −0,03 | +1,28* | −2,25* | −2,77* | +0,09 |
| `run` – der 8er rückt nach (zusätzlich zu `wait`) | +0,02 | −0,19 | +0,26 | +0,12 | −0,05 | +0,10 |

Bezug: ausgewogen mit denselben Seeds 1,60 Tore, 11,4 Schüsse, 4,6 Flanken. Mit `wait` liegt das Flügelteam gleichauf (1,64 Tore,
10,6 Schüsse) und flankt weiter mehr (6,5). `wait` an (Nutzerentscheid), `run` ohne gesicherte Wirkung aus, Code bleibt. Test
`tests/fluegelumbau.test.js`.

## 24. Großer Umbau Doppelpass (`COMBO_ORDER.safe`, `.line` in `combos.js`, aus, ROADMAP 55)

Diagnose (Skript `returndiag`, 60 Spiele Großfeld, Befehl „Kombinieren“): 6,1 Rückpässe je Spiel; beim Läufer an 59,5 %, vom Gegner
abgefangen 36,4 % (4–10 m von der Wand, also beim Läufer, 25,8 %; unter 4 m 9,8 %), Abseits 1,1 %. Bei 85 % stand ein Gegner näher als
1,5 m an der Bahn Wand–Läufer. Die Wand prüfte die Bahn nur 0,85 m breit und den Zielpunkt gar nicht.

Teile (Spielwerte, nur mit dem Befehl, nur Großfeld). Gemessen (Skript `pairs`, 200 Paare, Befehl in beiden Armen, an − aus):

| Teil | Tore | Gegentore | Schüsse | Rückpässe | angekommen | abgefangen |
|---|---|---|---|---|---|---|
| `safe` – Bahn 1,4 m frei, kein Gegner näher am Zielpunkt als der Läufer | −0,12 | −0,03 | −0,12 | −2,47* | −1,25* | −1,20* |
| `line` – Wand ≤ 8 m vor der letzten Linie: Lauf 4 m hinter die Linie | −0,05 | −0,01 | −0,48 | +0,48* | +0,24 | +0,23* |

`safe` macht den Rückpass sicherer (60 → 66 % an), aber seltener; Tore bringt beides nicht. Mit `near` und `drive` (Abschnitt 22)
sind vier Ansätze ohne Nutzen gemessen. Beide aus, Code bleibt; ohne Schalter bitgleich.

### 23b. Hinterlaufen für Flügelteams (`WING_REBUILD.av`, `.sprint`, aus)

Diagnose (Skript `ovldiag`, 40 Spiele Großfeld; Flügelteam / ausgewogen): Ballbesitze außen vorn 14,0 / 9,9 je Spiel; dabei steht der
ballseitige Außenverteidiger im Mittel 31 / 36 m hinter dem Ball, vor dem Ball nur in 2,3 / 0,8 % der Fälle; Pass zum Außenverteidiger
0,9 / 0,5 %; Ballverlust 33 / 34 %. Das Hinterlaufen (`offball.js` overlap) kommt nicht an: Die Absicherung in `ai/team.js` hält die
Verteidiger bis 0,35 halbe Länge vor der Mittellinie, und ein Lauf von 30–45 m (Sprint 6–7 m/s) dauert länger als der Angriff (meist
6–7 s, dann Ballverlust) – Verlauf mit Skript `avtrace`.

Teil `av` (Spielwerte): ballseitiger, äußerster Verteidiger eines Flügelteams bei Ball in der gegnerischen Hälfte bis `avGap` 6 m an den
Ball (ausgenommen von der Absicherung), `sprint`: dabei im Sprint. Gemessen (200 Paare, an − aus, zusätzlich zu `wait`):

| Teil | Tore | Gegentore | Schüsse | Flanken | Schüsse nach Flanke |
|---|---|---|---|---|---|
| `av` im Trab | +0,07 | +0,01 | +0,20 | +0,04 | −0,03 |
| `av` mit `sprint` | −0,10 | +0,17 | −0,03 | −0,09 | −0,09 |

Ohne Wirkung, aus, Code bleibt; ohne Schalter bitgleich. Ein echtes Hinterlaufen bräuchte höher stehende Außenverteidiger schon im
Aufbau (mehr Risiko hinten) oder einen langsameren Angriff über außen.

### 23c. Abspiel statt Dribbling zur Grundlinie (`WING_REBUILD.release`, aus)

Diagnose (Skript `widelose`, 40 Spiele Großfeld, Flügelteam): 14 Ballbesitze außen vorn je Spiel, 34 % verloren (ohne `wait` 37 %);
von den Verlusten 46 % nach über 1,5 s am Ball, 30 % Ball ins Aus, 55 % beim Lauf zur Grundlinie; bei 59 % stand bei der Annahme ein
Mitspieler frei (kein Gegner < 3 m, höchstens 20 m weg). Teil `release` (Spielwerte): Wer außen vorn länger als `hold` 1,2 s den Ball
führt, spielt zum freien Mitspieler (`possess.js` safeOption). Gemessen (200 Paare, an − aus): Tore ±0,00, Gegentore −0,01, Schüsse
−0,17, Flanken −0,23, Schüsse nach Flanke −0,18*. Ohne Nutzen, aus, Code bleibt; ohne Schalter bitgleich.
