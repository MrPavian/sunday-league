# Taktik-Kern – 05: Kern je Phase (Schritt 4, ab 2026-12-21, ROADMAP 63)

Code: `src/sim/tacticcore.js`, Schalter `TACTIC_CORE` (aus = Spiel bitgleich). Großfeld zuerst (`minFormat: 11`). Nutzerentscheid
2026-12-21: „Beides als Teile nacheinander messen“ – Teil A (kompakter Block gegen den Ball) und Teil B (Ballsicherung im Aufbau)
je mit eigenen Teilschaltern, einzeln gemessen, dann gemeinsam.

Messung je Teil: Phasenprofil (`tk/phases.mjs`, 7 Spielweisen × 200 Spiele gegen „Ausgewogen“, Großfeld, Niveau 5, gleiche Seeds
wie `TAKTIK-KERN-04`), Tore/Gegentore; danach die Zielfelder der Gegenmittel-Matrix.

## 1. Teil A – Diagnose: Wer zieht den Block auseinander?

12 Spiele je Spielweise, Phasen mittel/tief (`tc4/blockdiag.mjs`), Abstand vom eigenen Tor in m:

| | Ausgewogen mittel | Ausgewogen tief | Mauern mittel | Mauern tief |
|---|---|---|---|---|
| Blocklänge (10 Feldspieler) | 41,5 | 42,5 | 42,4 | 44,4 |
| Blocklänge ohne Stürmer | 18,6 | 17,6 | 19,2 | 17,6 |
| Abwehr (Mittel) | 26,3 | 16,8 | 20,4 | 13,8 |
| Mittelfeld | 36,8 | 26,8 | 32,0 | 25,6 |
| Stürmer | 63,3 | 55,2 | 58,6 | 54,1 |
| Stürmer-Ziel (anchor) | 68,0 | 53,0 | 66,5 | 53,0 |

Abwehr und Mittelfeld sind kompakt (Abstand ~10 m). **Die Länge kommt allein von den Stürmern**: Sie stehen 27–38 m vor dem eigenen
Mittelfeld, weil ihr Ziel gegen den Ball an der gegnerischen Kette liegt (`ai/support.js` anchor: Lauern `lurking`, bei Konter/Mauern
zusätzlich `fwdHold`). In 98 % der Proben ist ein Stürmer der vorderste, ein Verteidiger der hinterste Spieler.

## 2. Teil A1 – Stürmer arbeiten im Block mit (`TACTIC_CORE.block`)

In den geordneten Phasen hoch/mittel/tief steht das Ziel eines Stürmers höchstens `gap` = 10 m vor der Höhe des eigenen Mittelfelds
(hergeleitet: Bezug Mittelfeldblock ~28 m minus ~18 m Block ohne Stürmer). `keep`: Konter behält eine Spitze vorn (Spielwert,
Zielbild „Konter: tiefer Block, Spitze für den Konter“).

Erste Probe (12 Spiele): Ziel-Länge 46 → 17 m, tatsächliche Länge aber nur 41,5 → 33,5 m (Ausgewogen, mittel). Die Stürmer laufen mit
5 m/s zurück, sind zu Beginn des geordneten Blocks (6 s nach Ballverlust) aber noch 18–24 m vor ihrem Platz – sie bleiben im
Umschalten vorn. Daher Teilschalter **`retreat`** (aus): Grenze schon im Umschalten gegen den Ball für Stürmer, die weiter als 8 m
vom Ball weg sind (näher: Gegenpressing wie bisher).

### 2a. Messung A1 (7 Spielweisen × 200 Spiele gegen „Ausgewogen“; vorher → nachher, `*` signifikant)

Blocklänge in m (10 Feldspieler) und Umschalt-/Tempowerte in % Nettospielzeit:

| Spielweise | Mittelfeldblock A1 | Mittelfeldblock A1+retreat | Tiefer Block A1 | Tiefer Block A1+retreat | Schnelle Abwehr A1+retreat |
|---|---|---|---|---|---|
| Ausgewogen | 40,6 → 32,3* | 40,6 → 25,9* | 42,8 → 34,4* | 42,8 → 28,7* | 9,8 → 7,9* |
| Offensiv | 37,9 → 29,7* | 37,9 → 23,4* | 40,6 → 33,9* | 40,6 → 29,5* | 9,9 → 8,5* |
| Konter | 41,5 → 40,4* | 41,5 → 40,4* | 44,8 → 44,1* | 44,8 → 42,7* | 11,3 → 10,5* |
| Flügel | 40,4 → 32,8* | 40,4 → 25,7* | 42,8 → 35,2* | 42,8 → 28,3* | 9,9 → 7,9* |
| Kurzpass | 38,6 → 30,9* | 38,6 → 23,1* | 41,2 → 33,0* | 41,2 → 27,8* | 8,6 → 6,8* |
| Pressing | 35,2 → 27,7* | 35,2 → 21,2* | 39,9 → 33,8* | 39,9 → 30,0* | 9,4 → 7,7* |
| Mauern | 42,4 → 35,8* | 42,4 → 29,3* | 45,6 → 37,4* | 45,6 → 31,5* | 10,3 → 8,8* |

Bezug Mittelfeldblock FIFA WM 2022: 27,3–29,1 m. Konter bleibt lang (eine Spitze bleibt vorn, `keep`).

Tore / Gegentore (vorher aus `TAKTIK-KERN-03`, gleiche Seeds):

| Spielweise | vorher | A1 | A1 + retreat |
|---|---|---|---|
| Ausgewogen | 1,46 / 1,68 | 1,50 / 1,48 | 1,24 / 1,41 |
| Offensiv | 1,25 / 1,52 | 1,32 / 1,64 | 1,25 / 1,59 |
| Konter | 1,82 / 1,46 | 1,90 / 1,41 | 1,81 / 1,42 |
| Flügel | 1,55 / 1,32 | 1,40 / 1,40 | 1,34 / 1,14 |
| Kurzpass | 1,40 / 1,23 | 1,21 / 1,20 | 1,43 / 1,19 |
| Pressing | 1,43 / 1,71 | 1,39 / 1,57 | 1,34 / 1,51 |
| Mauern | 1,79 / 1,85 | 1,52 / 1,64 | 1,57 / 1,40 |

