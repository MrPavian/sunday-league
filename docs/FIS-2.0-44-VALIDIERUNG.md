# FIS 2.0 – Folgeauftrag 8: Validierung gegen den Ausgangsstand

Stand 2026-12-16. Nutzerauftrag Folgeauftrag 8 (`docs/FIS-2.0-FOLGEAUFTRAEGE.md`). **Kein Spielcode geändert.**
Ausgangsstand ist Commit `02dff2b` (Messrahmen `qa-fis` mit Basis, vor dem ersten FIS-Spielcode). Neu ist Commit `0cefb47`
(alle eingeschalteten Schichten bis Folgeauftrag 7). Gleiche Seeds und Kader auf beiden Ständen.

## 1. Vorgehen

| Bereich | Werkzeug | Umfang | alt gemessen |
|---|---|---|---|
| Teamverhalten, Klasse, Stärke, Pressing, Umschalten, Disziplin | `scripts/qa-fis.mjs` (Tests A–I) | 550 Spiele je Format | gespeicherte Basis `tests/fixtures/qa-fis-baseline.json` (an `02dff2b` geschrieben) |
| Raumbesetzung, Laufwege, Kombinationen | `scripts/fis-diag/spacediag.mjs` | 40 Spiele je Format | Arbeitskopie von `02dff2b`, `R=<pfad>` |
| Aktionswahl nach Spielerwert | `scripts/fis-diag/choicediag.mjs` | 60 Spiele je Format | ebenso |
| Entscheidungsqualität beim Pass | `scripts/fis-diag/decdiag.mjs` | 30 Spiele je Format | ebenso (Pfad als Argument) |
| Rechenzeit | `scripts/fis-diag/perfdiag.mjs` | 12 Spiele je Format, zweimal, nacheinander, ohne Nebenlast | ebenso |

Formate: 5er (Ascheplatz, Niveau 1), 7er (Rasenplatz, 1), 9er (Sportplatz, 3), 11er (Großfeld, 5). Zeichen: ! ≥ 2, !! ≥ 3
Standardfehler Unterschied. Herkunft wie im Messrahmen: gezählt (Ereignis), abgeleitet (Positionen/Protokoll), Modell (xG, Druck).
`decdiag` leitet seinen Zonenwert aus den Spielen des jeweiligen Stands ab; „Reue“ und „EV“ sind darum nur innerhalb eines Stands
vergleichbar, der Anteil „beste Wahl“ auch zwischen den Ständen.

## 2. Ergebnisse je Bereich (alt → neu)

### 2.1 Individuelle Unterschiede

| Größe | 5er | 7er | 9er | 11er |
|---|---|---|---|---|
| A Klasse-Effekt (Mittelfeldspieler +0,3 gegen −0,3): Steilpässe | 0,47 → 1,23 ! | 0,45 → 1,47 !! | 1,00 → 3,05 !! | 0,55 → 3,85 !! |
| A Klasse-Effekt: überspielte Linien | 3,28 → 4,85 | 3,38 → 3,40 | 2,42 → 4,10 ! | 1,65 → 3,03 ! |
| A Klasse-Effekt: verlorene Zweikämpfe | +0,10 → −1,03 ! | −0,18 → −1,35 ! | −0,20 → −0,73 | −0,02 → −1,95 !! |
| A Klasse-Effekt: Passquote (Punkte) | 7,4 → 6,0 | 10,8 → 10,9 | 11,0 → 13,1 | 7,0 → 5,7 |
| E Stärke-Effekt (Niveau n+3 gegen n): Zweikampfquote (Punkte) | −1,1 → 19,9 !! | 15,9 → 18,5 | 27,5 → 26,1 | 25,8 → 38,5 !! |
| E Stärke-Effekt: Schüsse | 9,3 → 17,0 !! | 7,1 → 14,7 !! | 14,8 → 19,1 !! | 13,1 → 14,6 |
| E Stärke-Effekt: Tore | 2,40 → 3,00 | 2,10 → 2,83 | 3,23 → 4,80 !! | 3,38 → 5,40 !! |

Aktionswahl nach Wert-Drittel innerhalb der Rolle (schwach / mittel / stark):

| Größe | alt | neu |
|---|---|---|
| 5er Schüsse nach Schusswert | 412 / 453 / 495 | 303 / 366 / 572 |
| 5er Pass kommt an nach Passwert | 62,6 / 67,5 / 65,8 % | 63,0 / 66,3 / 69,6 % |
| 11er Steilpass-Anteil nach Passwert | 10,7 / 10,4 / 10,2 % | 9,3 / 12,2 / 17,1 % |
| 11er Trick gelingt nach Technik | 41 / 55 / 55 % | 28 / 51 / 64 % |
| 11er Verlust nach Passwert | 23,1 / 21,0 / 19,8 % | 19,4 / 19,6 / 17,2 % |

