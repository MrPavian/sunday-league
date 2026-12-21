# Taktik-Kern – 02: Recherche (2026-12-21, ROADMAP 63)

Auftrag (Nutzer): „Recherchiere alles, was du zu diesen ganzen Themen finden kannst“ – Pressing, Gegenpressing, Pressingfallen,
individuelle Klasse, Taktiken, Formationen. Quellen sind angegeben; wo sie schwach sind (Trainer-Blogs, Einzelbeiträge), steht es dabei.
Jeder Abschnitt endet mit der Folgerung für das Spiel (**→ Spiel**).

## 1. Klasse gegen Taktik

- Kuper/Szymanski („Soccernomics“): Für 40 englische Klubs 1978–1997 erklärte der Lohnetat (relativ zum Ligaschnitt) 92 % der
  Unterschiede in der mittleren Tabellenposition; García-del-Barrio/Szymanski (2009) rund 90 %. Gilt für Mehrjahresmittel, über eine
  Saison streut es mehr. Der „Trainer-Effekt“ ist dort ein Rest, keine direkte Messung von Taktik. Quellen (sekundär):
  https://bagoal.com/squad-value-wage-bills-league-position/, https://leastthing.blogspot.com/2012/01/quantifying-value-of-football-manager.html
- Vergleich der Formationen 4-2-3-1 und 3-5-2 mit Positionsdaten (11 gegen 11): keine signifikanten Unterschiede in der Raumkontrolle
  (https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6353547/).

**→ Spiel:** Klasse bleibt der stärkste Faktor. Taktik soll spürbar, aber kleiner wirken: Ein passendes Gegenmittel gleicht einen
kleinen Klassenunterschied aus, keinen großen. Die Formation allein entscheidet wenig – entscheidend ist, was die Spieler in jeder
Phase tun (Abschnitte 2–6). Abnahme-Ziel: Wirkung eines Gegenmittels deutlich kleiner als die eines Niveau-Unterschieds (wird gemessen).

## 2. Pressing, Auslöser und Pressingfallen

- **Auslöser** (übereinstimmend in Trainerquellen): Rückpass, schlechte erste Ballannahme, Pass auf die Außenbahn / Spieler an der
  Seitenlinie, langsamer oder hoher Pass, Gegenspieler mit dem Rücken zum Tor, Rückpass zum Torwart.
  https://thebenchviewsoccer.com/analysis/why-pressing-triggers-matter-simple-cues-coaches-teach,
  https://kiqiq.com/blog/football-pressing-triggers, https://coachnotes.co.uk/blogs/how-to-coach/how-to-coach-pressing-triggers
- **Pressingfalle an der Seitenlinie:** den Ball nach außen lenken (Pass bewusst offen lassen), dann zuschieben; die Linie nimmt eine
  Seite weg. Gegenmittel des Gegners: Rückpass oder langer Ball über das Pressing.
  https://www.footballizer.com/academy/pressing-trap/, https://dreamerbuild.com/en/blog/pressing-in-football-explained
- **Zurückhaltung:** Nicht jeder Pass ist pressbar; Teams, die wissen, wann sie nicht gehen, pressen besser (ebd.).
- **Messgröße:** PPDA (Pässe des Gegners je eigener Defensivaktion in einer Zone, niedriger = mehr Pressing); Premier League 2021/22
  niedrigster Wert 8,62 (Liverpool). Ballbesitz-Teams haben automatisch niedrige PPDA.
  https://www.premierleague.com/news/4250153
- **Hohe Ballgewinne (Opta „high turnover“):** Ballbesitz beginnt im Spiel höchstens 40 m vor dem gegnerischen Tor. Premier League
  2024/25: 2,5 hohe Ballgewinne mit Schuss je Spiel, 13,0 % davon Tore; bei den stärksten Pressing-Teams enden ~21 % der hohen
  Ballgewinne mit einem Schuss. 2025/26 weniger hohe Ballgewinne, weil mehr Teams lang aus der Abwehr schlagen.
  https://theanalyst.com/articles/premier-league-pressing-stats-too-good

**→ Spiel:** Pressing wird **ausgelöst**, nicht dauerhaft gelaufen: Die Mannschaft steht im Block und rückt auf Auslöser gemeinsam
heraus (heute teils in `BLOCK`, `LINE_TRAP`). Neue Spielweisen-Werte: Pressinghöhe (Zone), Auslöser-Satz, Pressingfalle (außen
lenken). Gegenmittel muss es geben: Rückpass, langer Ball, Aufbau mit Pressingresistenz (Technik). Kosten: Kraft und Raum hinter der Linie.