Befund: Erst mit `retreat` erreicht der Block die Bezugslänge. Weniger schnelle Angriffe des Gegners, weniger Gegentore – aber auch
weniger Tore insgesamt (Ausgewogen gegen Ausgewogen 3,14 → 2,65 je Spiel). Abnahme 4 („Gesamtwerte bleiben“) braucht hier später
einen Nutzerentscheid oder einen Ausgleich über Teil B. Der Aufbau-Anteil ändert sich nicht (Teil B).

### 2b. Zielfelder der Gegenmittel-Matrix mit A1 + retreat (je 200 Spiele; vorher 120, `TAKTIK-KERN-03`)

Torabstand gegenüber „Ausgewogen“ gegen denselben Gegner (beide Mannschaften mit Schalter), `*` signifikant:

| Zielfeld | Ziel | vorher | A1 + retreat | Passt? |
|---|---|---|---|---|
| Kurzpass gegen Mauern | Stärke | +0,01 | **+0,47*** | ja, gesichert |
| Flügel gegen Mauern | Stärke | −0,03 | +0,01 | knapp |
| Konter gegen Offensiv | Stärke | +0,38 | **+0,79*** | ja, gesichert |
| Konter gegen Pressing | Stärke | +0,12 | **+0,54*** | ja, gesichert |
| Pressing gegen Ausgewogen | Stärke | −0,02 | −0,06 | nein |
| Pressing gegen Kurzpass | Stärke | −0,30 | −0,56* | **nein, gesichert falsch** |
| Offensiv gegen Mauern | Stärke | −0,50* | +0,09 | ja (vorher gesichert falsch) |
| Mauern gegen Konter | Stärke | −0,49* | +0,05 | ja (vorher gesichert falsch) |
| Kurzpass gegen Konter | Schwäche | +0,22 | +0,19 | nein |
| Flügel gegen Pressing | Schwäche | +0,05 | +0,29 | nein |
| Konter gegen Mauern | Schwäche | +0,47 | +0,81* | **nein, gesichert falsch** |
| Konter gegen Kurzpass | Schwäche | +0,31 | +0,67* | **nein, gesichert falsch** |
| Pressing gegen Konter | Schwäche | −0,42 | −0,07 | ja |
| Offensiv gegen Konter | Schwäche | −0,57* | −0,27 | ja |
| Mauern gegen Flügel | Schwäche | +0,17 | +0,02 | nein |
| Mauern gegen Kurzpass | Schwäche | +0,27 | +0,17 | nein |

**8 von 16 in richtiger Richtung (vorher 4), 3 davon gesichert (vorher 1); 3 gesichert falsch (vorher 2).** Konter wird noch stärker:
Seine Spitze bleibt vorn (`keep`), während alle anderen zurückarbeiten – ein Dauersieger (Abnahme 3). Tore je Spiel (Ausgewogen gegen
Ausgewogen) 3,14 → 2,62, Schüsse 10,3 → 8,9 je Mannschaft. Nächste Probe: Konter ohne `keep` (läuft).

### 2c. Konter ohne gehaltene Spitze (`keep: {}`, A1 + retreat, je 200 Spiele)

| Zielfeld | Ziel | keep Konter 1 | keep 0 |
|---|---|---|---|
| Konter gegen Offensiv | Stärke | +0,79* | +0,46* |
| Konter gegen Pressing | Stärke | +0,54* | +0,25 |
| Mauern gegen Konter | Stärke | +0,05 | +0,29 |
| Kurzpass gegen Konter | Schwäche | +0,19 | +0,29 |
| Konter gegen Mauern | Schwäche | +0,81* | +0,44* |
| Konter gegen Kurzpass | Schwäche | +0,67* | +0,42* |
| Pressing gegen Konter | Schwäche | −0,07 | +0,12 |
| Offensiv gegen Konter | Schwäche | −0,27 | −0,01 |

Ohne Spitze bleibt Konter gegen Mauern und Kurzpass gesichert vorn – die gehaltene Spitze ist nicht die Hauptursache. `keep` bleibt
vorerst bei 1 (Zielbild).

### 2d. Der lange Ball (10 Spiele Konter gegen Mauern, hohe Pässe aus der eigenen Hälfte, `tc4b/longdiag.mjs`)

| | Konter Feldspieler | Konter Torwart | Mauern Feldspieler | Mauern Torwart | Bezug |
|---|---|---|---|---|---|
| je Spiel | 22,8 | 7,6 | 25,7 | 7,2 | – |
| erster Kontakt eigen | 50 % | 68 % | 49 % | 74 % | Zielspieler gewinnt 47 % (StatsBomb) |
| Ball nach 3 s eigen | 64 % | 99 % | 67 % | 96 % | zweite Bälle 24,5 % behalten (Lamberts) |
| Schuss binnen 10 s | 34 % | 17 % | 28 % | 8 % | – |
| Tor binnen 10 s | 3,9 % | 2,6 % | 1,9 % | 0 % | – |
| Zielspieler frei (nächster Gegner) | 12,5 m | 7,8 m | 12,5 m | 5,8 m | – |

Quellen: `TAKTIK-KERN-02` Abschnitt 6. Befund: Der lange Ball geht an einen freien Mann (12,5 m), und auch wenn der Gegner den ersten
Kontakt hat, liegt der Ball nach 3 s zu zwei Dritteln wieder beim Angreifer – real umgekehrt. Das ist die Waffe von Konter und Mauern
und der nächste Hebel (Teil C: Zuordnung der Stürmer gegen den Ball, zweite Bälle).