Entscheidungsqualität beim Pass, Anteil „beste Anspielstation gewählt“ (Zufall wäre 15–27 %):

| | 5er | 7er | 9er | 11er |
|---|---|---|---|---|
| alle | 55,7 → 50,4 % | 43,2 → 47,6 % | 36,6 → 41,4 % | 42,1 → 44,5 % |
| Spielverständnis oberes / unteres Drittel, alt | 54,9 / 55,1 % | 42,2 / 40,4 % | 37,6 / 35,3 % | 41,0 / 43,2 % |
| Spielverständnis oberes / unteres Drittel, neu | 52,3 / 48,2 % | 53,8 / 41,0 % | 41,3 / 39,7 % | 44,1 / 39,3 % |

**Befund:** Gute Spieler fallen heute durch Auswahl auf (mehr Steilpässe, mehr Schüsse, mehr überspielte Linien, weniger verlorene
Zweikämpfe); vorher war die Wahl in allen Dritteln fast gleich. Spielverständnis trennt die Passwahl jetzt in allen Formaten in
die richtige Richtung (alt auf dem 11er umgekehrt). Auf dem 5er wählen alle seltener die beste Station als vorher.

### 2.2 Teamverhalten und Spielphilosophien (B, C)

| Größe (Stil minus „ausgewogen“) | 5er | 7er | 9er | 11er |
|---|---|---|---|---|
| Kurzpass: Pässe je Ballbesitz | 0,21 → 0,54 !! | 0,22 → 0,41 ! | 0,11 → 0,41 !! | 0,05 → 0,53 !! |
| Kurzpass: lange Bälle | −0,6 → −0,8 | −1,3 → −0,6 | −2,7 → −4,2 | −1,7 → −6,8 !! |
| Pressing: Abwehrblock kürzer (m) | −2,2 → −1,3 ! | −3,7 → −2,7 !! | −4,8 → −3,9 ! | −6,4 → −6,2 |
| Mauern: lange Bälle | 2,0 → 1,2 | 5,4 → 1,9 !! | 11,7 → 10,4 | 12,4 → 16,1 ! |
| Flügel: Flanken | 1,7 → 2,7 | 1,8 → 3,4 | 3,8 → 5,2 | 4,6 → 3,4 |
| C Befehl „kompakt“: Abstand zum Aufgabenpunkt (m) | −0,26 → −0,17 | −0,55 → −0,93 | −0,52 → −0,62 | −1,26 → −0,85 |

**Befund:** Kurzpass unterscheidet sich jetzt deutlich (Pässe je Ballbesitz, auf dem 11er weniger lange Bälle). Pressing zieht
den Block auf den kleinen Plätzen etwas weniger zusammen als vorher. Die Stile ändern die Tore weiterhin kaum (alle Unterschiede
< 2 SE).

### 2.3 Raumkontrolle und Laufwege (`spacediag`, 40 Spiele, ausgewogen gegen ausgewogen)

| Größe | 5er | 7er | 9er | 11er |
|---|---|---|---|---|
| frei anspielbar (≤ 25 m) | 1,42 → 1,04 | 2,45 → 1,94 | 2,72 → 2,71 | 2,30 → 2,39 |
| davon vor dem Ball | 0,24 → 0,22 | 0,65 → 0,65 | 0,71 → 0,74 | 0,61 → 0,78 |
| eigene Spieler vor dem Ball | 1,04 → 1,06 | 1,84 → 2,07 | 2,52 → 2,61 | 2,69 → 2,91 |
| Korridore besetzt (von 5) | 1,23 → 1,22 | 1,69 → 1,82 | 2,36 → 2,44 | 2,49 → 2,49 |
| Klumpen-Paare (< 5 m) | 0,14 → 0,58 | 0,13 → 0,60 | 0,18 → 0,88 | 0,14 → 0,42 |
| Läufe je Mannschaft und Spiel | 15,7 → 39,0 | 39,0 → 68,8 | 71,0 → 111,8 | 61,6 → 107,5 |
| Hinterlaufen | 0 → 0,6 | 0 → 0,5 | 0 → 0,5 | 0 → 0,3 |
| Dritter Mann | 0,66 → 1,65 | 1,40 → 4,22 | 1,18 → 5,74 | 1,29 → 5,89 |
| Doppelpass | 1,09 → 1,25 | 1,26 → 1,30 | 1,35 → 1,57 | 2,06 → 1,75 |

**Befund:** Mehr Läufe, Hinterlaufen und Dritter-Mann-Aktionen; auf dem 11er mehr Spieler frei vor dem Ball. **Rückschritt:**
Spieler stehen drei- bis fünfmal so oft dicht beieinander (< 5 m), auf 5er und 7er ist seltener jemand frei anspielbar.