## 3. Gegenpressing

- Rangnick: Ballgewinn binnen 8 s nach Verlust, Abschluss binnen 10 s nach Gewinn (Trainerquelle). StatsBomb zählt Druck binnen 5 s
  nach einem Ballverlust als Gegenpressing; Trainerliteratur arbeitet mit 5–10 s. Eine oft zitierte Zahl (erster Verteidiger in 2,4 s,
  zweiter in 5,5 s, „Prozone“) ist nicht belegt. https://footballkit.lazada.sg/rule-explainer/gegenpressing-evolution-rangnick-to-klopp/,
  https://www.thepressingzone.com/gegenpressing-explained/
- Gegenpressing braucht eine **Absicherung dahinter**, sonst „kontrolliertes Chaos“; nach Ablauf der Zeit zurück in die Ordnung (ebd.).
- Studie zum Umschalten nach Ballverlust (J Sports Sci Med 22-707): schnellstmöglicher Ballgewinn ist der wichtigste Erfolgsfaktor;
  **vier oder mehr Spieler hinter dem Ball** sind wichtig für den Erfolg. https://jssm.org/jssm-22-707.xml-Fulltext

**→ Spiel:** Neue Phase „Gegenpressing“: die 2–3 Ballnächsten jagen sofort, höchstens ~5–8 s (Spielwert nach Quellen), dann Rückzug.
Spielweise „Gegenpressing“ macht das stärker und länger. Restverteidigung (heute `TRANSITION`/Rest-Werte): mindestens vier hinter dem Ball.

## 4. Spielaufbau, Formen mit und ohne Ball, Restverteidigung

- **Formen mit Ball:** 3-2-5 (ein Außenverteidiger rückt neben den Sechser, der andere bildet die Dreierkette) und 2-3-5 (beide
  Außenverteidiger ins Mittelfeld); im Aufbau oft 3-2, nach der Mittellinie 2-3-5 oder 3-1-5-1. Gegen den Ball oft 4-4-2.
  Quellen sind Analyseblogs, keine Studien. https://the-footballanalyst.com/shape-shifts-in-possession-tactical-flexibility-explained/
- **Restverteidigung:** Stellung der hintersten Spieler im Ballbesitz gegen Konter; üblich 3-2 hinter dem Ball, auch 2-3 oder 4-1, meist
  ein Spieler mehr als die vorn wartenden Gegner („plus eins“). https://spielverlagerung.com/2021/07/05/tactical-theory-the-various-forms-of-rest-defence/,
  https://www.squawka.com/en/features/tactical-explainer-what-is-rest-defence/

**→ Spiel:** Jede Spielweise hat eine **Form gegen den Ball** (Grundaufstellung) und eine **Form mit Ball** (wer rückt wohin), dazu die
Restverteidigung (Zahl und Form). Heute verschiebt nur `width`/`push` – künftig konkrete Zielplätze je Rolle und Phase.

## 5. Positionsspiel

- Fünf Längsstreifen besetzen (zwei Außenbahnen, zwei Halbräume, Mitte); Flügel ganz breit, damit die Halbräume aufgehen; „dritter
  Mann“ (A spielt B, B legt sofort auf C, der nach vorn spielen kann). Höchstens drei Spieler auf einer Querlinie ist eine oft
  wiederholte, aber nicht belegte Regel. https://drawtactics.com/blog/tactics/positional-play-tactical-guide,
  https://footballtemple.com/pep-guardiolas-positional-play-in-football/

**→ Spiel:** Spielweise „Positionsspiel“: feste Zonen je Rolle (fünf Streifen), Halbräume besetzen, Ballzirkulation bis der dritte Mann
frei ist (heute `OFFBALL.lanes` aus; Doppelpass/Ablage als Bausteine). Stärke: Kontrolle gegen tiefe Blöcke; Schwäche: Konter bei Ballverlust.

## 6. Langer Ball auf den Zielspieler, zweite Bälle

- Entscheidend sind die **zweiten Bälle**, nicht das Kopfballduell: Laut einem Analysten behält die spielende Mannschaft nach langen
  Bällen im Mittel 24,5 % der zweiten Bälle (Einzelquelle). https://marclamberts.medium.com/introducing-expected-second-ball-retention-adding-value-to-second-balls-1988aa309d9f
- StatsBomb: Zielspieler gewann 9 von 19 Duellen (47 %); Mitspieler um den Zielspieler herum für den zweiten Ball nötig.
  https://blogarchive.statsbomb.com/articles/soccer/death-of-a-target-man-exploring-the-efficiency-of-route-one-football/