Feiner (8 Spiele, `tc4b/secdiag.mjs`, 283 lange Bälle von Feldspielern): **56 % werden vom Angreifer sauber angenommen** (kein Duell),
Kopfbälle sind selten (10 eigene, 28 des Gegners). Hat der Gegner den ersten Kontakt (99), holt den nächsten Ball zu 59 % wieder der
Angreifer (46 zu 32), meist binnen 10 m. Kern des Problems ist also nicht das Luftduell, sondern der freie Zielspieler.

### 2e. Teil C – Der freie Zielspieler (`tc4b/targetdiag.mjs`, 8 Spiele Konter gegen Mauern)

Sauber angenommene lange Bälle: 145 von 156 durch Stürmer, zentral, 34 m vor dem Tor, **11,6 m vor der letzten Linie**, nächster
Verteidiger 7,2 m; der Verteidiger beim Abspiel meist im hohen Block (70 von 156). Ursachen:

1. **Niemand geht zum Treffpunkt:** Das Kopfballduell gibt es nur bei Flanken (`ai/team.js`). Teil **C1 `aerial`**: bei jedem hohen
   Pass des Gegners (keine Flanke) geht der nächste eigene Feldspieler zum Treffpunkt. Erste Fassung wählte unter den 6 ballnächsten –
   beim Abspiel stehen die beim Passgeber; nachgeschärft: alle Feldspieler.
2. **Niemand deckt den abkippenden Stürmer:** Die Deckungsziele der Verteidiger liegen praktisch nie vor der Linie (82 von 30 400
   Proben ≥ 6 m); `holdLine` zieht alle auf eine Linie. Teil **C2 `step`** (Herausrücken) greift daher kaum – ohne Wirkung.
3. **Loch zwischen Abwehr und Mittelfeld im hohen Block:** Abwehr 37,6 m, Mittelfeld 58,1 m vor dem eigenen Tor (20,5 m; mittel/tief
   ~10 m) – das Mittelfeld deckt weit vorn, die Kette bleibt. Teil **C3 `squeeze`**: Kette höchstens 12 m hinter dem eigenen Mittelfeld.

Proben (10 Spiele Konter gegen Mauern, lange Bälle von Feldspielern; je Teil allein):

| | vorher | C1 (6 ballnächste) | C1 (alle) | C2 | C3 | Bezug |
|---|---|---|---|---|---|---|
| erster Kontakt Angreifer Konter / Mauern | 50 / 49 % | 48 / 41 % | 42 / 39 % | 50 / 48 % | 48 / 47 % | Zielspieler 47 % |
| Ball nach 3 s beim Angreifer | 64 / 67 % | 61 / 61 % | 55 / 58 % | 68 / 66 % | 65 / 61 % | 24,5 % |
| Schuss binnen 10 s (Konter) | 34 % | 26 % | 26 % | 35 % | 34 % | – |

C1 (alle) wirkt am stärksten; C2 ohne Wirkung; C3 verkürzt den Abstand zur Linie nur auf 9,5 m und lässt mehr Raum hinter der Kette
(Tore Konter binnen 10 s 3,9 → 8,1 %). Der Rückgewinn zweiter Bälle bleibt weit über dem Bezug.

## 3. Teil B – Diagnose: Warum ist das Spiel im Dauer-Umschalten?

10 Spiele Großfeld, Ausgewogen gegen Ausgewogen, Schalter aus (`tc4b/lossdiag.mjs`, `spelldiag.mjs`, `loosediag.mjs`, `passdiag.mjs`).

| Größe | Spiel | Bezug |
|---|---|---|
| Ballbesitzphasen je Mannschaft und Spiel | 47,8 | – |
| Pässe je Ballbesitz | 1,88 (im Spiel gewonnen: 1,48) | Premier League 2,84 (Brentford) … 5,12 (Man City), Opta [1] |
| Dauer je Ballbesitz | 6,2 s | ~9,6 s (Premier League 2025/26, Opta [2]) |
| Ballbesitz ohne Pass | 27 % | – |
| Passquote gesamt / flach < 15 m / flach ≥ 15 m / steil / Flanke | 75,5 / 89,2 / 68,9 / 55,2 / 39,7 % | – |
| Pässe mit Gegner < 2,2 m beim Abspiel | 47 % | Serie A ~10,5 % mit anlaufendem Verteidiger < 5 m (StatsBomb, `block.js`) |

[1] https://theanalyst.com/articles/premier-league-2025-26-more-direct-football ·
[2] https://www.premierleague.com/en/news/4426039/opta-analyst-on-long-balls-long-throws-key-tactical-trends-spotted-in-2025-26-season

Wie enden die Ballverluste im Spiel (bestätigt, 10 Spiele)? Letzte Aktion des Verlierers: Pass 275 (abgefangen 146, frei
versprungen 101, Empfänger abgegrätscht 28), Dribbling 156 (abgegrätscht 99, frei 54), Kopfball 45, Schuss/Torwart 91 (keeper).
Der letzte Ballführende vor einem Verlust ohne Abspiel hält den Ball 1,4 s, der nächste Gegner kommt von 4,6 auf 2,9 m heran – und
3,1 Mitspieler stehen frei (kein Gegner binnen 5 m, binnen 30 m).

Befund: Der Ballführende steht fast immer unter Druck (47 % der Pässe mit Gegner < 2,2 m), weil der nächste Verteidiger jeden
Ballführenden anläuft (Jäger, `ai/team.js`). Gegenmittel liegt auf beiden Seiten: mit Ball sichern (B1), gegen den Ball nur auf
Auslöser pressen (A2, Bausteine `BLOCK.hold` vorhanden). Frühere Versuche über das ganze Feld (`BLOCK`, `PRESS_RESIST`,
`FIS-2.0-24`, `FIS-2.0-31`) senkten den Druck, kosteten aber Tore – die Tore entstehen heute fast nur aus Ballgewinnen.

## 4. Teil B1 – Ballsicherung im Aufbau (`TACTIC_CORE.secure`)