### 2.4 Pressing und Umschalten (D, F)

| Größe | 5er | 7er | 9er | 11er |
|---|---|---|---|---|
| Gegendruck nach Ballverlust (Anteil, F) | 24,2 → 35,2 % !! | 34,1 → 47,3 % !! | 32,0 → 45,9 % !! | 47,0 → 54,9 % !! |
| Rückgewinn < 5 s (F) | 49,6 → 53,6 % | 46,6 → 49,0 % | 41,8 → 45,9 % ! | 33,2 → 34,9 % |
| Abschluss < 10 s nach Gewinn (F) | 48,2 → 43,1 % | 39,1 → 38,5 % | 29,9 → 30,7 % | 19,9 → 15,2 % !! |
| Hohes Pressing gegen Kurzpass: hohe Ballgewinne (D) | 2,97 → 4,63 !! | 3,57 → 2,80 | 4,90 → 3,77 ! | 4,77 → 3,00 ! |
| Hohes Pressing gegen Kurzpass: PPDA-artig (D) | 4,10 → 4,62 | 3,56 → 4,65 !! | 4,02 → 5,01 !! | 3,70 → 6,12 !! |
| Hohes Pressing gegen Kurzpass: Tore des Gegners (D) | 1,57 → 1,30 | 1,50 → 1,53 | 1,87 → 1,93 | 1,57 → 0,90 ! |

**Befund:** Gegendruck nach Ballverlust ist in allen Formaten häufiger. **Rückschritt:** Hohes Pressing gewinnt auf 9er und
11er seltener hoch den Ball und lässt mehr Gegnerpässe zu (PPDA höher), obwohl es auf dem 11er weniger Gegentore zulässt.
Konter enden auf dem 11er seltener in einem Abschluss.

### 2.5 Passqualität und Chancen (B ausgewogen, E)

| Größe | 5er | 7er | 9er | 11er |
|---|---|---|---|---|
| Passquote | 66,9 → 64,0 % | 65,6 → 65,4 % | 61,6 → 64,9 % ! | 62,0 → 65,1 % ! |
| Pässe je Ballbesitz | 1,16 → 1,48 !! | 1,22 → 1,45 !! | 1,28 → 1,49 !! | 1,33 → 1,83 !! |
| Steilpässe | 1,13 → 1,97 ! | 1,60 → 3,03 !! | 5,63 → 9,23 !! | 6,50 → 12,33 !! |
| Schüsse je Mannschaft | 14,6 → 12,8 | 11,5 → 12,1 | 14,9 → 16,9 ! | 12,3 → 10,8 |
| xG je Mannschaft | 2,02 → 1,76 | 1,35 → 1,45 | 1,57 → 1,62 | 1,61 → 1,46 |
| Tore je Mannschaft | 1,97 → 1,40 | 1,57 → 1,13 | 1,67 → 1,77 | 1,63 → 1,40 |
| E gewonnene zweite Bälle (`loose`, schwach / stark; offen nach Zweikampf, Block, Verspringer, Kopfball, Parade) | 12,4 / 11,2 → 20,4 / 19,4 % !! | 16,1 / 14,2 → 21,2 / 22,0 % !! | 24,1 / 19,9 → 30,7 / 29,1 % !! | 24,4 / 20,4 → 29,2 / 28,9 % !! |

**Befund:** Mehr Kombinationsspiel (Pässe je Ballbesitz, Steilpässe), auf 9er/11er bessere Passquote. Chancen und Tore bei
gleich starken Mannschaften sind auf 5er und 11er etwas weniger (< 2 SE). Es gibt deutlich mehr zweite Bälle (offene Bälle nach
Zweikampf, Block, Verspringer usw.), +5–9 je Mannschaft und Spiel. Ballverluste je Ballbesitz-Phase (`choicediag`) sind dagegen
gesunken oder gleich (nach Passwert-Drittel schwach/mittel/stark): 5er 19,5/18,2/15,7 → 16,9/16,2/15,8 %,
11er 23,1/21,0/19,8 → 19,4/19,6/17,2 %. *Korrektur 2026-12-16: In der ersten Fassung stand hier fälschlich
„Ballverlust ohne Pass“ – `loose` zählt gewonnene zweite Bälle (`src/sim/analytics.js`).*

### 2.6 Determinismus und Rechenzeit

Determinismus (H): gleicher Seed gibt gleiche Ereignisfolge, mit und ohne Analytics, in allen Formaten.