- Starke Kopfballspieler gewinnen 65–75 % ihrer Luftduelle (Erklärseite, keine Studie). Nachteil: berechenbar.
- Premier League 2025/26 wieder direkter (mehr lange Bälle, lange Einwürfe).
  https://www.premierleague.com/en/news/4426039/opta-analyst-on-long-balls-long-throws-key-tactical-trends-spotted-in-2025-26-season

**→ Spiel:** Spielweise „Langer Ball“: Zielspieler (Kopfball, Kraft) vorn, zwei Mitspieler rücken für den zweiten Ball nach. Stärke
gegen hohes Pressing (Pressing wird überspielt); Schwäche gegen kopfballstarke, tiefe Abwehr.

## 7. Blockhöhe und Kompaktheit

- FIFA WM 2022, Mittelfeldblock: Breite 38,4–40,5 m, Länge 27,3–29,1 m (Frankreich, Argentinien).
  https://www.fifatrainingcentre.com/en/fwc2022/technical-and-tactical-analysis/controlling-the-game-without-the-ball--the-mid-block-and-compactness.php
- Eine Studie: Mannschaftslänge 31–46 m, Breite 35–48 m je nach Spiel; Breite ändert sich zwischen den Phasen stärker (8–15 m) als
  die Länge (unter 5 m). https://researchonline.ljmu.ac.uk/19091/1/2022guangzezhangmphil.pdf
- Abwehrhöhe (mittlere Entfernung der Defensivaktionen vom eigenen Tor): Premier-League-Schnitt 44,2 m, hoch ~48–51 m, tief ~38 m
  (Analystenbeiträge, Definition je Quelle verschieden). https://statsultra.com/defensive-line-height/

**→ Spiel:** Blockhöhe als Zahl je Spielweise (tief / mittel / hoch, Bezug ~38 / 44 / 50 m Abwehraktionen vom Tor auf dem Großfeld),
Kompaktheit als Länge und Breite des Blocks (Bezug Mittelfeldblock ~28 × 39 m). Messgröße im Spiel: Länge/Breite der 10 Feldspieler.

## 8. Wie Tore fallen

- Standards: Premier League 2023/24 19,8 %, 2024/25 20,6 %, 2025/26 ~25–28 % der Tore (Opta, je nach Stichtag und ob Elfmeter zählen).
  https://theanalyst.com/articles/premier-league-teams-still-more-direct-2025-26
- Schüsse: im Strafraum 13–15 %, außerhalb 3–4 % Tore (Opta, Quelle in `actions.js`).

**→ Spiel:** Standards als eigene Stärke einer Mannschaft (Kopfballspieler, Schütze) – für alle Spielweisen; Kopfbälle nach Flanke
treffen heute zu selten (FIS-2.0-46).

## 9. Amateurfußball (Sunday League)

- Profis laufen ~34 % mehr Strecke als Amateure, Verteidiger ~45 % mehr (Herstellerangabe Catapult).
  https://www.fourfourtwo.com/us/performance/training/premier-league-v-amateur-fitness
- Halbprofis 41 % mehr Zeit in hohen Pulsbereichen als Freizeitspieler (Portugal, 2025). https://www.open-access.bcu.ac.uk/16448/1/sensors-25-02865-v2.pdf
- Daten zu Pressingintensität im Amateurbereich fehlen.

**→ Spiel:** Pressing und Gegenpressing kosten in tieferen Ligen spürbar mehr Kraft und brechen in der zweiten Halbzeit ein; je höher
das Niveau, desto länger hält eine Mannschaft eine laufintensive Spielweise durch (Kraftmodell vorhanden, `Mohr 2003`).

## 10. Folgerungen für den Taktik-Kern (Zusammenfassung)

1. Klasse vor Taktik; Gegenmittel wirken moderat.
2. Verhalten je Phase (FIFA EFI), nicht je Stilzahl.
3. Pressing mit Auslösern, Pressingfalle außen, Zurückhaltung; Gegenmittel Rückpass/langer Ball/Pressingresistenz.
4. Gegenpressing kurz (5–8 s) mit Absicherung; mindestens vier hinter dem Ball.
5. Formen mit/ohne Ball und Restverteidigung je Spielweise.
6. Neue Spielweisen: Gegenpressing, Langer Ball auf Zielspieler, Positionsspiel (Nutzerentscheid 2026-12-21).
7. Messgrößen: PPDA, hohe Ballgewinne, Aufbau-/Direktangriffe, Konter, Angriffstempo, Blockhöhe, Kompaktheit, zweite Bälle.