In den Phasen Aufbau, Vorwärtsspiel und Umschalten (eigener Ball): Kommt ein Gegner heran (`pressComing`), entscheidet der
Ballführende sofort (0,15 s); bedrängt spielt er mit Chance k den sicheren freien Mitspieler an (`possess.js safeOption`).
k je Grundspielweise (Spielwerte): Kurzpass 1; Ausgewogen, Flügel, Offensiv, Pressing 0,7; Konter, Mauern 0,4. Letztes Drittel frei.
„Umschalten“ gehört dazu: Ballbesitz im Spiel dauert im Mittel 5,5 s, die meisten liegen ganz in den ersten 6 s nach Ballgewinn –
nur mit Aufbau/Vorwärtsspiel griff der Schalter kaum (10 Spiele: Pässe je Ballbesitz 1,88 → 2,14).
**Seit 2026-12-25 eingeschaltet, ohne „Umschalten“** (`TAKTIK-KERN-13-AUFBAU.md`).

Probe (10 Spiele, Ausgewogen): Pässe je Ballbesitz 1,88 → 2,42, Dauer 6,2 → 6,5 s; Verluste durch Abgrätschen 128 → 39, aber
abgefangene Pässe 149 → 187; Verluste im Spiel ohne Schuss −8 %.

### 4a. Messung B1 allein (7 × 200 Spiele gegen „Ausgewogen“, `*` signifikant)

| Spielweise | Aufbau | Vorwärtsspiel | Umschalten | Schneller Angriff | Ballverluste je Spiel | Tore / Gegentore (vorher → B1) |
|---|---|---|---|---|---|---|
| Ausgewogen | 9,0 → 10,5* | 8,3 → 8,9* | 18,9 → 17,0* | 9,8 → 10,0 | 32,8 → 28,5* | 1,46/1,68 → 1,31/1,31 |
| Offensiv | 8,5 → 9,4* | 8,1 → 8,8* | 18,4 → 16,9* | 9,8 → 9,6 | 33,6 → 30,9* | 1,25/1,52 → 1,35/1,52 |
| Konter | 7,8 → 8,2 | 7,4 → 7,9* | 18,5 → 17,1* | 10,0 → 10,1 | 34,5 → 31,9* | 1,82/1,46 → 1,86/1,49 |
| Flügel | 8,3 → 9,7* | 8,3 → 9,3* | 19,1 → 16,9* | 9,7 → 9,8 | 31,7 → 28,7* | 1,55/1,32 → 1,24/1,46 |
| Kurzpass | 9,3 → 11,6* | 10,3 → 10,9* | 19,5 → 17,6* | 8,8 → 8,4* | 32,7 → 30,5* | 1,40/1,23 → 1,42/1,39 |
| Pressing | 8,5 → 9,6* | 8,6 → 9,8* | 19,2 → 16,8* | 9,4 → 9,5 | 34,1 → 30,2* | 1,43/1,71 → 1,47/1,67 |
| Mauern | 8,3 → 8,9* | 7,5 → 8,2* | 19,0 → 17,3* | 10,5 → 10,4 | 34,7 → 31,7* | 1,79/1,85 → 1,67/1,67 |

Bezug (Jerome et al. 2024): Aufbau 18,2 %, Umschalten 8,9 %, schneller Angriff 3,8 %. B1 wirkt in die richtige Richtung und trennt
die Spielweisen (Kurzpass am meisten Aufbau), schließt die Lücke aber nur zu einem Sechstel. Schnelle Angriffe bleiben bei ~10 %.

### 4b. Schnelle Angriffe – Herkunft (8 Spiele, Ausgewogen, `tc4b/fastdiag.mjs`)

14,9 je Mannschaft und Spiel. Erster Pass: Torwart aus der eigenen Hälfte 46 %, Verteidiger 27 %, Mittelfeld 23 %; mit hohem Ball 68 %,
nur flach 22 %; Start Standard (Abstoß) 45 %, Torwart 21 %, Ballgewinn 33 %; 49 % mit nur einem Pass. **Messfehler:** Die Quelle
verlangt mindestens zwei Pässe/Annahmen in der gegnerischen Hälfte; ohne diese Bedingung zählt jeder lange Abstoß, der weit fliegt,
als schneller Angriff. `phases.js` bekommt die Bedingung nach den laufenden Messungen (sie lesen die Phasen), danach wird neu gemessen.

## 5. Teil A2 – Pressing nach Spielweise und Auslöser (`TACTIC_CORE.press`)

Pressende (10 Spiele, `tc4b/pressdiag.mjs`): Bei 87 % der Pässe unter Druck ist der Druckmann der Jäger (keine Teamaufgabe). Mit A2
stellt der Jäger in den geordneten Phasen nur (6 m torseitig, Bewegung aus `BLOCK.hold`), solange der Ball vor der Pressinglinie der
Spielweise liegt – Pressing überall, Offensiv bis zum gegnerischen Drittel, Ausgewogen/Kurzpass/Flügel in der eigenen Hälfte,
Konter/Mauern im eigenen Drittel (Spielwerte nach Zielbild); Auslöser Seitenlinie, Rücken zum Tor, verunglückte Annahme.

Probe (10 Spiele, Ausgewogen): A2 allein ändert den Druck nicht (47 %) – der Ballführende dribbelt auf den stellenden Jäger zu.
A2 + B1: Pässe unter Druck 47 → 33 %, Pässe je Spiel 1859 → 2193, Ballbesitz 6,2 → 6,4 s.

## 6. Messung A2 allein und A1 + retreat + A2 + B1 zusammen (7 × 200 Spiele gegen „Ausgewogen“, `*` signifikant)

A2 allein: keine nennenswerte Wirkung (Phasen ±0,5 Punkte, Tore im Rauschen) – wie in der Probe.

Zusammen (A1 + retreat + A2 + B1):