| ms je Spiel (zwei Durchgänge) | 5er | 7er | 9er | 11er |
|---|---|---|---|---|
| alt | 596 / 526 | 877 / 847 | 1629 / 1548 | 2372 / 2285 |
| neu | 697 / 639 | 1061 / 1077 | 2097 / 2029 | 3575 / 3482 |
| Zunahme | +19 % | +25 % | +30 % | +52 % |

Profil 11er (6 Spiele, Eigenzeit): Mannschaftstaktik `updateTactics` 15,5 %, Freilaufen `supportSpot` 7,7 % (+ `anchor` 1,7 %),
Restverteidigung `restSpot` ~3 %, Bewegung `movePlayer` 9 %, `step` (mit eingebetteten Aufrufen) 19 %. Ein 11er-Spiel braucht
heute auf dieser Maschine ~90 µs je 1/60-s-Schritt.

## 3. Zusammenfassung

**Gemessene Verbesserungen**
- Individuelle Klasse wirkt über die Wahl der Aktion: Steilpässe, Schüsse, überspielte Linien, Zweikämpfe nach Spielerwert.
- Spielverständnis trennt die Passwahl in allen Formaten in die richtige Richtung.
- Stärkere Mannschaften setzen sich deutlicher durch (Zweikampf, Schüsse, Tore).
- Kombinationsspiel: Pässe je Ballbesitz, Steilpässe, Dritter Mann, Hinterlaufen, Läufe.
- Gegendruck nach Ballverlust häufiger; Rückgewinn < 5 s etwas häufiger.
- Kurzpass als Spielphilosophie klar unterscheidbar.
- Determinismus unverändert.

**Gemessene Rückschritte**
- Rechenzeit +19 % (5er) bis +52 % (11er).
- Spieler stehen 3- bis 5-mal so oft dicht beieinander (< 5 m); auf 5er/7er seltener jemand frei anspielbar.
- Mehr zweite Bälle (+5–9 je Mannschaft und Spiel); Ursache vor allem Stochern erobert den Ball (`77f4c7c`, gewollt) und mehr Verspringer/Luftlöcher.
- Hohes Pressing gewinnt auf 9er/11er seltener hoch den Ball (PPDA schlechter).
- 11er: Konter enden seltener in einem Abschluss (19,9 → 15,2 %).
- 5er: beste Anspielstation seltener gewählt (55,7 → 50,4 %).

**Offen**
- Klumpen: Ursache gefunden – Restverteidigung (`1118f72`), die zwei Zusteller standen oft am selben Fleck; siehe Nachtrag.
- Rechenzeit: `updateTactics` und `supportSpot` als erste Kandidaten.
- Stilunterschiede wirken kaum auf Tore; Angriff gegen geordneten Gegner (Aufgabe #19) und Spiel bei Führung (`LEAD`, #35) offen.
- Stärke-Abstand: Niveau n+3 gegen n auf 9er/11er 4,9–5,7 zu 0,1–0,3 Toren – ob das zu deutlich ist, ist nicht gegen echte Daten
  geprüft.
- Darstellung (Folgeauftrag 7) nur an Einzelposen geprüft; Gerätetest steht aus.

## 4. Nachtrag 2026-12-16: Klumpen und zweite Bälle

Messung je Stand mit Commit-Proben (7er, 10 Spiele, Klumpen-Paare < 5 m je Probe am Ball): Sprung 0,22 → 0,62 mit `1118f72`
(Restverteidigung `REST`), davon fast alles Verteidiger–Verteidiger-Paare (7er 0,02 → 0,37, 11er 0,02 → 0,26). Die zwei Zusteller
stellten sich vor die zwei vordersten Gegner; standen diese dicht beieinander, landeten beide am selben Fleck. Neu `REST.spread`:
mindestens 0,5 · halbe Breite Abstand quer, jeder auf seiner Seite (Nutzerentscheid, eingeschaltet).

| Klumpen-Paare | Ausgangsstand | vorher | spread 0,5 |
|---|---|---|---|
| 5er | 0,14 | 0,58 | 0,28 |
| 7er | 0,13 | 0,62 | 0,28 |
| 9er | 0,18 | 0,89 | 0,45 |
| 11er | 0,14 | 0,42 | 0,23 |

qa-fis mit spread 0,5 gegen vorher (550 Spiele je Format): ab 3 SE nur die Abwehr breiter (5er +0,5 m, gewollt); Gegner-xG gleich;
7er Tore ausgewogen 1,13 → 1,87 (z 2,2, xG +0,18 – nicht nachgemessen).

Zweite Bälle: Sprung der Stocher-Ballgewinne 0,2 → 6,3 je Spiel (7er) mit `77f4c7c` (Zweikampf annehmen, Stochern erobert den Ball,
freigegeben); Verspringer 14 → 20 und Luftlöcher 6,8 → 10 je Spiel stiegen schrittweise. Bleibt so (Nutzerentscheid).

