# Taktik-Kern – 04: Phasen-Erkennung (Schritt 3, 2026-12-21, ROADMAP 63)

Ziel: Für jede Mannschaft zu jedem Zeitpunkt die Spielphase bestimmen – nur messen, nichts am Spiel ändern. Grundlage für Schritt 4
(Verhalten je Phase) und Messgröße für die Abnahme.

Code: `src/sim/phases.js` `phaseOf(m, team)`; liest nur, kein Zufall, Spielzustand unberührt (Verlauf in einer WeakMap). Test
`tests/phasen.test.js`: gleiches Spiel mit und ohne Abfrage, beide Mannschaften spiegelbildlich, alle zehn Phasen kommen vor.
Messskript (Scratch) `tk/phases.mjs`.

## 1. Definitionen (Quelle)

Jerome BWC, Stoeckl M, Mackriell B, Dawson CW, Fong DTP, Folland JP (2024): „Contextualised physical metrics: The physical demands vary
with phase of play during elite soccer match play“, Eur J Sport Sci 24(11):1627–1638, doi 10.1002/ejsc.12209,
https://pmc.ncbi.nlm.nih.gov/articles/PMC11534638/ – Stats-Perform-Daten, 1083 Spiele einer großen europäischen Liga, Platz auf
105 × 68 m genormt (= unser Großfeld). Phasen paarweise, nur bei Ball im Spiel:

| Mit Ball | Gegen den Ball | Regel (Quelle) | Anteil an der Nettospielzeit je Mannschaft (Quelle) |
|---|---|---|---|
| Aufbau | Hoher Block | Ball in der eigenen Hälfte | 18,2 % |
| Vorwärtsspiel | Mittelfeldblock | Mittellinie bis Mitte der gegnerischen Hälfte | 12,0 % |
| Letztes Viertel (Chancen) | Tiefer Block | letztes Viertel | 7,1 % |
| Umschalten | Umschalten gegen | ab Ballbesitzwechsel im Spiel, bis Wechsel, Ball aus oder 6 s Besitz; vor den Zonen | 8,9 % |
| Schneller Angriff | Schnelle Abwehr | Ball > 45 m in < 8 s nach vorn (≥ 2 Pässe/Annahmen in der gegnerischen Hälfte), bis 7 s danach; vor allem | 3,8 % |

Mit Ball zusammen 50,0 %, gegen den Ball spiegelbildlich ebenso. Standards bilden in der Quelle keine eigene Phase.

Vereinfachungen im Spiel: Ballbesitz = bestätigter Besitz aus dem Spielprotokoll (0,7 s); „≥ 2 Pässe/Annahmen“ beim schnellen
Angriff = eigene Pässe aus der gegnerischen Hälfte plus Ballführen dort (seit 2026-12-22; vorher fehlte die Bedingung, die Messung
in Abschnitt 2 zählt daher zu viele schnelle Angriffe – Ausgewogen 9,8 statt 5,2 %, `TAKTIK-KERN-05` Abschnitt 8); der schnelle Angriff zählt erst ab Erreichen der 45 m (die Quelle zählt den Lauf mit) – unser Anteil
„schnell“ ist damit eher zu niedrig. Kleinere Plätze: dieselben Anteile der Platzlänge (hergeleitet).

Zusatz (keine Phase, Messgröße): **Gegenpressing-Anteil** = Anteil der Zeit „Umschalten gegen“, in der mindestens 2 eigene Feldspieler
binnen 8 m am Ball sind (Spielwerte); **Rückgewinn ≤ 5 s** = Anteil der Ballverluste im Spiel, nach denen die Mannschaft binnen 5 s
wieder bestätigten Besitz hat.

## 2. Ergebnis

7 Spielweisen × 200 Spiele gegen „Ausgewogen“, Großfeld, Niveau 5, KI-Trainer aus, Abtastung 0,25 s. Anteile in % der Nettospielzeit
für die gemessene Mannschaft. `*` = signifikant anders als „Ausgewogen“ (95 %).

### 2a. Phasenanteile gegen die Quelle

| Phase (mit Ball) | Quelle | Ausgewogen | Offensiv | Konter | Flügel | Kurzpass | Pressing | Mauern |
|---|---|---|---|---|---|---|---|---|
| Aufbau | 18,2 | 9,0 | 8,5* | 7,8* | 8,3* | 9,3 | 8,5* | 8,3* |
| Vorwärtsspiel | 12,0 | 8,3 | 8,1 | 7,4* | 8,3 | 10,3* | 8,6 | 7,5* |
| Letztes Viertel | 7,1 | 3,7 | 4,2* | 3,8 | 4,1* | 4,4* | 4,4* | 3,2* |
| Umschalten | 8,9 | 18,9 | 18,4* | 18,5 | 19,1 | 19,5* | 19,2 | 19,0 |
| Schneller Angriff | 3,8 | 9,8 | 9,8 | 10,0 | 9,7 | 8,8* | 9,4 | 10,5* |

| Phase (gegen den Ball) | Quelle | Ausgewogen | Offensiv | Konter | Flügel | Kurzpass | Pressing | Mauern |
|---|---|---|---|---|---|---|---|---|
| Hoher Block | 18,2 | 8,8 | 10,4* | 9,5* | 9,9* | 8,6 | 9,8* | 9,1 |
| Mittelfeldblock | 12,0 | 8,8 | 7,9* | 8,5 | 8,4 | 8,2* | 7,7* | 8,7 |
| Tiefer Block | 7,1 | 3,9 | 3,5* | 3,7 | 3,8 | 3,1* | 3,3* | 3,8 |
| Umschalten gegen | 8,9 | 19,1 | 19,3 | 19,5 | 18,4* | 19,2 | 19,7* | 19,6 |
| Schnelle Abwehr | 3,8 | 9,8 | 9,9 | 11,3* | 9,9 | 8,6* | 9,4 | 10,3* |