| Spielweise | Aufbau | Vorwärtsspiel | Umschalten | Schneller Angriff | Mittelfeldblock m | Ballverluste | Tore / Gegentore |
|---|---|---|---|---|---|---|---|
| Ausgewogen | 9,0 → 9,8* | 8,3 → 9,7* | 18,9 → 18,6 | 9,8 → 8,1* | 40,6 → 25,7* | 32,8 → 29,7* | 1,46/1,68 → 0,96/1,12 |
| Offensiv | 8,5 → 8,7 | 8,1 → 9,6* | 18,4 → 18,5 | 9,8 → 7,8* | 37,9 → 23,2* | 33,6 → 30,4* | 1,25/1,52 → 0,98/1,24 |
| Konter | 7,8 → 7,4 | 7,4 → 7,3 | 18,5 → 18,1 | 10,0 → 9,1* | 41,5 → 39,1* | 34,5 → 32,1* | 1,82/1,46 → 1,75/1,24 |
| Flügel | 8,3 → 8,9* | 8,3 → 10,4* | 19,1 → 18,7 | 9,7 → 8,0* | 40,4 → 25,4* | 31,7 → 29,4* | 1,55/1,32 → 1,06/1,15 |
| Kurzpass | 9,3 → 10,6* | 10,3 → 10,7 | 19,5 → 19,4 | 8,8 → 6,5* | 38,6 → 22,9* | 32,7 → 31,1* | 1,40/1,23 → 1,16/1,24 |
| Pressing | 8,5 → 9,2* | 8,6 → 10,1* | 19,2 → 18,6* | 9,4 → 7,9* | 35,2 → 21,3* | 34,1 → 31,0* | 1,43/1,71 → 1,16/1,33 |
| Mauern | 8,3 → 8,8* | 7,5 → 9,3* | 19,0 → 19,3 | 10,5 → 8,3* | 42,4 → 28,4* | 34,7 → 32,5* | 1,79/1,85 → 1,30/1,26 |

Befund: Der Block wird real kompakt, schnelle Angriffe und Ballverluste gehen zurück – aber **Tore je Spiel fallen um ein Drittel**
(Ausgewogen gegen Ausgewogen 3,14 → 2,08), der Aufbau wächst kaum (9,0 → 9,8 % statt 18,2 %), Umschalten bleibt bei ~18,6 %
(mit B1 allein 17,0 %), und **Konter bleibt vorn** (1,75 Tore gegen 0,96 bei Ausgewogen).

## 7. Zwischenstand und Zielkonflikt

Die Abwehr-Teile wirken (Block 26 statt 41 m, wie WM 2022), die Ballsicherung wirkt in Maßen. Was fehlt, ist der Angriff gegen den
geordneten Block: Tore entstehen heute fast nur aus Ballgewinnen und langen Bällen auf freie Stürmer. Wird das abgestellt, ohne dass
Aufbau und letztes Drittel Chancen erspielen, sinken die Tore (wie schon in `FIS-2.0-24`, `FIS-2.0-31`). Die Langen-Ball-Teile C1–C3
senken den Vorteil von Konter/Mauern nur teilweise (C1 am stärksten).

Alle Teile bleiben aus (`TACTIC_CORE.on: false`, Spiel bitgleich). Nutzerentscheid 2026-12-22: „Angriff gegen Block bauen“.

## 8. Teil D – Angriff gegen den geordneten Block: Diagnose (2026-12-22)

Vorab Messfehler behoben (`phases.js`): Der schnelle Angriff verlangt jetzt wie die Quelle mindestens 2 Pässe/Annahmen in der
gegnerischen Hälfte. Ausgewogen (8 Spiele): schnelle Angriffe 9,8 → 5,2 % (Quelle 3,8 %), Vorwärtsspiel 8,3 → 10,4 %, Umschalten
18,9 → 20,6 %. Spiel bitgleich (die Phasen wirken nur bei eingeschaltetem Kern).

Kern-Abwehr für die Diagnose: A1 + retreat, A2, B1, C1 (`tc4d/*.mjs`, 10–12 Spiele Ausgewogen gegen Ausgewogen).

| Geordneter Angriff (je Mannschaft und Spiel) | ohne Kern | mit Kern-Abwehr |
|---|---|---|
| Anzahl | 27,4 | 28,2 |
| Pässe je Angriff | 2,67 | 3,57 |
| bis in den Strafraum | 37,1 % | 30,8 % |
| mit Schuss | 22,2 % | 16,9 % |
| Ende durch Abfangen / Abgrätschen | 17,6 / 13,4 % | 30,2 / 4,1 % |
| Tore / xG | 0,67 / 0,80 | 0,75 / 0,77 |

Die Tore aus geordnetem Spiel bleiben mit der Kern-Abwehr gleich – verloren gehen die Tore aus Umschalten und langen Bällen.
Schüsse nach Vorlage (mit Kern): Dribbling/Abpraller 1,67 je Spiel (xG 0,12), flacher Querpass 1,17 (0,19), Steilpass flach 0,75
(0,12), Flanke 0,42 (0,40).

Ballverluste im geordneten Angriff: Quer- und Rückpässe im Mittelfeld kommen nur zu 72–73 % an. Abgefangen werden sie, wenn der
nächste Gegner 1,6 m am Passweg und 3,6 m am Empfänger steht (angekommen: 3,2 / 7,7 m); zwei Drittel haben ein festes Ziel (B1
`safeOption` u. a.), der Pass unter Druck ohne freie Option kommt nur zu 46 % an. Weder stärkere Gewichtung des Passwegs
(`PASS_SAFETY.k` 1,4 → 5: 80 → 82 %) noch ohne Übersichts-Rauschen (`PASS_READ.k` 0) ändert das.

**B2 `secure.strict`** (aus): sichere Station nach dem Abfangmodell (`passRisk` ≤ 0,25, Empfänger 4 m frei, in der eigenen Hälfte
auch der Torwart). Abgefangene sichere Pässe 12,8 → 7,4 %, aber steriler: Pässe je Angriff 3,57 → 4,13, Strafraum 30,8 → 24,1 %,
xG 0,77 → 0,49.

Zwischenlinienraum (Gegner-Abwehr bis -Mittelfeld, mit Kern-Abwehr): Abstand 14,9 m, im Mittel 2,2 eigene Spieler darin, in 69 % der
Proben einer frei (≥ 3 m); ein Drittel der Pässe im Aufbau geht zu ihm. Die Progression fehlt also nicht.

### Befund: Takt des Spiels gegen echte Struktur

Ein Großfeldspiel dauert 2 × 300 s (`PITCH_HALVES`), die Premier League hatte 2024/25 2,93 Tore je 90 Minuten
([premierleague.com](https://www.premierleague.com/en/news/4322877)). Für ~3 Tore in 10 Minuten Spielzeit braucht das Spiel etwa die
neunfache Chancendichte je Minute. Bisher liefern sie Ballverluste, Umschalten und lange Bälle auf freie Stürmer. Mit echter Struktur
(kompakter Block, Ballsicherung, Kopfballduell) sinkt die Dichte – ein geordneter Angriff braucht Zeit. Geordnete Angriffe sind je
Ballbesitz schon ergiebiger als real (17 % mit Schuss). Die Abnahme 4 („Gesamtwerte bleiben“) und echte Phasenanteile schließen sich
bei 10 Minuten Spielzeit gegenseitig aus. Entscheidung beim Nutzer.

## 9. Kompakter Block im 2×4-min-Format: erster Kandidat (2026-12-23, Audit P0-3; eingeschaltete Fassung in Abschnitt 11)

Großfeld, zufällige Spielweisen, First Touch und Kontaktfläche an. Der Block für alle (A1 + retreat) kostet Tore (2,58 → 2,21) und
macht mehr Spiele knapp (26,8 → 35,0 % mit 0 oder 1 Tor, 6+ Tore 4,8 → 2,1 %). Umschalten (`TRANSITION`) gleicht das nicht aus
(2,23–2,33 Tore). Kein Block mit gap 16 oder near 20 war besser.

### Ursache: Die Spielweisen wirkten verkehrt herum

Tore je Spiel je Paarung (je 120 Spiele, Offensiv heute 240, SE ~0,15):

| Paarung | bisher | Kandidat | 0/1 Tor | 6+ Tore |
|---|---|---|---|---|
| Mauern – Mauern | 3,43 | 3,04 | 16 → 22 % | 15,0 → 5,0 % |
| Konter – Mauern | 3,48 | 2,75 | 10 → 18 % | 12,5 → 2,5 % |
| Ausgewogen – Ausgewogen | 2,58 | 2,33 | 24 → 32 % | 4,2 → 3,3 % |
| Pressing – Pressing | 2,82 | 3,28 | 25 → 12 % | 5,8 → 9,2 % |
| Offensiv – Offensiv | 2,39 | 3,15 | 34 → 15 % | 2,1 → 8,3 % |

Herkunft (120 Spiele): Offensiv schoss viel (21,0 je Spiel), aber überhastet – 10,8 % Tore je Schuss, nach Ballgewinn gegen offene
Abwehr 6,8 % (Ausgewogen 14,0 / 17,1 %). Grund: `STYLES.offensiv.shoot` 2 senkt die Schwelle in `SHOT_VALUE` um 30 %.
Schussfreude 2 / 0 / −1: 2,39 / 2,77 / 3,12 Tore (240 Spiele je Wert, ohne Kern).

### Bausteine

1. Block (A1 + retreat) für alle; `front`: Bei Offensiv und Pressing bleiben die Stürmer in den Phasen hoch und Umschalten vorn.
2. `keep` leer: Mit einer Spitze vorn gewann Konter gegen alle (+0,51 Tore je Spiel), ohne +0,18 (gegen Mauern −0,21; 400 Spiele).
3. `aerial` (C1) an: kostet keine Tore (2,59 → 2,74), Außenseiter gewinnen eher (24,6 → 30,5 %, im Rauschen).
4. `SHOT_VALUE.min` 0,10 → 0,12: hebt die Tore; 0,14 wäre zu viel (3,28 Tore, nur 14 % knappe Spiele). Fernschüsse (ab 16,5 m)
   12,9 → 8,7 je Spiel, Anteil 70 → 60 % (Premier League 2024/25: 8,3 von außerhalb des Strafraums, 31,7 %,
   [Opta](https://theanalyst.com/articles/premier-league-2024-25-shot-data)); Schüsse gesamt 18,5 → 14,5.
5. `STYLES.offensiv.shoot` 2 → 0: Offensiv −0,31 → +0,01 je Spiel gegen alle anderen (−1 wäre +0,31). Auf Parkplatz, Halle, Rasen-
   und Sportplatz ändert die Schussfreude die Tore nicht (je 200 Spiele, 2 gegen −1).

### Ergebnis (dieselben 800 Spiele)

| | bisher | Kandidat |
|---|---|---|
| Tore (SD) | 2,71 (1,58) | 2,71 (1,60) |
| 0 oder 1 Tor | 24,5 % | 24,5 % |
| Remis | 22,1 % | 23,8 % |
| Abstand 3+ / 4+ | 16,2 / 7,0 % | 16,1 / 5,8 % |
| 5+ / 6+ Tore | 12,4 / 5,1 % | 12,2 / 5,0 % |
| Außenseiter gewinnt | 26,9 % | 32,5 % |

Tordifferenz je Spielweise (SE ~0,12): Konter +0,20 → +0,24, Mauern −0,01 → +0,15, Kurzpass +0,13 → +0,02, Ausgewogen −0,07 → −0,02,
Flügel +0,09 → −0,05, Offensiv −0,13 → −0,07, Pressing −0,22 → −0,26.

Blocklänge gegen Ausgewogen (40 Spiele, Mittelfeldblock / tiefer Block; WM 2022 27–29 m):

| Spielweise | bisher | Kandidat | schnelle Angriffe (Quelle 3,8 %) |
|---|---|---|---|
| Ausgewogen | 41,9 / 43,9 m | 26,0 / 25,4 m | 5,3 → 3,1 % |
| Offensiv | 40,3 / 41,7 m | 33,5 / 32,3 m | 5,1 → 3,3 % |
| Konter | 44,7 / 47,2 m | 28,9 / 25,7 m | 5,5 → 2,4 % |
| Pressing | 36,7 / 41,2 m | 31,3 / 32,3 m | 4,8 → 2,7 % |
| Mauern | 46,1 / 49,7 m | 30,4 / 27,3 m | 4,8 → 2,5 % |

Offen: Pressing bleibt hinten (400 Spiele: −0,01 → −0,20; Block mild oder aus, Linie tiefer, ohne Kopfballduell: alles gleich) –
gehört zu Audit P1 „Pressing je Spielweise“.

## 10. Teil C4 – Kette bleibt nach Ballverlust zusammen (`TACTIC_CORE.stay`, 2026-12-23)

Nutzerentscheid 2026-12-23: Das Paket aus Abschnitt 9 erst einschalten, wenn die Kette kurz nach Ballverlust besser hält. Der
Kandidat aus Abschnitt 9 machte sie dort länger (Abstand vorderster–hinterster Verteidiger ab 3 s nach dem Verlust 10,0 → 11,9 m,
96 Spiele).

### Diagnose (48 Spiele, Phase Umschalten gegen den Ball)

- Die Laufziele der Kettenspieler liegen auf einer Linie (1,6 m Unterschied) – die Zuordnung stimmt.
- Wer beim Verlust vorn stand, sprintet schon zurück (> 6 m/s, Kraft 0,84), hat aber rund 17 m aufzuholen. `LINE_DROP`
  (`FIS-2.0-39`) hilft deshalb nicht.
- In gut einem Drittel der Momente ist der vorderste Verteidiger Jäger oder Absicherer am Ball, die übrigen stehen ~20 m dahinter:
  Abstand 18 m.

### Lösung

Kurz nach dem Ballverlust (Phase `umschaltenGegen`, Ball nicht vor dem eigenen Tor) geht zuerst das Mittelfeld zum Ball und sichert ab;
ein Verteidiger nur, wenn er `k` m näher ist als jeder andere (Spielwert 8).

| Fassung | Kette nach Ballverlust (48 Spiele) | Tore je Spiel | 0/1 Tor | 5+ Tore |
|---|---|---|---|---|
| bisher (Version 173) | 10,2 m | 2,71 | 24,5 % | 12,4 % |
| Abschnitt 9 ohne C4 | 10,8 m | 2,71 | 24,5 % | 12,2 % |
| C4 in allen Phasen, k 5 / 8 | 9,4 / 8,6 m | 2,29 / 2,19 | 34 / 35 % | 8,4 / 6,4 % |
| C4 nur nach Ballverlust, k 5 (400 Spiele) | 9,8 m | 2,56 | 25,5 % | 11,2 % |
| C4 nur nach Ballverlust, k 8 (400 Spiele) | 9,0 m | 2,42 | 31,0 % | 9,8 % |
| **C4 nur nach Ballverlust, k 8, `SHOT_VALUE.min` 0,13** | – | **2,65** | **27,1 %** | **14,4 %** |

Der Druck auf den Ballführenden bleibt gleich (nächster Gegner < 5 m: bisher 73 %, Abschnitt 9 77 %, mit C4 76 %).

### Fassung mit C4 gegen bisher (dieselben 800 Spiele)

| | bisher | mit C4 |
|---|---|---|
| Tore (SD) | 2,71 (1,58) | 2,65 (1,68) |
| 0:0 / 0 oder 1 Tor | 5,5 / 24,5 % | 7,5 / 27,1 % |
| Remis | 22,1 % | 25,4 % |
| Abstand 3+ / 4+ | 16,2 / 7,0 % | 15,2 / 3,4 % |
| 5+ / 6+ Tore | 12,4 / 5,1 % | 14,4 / 5,2 % |
| Außenseiter gewinnt | 26,9 % | 27,2 % |

Tordifferenz je Spielweise (SE ~0,12): Konter +0,20 → +0,38, Offensiv −0,13 → +0,07, Mauern −0,01 → +0,01, Flügel +0,09 → −0,03,
Kurzpass +0,13 → −0,03, Ausgewogen −0,07 → −0,08, Pressing −0,22 → −0,32.
Kette mit C4 (96 Spiele, ab 3 s nach dem Verlust): nach Ballverlust 10,0 → 8,8 m, Mittelfeldblock 8,9 → 7,0 m.

## 11. Pressing und Konter angeglichen (2026-12-23)

Nutzerentscheid nach Abschnitt 10: erst Pressing (−0,32) und Konter (+0,38) angleichen. Messung: Spielweise gegen zufällige andere,
je 200 Spiele, Tore und Chancenwert (`chances.js` `shotXg`; SE Chancenwert ~0,05, Tore ~0,1).

### Pressing

Diagnose: „Hohes Pressing“ hatte `press`, aber kein `pressZone: 'high'` – Anspielstationen zustellen (`HIPRESS`), Pässe vorausahnen
(`ANTICIPATE.pass`) und der zweite Mann aus 14 m gab es nur mit dem Befehl „Pressing hoch“. Druck am Ball in der gegnerischen Hälfte
wie Ausgewogen (31 %), dafür Kette 7,5 m höher, freie Schüsse des Gegners 4,3 statt 2,2, Restkraft 48 statt 64 %.

| Fassung | Chancenwert-Differenz | Tordifferenz |
|---|---|---|
| wie Abschnitt 10 | −0,18 | −0,34 (400 Spiele −0,31) |
| `pressZone` high | +0,09 | −0,15 (400 Spiele −0,27) |
| … und `tire` 1 | +0,20 | +0,10 |
| … und `line` 0 | +0,14 | −0,03 |
| **`pressZone` high, `tire` 1,18** (wie der Befehl „Pressing hoch“), 400 Spiele | **+0,11** | **+0,04** |
| … und `line` 0,06, 400 Spiele | +0,25 | +0,23 |

### Konter

Einzeln auf den Wert von Ausgewogen gestellt (Ausgangswert Chancenwert +0,36): Staffelung und Breite +0,13, `shoot` 0 +0,21, `forward`
+0,27, `fwdHold` +0,28, `long` +0,31, `line` 0 +0,53, Passspiel +0,42, `push` 0,1 +0,27. Die Kette stand nur 1,5 m tiefer als bei
Ausgewogen, obwohl die Spielweise „tief stehen“ heißt; tiefer schwächt. `line` −0,14 → −0,2: Kette 30,5 → 27,9 m vor dem eigenen Tor,
Chancenwert +0,18, Tore +0,15 (Spielwert, knapp über Mauern −0,22).

### Fassung mit Schwelle 0,13 (dieselben 800 Spiele; eingeschaltet ist 0,12, Abschnitt 12)

| | bisher (Version 173) | Schwelle 0,13 |
|---|---|---|
| Tore (SD) | 2,71 (1,58) | 2,60 (1,56) |
| 0:0 / 0 oder 1 Tor | 5,5 / 24,5 % | 7,5 / 25,8 % |
| Remis | 22,1 % | 27,4 % |
| Abstand 3+ / 4+ | 16,2 / 7,0 % | 15,2 / 3,6 % |
| 5+ / 6+ Tore | 12,4 / 5,1 % | 11,6 / 4,1 % |
| Außenseiter gewinnt | 26,9 % | 25,9 % |

| Tordifferenz je Spiel (SE ~0,12) | bisher | Schwelle 0,13 |
|---|---|---|
| Ausgewogen | −0,07 | −0,09 |
| Offensiv | −0,13 | +0,02 |
| Konter | +0,20 | +0,15 |
| Flügel | +0,09 | −0,06 |
| Kurzpass | +0,13 | −0,10 |
| Pressing | −0,22 | −0,06 |
| Mauern | −0,01 | +0,14 |

Kleine Plätze (nur die Spielweisen wirken dort, je 200 Spiele, SE ~0,15), Tordifferenz vorher → nachher (Tore je Spiel):

| Platz | Pressing | Konter |
|---|---|---|
| Parkplatz | +0,26 → +0,16 (2,54 → 2,82) | +0,34 → +0,01 (2,57 → 2,71) |
| Halle | +0,23 → +0,27 (3,21 → 3,06) | +0,21 → −0,01 (2,71 → 2,90) |
| Rasenplatz | +0,01 → +0,32 (3,85 → 4,22) | +0,12 → +0,36 (3,92 → 4,13) |
| Sportplatz | −0,12 → −0,01 (3,80 → 4,41) | +0,67 → +0,57 (4,08 → 4,11) |

Offen: Konter auf dem Sportplatz zu stark (schon vorher), hohe Siege (4+) seltener.

## 12. Schüsse und Ecken: Schwelle 0,12, Paket eingeschaltet (Nutzerentscheid 2026-12-24)

Der volle Testlauf fand einen Nebeneffekt, den der Vergleich von Toren und Ergebnissen nicht zeigte: Mit Schwelle 0,13 fielen die Ecken
auf dem Großfeld von 2,38 auf 1,23 je Spiel und die Schüsse von 16,2 auf 11,2 (96 Spiele, `tests/corners.test.js` schlug an).

| Schwelle `SHOT_VALUE.min` | Schüsse | Ecken (96 Spiele, SE ~0,14) | Tore | 0/1 Tor | 5+ Tore |
|---|---|---|---|---|---|
| Version 173 (0,10, ohne Paket) | 16,2 | 2,38 | 2,70 | 25,0 % | 11,5 % |
| 0,10 | 14,6 | 2,17 (48 Spiele) | 2,33 | 30,8 % | 9,0 % |
| 0,11 | 12,7 | 1,91 | 2,47 (800 Spiele 2,38) | 28,0 % | 9,8 % |
| **0,12** | **12,0** | **1,62** | **2,55** | **26,8 %** | **12,5 %** |
| 0,13 | 11,2 | 1,23 | 2,60 | 26,0 % | 10,2 % |

Tore und Verteilung: dieselben 400 Spiele. 0,12 hält knappe und torreiche Spiele und kostet weniger Ecken.

Eingeschaltete Fassung über dieselben 800 Spiele wie in Abschnitt 11:

| | Version 173 | eingeschaltet (0,12) |
|---|---|---|
| Tore (SD) | 2,71 (1,58) | 2,53 (1,52) |
| 0:0 / 0 oder 1 Tor | 5,5 / 24,5 % | 8,4 / 27,1 % |
| Remis | 22,1 % | 26,8 % |
| Abstand 3+ / 4+ | 16,2 / 7,0 % | 15,8 / 4,5 % |
| 5+ / 6+ Tore | 12,4 / 5,1 % | 11,9 / 2,9 % |
| Außenseiter gewinnt (394 ungleiche Spiele) | 26,9 % | 26,6 % |

| Tordifferenz je Spiel (SE ~0,12) | Version 173 | eingeschaltet (0,12) |
|---|---|---|
| Ausgewogen | −0,07 | −0,11 |
| Offensiv | −0,13 | +0,01 |
| Konter | +0,20 | −0,01 |
| Flügel | +0,09 | −0,10 |
| Kurzpass | +0,13 | −0,10 |
| Pressing | −0,22 | +0,22 |
| Mauern | −0,01 | +0,09 |

Es fallen etwas weniger Tore (−0,18, 2,3 Standardfehler), sehr hohe Ergebnisse (6+) sind seltener.

Ursache: Fast alle Ecken entstehen im Spiel aus Paraden. Geblockt werden nur 2 % der Schüsse (echt 27 %), und Klärungen vor dem eigenen
Tor gehen nie ins Toraus (echt kommen so zwei Drittel der Ecken zustande). Zahlen, Quelle und Proben: `AUDIT-REALISM-2.0.md` Punkt 7b.
Nächster Schritt: öfter in den Strafraum spielen.