### 2b. Block je Phase (m; Länge/Breite der 10 Feldspieler, Mitte = mittlerer Abstand vom eigenen Tor)

| | Ausgewogen | Offensiv | Konter | Flügel | Kurzpass | Pressing | Mauern | Bezug |
|---|---|---|---|---|---|---|---|---|
| Hoher Block: Länge | 44,4 | 40,2* | 47,1* | 44,3 | 42,3* | 38,2* | 50,6* | – |
| Hoher Block: Mitte | 55,1 | 60,0* | 52,4* | 56,2* | 57,3* | 60,2* | 48,2* | – |
| Mittelfeldblock: Länge | 40,6 | 37,9* | 41,5* | 40,4 | 38,6* | 35,2* | 42,4* | 27,3–29,1 (WM 2022) |
| Mittelfeldblock: Mitte | 37,6 | 40,9* | 34,3* | 37,5 | 39,7* | 42,9* | 32,7* | – |
| Tiefer Block: Länge | 42,8 | 40,6* | 44,8* | 42,8 | 41,2* | 39,9* | 45,6* | – |
| Tiefer Block: Breite | 35,5 | 35,2 | 34,6* | 35,8 | 35,3 | 34,8* | 34,4* | – |
| Tiefer Block: Mitte | 28,4 | 30,4* | 27,4* | 28,4 | 29,4* | 32,0* | 26,7* | – |

Bezug Mittelfeldblock: FIFA WM 2022 (Recherche `TAKTIK-KERN-02` Abschnitt 7).

### 2c. Umschalten und schnelle Angriffe (je Spiel)

| | Ausgewogen | Offensiv | Konter | Flügel | Kurzpass | Pressing | Mauern |
|---|---|---|---|---|---|---|---|
| Ballverluste im Spiel | 32,8 | 33,6 | 34,5* | 31,7* | 32,7 | 34,1* | 34,7* |
| Gegenpressing-Anteil (% Umschalten gegen) | 45,8 | 47,5* | 44,6* | 44,5* | 48,2* | 48,2* | 45,5 |
| Rückgewinn ≤ 5 s (% der Verluste) | 34,3 | 34,7 | 34,9 | 35,8 | 35,5 | 36,6* | 37,6* |
| Schnelle Angriffe | 15,0 | 15,2 | 15,9* | 14,8 | 13,3* | 14,4* | 16,1* |
| davon mit Schuss (%) | 19,4 | 18,4 | 23,2* | 17,5 | 13,4* | 15,4* | 20,6 |

## 3. Befunde

1. **Das Spiel ist im Dauer-Umschalten.** Umschalten und schnelle Phasen nehmen je Mannschaft 28,7 % der Nettospielzeit ein
   (Quelle 12,7 %), geordnete Phasen nur 21 % (Quelle 37,3 %). Aufbau ist halb so häufig wie in der Quelle – das ist dieselbe Lücke
   wie „keine Aufbauangriffe“ (Ist-Messung Befund 4), jetzt mit Bezugswert.
2. **Schnelle Angriffe 2,6-mal so häufig wie real** (9,8 % gegen 3,8 %), obwohl unsere Zählung eher zu niedrig liegt. Lange Bälle über
   45 m in wenigen Sekunden sind der Normalfall – passt zu „lange Bälle sind die stärkste Waffe“ (Ist-Messung Befund 5).
3. **Die Spielweisen ändern die Phasen kaum** (Unterschiede 1–2 Prozentpunkte). Kurzpass hat etwas mehr Vorwärtsspiel und weniger
   schnelle Angriffe, aber nicht mehr Aufbau; Mauern verteidigt nicht mehr im tiefen Block als „Ausgewogen“.
4. **Kein Block ist kompakt:** 35–51 m lang in jeder Phase (Bezug Mittelfeldblock ~28 m). Mauern ist in jeder Phase am längsten; der
   Block wird beim Zurückziehen nicht kürzer, nur tiefer (tiefer Block Mitte 26,7 m gegen 28,4 m).
5. **Pressing verschiebt den Block, ohne ihn zu ordnen:** Pressing steht 5 m höher und ist am kürzesten, verliert aber mehr Bälle und
   gewinnt kaum öfter schnell zurück (+2,3 Punkte).
6. **Gegenpressing gibt es nur nebenbei:** In 45–48 % der Umschaltzeit stehen zwei Spieler am Ball, bei allen Spielweisen fast gleich;
   gut ein Drittel der Ballverluste wird binnen 5 s zurückgewonnen. Eine eigene Spielweise „Gegenpressing“ hat heute nichts, woran sie
   sich unterscheiden könnte.

## 4. Folgerung für Schritt 4

Die Phasenanteile sind eine neue Abnahmegröße: Ein geordnetes Spiel braucht weniger Umschalt- und mehr Aufbauzeit, und die Spielweisen
müssen ihre Phasenanteile sichtbar verschieben (Kurzpass mehr Aufbau, Mauern mehr tiefer Block, Konter mehr schnelle Angriffe).
Zwei Hebel stehen nebeneinander: der kompakte Block gegen den Ball (Befund 4, 5) und die Ballsicherung mit Ball (Befund 1, 2).
