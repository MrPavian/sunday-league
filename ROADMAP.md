# Sunday League – Roadmap: was noch offen ist

Stand 2026-11-11. Diese Datei ist die kurze Liste der offenen Punkte. Alles Erledigte, die Herleitungen, Messwerte und Quellen
stehen im Archiv: **[docs/ROADMAP-ARCHIV.md](docs/ROADMAP-ARCHIV.md)**. Abschnittsnummern in Code-Kommentaren und Tests
(„ROADMAP 11.x“) meinen das Archiv; die Nummern in Klammern unten verweisen ebenfalls dorthin.

Gestrichen nach Nutzerentscheid: Koop und Mehrspieler, Bolzplatz-Modus, Challenges, Saisonziele zum Selbstwählen.
Editoren und Modding (Phase 8) nur auf ausdrücklichen Auftrag.

## 1. Als Nächstes

**Reihenfolge (Nutzerentscheid 2026-12-28), nach dem Regen auf dem Großfeld und Version 175:**
1. **Karriere:** 78 Rolle zum Start ✅ 2026-12-28, 17 Betreuerstab an der Bank ✅ 2026-12-28, 79 Lebenswege ✅ 2027-01-01.
2. **Kleine Reste:** Abschnitte 2 und 3 dieser Datei (Geld-Punkte nur mit Quelle).
   **Eingeschoben (Nutzerentscheid 2026-12-30):** 83 Sponsoring ✅, 84 Präsident ✅ (2026-12-30); dann weiter mit 3.
   Neu dazu: 86 Termine des Präsidenten und 87 Echte Preise im ganzen Verein (Nutzerwünsche 2026-12-30).
3. **3D und Grafik:** 70 Bewegungen, 74 Animationen, 72 Grafik, 73 Plätze, 80 Leute am Spielfeldrand, 76 Tablet.
4. **Texte und Menüs:** 56 Rest vom Textmodus, 61 Bildschirme aufräumen, 82 Bessere Stimmen (Nutzerentscheid: warten, bis der Punkt dran ist).
5. **Taktik und Spiel:** 75 Taktik je Platzgröße, 66 Eingespielte Spielidee, 67 Testspiele, 68 Einzelaufgaben, Rest von 63.
6. **Präsident:** 89 Präsident auf Dauer, 90 Gesamtprüfung des Präsidentenmodus; **Trainer:** 91 Gesamtprüfung von Trainer und Spielertrainer (Nutzeraufträge 2027-01-01).
7. **Zum Schluss:** 88 Technische Prüfung des ganzen Codes (Bericht und Phase 1 fertig 2027-01-01, Phasen 2 bis 6 warten auf Freigabe), dann 69 Fertigstellung festlegen. Der Gerätetest (15) läuft nebenher durch den Nutzer.

### FIS 2.0 – Mannschafts- und Einzelspieler-KI (Nutzerauftrag 2026-12-03)
**Reihenfolge und Arbeitsregeln (Nutzerauftrag 2026-12-08):**
1. Zuerst „Verhalten der Spielerrollen und Positionen“ (unten) zu Ende bringen – mit allen Nebensträngen, auch künftigen.
2. Dann am Fachkompendium entlang prüfen (Kapitel für Kapitel: was kann das Spiel schon, was fehlt).
   ✅ **2026-12-08** (`docs/FIS-2.0-42-KOMPENDIUM-ABGLEICH.md`): alle 18 Kapitel; da / gebaut, aus / fehlt. Nutzerentscheid: Kraftschub nach
   Anschlusstreffer (mentaler Schub), verdeckte Boni und Heimvorteil bleiben; „abgezockt führen“ (Ballbesitz/Konter) für Folgeauftrag 3
   vorgemerkt. Nutzer liest den Bericht, bevor die Folgeaufträge beginnen.
3. Dann die 8 Folgeaufträge des Masterprompts (`docs/FIS-2.0-FOLGEAUFTRAEGE.md`); jeden zuerst gegen den Stand prüfen (Phase 0 und
   das Architekturkonzept Phase 1 sind schon erledigt – Folgeauftrag 1 heißt dann Überarbeitung, nicht Neubau).
   **Folgeauftrag 1 ✅ 2026-12-08** (`docs/FIS-2.0-43-ARCHITEKTUR-2.md`): Architektur fortgeschrieben (gebaut gegen geplant, Zuständigkeiten,
   Schnittstellen am Spielobjekt, Datenfluss je Schritt, Takte, Schicht-Muster, Einbauorte je Folgeauftrag, Testkonzept).
   Nutzerentscheide: **A1** Prüfsumme und Diagnosewerkzeuge im Repository (`scripts/fis-hash.mjs`, `scripts/fis-diag/`) ✅; **A4** Reihenfolge
   3 → 2 → 4 → 5 → 6 → 7 → 8; A2 (`context.js` vereinheitlichen) mit 5, A3 (Raum-Register) mit 4.
   **Folgeauftrag 3 (läuft):** Messgröße Entscheidungsqualität (`scripts/fis-diag/decdiag.mjs`) ✅; Wahrnehmung (`PERCEPTION`) bleibt aus
   (macht alle gleich schlechter, Nutzerentscheid); **Übersicht bei der Passwahl** (`src/sim/passread.js`, `PASS_READ`) an, k = 1,2, nur
   flache Pässe: viel/wenig Übersicht treffen die beste Station 5–12 Punkte verschieden oft (vorher 0–3). Offen: Spielertypen, abgezockt
   führen. **Mentale Ermüdung** (`src/sim/mentalfatigue.js`, `MFAT`) bleibt aus (Nutzerentscheid 2026-12-11): wächst ab der
   Halbzeit bis zum Abpfiff, drei Regler je einzeln an 400 gepaarten Spielen je Format gemessen (`leaddiag.mjs`): Konzentration
   (`skill` −0,1) und Abwehr reagiert später (`read` +0,3 / +0,8 s) ohne sichere Wirkung auf Tore, Tore 2. Hälfte (48 %) oder
   Halbzeitführung; Raum verlassen (`pull` 20 %) ohne Wirkung, 50 % Großfeld −0,31 Tore, 2. Hälfte 48 → 40 % (falsche Richtung).
   Code bleibt. Hinweis: der Teil „knappe Führung“ von `leaddiag.mjs` gilt nur für Schalter, die erst ab `LEAD.from` wirken. Nebenbefund behoben (2026-12-09): Feldspieler standen manchmal in Hindernissen (Parkplatz 0,18 % der Bilder,
   Großfeld 0,013 %); `clampPlayer` schiebt sie heraus, jetzt 0 % auf allen 10 Plätzen.
   Spielertypen (2026-12-09): Wirkung der 9 Profile gemessen (`scripts/fis-diag/profdiag.mjs`, gleiche Spiele mit/ohne Profile):
   Spielmacher, Ballmagnet, Einzelkämpfer, Zweite Luft wirken deutlich; Ruhepol, Nervös schwach; Sprinter nur 7er; Kämpfer und
   Mannschaftsspieler ohne messbare Wirkung. **Nachgeschärft (Nutzerentscheid 2026-12-11)**, je eigener Schalter in
   `profiles.js`: **Nervös** (`NERVY`, Streuung unter Druck 1,2 statt 0,6) an – Pass unter Druck −1,4 bis −5,1 Punkte;
   **Kämpfer** (`FIGHTER`, Ballklau/Block +0,2) an – Pass abgefangen +0,17 bis +0,53 je 10 min (9er/Großfeld sicher);
   **Mannschaftsspieler** (`TEAMPLAY`, Risikofaktor 2,2) an – Pass unter Druck +0,8 bis +3,0 Punkte (5er sicher).
   Mannschaftswerte mit allen drei ohne Abweichung ≥ 2 SE. **Sprinter** (`SPRINT`) bleibt aus: öfter Tiefenlauf (nur Großfeld,
   +74 %), gezieltes Anspiel im Lauf, stärker im Steilpass, im Sprint 6 % schneller – keine Wirkung auf Anspiele, Schüsse, xG.
   **Pressingspezialist** (`PRESSER`) an: läuft im 7er/9er
   +1,4–3,4 s je 10 min mehr am gegnerischen Ballführenden, dafür müder; kein Erfolgsbonus. Torwart-Antritt (`KEEPER_STEP`) aus
   (Großfeld-Tore sanken), Fausttest an die gemessene Rate angepasst (Ursache: Trägheit seit Commit 9508215).
   **Vollstrecker** (`VOLL`) an: Stürmer mit starkem Schuss schießt 6–17 % öfter, xG gesamt gleich (kein Erfolgsbonus).
   **Wandspieler** (`WALL`) an: kräftiger Stürmer schirmt ab, wird gezielt angespielt (`seek`) und bedrängt lang gesucht (`long`);
   Großfeld +6,9 s Ball / 10 min, 9er-Tore 1,27 → 1,73, Großfeld-Tore gleich. Tests combos/lines auf mehr Seeds (Nutzerentscheid).
   **Abfangjäger** (`INTERCEPT`) an: liest das Spiel (Antizipation + Stellungsspiel), rückt beim Decken 2 m in den Passweg;
   abgefangene Pässe 5er +1,1 / 9er +0,7 je 10 min, hohe Ballgewinne Großfeld 3,30 → 4,23, 9er-Tore 1,73 → 1,33.
   **Hitzkopf** (`HOTHEAD`) an: junger Feldspieler (unter 23) mit Zweikampf − Technik ≥ 0,1, 1,4-mal so rau; Fouls je Spieler
   5er +29 % (sicher), 7er/9er/Großfeld +7 bis +14 % (nicht sicher), Mannschaftswerte unverändert.
   **Laufwunder** (`LUNG`), erste Fassung: sofort zurück nach Ballverlust und Lauf in den Strafraum, je einzeln und zusammen gemessen –
   keine sichere Wirkung, Mannschaft eher schlechter. Code bleibt.
   **Laufwunder überarbeitet (Nutzerentscheid 2026-12-11): nur Ausdauer an** (`LUNG.drain` 0,6, ermüdet langsamer): Kraft
   2. Hälfte 7er/9er/Großfeld +0,08 bis +0,12 (sicher), 9er +1,4 s je 10 min am gegnerischen Ballführenden; 5er spielt er 179
   statt 83 s (wird nicht mehr müde ausgewechselt). Gegenpressing (`LUNG.press`) gebaut, bleibt aus (kaum Wirkung, 7er weniger
   hohe Ballgewinne). Mannschaft ohne Abweichung ≥ 2 SE. Ecken-Test 7er auf 400 Spiele (Nutzerentscheid).
   **Folgeauftrag 2 (Team Intelligence), begonnen 2026-12-12.** Ist-Messung (qa-fis, gleiche Kader/Seeds): Stile ändern Form und
   Passart deutlich (Pressing-Linie 2,3–7 m höher, Konter/Mauern viel mehr lange Bälle, Flügel +1,6–4,9 Flanken), aber kaum den
   Ballbesitz (Kurzpass 50 %, Passquote sogar −2 bis −7 Punkte). `INTENT` neu einzeln gemessen, bleibt aus: Gegenpressing drückt
   schneller (0,4–1,0 s) und öfter (+10–12 Punkte), Rückgewinn in 5 s kaum besser; Passweg zustellen und Pressingauslöser senken
   hohe Ballgewinne (9er 5,1 → 3,7 / 4,0). **Spielphilosophie** (`src/sim/philosophy.js`, `PHIL`) an, nur `keep`: Kurzpass spielt
   den sicheren Pass, wenn vorn kein Raum ist (Chance 1,0, 9 m) – Pässe je Ballbesitz +0,15 bis +0,57, Ballbesitz +0,5 bis +3,0
   Punkte, Passquote 5er +7,7, Chancen fast gleich. Passrisiko/Zug nach vorn je Stil gebaut, aus (Kurzpass passiv: xG −0,22 bis
   −0,35; Konter ohne Gewinn). Diagnose Ballverluste Kurzpass (60 Spiele je Format): gleich viele Verluste wie „ausgewogen“, Dribbel-
   gegen Passverluste getauscht; 45–50 % der flachen Pässe durch einen Passweg mit Gegner < 1,5 m (31–33 % abgefangen, frei 7–12 %),
   Annahme kein Problem (5–8 %). Dazu an (Nutzerentscheid 2026-12-12): **Freilaufen** (`PHIL.offer`, 3 nächste Mitspieler ≤ 12 m vom
   Ball, Gegner am Platz/im Passweg 4-fach gemieden) und **strengere Passwahl** (`PHIL.safe`, zugestellter Weg/gedecktes Ziel je −2):
   zusammen Ballbesitz +0,8 bis +3,5 Punkte (5er 52,5 → 56,0 %), Pässe je Ballbesitz +0,13 bis +0,35, Passquote +0,9 bis +2,4,
   Chancen etwas weniger (nicht sicher). Gegenpressing (`INTENT.counterpress`, auch mit `duel`/`choose`) bleibt aus: Druck kommt
   schneller, Ballrückgewinn ≤ 5 s gleich. Ursache gemessen: nach Ballverlust in 76–85 % ein Spieler ≤ 2 m am Ballführenden, aber nur
   5–6 % Zweikampfversuche – der Jäger prüft schon bei 1,4–2,2 m (nur Grätsche möglich) und wartet dann 1,3 s. Gewonnene Zweikämpfe
   27–33 % (Profis: Premier League 2025/26 ~59 % laut FootyMetrics, Bodenzweikämpfe 45–55 %; Ziel 45–55 %, Nutzerentscheid).
   An (Nutzerentscheid 2026-12-12): **Zweikampf annehmen** (`DUEL` in `ai/decide.js`, Prüfung erst ab 1,4 m) und **Stochern erobert**
   (`POKE_KEEP` in `tackles.js`: getroffener Ball zum Stochernden gezogen, Ballführender 0,5 s gesperrt, Grundwert 0,32 → 0,55):
   gewonnene Zweikämpfe 40–43 %, Versuche 8–25 → 18–37 je Spiel, Fouls gleich; Ballrückgewinn ≤ 5 s weiter gleich (5er 49 → 53 %),
   Mannschaftswerte ohne Abweichung ≥ 2 SE. Tests Tricks (36 Spiele, > 9) und Kombinationen (324 Spiele) mit Nutzerentscheid
   vergrößert; golden-Fingerabdruck rundet -0 zu 0. **Folgeauftrag 2 abgeschlossen 2026-12-12**; offen: Ballbesitz bleibt 51–56 %,
   Ballrückgewinn hängt nicht an der Zweikampfquote (Folgeauftrag 5/6).
   **Folgeauftrag 4 (Laufwege ohne Ball), 2026-12-13** (`src/sim/offball.js`, `OFFBALL`): Ist-Messung (40 Spiele je Format):
   besetzte Längsstreifen in der gegnerischen Hälfte 1,2–2,4 von 5, frei anspielbar vor dem Ball 0,14–0,56, auf/hinter der Kette
   0,3–0,85, Hinterlaufen nie. **Hinterlaufen** an (Start beim Anspiel auf den Flügel, 5 s): 0 → 0,4–0,6 je Team/Spiel, xG neutral.
   **Antritt je Spieler** (`ACCEL` in `actions.js`, Tempo-abhängig ~5,5–7,7 m/s² statt 6,5 für alle) an. Aus (Code bleibt):
   Raumbesetzung (Streifen +0,02…0,17), Lauf auf die Kette ohne Abseits (+0,01…0,07), Ablösen im Entscheidungsmoment und nach
   Spielverständnis (frei anspielbar ±0,1). Ursache: die Gegner stehen beim Ablösen schon 6–8 m weg und schieben nicht nach – Engpass
   ist der Passweg; aus dem Stand schafft ein Spieler in 1,2 s nur ~4 m. Mannschaftswerte (qa-fis): 9er Klasse-Test 13,8 → 4,8 (> 2 SE,
   als Streuung gewertet, Nutzerentscheid). Test weiter Einwurf: Schwelle 4 → 4,5 m (Nutzerentscheid).
   Ursache Passweg (10 Spiele 7er/Großfeld): 60–63 % der „Passweg-Blocker“ waren der Jäger am Ballführenden – er liegt rechnerisch
   auf jeder Linie; Zählung korrigiert (`laneBlocker`: dicht am Passgeber nur in Passrichtung), frei anspielbar damit 1,3–2,8 statt
   0,7–2,1. **Passweg freilaufen** (`shadow`) danach +0,03…0,11, xG 5er/9er −0,35 → aus. Vor dem Ball standen 4,1 / 6,8 Gegner gegen
   1,8 / 2,8 eigene: **Mittelfeld vor den Ball** (`front`, 6 statt 2 m) an (Nutzerentscheid 2026-12-13): eigene vor dem Ball +0,06…0,31,
   Dritter Mann +0,35…1,6, xG 5er/7er/9er +0,18/+0,40/+0,17; qa-fis 7er Schüsse 11,4 → 14,2, Tore 1,10 → 1,70 (≥ 2 SE, gewollt),
   Großfeld Passquote des Gegners unter unserem Pressing 47 → 52 %. Tests (Nutzerentscheid): Flügel „high“ off + 3 → off + 1,
   Taube Seed 4 → 1, Verletzungsarten 120 statt 60 Spiele. **Folgeauftrag 4 abgeschlossen 2026-12-13.**
   **Folgeauftrag 5 (Pressing, Abwehr), 2026-12-13/14.** Ist-Messung (40 Spiele je Format, press hoch/mittel/tief gegen ohne): Kette
   hoch gegen tief nur 2,6–7 m höher; „tief“ macht den Block länger statt kürzer, Großfeld Gegner-xG 1,19 → 1,45; „hoch“ senkt PPDA
   (−0,6…−1,4), kostet Kraft, Gegner-Passquote und Gegentore kaum anders. **Tiefer Block kompakt** (`src/sim/deepblock.js`, `DEEP`)
   gebaut, aus: Block 1,5–13 m kürzer, Gegner-xG gleich, eigene Tore deutlich weniger. Ursache: Gegnerschüsse kommen fast nur aus
   schnellen Ballbesitzen < 10 s nach Ballverlust und Standards, kaum aus Aufbau. **Restverteidigung** (`src/sim/restdef.js`, `REST`)
   an (Nutzerentscheid 2026-12-14): bei Ballbesitz stellen die zwei tiefsten Verteidiger die vordersten Gegner zu (ungerade Kette:
   der mittlere bleibt; nur laufendes Spiel; höchstens bis Mittellinie und 0,45 halbe Länge hinter dem Ball) – 7er Gegner-xG
   1,62 → 1,36, sonst neutral; qa-fis: mehr Druck nach Ballverlust, weniger Gegner-xG in mehreren Tests, eigene Passquote teils −3…−4,
   Konterabschlüsse 7er/9er −5 Punkte. Tests (Nutzerentscheid): Kette ohne die ersten 3 s nach Ballverlust, Gewitter 6 s, Begleiter
   ≤ 5 Wechsel, sauberes Tackling Seed 11 → 5 (saubere Grätsche 60/300 bzw. 50/300 trotzdem Foul – kein Anstieg).
   **Hohes Pressing wirksam** an (Nutzerentscheid 2026-12-14; nur über den Befehl press:hoch): `src/sim/hipress.js` (`HIPRESS`,
   Stürmer/Mittelfeld stellen im Verteidigungsdrittel des Gegners die 4 nächsten kurzen Anspielstationen bei 0,9 der Strecke zu, auch
   bei Abstoß/Torwart) und `ANTICIPATE.pass` (`ai/support.js`, bei Pass des Gegners läuft der Schnellste auf den Abfangpunkt vor dem
   Adressaten). Ursache vorher: eigene Spieler 6–9 m vom Ziel, echte Blocker im Passweg kamen dem Ball nur auf 1,3/4,7 m nahe (7er/GF);
   „zugestellt“ war meist der Presser direkt am Passgeber (gewürfeltes Durchspielen). Gemessen (120 Spiele je Format): Gegner-Passquote
   7er/9er/GF −1,1/−2,3/−3,0, Ballgewinn ≤ 5 s +1,3/+2,2/+5,3, Gegner-xG −0,12/−0,12/−0,15; 5er unverändert. Abfangen für alle Teams
   verkürzte jeden Ballbesitz um 10–13 % (qa-fis) – daher nur bei hohem Pressing; qa-fis damit unverändert (kein Test nutzt press:hoch).
   Golden unverändert, qa-Basis neu, Test `tests/hohespressing.test.js`.
   **Kettenhöhe je Pressingbefehl** an (Nutzerentscheid 2026-12-14): `src/sim/linelevel.js` (`LINE_LEVEL`). Ist: Großfeld-Kette ohne
   Befehl/mittel/hoch 28,5/29,7/33,9 m vor dem Tor – alles tiefer Block; Richtwerte hoch 45–55, Mittelfeldblock 35–45, tief 20–30 m.
   Jetzt Zielhöhe als Anteil der Feldlänge (hoch 0,45, mittel 0,36, tief 0,24), nie näher als 7 m an den Ball. Gemessen (60 Spiele je
   Format): Großfeld hoch 40,4 m, mittel 36,0 m, tief unverändert; Abseits des Gegners hoch 2,7 → 4,6; Gegentore gleich oder weniger.
   Test `tests/kettenhoehe.test.js`. **Abseitsfalle** (`LINE_TRAP`, an): mit/ohne Falle (Großfeld, 120 Spiele, press:hoch) gleiche
   Pässe in die Tiefe (19,3/18,4), Durchbrüche (7,6/7,6), Abseits (4,3/4,3), Gegner-xG (1,05/1,10) – die Kette rückt bis zum Pass nur
   0,7 m heraus, die Angreifer gehen sofort mit. Früher auslösen, weniger Verzögerung, größerer Schritt ohne Wirkung. Neu und an
   (Nutzerentscheid): `LINE_SEEN` (`ai/team.js`) – Angreifer sehen die tiefste Linie der letzten 0,5 s; Abseits ohne Befehl 2,5 → 2,9,
   press:hoch 4,3 → 5,1, sonst im Rauschen; die Falle bleibt auch damit ohne eigene Wirkung (bleibt an, schadet nicht).
   **Folgeauftrag 5 abgeschlossen** (Restverteidigung, hohes Pressing, Kettenhöhe je Stufe, Abseitsfalle/-linie). Offen: Presser-Duell
   (Durchspielen am Presser 65–75 %) recherchieren und bewerten – erledigt: keine Ligawerte gefunden; Passquote im Spiel frei/unter Druck
   68/58 % (7er), 77/63 % (Großfeld) liegt in der Richtung echter Daten; Duell bleibt unverändert.
   **Folgeauftrag 6 (individuelle Aktionen), 2026-12-15.** Ist (60 Spiele, Wert-Drittel schwach/mittel/stark): Zweikämpfe trennen gut
   (10–19 Punkte), Pass und Annahme wenig (3–5), Tor je Schuss auf 5er/7er gar nicht nach Schusswert (Großfeld 8 → 22 %). Ursache: Die KI
   zielt für jeden Schützen gleich in die Ecke; Wucht, Müdigkeit und KI-Grundstreuung hängen nicht am Wert und verdünnen den Unterschied.
   `SHOT_AIM.factor` (`sim/shotaim.js`) eingeschaltet (Nutzerentscheid): Der Schusswert skaliert die ganze Streuung (× 0,5–1,6). 160 Spiele,
   Tor je Schuss schwach/stark 5er 11,2/13,7 → 7,7/15,9 %, 7er 10,1/10,7 → 8,1/13,3 %, 9er 7,4/9,8 → 8,0/12,7 %, Großfeld unverändert.
   qa-fis: ausgewogen ohne Auffälligkeit; stark gegen schwach etwa +1 Tor je Spiel bei gleichen Schüssen und xG. Zielwahl (`aim`) und
   Streuungssteigung (`slope`) bleiben aus (schwach/uneinheitlich).
   **Teil 2 (Aktionswahl)**: Ist (60 Spiele je Format, Wert-Drittel innerhalb der Rolle): Pass/Schuss/Verlust-Anteile, Haltezeit,
   Dribbel- und Passraumgewinn fast gleich; Steilpass +2–3 Punkte, Pass kommt an +4–5, Verlust −1–3; xG je Schuss ohne Unterschied.
   Nutzerentscheid: Schuss, Pass, Dribbling nacheinander. `SHOT_PICK` (`sim/shotaim.js`) eingeschaltet: Schussweite ± 20 m je Wertpunkt
   und Zurückhalten bei verstellter Bahn nach Abstand zum Mittel der eigenen Rolle. Schüsse schwach/stark 5er 352/429 → 308/572,
   7er 352/394 → 300/490; Summe xG gleich; Großfeld fast ohne Wirkung (Weite gedeckelt).
   `PASS_PICK` (`sim/actpick.js`) eingeschaltet: Steilpass-Laufduell, Steilpass erkannt und freier Mann vorn nach Passwert relativ zur
   Rolle. Steilpass-Anteil schwach/stark 9er 10,0/12,7 → 7,6/15,4 %, Großfeld 11,9/14,2 → 9,0/17,8 %; 120 Spielpaare 9er/Großfeld:
   Tore, Schüsse, xG im Rauschen.
   `DRIBBLE_PICK` (`sim/actpick.js`) mit `trick` 6 eingeschaltet: Trickversuche nach Technik relativ zur Rolle; oberes Drittel Tricks
   Großfeld 1,4 → 2,2 %, 9er 1,8 → 2,5 %, 5er 1,1 → 1,6 %, Verluste unverändert; qa-fis ohne |z| ≥ 3. `press` (bedrängt seltener
   abspielen) bleibt 0: bei 6 Verluste 7er 17,0 → 20,0 %, 5er 15,8 → 17,8 %. Teil 2 abgeschlossen.
   **Folgeauftrag 7 (3D-Darstellung), 2026-12-16.** Ist: Blickrichtung und Drehtempo, Tricks, ausgetrickst, Zweikampf/Abschirmen,
   Grätsche, Fouls, Annahme Brust/Oberschenkel und Luftloch folgen schon der Simulation. Neu (`BODY_SIM` in `render/MatchView.js`,
   eingeschaltet, Simulation bitgleich): Vorlage/Rücklage/Kurvenlage aus der Tempoänderung der Simulation (leanK · atan(a/g), Totzone
   2 m/s²; 7er |Vorlage| Mittel 1°, p90 9°, p99 16°; ohne Totzone wippte der Oberkörper mit 7°), Reaktion auf Verspringer (Ereignis
   miscontrol, 5er ~11, Großfeld ~29 je Spiel) und flache Annahme (Ereignis touch nach fremdem Ballkontakt, 100–160 je Spiel).
   Test `tests/koerper_sim.test.js`. Offen: Sichtprüfung im laufenden Spiel auf dem Gerät.
   **Folgeauftrag 8 (Validierung), 2026-12-16** (`docs/FIS-2.0-44-VALIDIERUNG.md`, kein Spielcode geändert): Ausgangsstand `02dff2b`
   gegen heute, gleiche Seeds/Kader, 5er/7er/9er/11er. Besser: Klasse wirkt über die Aktionswahl (Steilpass-Effekt 11er 0,55 → 3,85),
   Spielverständnis trennt die Passwahl, Dritter Mann 1,3 → 5,9 (11er), Gegendruck +8–13 Punkte, Kurzpass klar unterscheidbar.
   Schlechter: Rechenzeit +19 % (5er) bis +52 % (11er), Klumpen < 5 m ×3–5 (Ursache Restverteidigung), mehr zweite Bälle (+5–9, Stochern erobert den Ball), hohes Pressing
   9er/11er seltener hoch erfolgreich, 5er beste Passwahl 55,7 → 50,4 %. Neue Werkzeuge `spacediag`, `choicediag`, `perfdiag`.
   **Klumpen behoben (teilweise), 2026-12-16:** Ursache Restverteidigung – die zwei Zusteller standen am selben Fleck. `REST.spread`
   0,5 eingeschaltet (Nutzerentscheid): Klumpen 5er 0,58 → 0,28, 7er 0,62 → 0,28, 9er 0,89 → 0,45, 11er 0,42 → 0,23 (Ausgangsstand
   0,13–0,18); qa-fis nur Abwehr breiter, Gegner-xG gleich. Zweite Bälle bleiben (Stochern erobert den Ball, Nutzerentscheid).
   **Rechenzeit, 2026-12-16 (bitgleich):** Hindernis-Vorabtest in `clampPlayer`, Listen der Restverteidigung einmal je Schritt,
   Abstände vor dem Sortieren in `updateTactics`, Linienverlauf ohne Neuaufbau. Abwechselnd gemessen (bester von 4): 7er 1094 →
   1049 ms, Großfeld 3399 → 3168 ms je Spiel (−4 / −7 %). Rest ist Spiellogik; mehr nur mit seltenerer Taktikrechnung (nicht bitgleich).
   **#19 Angriff gegen geordneten Gegner, Teil 2, 2026-12-16** (`docs/FIS-2.0-45-ANGRIFF-2.md`, Diagnose): Großfeld Strafraum aus
   geordnetem Angriff 6,1 %; Enden: Pass 31 %, beim Führen abgelaufen 29 %, Zweikampf/Stochern 23 %, Kopfball 10 %. Vor dem Dribbel-
   Verlust war der Ballführende meist nicht bedrängt und vorn keiner frei. `BLOCK.release`, `PRESS_RESIST`, `QUICK_PLAY.circ` und neu
   `QUICK_PLAY.direct` (aus): Dribbel- gegen Passverluste getauscht, Tore weniger. Engpass: vorn steht kaum einer frei. Alles aus.
   Angriffsordnung (Nutzerentscheid): Mittelfeld will vor den Ball, kommt aber nicht hinterher (Großfeld 12,9 m hinter dem Ball).
   `CATCH_UP` (Nachsprint) und `CARRY_WAIT` (Ballführender wartet) gebaut, aus: 7er etwas mehr vor dem Ball, Großfeld ohne Wirkung.
   Kraftverlauf nachgeeicht (`STAMINA_FIT` in `sim/pitch.js`, an): Rückgang schneller Läufe war 49–66 %, jetzt im Zielband 35–45 %
   (Mohr 2003); breit kaum Wirkung, Mittelfeld Großfeld 14,6 → 12,3 m hinter dem Ball.
   Vorausschauend nachrücken (`PUSH_AHEAD` in `ai/team.js`, an): Laufziel nach dem Ball in 1,5 s; mehr Mitspieler vor dem Ball
   (Großfeld 0,92 → 1,07), Mittelfeld Großfeld 12,3 → 10,2 m hinter dem Ball, Tore im Rauschen.
   Ball behaupten, bis Hilfe kommt (`HOLD_WAIT` in `ai/decide.js`, aus): mehr Ballverluste, weniger Tore aus geordnetem Angriff.
   Block rückt auf (`BLOCK_UP` in `ai/team.js`, aus): Mannschaftslänge Großfeld schon im echten Bereich (42 m), kaum Wirkung.
   Führung (`LEAD`, aus): keine gesicherte Wirkung. Aufholjagd über den KI-Trainer (`CHASE` in `aicoach.js`, an, seit „frei durch“ wirksam): Halbzeitführung 9er 83,6 → 78,5 %, Großfeld 82,6 → 76,8 %; teilt das Budget von 4 Umstellungen je Spiel.
   Aufrücken wirksam (`PUSH_UP` in `ai/support.js`, aus): kaum Wirkung, Grenze ist die Abseitslinie.
   Frei durch (`BREAKAWAY` in `ai/decide.js`, an): kein Ablegen/Abspiel, Antritt; hohes Pressing hat jetzt einen Preis (Großfeld: Schüsse Gegner −2,8 → −0,7).
   Befehle „Sicher“ / „Ball halten“ (`SAFE_ORDER` in `philosophy.js`, an): Werkzeuge des Kurzpass-Stils; Großfeld Passquote +4–5, Ballbesitz +2,4–3,1 Punkte. Offen: Flügelteams flanken zu selten, Doppelpässe führen selten zu Abschlüssen.
   „Tief stehen“ (`DEEP_SAFE` in `philosophy.js`, an): nach Ballgewinn sicher herausspielen; Gegentore +0,15 → −0,28, Konterschüsse gegen +0,74 → −0,70.
   „Konter absichern“ (`GUARD_ORDER` in `restdef.js`, an): ein Zusteller mehr in der Restverteidigung; Gegentore −0,31, Konterschüsse gegen −1,1.
   „Tempo rein“ (`TEMPO_UP` in `philosophy.js`, an): mit Lust auf den Pass in die Tiefe; Schüsse +0,99, Steilpässe +5,6, Tore +0,23, Passquote −1,1.
   „Tempo raus“ (`TEMPO_ORDER` in `philosophy.js`, an): Abspielrate bleibt, ruhig mit den Werkzeugen von „Sicher“; Ballbesitz +2,1, Gegentore −0,39.
   „Über außen“ (`WIDE_ROUTE` in `ai/support.js`, an): Stürmer zentral, Flanke nur mit Abnehmer im Strafraum; Tore mit Befehl −0,63 → +0,14.
   „Kombinieren“ (`COMBO_ORDER` in `combos.js`, an): Doppelpass mit Befehl (nur Großfeld) erst in der gegnerischen Hälfte und nur mit Gegner vor dem Passgeber; Passquote −8,1 → −2,3.
   **Spielverhalten bei Führung** (`LEAD`, `sim/leadplay.js`) bleibt aus: Rückzug (tief, kompakt, Konterabsicherung, direkt) und
   Verwalten (Ball halten, ruhig, länger am Ball) je einzeln gemessen (`scripts/fis-diag/leaddiag.mjs`, 400 Spielpaare je Format) –
   Ausgang uneinheitlich; Verwalten gibt dem Führenden mehr Ballbesitz, echt hat er weniger. Code bleibt.
   **I4-Ursache** (4 320 Ligaspiele): Halbzeitführung gewinnt 81 % (echt 69–74 %). Die zurückliegende Mannschaft trifft nach der
   Pause seltener als die führende, auch bei gleicher Stärke (0,52 zu 0,62 Tore je 45 min); schon gleich starke Mannschaften ohne
   Aufholjagd ergäben im Poisson-Modell 75–78 % – echt fehlt also eine Aufholjagd. Dazu zu viele Tore vor der Pause und weite
   Stärkestreuung im Großfeld.
   **Aufholjagd** (`COMEBACK`, `sim/comeback.js`) bleibt aus: weniger Kraftverbrauch der zurückliegenden Mannschaft ab der Pause,
   0,6× und 0,3× gemessen (400 Spielpaare je Format, KI gegen KI) – Halbzeitführung gewinnt kaum seltener (0,3×: im Schnitt −2
   Punkte, sicher nur Großfeld 74 → 68 %). Gleich starke Mannschaften liegen schon heute bei 72–77 %. Code bleibt.
   **Stärkestreuung**: Die weite Streuung im Großfeld (SD 23) war ein Fehler im Prüfskript – `liftTo` gab einem CPU-Verein den
   schwachen Kader des Menschen (0 Punkte, 0:76 Tore in Liga 8). Behoben in `scripts/qa-lift.mjs` (gemeinsam für qa-league,
   qa-career, balance-audit); ältere Läufe mit `--start` sind davon betroffen. Bereinigt: SD 9, Halbzeitführung weiter 81 %;
   Poisson-Modell mit den Torzahlen des Spiels 78 % – Rest vor allem Torverteilung (54 % vor der Pause, echt 45 %).
   **Abgezockter** (`CYNIC`) eingeschaltet (Nutzerentscheid 2026-12-10): ab 30 Jahren mit Antizipation ab 0,6 (Abwehr/Mittelfeld,
   10 % der Feldspieler); überlaufen im Mittelfeld hält er sechsmal so oft fest (taktisches Foul). Fouls des Typs 5er +100 %,
   7er +43 %, 9er +46 %, Großfeld +63 % (alle sicher), Mannschaftswerte unverändert.
   **Müde Ordnung** (`TIRED`, `sim/tiredshape.js`) bleibt aus: müde Abwehr schaltet beim Steilpass später um (lag) bzw. steht
   weniger kompakt (spread), je 400 Spielpaare je Format – Anteil der Tore nach der Pause unverändert (46–49 %, echt 53–56 %);
   spread nur Großfeld +0,5 Tore in beiden Hälften. Code bleibt.
   **Kraftverlauf/Wechsel** (Diagnose, 200 KI-Spiele je Format): Großfeld Kraft zur Pause 0,45, die KI wechselt zur Hälfte vor 32 %
   der Spielzeit. Zwei Schalter gebaut, beide aus: `SUB_LATE` (`sim/squad.js`, KI wechselt erst nach der Pause – Median dann 59–65 %) [2026-12-27 fürs Großfeld neu gebaut, `docs/TAKTIK-KERN-29-WECHSEL.md`]
   und `STAMINA_CURVE` (`sim/actions.js`, Verbrauch wächst mit der Müdigkeit – Kraft zur Pause Großfeld 0,60, 7er/9er +0,3 Tore,
   9er Halbzeitführung 72 → 84 %). Anteil der Tore nach der Pause bei beiden unverändert (400 Spielpaare je Format).
   **Torzeiten** (Diagnose, 200 KI-Spiele je Format): Tore, Schüsse und Trefferquote fast gleich über alle Sechstel – es fehlt der
   Anstieg zum Ende. Tore kurz nach Anstoß/Abstoß im Kleinfeld trifft meist die ausführende Mannschaft nach 3–9 s (40-m-Platz) –
   kein Fehler. **Nachspielzeit** (`STOPPAGE`, `sim/stoppage.js`) eingeschaltet (Nutzerentscheid 2026-12-11): zweite Hälfte 4,5 %
   länger (Premier League 2016/17: 2,9 / ≈ 5,1 min, hergeleitet), Anzeige zur Pause 45. Tore nach der Pause 9er 47 → 51 %
   (sicher), Großfeld 47 → 52 %; Torzahl gleich. I4/I5 bleiben teilweise offen.

| Dokument | Aufgabe |
|---|---|
| Masterprompt (`docs/FIS-2.0-MASTERPROMPT.md`) | Ziel, Architektur, Arbeitsweise, Entwicklungsphasen |
| Fachkompendium (`docs/FIS-2.0-KOMPENDIUM.md`) | fußballfachliches Wissen und Qualitätsmaßstäbe – **kein Bauauftrag** |
| Ist-Audit (`docs/FIS-2.0-00-AUDIT.md`, beim Kompendium-Abgleich fortgeschrieben) | was im Repository schon existiert und was fehlt |
| Einzelaufträge (`docs/FIS-2.0-FOLGEAUFTRAEGE.md`, Nutzerentscheide) | konkrete Umsetzung einzelner Bereiche |

- Das Kompendium nie als Auftrag lesen, alles sofort einzubauen: erst die vorhandene Umsetzung (u. a. `src/sim/ai/*`, `tactics.js`,
  `formation.js`, `combos.js`, `plan.js`) gegen die fachliche Anforderung prüfen; kein zweites Pressing-, Pass- oder Positionssystem,
  Vorhandenes erweitern.
- Fachlicher Nachweis bei jeder größeren Umsetzung: Welches beobachtbare Fußballverhalten ist besser geworden – und woran wird es
  gemessen (Messgröße, vorher → nachher)? Wirkt eine Schicht nicht, wird das ebenso klar gesagt.

Wortlaut: `docs/FIS-2.0-MASTERPROMPT.md` (dazu 8 Folgeaufträge: `docs/FIS-2.0-FOLGEAUFTRAEGE.md`, übergeben 2026-12-08); fachliche Referenz
`docs/FIS-2.0-KOMPENDIUM.md` (Abgleich: Konzept Abschnitt 12). Weiterentwicklung der bestehenden Engine,
kein Neubau. Phasen: **0 Ist-Audit** (nur lesen, keine Dateien ändern) → Freigabe → 1 Architekturkonzept → 2 Team- und Player-AI
→ 3 Spezialsysteme → 4 Gesamtintegration → 5 Abschlussaudit. Jede Phase wartet auf Freigabe.
**Phase 0 ✅ 2026-12-03** (`docs/FIS-2.0-00-AUDIT.md`). **Phase 1 ✅ Konzept 2026-12-03** (`docs/FIS-2.0-01-ARCHITEKTUR.md`):
neue Module context/roles/intent/coord/perception/options/space, `ai.js` bitgleich aufteilen, Messrahmen A–I zuerst;
Entscheide 2026-12-03: eigener Zufall für Wahrnehmung, Budget +20 % je Schicht / +50 % gesamt, Feinrollen
in allen Formaten, Personas zusammenlegen, abgeschaltete Schichten bleiben. **Schritt 2 ✅ 2026-12-03** Messrahmen `scripts/qa-fis.mjs` (A–I) und Basis
(`docs/FIS-2.0-02-MESSRAHMEN.md`): Ballbesitze bei allen Stilen 1,3–1,5 Pässe, Pressing schadet dem Gegner nicht, Spielintelligenz
wirkt nicht (`MIND` aus). **Schritt 3 ✅ 2026-12-03** (`docs/FIS-2.0-03-AUFTEILUNG.md`): `ai.js` → `sim/ai/*` (Mannschaft, ohne Ball,
am Ball, Standards, Torwart) mit Fassade, `sim/context.js` (Tempo, Gegner nah) – bitgleich. **Schritt 4 ✅ 2026-12-03** Feinrollen `sim/roles.js`
(`docs/FIS-2.0-04-ROLLEN.md`): TW, IV/AV, 6/8/10, FL, MS/FS für alle Systeme, nur lesend. **Schritt 5 (Teil 1) 2026-12-03**
(`docs/FIS-2.0-05-ABSICHT.md`): Spielphasen, Gegenpressing, Passweg zustellen (`intent.js`, `coord.js`) – Verhalten ändert sich,
Ertrag nicht (kein Ballgewinn, kein Fehler beim Gegner); `INTENT` aus. Teil 2: zweiter Mann darf angreifen, Wahl
Gegenpressing/Rückzug – ebenfalls ohne Ertrag; Druck wirkt erst mit Wahrnehmung (Schritt 6), danach Schritt 5 neu messen.
**Schritt 6 (Teil 1) 2026-12-03** (`docs/FIS-2.0-06-WAHRNEHMUNG.md`): Passzielwahl in `options.js` (bitgleich), Wahrnehmung
`perception.js` (aus). Mit Schritt 5 wirkt Pressing auf 5er/7er erstmals (Passquote des Gegners −3…5 Punkte), Großfeld noch nicht.
Teil 2: Unterschalter `decide` (ob gepasst wird, über Wahrnehmung), `rush` (Druck verkürzt Bedenkzeit), `miss` 0,6 – je einzeln
gemessen, keine Wirkung über alle Formate; alles aus. Hypothese: Engpass ist nicht die Passwahl, sondern wie Ballbesitz endet.
**Diagnose Ballbesitz 2026-12-03** (`docs/FIS-2.0-06b-BALLBESITZ.md`, `scripts/qa-poss.mjs`): größte Lücke ist Ballsicherung nach
der Annahme (7–11 % aller Besitze enden < 1 s danach ohne Zweikampf), dann Pässe ohne Ziel (5er 10 % aller Pässe, 4 % kommen an).
Teil 2 korrigiert: verloren wird beim Führen in einen Gegner hinein (Annahme sicher); Pässe ohne Ziel sind meist gewollte
Befreiungsschläge. Nächste Schicht: Entscheidung beim Führen mit Gegner in Reichweite.
**Ball sichern beim Führen 2026-12-04** (`docs/FIS-2.0-07-BALLSICHERN.md`): `CARRY_SAFE` (aus) mit Ablegen / Abdrehen / Abschirmen,
je einzeln gemessen. Ablegen wirkt in allen Formaten (−1…2 Punkte Verluste beim Führen, längere Besitze, Tore leicht weniger);
Abdrehen und Abschirmen verworfen (Tore brechen ein bzw. mehr Verluste). Ablegen eingeschaltet (Nutzerentscheid, Golden und
Regress-Basis neu); dabei Freistoß aus der eigenen Hälfte behoben (`setplays.js`, FK_HALF).
**Raum- und Druckmodell 2026-12-04** (`docs/FIS-2.0-08-RAUM.md`): `space.js` (Ankunftszeit, Kontrolle), `SPACE` (aus) für
Freilaufen und Passwahl, je einzeln gemessen. Abgefangene Pässe gehen nicht zurück; flache Pässe beim Freilaufen +1…2,5 Punkte,
aber bis +12 % Rechenzeit und weniger Tore im 5er. Beide aus, Baustein für Schritt 8.
**Abseits nach IFAB-Regel 11 2026-12-04** (`docs/FIS-2.0-09-ABSEITS.md`, Schritt 8a): `OFFSIDE_LAW` (aus) schließt die Lücken
Direktpass aus dem Abseits, Abpraller nach Schuss/Kopfball, Abfälschen/Parade, Eingreifen ohne Ballberührung. Gemessen
(Großfeld): zusammen etwa +1,3 Abseits je Spiel (6,0 → 7,3), Tore im Rauschen. Eingeschaltet (Nutzerentscheid).
**Läufe und Abseitslinie 2026-12-04** (`docs/FIS-2.0-10-LAEUFE.md`, Schritt 8b): `RUNS` (aus). Diagnose: 78 % der Abseitsstellungen
sind normale Pässe auf den Abseitsstehenden, 36 % parkten ≥ 2 s hinter der Linie. `hold` (Freilaufen nicht über die Linie): Abseits
7,5 → 2,9, Tore +0,34; `sense` (Passgeber erkennt Abseits): 7,5 → 3,9, Tore gleich; `back` ohne Wirkung. Alle drei eingeschaltet
(Nutzerentscheid). **Offen – Abseitssituationen:** Mit allen drei Teilen nur etwa 1,8 Abseitspfiffe je Spiel auf dem Großfeld, unter dem
Zielband 4–5 aus I23 (Bundesliga etwa 2,4 je Mannschaft). Wieder anheben über die Abwehrseite (Abwehrkette, Abseitsfalle, Schritt 8
„Abwehrkette/Abseitsfalle“) und über das Timing der Läufe in die Tiefe (Start beim Abspiel, zu früh gestartet = Abseits), nicht über
die Regel.
**Pressingauslöser 2026-12-04** (`docs/FIS-2.0-11-PRESSING.md`, Schritt 8c): `INTENT.trigger` (aus) – Rückpass, langsamer Pass,
Seitenlinie, Rücken zum Spielfeld, verunglückte Annahme; die zwei Nächsten laufen schon beim Pass an. Gemessen ohne gleichgerichtete
Wirkung (hohe Ballgewinne Großfeld +1,3, 7er/9er −0,9/−1,2), Rechenzeit bis +12 %. Bleibt aus.
**Überzahl am Ball 2026-12-04** (`docs/FIS-2.0-12-UEBERZAHL.md`, Schritt 8d): `PRESS_COUNT` (aus) – Passstreuung steigt mit jedem
weiteren Gegner im Umkreis 3 m und mit zugestellten Anspielstationen. Gemessen ohne Wirkung (Passquote je Gegnerzahl 0 bis −3 Punkte,
hohe Ballgewinne uneinheitlich). Ursache ist der zu hohe Grunddruck (68–78 % der Pässe mit Gegner < 2 m, Serie A etwa 10,5 %);
nächster Schritt: Grunddruck an Stil und Zone binden (A).
**Grunddruck nach Stil und Zone 2026-12-04** (`docs/FIS-2.0-13-GRUNDDRUCK.md`, Schritt 8e): `PRESS_BASE` (aus) – außerhalb der
Pressingzone stellt der Jäger nur (3 m Abstand). Druckanteil sinkt nur um 3–6 Punkte, keine zusätzlichen Ballgewinne. Der
Ballführende läuft selbst in den Verteidiger und spielt erst bei Kontakt ab – gehört zu Schritt 9 (Pressingresistenz).
**Pressingresistenz 2026-12-05** (`docs/FIS-2.0-14-PRESSRESIST.md`, Schritt 9): `PRESS_RESIST` (aus) – der Ballführende erkennt den
anlaufenden Gegner und entscheidet sofort. Druckanteil −15 bis −29 Punkte, aber weniger Abschlüsse, mehr Befreiungsschläge, Passquote
−2 bis −7 Punkte; ohne `early` neutral. Bleibt aus.
**Abseitsfalle 2026-12-05** (`docs/FIS-2.0-15-ABSEITSFALLE.md`, Schritt 10): `LINE_TRAP` (aus) – die stehende Kette rückt heraus,
wenn ein Angreifer an der Linie steht und der Ballführende gleich abspielt; jeder Verteidiger mit eigener Verzögerung. Abseits nur
2,1 → 2,5 je Spiel: Die Kette kommt aus dem Stand nicht rechtzeitig heraus. Bleibt aus.
**Timing und Fehler an der Abseitslinie 2026-12-05** (`docs/FIS-2.0-16-TIMING.md`, Schritt 11): `RUN_TIMING` (aus) – Stürmer
schätzt die Linie je nach Qualität falsch (`misjudge`), Passgeber erkennt Abseits je nach Qualität (`see`), Lauf in die Tiefe mit
Timingfehler (`depth`). Zusammen Abseits 2,1 → 5,5 je Spiel (Großfeld), Tore gleich, Passquote −2,5. **Eingeschaltet** zusammen mit `LINE_TRAP`
(Nutzerentscheid 2026-12-05), Regressionsbasis Großfeld neu geschrieben. Feinjustierung 2026-12-06: `depth`-Chance 0,5 → 0,35, Abseits 5,7 → 5,0. Offen: Kette rückt aus dem Stand zu langsam heraus (Antizipation).
**Antizipation der Kette 2026-12-05** (`docs/FIS-2.0-17-ANTIZIPATION.md`, Schritt 12): `LINE_TRAP.antic` (aus) – Falle schon bei
Ballkontrolle oder Pass unterwegs, Reaktion schneller je nach Qualität. Die Stürmer weichen im gleichen Maß zurück; Falle nicht
erfolgreicher (2,7 % statt 3,2 %), Abseits 5,7 → 6,2. Bleibt aus.
**Umschalten nach Ballgewinn 2026-12-05** (`docs/FIS-2.0-18-UMSCHALTEN.md`, Schritt 13): `TRANSITION` (aus) – Ball sichern gegen
geordneten Gegner (`secure`), Läufe in die Tiefe und Pass nach vorn gegen ungeordneten (`runs`, `look`). Diagnose: Konter wirken schon,
Schwachpunkt sind schnelle Verluste im Gewühl (30–50 % binnen 3 s). Ohne gleichgerichtete Wirkung. Bleibt aus.
**Phase 4 Gesamtintegration 2026-12-05** (`docs/FIS-2.0-19-INTEGRATION.md`): Diagnose aller Prüfpunkte – Ballknäuel, Laufwege,
Positionswechsel, Team- gegen Spieler-KI, Einzelaktionen, Passquote unauffällig; auffällig nur der Druckanteil (57–66 % der Pässe mit
Gegner < 2 m). `MARK_LOOSE` (aus, lockere Deckung ballfern) ohne Wirkung – der Druck entsteht nach der Annahme (Bedenkzeit).
**Ein- und zweikontaktiges Spiel 2026-12-05** (`docs/FIS-2.0-20-SCHNELLSPIEL.md`): `QUICK_PLAY` (aus) – ohne Druck Ball quer/zurück
laufen lassen, schneller neu entscheiden. Druckanteil höchstens −4 Punkte, uneinheitlich. Bleibt aus. Der Druckanteil ist gegen alle
einzelnen Eingriffe robust; vermutlich Platzdichte und Maß (zählt auch nicht angreifende Gegner). Offene Punkte aus Balancing-QA B
(I7/I14 Kopfball, V10, I6, I9, I11/I12) laufen danach weiter oder gehen in FIS auf – Entscheidung nach dem Audit.
Nachtrag 2026-12-06: auch mit aktivem Druck (Gegner < 5 m läuft an) 52–57 % – echter Befund, bleibt offen.
**Phase 5 Abschlussaudit ✅ 2026-12-06** (`docs/FIS-2.0-21-ABSCHLUSSAUDIT.md`): vitest 1756/1756, Build, E2E, Determinismus gleich,
Langzeit 8 Saisons ohne Fehler, Regression 0 Warnungen, Rechenzeit unverändert. Großfeld (match-audit): 2,78 Tore, 4,2 Abseits.
Offen: Druckanteil, Tore Großfeld etwas niedrig, Kopfballtore 5 %, Phase 3 Punkte 7–10.
**Kopfball und Flügelspiel 2026-12-06** (`docs/FIS-2.0-22-FLUEGEL.md`, I7/I14): Befund Großfeld 8,3 Flanken je Spiel (PL 22,4), 1,1
Kopfbälle aufs Tor (PL 4,0 Kopfballschüsse), Kopfballtore 2,2 %. Der Ball kommt zu selten außen an (14,5 Ballbesitze außen vorn je Spiel),
die Außen im Mittelfeld stehen 10,5 m hinter dem Ball. `WING_PLAY` (aus) mit `pass`, `carry`, `high`: Flanken höchstens 9,0, Kopfballtore
im Rauschen. Bleibt aus. I7/I14 offen – nächster Hebel Grundordnung im Ballbesitz oder Verwertung aus 9–12 m (Nutzerentscheid).
**Druckanteil – Diagnose 2026-12-06** (`docs/FIS-2.0-23-DRUCK.md`): Auch nach StatsBomb-Maß (Verteidiger läuft selbst an) 72–82 % der
Pässe unter Druck; frei Angenommene werden binnen 1,2–1,8 s angelaufen, zu vier Fünfteln vom Jäger. Proben mit `PRESS_BASE` und
`PRESS_RESIST` (aus): einzeln ohne Wirkung, zusammen < 2 m 12–14 %, < 5 m 56–64 %, aber kaum noch Ballverluste. Braucht neues
Abwehr- und Angriffsmodell (Mittelfeldblock, Abspiel vor dem Kontakt) – Nutzerentscheid.
**Mittelfeldblock 2026-12-06** (`docs/FIS-2.0-24-BLOCK.md`, Nutzerentscheid „A“): `BLOCK` (aus) – `hold`/`flight` (Jäger stellt außerhalb
der Pressingzone, Anlaufen nur bei Auslösern), `release` (Abspiel vor dem Kontakt). Druck < 2 m 49–69 % → 18–25 %, < 5 m 72–82 % →
49–58 %; Tore sinken (Großfeld 2,47 → 1,60, mit Block nur in der gegnerischen Hälfte 2,10). Bleibt aus; Zielkonflikt Druck gegen Tore
– Nutzerentscheid zu Teil 3 (Angriff gegen stehenden Block). Teil 3 erster Durchgang: 63–89 % der Schüsse fallen ≤ 10 s nach Ballgewinn;
mit `BLOCK` weniger Ballgewinne, Strafraumbetretungen und Dribblings. `relZone`, `gap` 3,5 holen die Tore nicht zurück – braucht
eigenes Vorhaben „Angriff gegen geordneten Gegner“.
**Angriff gegen geordneten Gegner 2026-12-06** (`docs/FIS-2.0-25-ANGRIFF.md`, Nutzerentscheid „A“): `BLOCK` kostet die Tore direkt nach
Ballgewinn; Tore aus geordnetem Angriff bleiben gleich. Großfeld: geordneter Angriff erreicht den Strafraum nur in 4,5 %, letzte Linie
19 m vor dem Tor. `ATTACK_SET` (aus) mit `box`, `ahead` ohne Wirkung. Nächste Kandidaten: Pass in die Tiefe hinter die Kette,
Dribbling, Doppelpass (Nutzerentscheid).

### FIS 2.0 – Verhalten der Spielerrollen und Positionen (Nutzerauftrag 2026-12-06)
**Maßstab (Nutzerhinweis 2026-12-07, `docs/FIS-2.0-33-MASSSTAB.md`):** Ein Großfeld-Spiel sind 10 Minuten in echtem Tempo – echte Werte
je Spiel auf die gespielte Zeit herunterrechnen (Faktor 1/9) oder je Tor bzw. je Schuss vergleichen. Je Tor: Flanken 3,0 (echt 7,8),
Ecken 1,2 (echt 3,3–3,6), Kopfball-Schüsse 0,7 (echt 1,4); Schüsse je Tor passen.
Wortlaut: „Stürmerverhalten, Mittelfeld, Abwehr, Torwart bzw. Verhalten einzelner Spielerrollen, Positionen muss auf die Roadmap.“
Ausgangslage: Die Feinrollen sind schon berechnet (`src/sim/roles.js`, Schritt 4: TW, IV/AV, 6/8/10, FL, MS/FS, Seite L/C/R, alle
Formate nach Nutzerentscheid E3), das Spiel nutzt sie aber nicht – heute entscheidet nur die Grundrolle (gk/def/mid/fwd). Befunde der
letzten Schritte, die an den Rollen hängen:
- Stürmer bringen auf dem Großfeld 74 % der Bälle selbst ins Angriffsdrittel, der zweite Stürmer steht auf Ballhöhe, vorn 0,74 Mitspieler
  gegen 3,6 Gegner (`docs/FIS-2.0-25-ANGRIFF.md`); geordnete Angriffe erreichen den Strafraum nur in 4,5 %.
- Außen im Mittelfeld stehen im Mittel 10,5 m hinter dem Ball (`docs/FIS-2.0-22-FLUEGEL.md`); Flanken 8,3 je Spiel (PL 22,4).
- Den Druck macht immer der Nächste (Jäger), egal welche Rolle (`docs/FIS-2.0-23-DRUCK.md`).
- Kopfballtore 2,2 %, Kopfbälle aus 9–12 m kaum verwandelt (I7/I14).

Vorgehen (wie bisher: je Rolle eine Teilschicht mit Schalter, Standard aus, einzeln messen, Werte belegt oder als Spielwert markiert):
1. **Diagnose je Rolle** (nur messen): Positionen im Ballbesitz und gegen den Ball, Laufwege, Aktionen (Pässe, Dribblings, Zweikämpfe,
   Schüsse, Flanken, Kopfbälle) je Feinrolle und Format; Vergleich mit belegten Profi-Werten, wo es sie gibt.
   ✅ 2026-12-06 (`docs/FIS-2.0-26-ROLLEN.md`): Stürmer sind die Ballführenden (meiste Kontakte, Dribblings, Verluste; passen öfter
   als IV, echt IV ≈ 4× MS laut FA); Spielaufbau über die Abwehr fehlt; 6 und 8 gleich tief; AV flanken nie; TW verliert 1,6
   1-gegen-1 je Spiel. Vorschlag: zuerst Spielaufbau und Stürmer.
   **Teil 1 Spielaufbau und Stürmer 2026-12-06** (`docs/FIS-2.0-27-ROLLENSPIEL.md`): `ROLE_PLAY` (aus) – `layoff` (MS legt ab: Pässe
   5,6 → 7,5, Tore eher mehr), `six` (6er 5 m tiefer), `build` (nicht nötig: TW spielt schon 75 % kurz). Nächster Teil: IV und 6er als
   Verteiler. **Teil 2** `dist` (aus): IV passen kaum mehr (4,7 → 5,0), weil sie den Ball selten bekommen – es wird kaum zurück-
   gespielt. Das Rollenbild hängt am Ballbesitzspiel insgesamt (Ball halten, zurück- und querspielen, neu aufbauen).
   **Ballbesitzspiel (A) 2026-12-06** (`docs/FIS-2.0-28-BALLBESITZ.md`, Nutzerentscheid „A, dann B dann C, dann weiter“): 0,66–0,99 Pässe
   je Ballbesitz (Opta 2,84–5,1 je Spielzug), 46–58 % ohne Pass. Ursache: 36–42 % der geplanten KI-Pässe verfallen (Sperre nach der
   Dribbel-Berührung). `POSSESS` (aus): `exec` (+31 % gespielte Pässe), `keep`; zusammen 1,0–1,3 Pässe je Ballbesitz. Offen: Passquote,
   Ballverluste beim Dribbeln. Danach B (AV, TW), dann C (Zwischenstand, Einschalten).
   **B 2026-12-06**: `ROLE_PLAY.fb` (aus) – AV rückt im Stil „ausgewogen“ nie auf (Engagement ≈ 0) und hängt 15–25 m hinter dem
   Laufziel; mit Schalter kaum Wirkung (Flanken AV 0,00 → 0,05). Torwart: kein sauberer Vergleich (eigene Zählung nötig), keine Änderung.
   **C 2026-12-07** (Nutzerentscheid „2“): `POSSESS.exec` + `ROLE_PLAY.layoff` + `ROLE_PLAY.six` **an** (qa-fis 550 Spiele je Format:
   Pässe je Ballbesitz Großfeld 1,44 → 2,04, Passquote 63,9 → 66,8 %). Alle anderen Schalter bleiben aus.
   **Offen – Großfeld-Tore anders anheben** (Nutzerauftrag 2026-12-07: „Tore auf dem Großfeld muss anders angehoben werden“): Mit den
   neuen Schaltern sinken die Tore im Stil „ausgewogen“ auf dem Großfeld 1,13 → 0,80 je Spiel. Ursache suchen (Abschlüsse aus dem
   geordneten Angriff, Strafraum nur 4,5–5,9 %, Kopfballtore), nicht über weniger Druck oder Torwartschwäche ausgleichen.
   **Diagnose 2026-12-07** (`docs/FIS-2.0-29-GROSSFELDTORE.md`): Torquote je Schuss unverändert, es fehlen Abschlüsse; nur 25 % der
   Schüsse aus dem Strafraum (Premier League etwa 67 %, Opta). `SHOT_RANGE` 22/25 m hebt die Tore etwas, kostet aber Ecken (3,15 → 0,9)
   und Kopfballtore – bleibt aus. Hebel: Weg in den Strafraum hinter die Kette (Steilpass mit getimtem Lauf, Dribbling, Doppelpass).
   **Tiefe 2026-12-07** (`docs/FIS-2.0-30-TIEFE.md`): Steilpässe werden 35 m vor dem Tor angenommen (3 % im Strafraum), Zielpunkt fest
   3 m hinter der Linie. `DEEP_PASS` (aus): tiefster Punkt, an dem der Läufer das Laufduell gewinnt – Großfeld „ausgewogen“ 0,80 → 1,50
   Tore (qa-fis 550 Spiele), andere Formate im Rauschen. **Eingeschaltet** (Nutzerentscheid), nur auf dem Großfeld.
   **Ballverluste 2026-12-07** (`docs/FIS-2.0-31-BALLVERLUSTE.md`): 15,5 je Spiel, der Ballführende dribbelt in den Gegner vor ihm
   (3,4 Mitspieler frei). `BLOCK.release`/`PRESS_RESIST` senken sie auf 4–5, kosten aber Tore in allen Formaten (Tore nach Ballgewinn).
   Nutzerentscheid: aus lassen, erst die Rollenpunkte, dann neu messen.
2. **Stürmer (MS, FS):** Tiefe und Abseitslinie halten, Läufe hinter die Kette, Wandspieler/Ablage, Strafraum besetzen bei Flanken,
   Flügelstürmer diagonal nach innen, Pressing als erste Linie.
   **2026-12-07**: `ATTACK_SET.ahead` (Stürmer an die letzte Linie) mit `DEEP_PASS` neu gemessen (Großfeld): Tore 2,42 → 2,67
   (`goaldiag` 60) bzw. 2,52 → 2,35 (`hdrdiag` 200), Steilpass im Strafraum angenommen 12,8 → 14,7 % – im Rauschen, bleibt aus.
   Stand je Spiel (`roldiag`, 4 Systeme × 12): MS 69 Ballkontakte, 9,5 Pässe, 5,6 Dribblings ≥ 2 s, 4,0 Ballverluste, 2,7 Schüsse,
   0,33 Tore; im Ballbesitz 16 m vor dem Ball, etwa 6 m vor der letzten Linie.
   **Kopfball 2026-12-07** (`docs/FIS-2.0-32-KOPFBALL.md`): `HEAD_SHOT` (aus) – Kopfball weiter in die Ecke bzw. mehr Tempo: Kopfballtore
   0,06 → höchstens 0,085 je Spiel, im Rauschen. Es fehlen Kopfball-Abschlüsse überhaupt (1,7 statt 4 je Spiel), also Flanken (7,5 statt
   22,4) und Ecken (2,9 statt 9,6–10,3). Seit 2026-12-24 mit neuem Torwart-Anteil an, siehe Punkt 63.
3. **Mittelfeld (6, 8, 10, FL):** 6 vor der Abwehr (absichern, Passwege zustellen, verteilen); 8 nachrücken, zweite Bälle; 10 zwischen
   den Linien, Steilpass, Abschluss vom Strafraumrand; Flügel Breite halten, 1-gegen-1, Flanke.
   **Flügel 2026-12-07** (Großfeld, `widediag`/`hdrdiag` 200 Spiele): Nur 27,5 % der Ballbesitze im letzten Drittel laufen über außen
   (11,5 je Spiel); außen: Flanke 28 %, Pass 44 %, Ballverlust 25 %, Abnehmer im Strafraum nur bei 29 %. `WING_PLAY` (aus) mit `exec` neu
   gemessen: außen 27,5 → 29,3 % (`pass`) bzw. 33,7 % (+ `high`), Flanken 7,5 → 8,1, Tore 2,52 → 2,44 / 2,22, Kopfballtore im Rauschen –
   bleibt aus.
   **Abnehmer bei Flanken 2026-12-07** (`docs/FIS-2.0-34-FLANKE.md`): Flanke 0,63 s nach Eintritt außen, im Strafraum nur MS 0,78, 8er
   0,23, ballferner Außen 0,16 (8er 30 m, Außen 34 m vom Tor). `CROSS_WAIT` (aus, warten auf 2 Abnehmer) ohne Wirkung. Engpass: Nachrücken
   des 8ers.
   **8er 2026-12-07** (`docs/FIS-2.0-35-ACHTER.md`): `MID_RUN` (aus, 8er sprintet in den Strafraum) – 8er im Strafraum 0,23 → 0,35 je
   Flanke, Tore im Rauschen eher weniger. Laufwege allein sind nicht der Engpass; Angriffe im letzten Drittel sind sehr kurz.
   **Ballbesitz länger 2026-12-07** (`docs/FIS-2.0-36-BESITZDAUER.md`): Dauerdruck – Großfeld 47 % der Pässe mit Gegner < 2 m (echt etwa
   10,5 % unter Druck). `BLOCK` + `release` + `flight`: 13 %, ruhigeres Spiel, aber Tore − 0,6 bis − 0,8. Nutzerentscheid: Block an, Tore
   anders holen – Block als Mess-Basis, Angriffsschichten darauf neu messen.
4. **Abwehr (IV, AV):** Linie und Abseitsfalle, Herausrücken auf den Gegenspieler, Absichern; AV Breite, Hinterlaufen, Rückwärtsbewegung,
   Flanken verhindern; Spieleröffnung.
   **Diagnose 2026-12-08** (`docs/FIS-2.0-37-ABWEHR.md`): Großfeld – eigener Ballverlust im Abwehrdrittel gegen ungeordnete Abwehr
   führt zu etwa 0,9 der 2,4 Tore je Spiel (14 % Tor); Pässe hinter die Kette 0,47 Tore. Kette: vorderster–hinterster Verteidiger 5,2 m.
   **Aufbau 2026-12-08** (`docs/FIS-2.0-38-AUFBAU.md`): `BUILD_SAFE` (aus) – `gk` (kurz nur bei 8 m Platz): Verluste im Aufbau 10,9 → 8,9,
   Stil „effekt“ verliert Tore (Großfeld 3,70 → 3,00); `pass` ohne Wirkung. **`gk` eingeschaltet** (Nutzerentscheid 2026-12-08).
   **Kette 2026-12-08** (`docs/FIS-2.0-39-KETTE.md`): Kettenspieler 6,6 m vor ihrem Linienziel (Linie fällt mit dem Ball). `LINE_DROP`
   (aus, Sprint zurück) ohne Wirkung auf Pässe hinter die Kette.
5. **Torwart (TW):** Stellungsspiel, Herauslaufen, Flanken abfangen, Spieleröffnung kurz/lang, mitspielen hinter hoher Linie
   (überschneidet sich mit Phase 3 Punkt 9 Torwart).
   **Diagnose 2026-12-08** (`docs/FIS-2.0-40-TORWART.md`): Paradenquote 77,5 % (beste PL-Torhüter 73,5–82,4 %), 50 % der Schüsse aufs Tor
   (PL etwa 45–50 %). Schüsse aus 11–25 m gehen zu oft rein (16–25 m: 11,6 % Tor je Schuss, echt außerhalb des Strafraums 4,2 %).
   Spieleröffnung: `BUILD_SAFE.gk` an (`docs/FIS-2.0-38-AUFBAU.md`).
6. **Zusammenspiel:** mit `BLOCK` (Rollen im Mittelfeldblock) und `ATTACK_SET` (Angriff gegen geordneten Gegner) messen; Nutzerentscheid
   zum Einschalten.
   ✅ **2026-12-08** (`docs/FIS-2.0-41-ROLLEN-ABSCHLUSS.md`): auf der Block-Basis gemessen (`docs/FIS-2.0-36-BESITZDAUER.md` E); Stand
   aller Schalter und fachliche Befunde für den Kompendium-Abgleich. **Strang abgeschlossen.**

### 11.18 Spielqualität und neue Ideen (vom Nutzer festgelegt, 2026-11-11)
Reihenfolge: erst die Spielqualität (A), dann Ausbau des Bestehenden (B), dann die neuen Ideen (C). Der Test auf einem echten
Android-Gerät steht nach Nutzerentscheid ganz am Ende.

**A – Spielqualität**
1. **Balance über lange Karrieren messen.** ✅ **Erste Messung 2026-11-12** (`scripts/balance-audit.mjs`, echte simulierte
   Spiele, selbst angelegter Trainer, drei Spielweisen; 12 Karrieren × 12 Saisons ab Liga 1 und je 6 × 6 mit Start in den Ligen
   1, 5, 7, 9, 10, 12; keine Abstürze).
   - Gemessen und belastbar: Stimmung, Energie und Vertrauen hängen nirgends dauerhaft am Anschlag. In den Ligen 1–5 gab es
     keine Entlassung (252 Saisons), ab Liga 7 wird entlassen.
   - **Befund Familie:** Die Geduld der Familie fällt bei einem Trainer, der jede Woche beide Aktionen nutzt, im Mittel nur auf
     82–90 und im schlechtesten Zehntel auf 65–85 – der Bereich unter 60 wird praktisch nie erreicht. Die Ereignisse dafür
     (familienwochenende, priv_krise, priv_trennung) kamen in keiner Messung vor. Die Werte hat der Nutzer am 2026-10-31
     festgelegt. ✅ **Nutzerentscheid 2026-11-12:** „ein Mittelding, je nach Schwierigkeitsgrad schwieriger" – umgesetzt in
     difficulty.js (normal: Krise unter 45, ab der Regionalliga ein Punkt Geduld weniger in jeder zweiten Woche; hart: unter 60,
     ein Punkt je Woche; entspannt: wie vorher). Offen: nachmessen, sobald der Mess-Bot oben mithalten kann.
   - **Behoben:** Fast jeder Trainer ohne Käufe galt als „Sparfuchs" (10 von 12 Saisons). Jetzt erst ab 20 000 € auf dem Konto
     (Spielwert).
   - **Nicht belastbar:** Kasse und Tabellenplatz in den oberen Ligen. Der Mess-Bot stellt nicht um, kauft kaum ein und steigt
     von dort regelmäßig ab (im Mittel Platz 5 von 6); die 3 bis 7 Entlassungen je 10 Saisons oben messen den Bot, nicht das
     Spiel. Der Start in den Ligen 5 und 7 trägt zudem den Unterhalt der vollen Zulassung (Kasse tief im Minus). Offen: ein Bot,
     der spielt wie ein Mensch (Aufstellung, Transfers, Taktik), dann Kasse und Entlassungen oben neu messen.
2. **Ereignisdichte prüfen.** ✅ **Erste Zählung 2026-11-12** (`scripts/events-count.mjs`: 72 Karrieren × 12 Saisons über alle
   zwölf Ligen, 9504 Wochen, gemischte Ergebnisse ohne simulierte Spiele).
   - In 67 % der Wochen gibt es ein Ereignis, in jeder Liga zwischen 63 und 71 %. Keines ist zu häufig: vorn liegen die
     Derby-Wochen (je 5,9 %, so gewollt), Angebote (5,0 %) und Tims Runde (3,3 %); alles andere unter 2 %.
   - 170 von 202 ziehbaren Ereignissen kamen vor. Von den 32 fehlenden gehen die meisten auf die Messung zurück (keine Alten
     Herren und kein NLZ gegründet, keine simulierten Verletzungen, Vereinswechsel am Wechsel vorbei gesetzt). Echte Lücke: die
     drei Familien-Ereignisse aus Punkt 1.
   - ✅ **Geprüft 2026-11-15** (tests/event_reach.test.js): Die elf nie gezählten Ereignisse scheitern an der Messung, nicht am
     Spiel. Die Zählung würfelt nie ein 0:0 (`tiger_schlaf`), lässt Spieler sich nicht entwickeln (`profivertrag` ab Stärke 68,
     `berater` ab 130 – Profikader liegen bei 141 und mehr), hat keine Jugend (`profi_scout` → `profi_rueckkehr`,
     `mittraining_graetsche`, `pate_meint`), keine Unruhe (`grueppchen`, `mannschaftsrat`), vermutlich keinen Pokal in Reichweite
     (`elfmeter_training`). `rasenheizung` ist ein Bau, kein Ereignis. Der Test stellt für fünf davon (Grüppchen, Mannschaftsrat,
     Profivertrag, Tim schläft, Profi-Scout) den Zustand her und zeigt, dass sie dann kommen; die übrigen nur nach der Bedingung im Code; die Ligen 1 und 11 bleiben in der Zählung dünn besetzt.
3. **Einstieg für neue Spieler.** ✅ **Erster Durchgang 2026-11-12** (frische Karriere im Hochformat durchgeklickt und jede
   Seite vermessen): Überschrift der Gründungsversammlung war abgeschnitten (behoben); die Kasse war in Woche 1 5,4 Bildschirme
   lang – Ausrüster-Angebote jetzt eingeklappt; unter „Du" waren 17 von 35 Knöpfen gesperrt – der Privat-Block zeigt je Bereich
   nur noch die nächste Stufe. Reiter zusammengelegt ✅ (2026-11-15: je vier, Clubhouse.js MERGED). Startseite (Anpfiff auf dem ersten Bildschirm) und Trikot-Editor (81 statt 136 Knöpfe) ✅ (2026-11-15). Offen:
   ein zweiter Durchgang im Querformat und mit einem echten Neuling.
4. **Spielstände absichern.** ✅ **2026-11-12** (career.js saveCareer/restoreBackup, tests/savebackup.test.js): je Speicherplatz
   eine Sicherung vom Ende der letzten Saison, unter „Spielstände" mit „Dorthin zurück". Export und Import als Datei gab es schon.
   Eine Sicherung je Platz, weil der Browser-Speicher knapp ist (ein Stand hat 100–230 KB, gemessen).
5. **Schwierigkeitsgrad.** ✅ **2026-11-12** (career/difficulty.js, tests/difficulty.test.js): entspannt, normal, hart – Wahl
   beim Anlegen des Trainers, umstellbar unter Verein → Du. Wirkt auf den Druck des Vorstands (×0,7 / 1 / 1,3), das
   Sponsorengeld (×1,15 / 1 / 0,85) und die Familie (siehe Punkt 1). Alles Spielwerte; alte Spielstände laufen auf „normal".

**B – Ausbau des Bestehenden** (Nutzerwunsch 2026-11-11)
6. **3D-Spiel verbessern: Ecken und Einwürfe.** ✅ **Erste Lieferung 2026-11-12**, jeweils gemessen:
   - **Elfmeter nach Ecken:** Beim Kopfballduell im Strafraum wurde viel zu oft gepfiffen (fouls.js FOUL.headerBox). Elfmeter je
     Spiel 0,54 / 0,70 / 0,34 → 0,36 / 0,28 / 0,23 (7er / 9er / Großfeld, 100 Spiele; echt: Bundesliga 0,30 in 2018/19 und 0,19 in
     2024/25); Elfmeter nach 7 / 13 / 4 % der Ecken → rund 3 %; Tore nach Ecken 10,4 / 12,0 / 10,3 % → 8,5 / 6,6 / 8,3 %.
     Folge: rund 0,2 Tore je Spiel weniger (300 Spiele: Großfeld 1,74 → 1,57, 9er 2,30 → 2,07).
   - **Einwürfe:** Zwei Mitspieler bieten sich an (kurz und die Linie entlang), der Werfer wartet bis zu 2,6 s auf sie
     (ai.js throwInOffers, `scripts/throwin-check.mjs`, tests/throwin_offer.test.js). Zuerst am Ball ist ein Mitspieler in
     81 / 85 / 92 % der Einwürfe (vorher 75 / 50 / 38 %); ohne freien Mitspieler in Wurfweite 2 / 4 / 1 % (vorher 55 / 77 / 88 %).
   - **Verworfen (gemessen, ohne klare Wirkung):** mehr Verteidiger in Raumdeckung bei Ecken; stärker streuende Schüsse im Gedränge.
   - Offen: Tore nach Ecken (binnen 8 s) liegen bei 7,6–11,1 % (240 Spiele je Platz, 2026-11-15; Profis rund 3 %, Opta über The
     Analyst; Ziel vom Nutzer rund 5 %). Geprüft und verworfen (2026-11-15, je 240 Spiele): Raumdeckung mit 1–2 Verteidigern mehr,
     schwächere Kopfbälle im Duell (Faktor 0,6 → 0,4), Beinblock für flache Schüsse (geblockt 1–6 % → 11–15 %, Ecken kaum
     weniger, Tore insgesamt deutlich weniger). Nach Ecken gibt es seltener einen Abschluss als bei Profis (rund 22 % statt 39 %),
     der trifft aber aus 7–10 m viel öfter; kurze Ecken führen in 8–16 % zu einem Tor. Mit dem Nutzer vertagt; Angreifer laufen ein ✅ (2026-11-13,
     ai.js CORNER_RUN, tests/corner_runin.test.js); Ballbesitz nach dem Einwurf ✅ geprüft (2026-11-14): Die Messung zählte jede Unterbrechung als Verlust, auch Fouls am
     eigenen Spieler; richtig gezählt 42–52 % nach 5 s (Premier League 2018/19: 54 %, Stone, Smith & Barry 2021) – für Amateure
     plausibel, keine Änderung; weiter Einwurf in den
     Strafraum ✅ (2026-11-14, ai.js LONG_THROW, tests/longthrow.test.js); Freistoß-Varianten und Abstand je Platz ✅ (2026-11-14,
     setpieces.js FK_DISTANCE, ai.js FREE_KICK, tests/freekick_rules.test.js).
7. **Animationen.** ✅ **2026-11-13:** Die Torwart-Animationen aus 11.1 gab es schon alle (render/player/keeper.js: Hechtsprung mit
   Abrollen, Fangen in drei Höhen, Fausten, Abwurf, Abschlag, Breitmachen, Fehlgriff). Neu: Arm hoch vor der Ecke, Winken beim
   Einwurf (render/reactions.js setPieceGestures, tests/setpiece_gestures.test.js). Ursprünglicher Punkt: offene Punkte aus 11.1 (Torwart: Hechtsprung mit Abrollen, Fangen, Fausten) und neue für Ecken und Einwürfe.
8. **Ereignisse in allen Bereichen:** neue Ereignisse für jede Liga und jeden Bereich (Kabine, Vorstand, Jugend, Zweite, Frauen,
   Alte Herren, Sponsoren, Fans, Presse, Privat, Nationalteam). Nach der Zählung aus Punkt 2, damit Lücken zuerst gefüllt werden.
   🔶 **Teil 1, 2026-11-14** (career/teamevents.js, tests/teamevents.test.js): Zählung nach Bedingung – Zweite 0, Frauen 2 (nur
   Gründung). Neu je drei für Zweite und Frauen. 🔶 **Teil 2, 2026-11-14:** Zählung nach Bedingung und Text: Nationalteam 0,
   Fans 7 (meist ab Regionalliga) – je drei neu. Kabine 19, Vorstand 11, Presse 14, Sponsoren 18, Jugend 22 (vorerst genug).
9. **Neue Textbausteine für alle interaktiven Bereiche.** 🔶 **Teil 1, 2026-11-13:** Seitenlinie im Liveticker (sim/touchline.js
   vary) und Kneipe (career/pub.js say), ohne den Spielzufall. Teil 2: Stadionsprecher, Kreisblatt-
   Schlagzeilen, Zurufe. Bank ist schon lagebezogen formuliert. ✅ Chat (2026-11-14): die kürzesten Listen (zwei bis vier Fassungen) auf vier bis acht.
   Ursprünglicher Punkt: Chat, Kneipe, Zurufe, Bank, Liveticker, Kreisblatt, Stadionsprecher,
   Halbzeit, Verhandlungen – mehr Vorlagen, damit sich nichts schnell wiederholt. Deutsch und Englisch.

**C – Neue Ideen**
10. **Karriereende und Vermächtnis.** ✅ **2026-11-13:** Abschied, Nachfolger und Ehrenpräsident gab es schon (legacy.js); neu ist
    der Rückblick der Ära (Aufstiege, Abstiege, beste Platzierung; tests/farewell.test.js). Ursprünglicher Punkt: Der Trainer altert; Abschied mit Rückblick und Ehrentafel, Weiterspielen mit einem Nachfolger
    im selben Verein.
11. **Pressekonferenz ab der Regionalliga.** ✅ **Erste Lieferung 2026-11-13** (career/presse.js, tests/presse.test.js): Spitzenspiel
    mit Ansage und Nachfrage eine Woche später, Siegesserie, Personalfrage. ✅ **2026-11-15:** Abstiegskampf, Pokal, Auftreten je Trainertypus;
    Wirkung auf die Fans (Förderverein). Ursprünglicher Punkt: zwei bis drei Fragen vor oder nach wichtigen Spielen; Antworten wirken auf Kabine,
    Vorstand und Fans (passt zu Auftreten und Trainertyp aus Punkt 17).
12. **Rivalität zwischen Trainern.** ✅ **Erste Lieferung 2026-11-13** (career/coachrival.js, tests/coachrival.test.js): ein
    Trainer mit Namen und Bilanz, folgt in eine neue Liga, Stichelei vor und Handschlag nach dem Duell. Gesicht ✅ (2026-11-15, rivalLook). Hitze im Spiel,
    Abwerben, Lehrgang ✅ (2026-11-15). Ursprünglicher Punkt: ein gegnerischer Trainer, der über mehrere Saisons wiederkehrt, mit Vorgeschichte.
13. **Spieltag als Erlebnis im Amateurbereich.** ✅ **Erste Lieferung 2026-11-13** (render/props.js makeMatchdayStaff): Platzwart
    mit Kreidewagen und Vereins-Linienrichter als stehende Figuren; die Bratwurstbude gab es schon. Flutlichtausfall als Ereignis am Schwarzen Brett
    (2026-11-13). Bewegte Figuren ✅ (2026-11-15, MatchView staffFrame). Flutlicht-Ausfall sichtbar ✅ (2026-11-15, MatchView mastShade). Ursprünglicher Punkt: Platzwart, Bratwurststand, Linienrichter aus dem eigenen Verein, ausgefallenes
    Flutlicht – kleine sichtbare Dinge am Platz.
14. **Legenden des Vereins.** ✅ **Erste Lieferung 2026-11-13** (career/legends.js, tests/legends.test.js): Abschied mit drei
    Ehrungen, Tafel im Museum, Besuch beim Training. Feste Rückennummern ab der Kreisklasse C mit Sperre für Legenden (career/numbers.js,
    tests/numbers.test.js; Ablauf nach 10 Saisons, Freigabe von Hand ab 3). Rückkehr in den Vorstand und Nummern der Gegner ✅ (2026-11-15). Ursprünglicher Punkt: Abschiedsspiel, Trikotnummer wird nicht mehr vergeben, Rückkehr als Co-Trainer oder im Vorstand;
    verbindet Ehemalige (alumni) und Museum.
    (Nicht aufgenommen nach Nutzerentscheid: Saisonziele zum Selbstwählen.)

**E – Seitenlinie und Spielbetrieb** (vom Nutzer gewünscht, 2026-11-15)
16. **Trainer an der Seitenlinie mit Gesten.** ✅ **2026-11-15** (render/coaches.js, sim/coachclash.js, tests/coaches.test.js; Rasen- und Ascheplatz). In jedem Karrierespiel stehen beide Trainer in ihrer Coaching-Zone: reinrufen,
    Laufwege zeigen, Jubel und Ärger. Je heißer die Rivalität (coachrival.js), desto wilder; ab einer gewissen Hitze Nase an Nase,
    der Schiri trennt und kann Gelb zeigen (IFAB Regel 12: Karten auch für Teamoffizielle), im schlimmsten Fall Tribüne.
    Grafik-Budget Ascheplatz dafür auf 80 Draw Calls angehoben (Nutzerentscheid 2026-11-15).
17. **Betreuerstab an der Bank.** ✅ **2026-12-28** (sim/benchcrew.js, render/bench.js, crowd.js, tests/benchcrew.test.js). Co-Trainer, Masseur, Teamarzt, Zeugwart usw. als eigene Anstellungen; wer angestellt ist, sitzt
    im Spiel sichtbar auf oder an der Trainerbank (Trainerteam aus 11.17 Punkt 5 und Ehrenämter aus staff.js einbeziehen).
    Gebaut: neue Ehrenämter Masseur und Zeugwart, Mannschaftsarzt im Trainerteam ab der Regionalliga; die Gegner haben je nach Liga
    null bis sieben Leute. Sie jubeln und ärgern sich mit. Rasen-, Asche- und Sportplatz, Großfeld und Stadien (Halle, Park,
    Parkplatz und Hinterhof haben keine Trainerbank).
18. **Profibereich am Spielfeldrand.** Vierter Offizieller mit Auswechseltafel (Rückennummern raus/rein) und Anzeige der
    Nachspielzeit. Dafür die Nachspielzeit in die Simulation einbauen (Unterbrechungen, Wechsel, Tore zählen; Regel 7).
    Gebaut 2026-12-27 (docs/TAKTIK-KERN-27-GESPANN.md): vierter Offizieller mit Tafel ab der 3. Liga, Assistenten ab Kreisliga A.
    Die Tafel zeigt die Nachspielzeit nur an, die Spieldauer bleibt.

**F – Gameplay 2.0** (vom Nutzer festgelegt, 2026-11-16). Kein Neubau, sondern Schicht für Schicht: jede Schicht neu, per Schalter
umschaltbar, mit 240 Spielen je Spielform gegen die alte gemessen (scripts/match-audit.mjs und eigene Messskripte); was nicht besser
ist, fliegt raus. Rückmeldung des Nutzers, was beim Zuschauen stört: dumme Pässe, zu viel Gewühl, Abpraller werden nicht
antizipiert, Richtungswechsel sehen aus wie auf Glatteis, kein Freilaufen, sehr viele Einzelaktionen.
19. **Entscheidungen der KI** (gegen dumme Pässe und zu viele Einzelaktionen): Statt vieler Einzelregeln bewertet der Ballführer jede
    Möglichkeit – Pass, Schuss, Dribbling, Flanke, Halten – nach Erfolgschance, Raumgewinn und Risiko (Passweg frei? Gegner im
    Laufweg? Mitspieler in besserer Lage?). Dribbling nur, wenn es sich lohnt.
20. **Freilaufen und Raumverhalten** (gegen fehlendes Freilaufen und Gewühl): Mitspieler bieten sich in freien Räumen und Passwegen
    an, halten Abstände und Breite, Linien verschieben gemeinsam; im Strafraum nicht alle zum Ball, sondern Räume besetzen.
21. **Abpraller und zweite Bälle antizipieren**: Spieler sagen voraus, wohin ein Abpraller, eine Kopfballabwehr oder ein geblockter
    Schuss fliegt, und laufen dorthin statt zum Ball; Absicherung am Strafraumrand.
22. **Bewegung der Spieler** (gegen „Glatteis“): Beschleunigen, Abbremsen und Richtungswechsel mit Körperträgheit (Abbremsschritt,
    Drehen über den Stand), mit Ball langsamer und ungenauer; Animation passend dazu.
23. **Ballphysik**: Luftwiderstand und Effet (Bananenflanke, angeschnittener Freistoß, flatternder Fernschuss), realistischer Absprung.
    Reihenfolge: 19 → 20 → 21 → 22 → 23 (die ersten beiden wirken am stärksten auf das, was stört). Danach Ecken und Kopfbälle neu messen.

**G – Gameplay 2.0, zweite Stufe** (vom Nutzer ausgewählt, 2026-11-19; Reihenfolge und Gewicht von Claude). Gleiche Regeln wie F:
Schicht für Schicht, per Schalter, gegen den alten Stand gemessen. Gewicht: (S) klein, (M) mittel, (L) groß.
24. **Absprung und Untergrund** (S): ✅ **2026-11-20** (sim/ground.js, tests/ground.test.js, Schalter TURF). Ascheplatz springt unberechenbar, tiefer Rasen bremst Flachpässe, Pfützen bei Regen stoppen
    den Ball; Absprunghöhen nach Quelle (FIFA-Rasenprüfung: Rücksprung 0,6–0,85 m aus 2 m). Rest aus Punkt 23.
25. **Mannschaftsteile, die zusammenhängen** (L): ✅ **2026-11-21** Abwehrkette auf einer Linie mit Abseits (ai.js LINES, tests/lines.test.js; Großfeld: Abstand vorderster–hinterster Verteidiger 6,0 → 4,7 m, Abseits 4,6 → 5,0 je Spiel, Bundesliga rund 4–5). Pressing-Auslöser gebaut und gemessen – ohne Wirkung (Ballgewinne in der gegnerischen Hälfte gleich), wieder entfernt. Viererkette verschiebt gemeinsam und stellt Abseits, Pressing-Auslöser
    (Rückpass, schlechte Annahme, Ball an der Seitenlinie). Wer schlecht zusammenspielt, reißt sichtbar Lücken.
26. **Zweikämpfe mit Körper** (L): ⚠️ **2026-11-21** Schulter an Schulter gebaut und gemessen – nicht besser, wieder entfernt:
    Ballführer behielten den Ball 4–5 Punkte seltener (rasenplatz, 100 Spiele), Ecken 3,23 → 3,00 und Fausten 1,41 → 1,22 je Spiel;
    nur ums Leder beschränkt verschwand der Kraftunterschied ganz (65,7 / 65,1 / 65,3 %). Abschirmen und Grätsche zählen Kraft schon
    (strength.js). Ursprünglich: Schulter an Schulter, Ball abschirmen, Grätsche mit echtem Risiko; Kraft und Größe zählen.
27. **Weitere Animationen der Spieler** (M): ✅ **2026-11-21** neu Ballannahme mit Brust und Oberschenkel, Mauer springt und dreht
    sich weg, Schuh binden bei Freistoß/Abstoß (tests/duels27.test.js); die übrigen gab es schon. Ursprünglich, zusammen mit 26: Schulterduell, Grätsche mit Rutschen, Kopfballduell mit Sprung,
    Ballannahme mit Brust und Oberschenkel, Seit- und Fallrückzieher, Stolpern, am Boden liegen und Behandlung, Reklamieren,
    Abklatschen beim Wechsel, Schuh binden, Trinken an der Linie, Mauer springt hoch und dreht sich weg.
28. **Spielfluss und Endphase** (M): ⚠️ **2026-11-21** teils gebaut. Torwart geht in der letzten Minute bei einer Ecke mit nach vorn
    (nur bei einem Tor Rückstand, läuft danach zurück; sim/plan.js LATE, tests/late.test.js – auf Wunsch als seltener Show-Moment
    behalten). Gemessen und verworfen (je 60 Spiele Rasenplatz, 30 Großfeld): offener ab der 75. Minute bei engem Spielstand
    (Nutzerwunsch) und Aufrücken der zurückliegenden Mannschaft – Ausgleich nach einem Tor Rückstand 7/25 → 3/25 bzw. 2/16 → 0/16;
    ohne Aufrücken ebenfalls 3/25 und 0/16. Offen: Tore ab der 75. Minute sind bei uns 11–12 %, in der Premier League 22–26 %.
    Ursprünglich: ab der 75. Minute größere Abstände und mehr Hin und Her; wer hinten liegt, wirft Leute nach
    vorne; in der Schlussminute geht der Torwart bei der letzten Ecke mit.
29. **Spielerpersönlichkeit auf dem Platz** (L): ✅ **2026-11-21** (sim/habits.js, tests/habits.test.js): starker Fuß fest je Spieler
    (21 % Linksfüße, Carey u. a. 2001), die Figur schießt mit ihm; „zieht nach innen“ – Außen auf der Seite des schwachen Fußes dribbelt
    im letzten Drittel meist zur Mitte (je Anlauf 60 %; Rasenplatz 50 → 80 %, Großfeld 43 → 68–95 %; immer nach innen nahm die Flanken:
    Kopfballtore Großfeld 2,7 % statt 5–8 %). Tore 3,51 → 3,15 (Rasenplatz) bzw. 1,90 → 1,94 (Großfeld), 120/60 Spiele;
    „reklamiert jeden Pfiff“ ist der Meckerer. Spielerkarte: Block „Spielweise“ (Fuß, Profil, Gewohnheiten), auch im Wechselmenü.
    „Sucht den Abschluss“ gebaut und verworfen (kaum zu erkennen: +10 % / −6 % Schüsse). Ursprünglich: zwei, drei Gewohnheiten je Spieler (zieht nach innen, nur rechter Fuß, sucht den
    Abschluss, reklamiert jeden Pfiff). Man erkennt die eigenen Leute am Spiel.
30. **Taktische Muster des Gegners** (M): ✅ **2026-11-23** (career/patterns.js, tests/patterns.test.js): Handschrift je Trainertyp
    (Großmaul: hohes Pressing; Alte Schule: lange Bälle oder Mauern; Stratege: Konter oder Pressing; Kumpeltyp: keine), wirkt als
    Befehl im Spiel. Scouting zeigt sie mit Satz des Co-Trainers und Knopf „Gegenmittel übernehmen“ – nur wo gemessen (je 120 Spiele,
    Torverhältnis ohne → mit): Pressing −0,08 → +0,24 (lang spielen), lange Bälle −0,28 → +0,04 (tief stehen), Konter −0,17 → +0,05
    (ruhiges Tempo); gegen Mauern half nichts. Karriere: 1,10 Punkte je Spiel mit und ohne Handschrift (60 Spiele). Ursprünglich: Gegnertrainer haben eine Handschrift (lange Bälle auf den Großen, hohes Pressing, Mauern);
    das Scouting vor dem Spiel zeigt sie, man kann darauf reagieren.
31. **Fehler, die menschlich wirken** (S): ✅ **2026-11-25** (sim/nerves.js HUMAN, tests/nerves.test.js; Spielwerte): Ball springt
    auf Asche und Wiese über den Fuß (Asche 1,6 je Spiel); vergebene Großchance (je nach Platz bis 9 m) – Schütze eine Weile
    verunsichert (mehr Streuung); Tor aus 18 m und mehr – Torwart wackelt (öfter geschlagen); Kommentar zu allem. Gemessen je 120
    Spiele: Rasen 3,24 → 3,37, Asche 3,93 → 3,68, Parkplatz 2,51 → 2,53 Tore. Auf Rasen kostete „über den Fuß“ 9 % der Tore – dort
    abgeschaltet. Ursprünglich: Ball springt über den Fuß, Stürmer nach vergebener Großchance verunsichert, Torwart patzt
    nach einem Fehler eher noch einmal.

**H – Kurzweil im 3D-Spiel und im Textmodus** (vom Nutzer ausgewählt, 2026-11-19)
32. **Schlüsselszenen-Modus** (M): ✅ **2026-11-20** (sim/keyscene.js, tests/keyscene.test.js; vierte Stufe der Taste C, nur an der Seitenlinie; Großfeld rund 36 % kürzer, Sport-/Rasenplatz 15–19 %, kleine Plätze kaum – dort spielt fast alles vor dem Tor). Zeitraffer zwischen den spannenden Momenten, bei Chancen, Standards und Kontern normales Tempo
    zum Eingreifen. Ein Spiel in 4–5 Minuten, ohne dass etwas Wichtiges fehlt.
33. **Momente mit Stimmung** (S): ✅ **2026-11-21** (render/mood.js, tests/mood.test.js; nur Ton und Bild, Spiel unverändert):
    knappes Spiel (höchstens ein Tor Abstand) in den letzten 15 % lauter bis zum Abpfiff; vor dem Elfmeter (auch im Elfmeterschießen)
    still und die Kamera nah an Schütze, Ball und Torwart; Raunen bei knapp vorbei (bis 1,5 m neben dem Pfosten oder 1 m über die
    Latte, auch auf Plätzen mit Wänden) – gemessen 0,8 (Großfeld) bis 4,2 (Rasenplatz) je Spiel. Ursprünglich: Zuschauer in den letzten Minuten lauter, Stille beim Elfmeter, Raunen und Jubel, die Kamera geht
    auf den Schützen.
34. **Kleine Geschichten im Spiel** (S): ✅ **2026-11-21** (career/storylines.js, tests/storylines.test.js; nur Text, Spiel unverändert):
    vor dem Anpfiff bis zu drei Anlässe – Debüt, rundes Spiel/Tor für den Verein, Torflaute (ab 3 Spielen), Torserie (ab 2), Ex-Verein,
    Wiedersehen mit einem Ehemaligen, Angstgegner, Sieges- und Sieglos-Serie, Hinspiel/Revanche. Laufschrift beim Anpfiff, Zeilen im
    Liveticker, der Kommentar greift sie beim Tor auf („Endlich! Nach 4 Spielen ohne Tor.“). Gemessen: 38 von 44 eigenen Spielen mit
    Anlass (2 Karrieren, je 2 Saisons). Ursprünglich: Laufschrift mit Anlässen („erstes Spiel gegen den alten Verein“, „seit drei Spielen ohne
    Tor“), die der Erzähler aufgreift.
35. **Wechsel als Gespräch** (M): ✅ **2026-11-20** (sim/subtalk.js, tests/subtalk.test.js; Co-Trainer-Karte „X raus, Y rein“ mit Grund und Regeln; im Liveticker Wechselfrage mit Rat und Knopf „Wechseln“ zum Selbstwechseln, Nutzerwunsch). Der Co-Trainer schlägt vor („X ist platt, Y brennt, Gegner stellt um“), ein Tipp zum Annehmen;
    Regelverstöße werden vorher erklärt. Schließt den kleinen Punkt „Wechsel auf dem Platz statt in Listen“ (Abschnitt 2) ein.
36. **Entscheidungsmomente im Textmodus** (M): ✅ **2026-11-22** (sim/touchline.js, tests/decisions36.test.js): Elfmeter – wer
    schießt (drei Kandidaten mit Schusswert, nervös/eiskalt/Kapitän); Freistoß vor dem Tor – selbst entscheiden, direkt, Flanke oder
    kurz; Gelb – weiter, vorsichtig (keine Grätsche, kaum noch Ziehen und Schubsen: Fouls 1,7 → 0,3 je Spiel, Karten gleich) oder
    runter. Die erste Antwort ändert nichts (Überspringen). Ursprünglich: Der Ticker hält kurz an: Wer schießt den Elfmeter? Freistoß direkt oder flanken?
    Gelb-Rot droht, runter nehmen?
37. **Halbzeitansprache mit Wirkung** (S): ✅ **2026-11-22** (sim/halftalk.js, tests/halftalk.test.js; Spielwerte): ruhig reden, laut
    werden oder einen der zwei Besten loben – in der 3D-Halbzeittafel und im Liveticker (nach der Ausrichtung). Nervöse +5 % bei Ruhe,
    −5 % bei Gebrüll; Kämpfer +5 % laut, aber ruhig bei Rückstand −2 %; Gelobter +5 % (Nervöse +7 %). Die Reaktion steht in der
    Tafel, im Ticker und zum Wiederanpfiff. Auf das Ergebnis über 80 Spiele nicht messbar (kleine Wirkung, gewollt). Ursprünglich: ruhig, laut, einzeln loben; Spieler reagieren je nach Persönlichkeit, sichtbar in der
    zweiten Halbzeit.
38. **Liveticker mit Bild** (M): ✅ **2026-11-25** (sim/chances.js, ui/tickerPicture.js, tests/xg38.test.js): Über dem Ticker eine
    Draufsicht jeder gefährlichen Szene (ab 0,15 xG oder Tor; Spieler als Punkte, Vorlage gestrichelt, Schuss als Pfeil, zum
    Blättern) und eine Druck-Leiste über das Spiel (18 Abschnitte: Anteil der Zeit mit Ball im letzten Drittel; Abschlüsse als
    Kreise nach xG, Tore gefüllt); xG im Kopf und in der Schlussstatistik. xG hergeleitet aus 160 Simulationsspielen (3512
    Abschlüsse, 429 Tore): Öffnungswinkel, Abstand, Kopfball, Verteidiger in der Schussbahn, Torwart neben der Bahn; Elfmeter 0,66
    (1019 von 1536 im Elfmeterschießen). Auffällig dabei: Im Spiel gehen Schüsse aus 2 m kaum öfter rein als aus 14 m (11,6 % gegen
    10,3 %) – frei vor dem Tor 27 %, mit Verteidiger in der Bahn 17 %. Liest nur, das Spiel bleibt gleich. Ursprünglich: kleine
    2D-Draufsicht der gefährlichen Szenen (Punkte und Pfeile) und eine Druck-Leiste über das Spiel (Chancen, xG).

**I – Bindung an die Mannschaft und Langzeitmotivation** (vom Nutzer ausgewählt, 2026-11-19)
39. **Vereinsrekorde zum Jagen** (S): ✅ **2026-12-19** (`career/records.js`, Museum, `tests/vereinsrekorde.test.js`; Spielwerte):
    Kreisblatt meldet höchsten Sieg (ab 3 Tore Unterschied), Siegserie (ab 4), ungeschlagen (ab 6), Saisontore (ab 8), Rekordtorschütze
    (ab 15); Zuschauerrekord wie bisher (attendance.js). Museum mit Serien, Saisontoren, Zuschauerrekord. Gemessen: 2 Meldungen in
    3 Saisons (2 Startwerte). Ursprünglich: Rekordtorschütze, längste Serie, höchster Sieg, meiste Zuschauer; Meldung, sobald einer fällt.
40. **Mannschaftsfoto jede Saison** (S): ✅ **2026-12-19** (`career.js` Saisonende: Foto und Abschlusstabelle in `history`;
    Museum „Fotowand“ in `ui/clubhouse/club.js`, Bild aus `ClubScene.js teamPhoto`; `tests/fotowand.test.js`). Ursprünglich: Eine Wand im Vereinsheim füllt sich Jahr für Jahr; ein Tipp zeigt die Tabelle von damals.
41. **Kapitän mit Gewicht** (M): ✅ **2026-11-22** (career/captain.js, tests/captain.test.js; Spielwerte): fester Kapitän, sonst der
    mit der größten Führungsstärke (Alter, Spiele, Anführer/Ex-Profi/Ruhepol, Meckerer zieht ab); „Zum Kapitän machen“ auf der
    Spielerkarte, K im Kader. Binde am linken Oberarm (gelb, auf hellem Trikot schwarz), je Mannschaft einer auf dem Platz.
    In der Krise (3 Niederlagen oder miese Stimmung) eine Ansprache – je nach Führungsstärke wirkt sie oder verpufft; Kapitän
    zweimal auf der Bank oder Binde abgenommen: Gerede, er ist angefressen. Gemessen 60 Spiele: 6 Ansprachen, 6× Bank-Gerede.
    Die Binde geht bei der Auswechslung nicht weiter (bleibt beim Ausgewechselten). Ursprünglich: spricht in Krisen für die Mannschaft, Binde sichtbar, Kapitänswahl kann zum Thema werden.
42. **Freundschaften und Grüppchen in der Kabine** (M): ✅ **2026-11-22** (career/friends.js, tests/friends.test.js; Spielwerte):
    Grüppchen = drei oder mehr, alle miteinander eng (Kumpel, Schulfreund, Schwager, Pate). Die Aufstellung zeigt, wen sie trennt;
    nach dem Spiel ist ein Freund, der da war und nicht spielte, während sein Kumpel spielte, manchmal angefressen (gemessen etwa
    jedes vierte Spiel), ein getrenntes Grüppchen kostet etwas Stimmung. Torjubel: Kumpels umarmen den Schützen schon aus 2,6 m,
    ein Rivale jubelt nicht mit. Freunde spielen sich schon lieber an (sim/bonds.js). Ursprünglich: Freunde spielen sich lieber an (sichtbar auf dem Platz); wer Freunde trennt,
    spürt es in der Stimmung. Baut auf 29 auf.
43. **Vereinskrisen und -chancen als kleine Geschichten** (M): ✅ **2026-12-19** (`career/clubarcs.js`, `tests/vereinskrisen.test.js`;
    Spielwerte): drei Ketten mit Auftakt und Folge drei Wochen später, Folge hängt von der ersten Antwort ab – Hauptsponsor will
    aussteigen, Platz muss saniert werden, Talent aus dem Nachbardorf (landet als Gerücht auf dem Transfermarkt). Gemessen: in der
    Anfangsliga (10 Spieltage) einmal in 8 Saisons, in längeren Ligen öfter. Ursprünglich: Sponsor springt ab, Platz muss saniert werden, Talent aus dem
    Nachbardorf will kommen; über mehrere Wochen mit verschiedenen Ausgängen.
44. **Spielerrat und Ersatzkapitän** (M, Nutzerwunsch 2026-11-22): Teil A ✅ **2026-12-19** Ersatzkapitän (`career/captain.js`
    viceOf/setVice, Knopf auf der Spielerkarte, „EK“ im Kader; Binde geht bei Auswechslung an ihn, sonst an den Ältesten,
    `sim/squad.js`, Figur neu eingekleidet `MatchView.js`; `tests/ersatzkapitaen.test.js`). Teil B ✅ **2026-12-19** Spielerrat
    (`career/council.js`, `tests/spielerrat.test.js`): die drei Führungsstärksten; Anliegen bei angespannter Stimmung (Training,
    Bank, Mannschaftsabend), Kapitänsvorschlag, wenn der Rat einen deutlich Führungsstärkeren will. Ursprünglich: Ein Spielerrat (drei, vier Spieler) spricht für die Mannschaft
    mit dem Trainer und kann den Kapitän wählen; ein fester Ersatzkapitän übernimmt die Binde, wenn der Kapitän fehlt oder ausgewechselt
    wird. Alternativ als einstellbare Regel: Die Binde übernimmt der Dienstälteste im Verein oder der mit den meisten Spielen.
    Baut auf 41 auf.
45. **Trainer-Editor zum Start** (M, Nutzerwunsch 2026-11-23): ✅ **2026-12-19** (`ui/CoachCreator.js`, `render/figurePreview.js`,
    `tests/trainereditor.test.js`): 13 Frisuren, Halbglatze, Größe, Statur, Vorschau der Figur wie im Spiel; gewählte Frisur in
    `render/player/model.js` (ohne Wahl wie bisher). Spielertypen gab es schon; Punkte selbst verteilen nicht gebaut. Ursprünglich: Statt nur Haut-, Haarfarbe und Bart ein kleiner Editor für das
    eigene Alter Ego: Frisuren, Bart, Haarfarbe, Größe, Gewicht und mehr, mit Vorschau der Figur. Für den Spielertrainer verschiedene
    Spielertypen (z. B. Knipser, Arbeiter, Techniker, Abwehrchef), die die Fähigkeitspunkte verteilen – oder selbst verteilen.
46. **Fußballschuhe** (S, Nutzerwunsch 2026-11-23): ✅ **2026-12-19** (`render/player/model.js` bootsFor, Trainer-Editor,
    `tests/schuhe.test.js`, Figuren-Schnappschuss neu mit Nutzer-OK): sechs Modelle ohne Marken (Klassiker 35 %, Neon 20 %,
    zweifarbig 15 %, weiß, Retro mit Seitenstreifen, hoher Schaft je 10 %; Spielwerte), fest je Spieler, Schiri schwarz. Ursprünglich: verschiedene Schuhmodelle und Farben für die Spieler – angelehnt an aktuelle
    und klassische Formen (schlichter schwarzer Klassiker, knallige Neonfarben, hoher Schaft, Retro mit weißen Streifen), ohne
    echte Marken, Namen oder Logos.

47. **Moderne Statistiken** (L, Nutzerwunsch 2026-11-25): Kennzahlen aus der Profi-Analyse, im Spiel gemessen (sim liest nur mit,
    wie chances.js), mit kurzer Erklärung beim Antippen. Quellen: Packing (de.wikipedia „Packing (Fußball)“; Impect, gegründet von
    Stefan Reinartz und Jens Hegeler), xGOT, xT, PPDA, progressive Pässe, Field Tilt (Sky Sports „advanced stats explained“, FBref-
    Definition progressiver Pässe, Hudl zu xT). Einen eigenen Statistik-Beitrag von Christoph Kramer habe ich nicht gefunden – er
    ist als TV-Experte bekannt; Packing stammt von Impect.
    - **Spiel:** xG (Punkt 38) plus xGOT für Torhüter (Schuss aufs Tor: wohin er kam); Packing je Pass/Dribbling = überspielte
      Gegenspieler, „Impect“ = überspielte Verteidiger (die letzten sechs inkl. Torwart); Field Tilt (Anteil Ballkontakte im
      letzten Drittel); PPDA (gegnerische Pässe je eigener Abwehraktion in deren Hälfte). Im Ticker-Ende und im Spielbericht.
    - **Spieler:** je Spiel und Saison Packing, Impect, progressive Pässe (≥ 10 m näher ans Tor bzw. in den Strafraum), xG und
      xA (xG der Schüsse nach seinem Pass), Tore minus xG („trifft über/unter Erwartung“), gewonnene Zweikämpfe, Ballgewinne im
      letzten Drittel. Auf der Spielerkarte als kleine Balken gegen den Mannschaftsschnitt; fließt in die Noten (gradePlayers)
      und in Scouting/Transfers („überspielt viele Gegner“ als Merkmal statt nur Tore).
    - **Verein/Saison:** xG-Tabelle (Punkte nach xG gegen echte Punkte: Glück oder Pech), xG für/gegen, PPDA und Field Tilt im
      Schnitt, Packing der Mannschaft; im Saisonrückblick und in der Tabelle als umschaltbare Spalte.
    - **Taktik:** Wirkung der Anweisungen sichtbar machen: Pressing → PPDA sinkt, „direkt“ → mehr Packing pro Pass, Flügelspiel →
      Field Tilt außen; Gegner-Scouting (Punkt 30) zeigt dessen Werte („presst hoch: PPDA 6“). Der Co-Trainer erklärt in der
      Halbzeit einen auffälligen Wert („Wir überspielen kaum jemanden – mehr in die Tiefe“).
    - **Maßstab:** Alle Werte aus dem eigenen Spiel hergeleitet (wie xG in Punkt 38), Vergleichswerte aus vielen Simulations-
      spielen je Platz und Liga; keine echten Spieler- oder Vereinsdaten. Erst Spielbericht, dann Spieler, dann Saison.

**J – ADVANCED FOOTBALL SYSTEM** (Nutzerauftrag 00, 2026-11-25; hat Vorrang vor Punkt 47 und allen Analytics-Ideen). Bericht:
`docs/ADVANCED-FOOTBALL-SYSTEM-00-ENGINE-AUDIT.md`. Umsetzung erst nach Freigabe des Nutzers.
- **Phase 0 – Match Engine Audit & Data Reality Check:** ✅ **2026-11-25** (nur Analyse). Ergebnis: Engine zeitschrittbasiert
  (1/60 s), echte 3D-Ballphysik und Positionen aller Spieler; Spielprotokoll mit Ballbesitzphasen, Pässen, Ballverlusten, Schüssen
  vorhanden (`sim/matchlog.js`); Druck nur über den nächsten Gegner; nur 4 Grundrollen; Detaildaten nur für Spiele der eigenen
  Liga, Turniere, Relegation (sonst Poisson). Matrix: Territorium A, Angriffskontinuität A, Zweite Bälle B/C, Pressingresistenz
  B/C, Team-Index B, Taktik-Eignung B/C, Positionsflexibilität C, Raumschaffung C.
- **Phase 1 – Datenmodell und Ereigniserfassung** (Herkunft MEASURED/DERIVED/MODELED/ESTIMATED/UNAVAILABLE, Mitschrift ergänzen,
  verdichtete Saisonwerte).
- **Phase 3 – Validierung** (vorgezogen vor Phase 2): jede Kennzahl auf Stabilität, Taktikreaktion und Mindeststichprobe prüfen.
- **Phase 4 – Advanced Football Analytics** (Szenario 1: nur geprüfte Kennzahlen).
- **Phase 2 – gezielte Engine-Erweiterungen** (Szenario 2, je als Schicht mit Schalter): Druckmodell mit mehreren Gegnern →
  Zweite-Ball-Staffelung → Feinrollen Außen/Zentrum → Raumkontrolle als Stichprobe.
- **Phase 5 – Advanced Football Intelligence**, **Phase 6 – KI-Trainer, Scouting, Transfers**, **Phase 7 – Spielerentwicklung
  und Beratung**, **Phase 8 – Liga- und Saisonanalyse**.
- Empfehlung: Szenario 1 sofort, Szenario 2 schrittweise, Szenario 3 (volle räumliche Engine) nicht. Offene Entscheidungen:
  Bericht Abschnitt 10.

- **Ergänzung 02 – Advanced Football Intelligence** (Nutzerauftrag 2026-11-25, nur Konzept): `docs/ADVANCED-FOOTBALL-SYSTEM-02-INTELLIGENCE.md`.
  Bestand: Lageerkennung (`sim/situations.js`, 12 Lagen), KI-Trainer im Spiel (`sim/aicoach.js`, 4 Trainertypen), Co-Trainer-Karten
  mit Wirkungskontrolle (`sim/coachfeed.js`) sind die Live-Ebene; es fehlen Profile über viele Spiele und Entscheider außerhalb
  des Spiels. Gemeinsame Phasen (Nummern aus Ergänzung 02 bleiben): 0 ✅ · 1 Datenmodell · 3 Validierung · 4 Analytics ·
  2 Engine-Erweiterungen · **5 Profile** · **6 Philosophien** · 7 AFI-Kern · 8 KI-Trainer · 9 Smart Scouting & Tactical Fit ·
  10 Transfer-KI · 11 Spielerentwicklung · 12 Manager-Beratung · 13 Liga Intelligence. Empfohlene Reihenfolge:
  1 → 3 → 4 → 5 → 7 → 12 → 6 → 8 → 9 → 10 → 2 (je Schicht) → 11 → 13. Offene Entscheidungen: Bericht 00 Abschnitt 10, Ergänzung 02
  Abschnitt 10 (E1–E8).
- **Entscheidungen 2026-11-25** (Ergänzung 02, Abschnitt 11): Reihenfolge ja; Profile auch außerhalb der eigenen Liga –
  Nachbarligen mit festen Kadern und Messspielen, übrige Ligen geschätzt (MODELED); CPU-Wechselzahl bleibt, Auswahl klüger; fünfter
  Trainertyp „Ballbesitz“; CPU-Scouting nach denselben Kenntnisregeln; neue Fähigkeitswerte (Antizipation, Übersicht,
  Stellungsspiel) einführen; „leicht“ dämpft die KI; Beratung: höchstens ein Wochenhinweis ab 5 Spielen, gleicher Hinweis frühestens
  nach 4 Wochen, Gegnerhinweis nur bei klarem Profil, Nachfassen nach 3 Spielen, Startseite statt Popup, Einstellung an/selten/aus.
  Neue Phasen 5b (Nachbarligen-Kader, Messspiele) und 6b (neue Fähigkeitswerte). Reihenfolge: 1 → 3 → 4 → 5 → 7 → 12 → 6 → 6b → 8 →
  5b → 9 → 10 → 2 (je Schicht) → 11 → 13. Offen vor Phase 1: Bericht 00 Abschnitt 10 (Speicher- und Rechenzeitbudget, Punkt 38).
- **Budget bestätigt (2026-11-25):** Kennzahlen im Spielstand höchstens 20 KB nach 5 Saisons; Mitschrift höchstens +10 % Rechenzeit je
  Spiel. Punkt 38 (xG im Ticker) bleibt und gehört zu Phase 4.
- **Phase 1, Schritt 1+2 ✅ 2026-11-25** – Spieldaten (`sim/analytics.js`, Schalter `AN.on`) und Saisonsummen
  (`career/seasonstats.js`). Je Spieler und Verein: Pässe, angekommen, unter Druck (Druckmodell der Engine), überspielte Gegner
  (Packing) und Mannschaftsteile, Zweikämpfe am Boden mit Gewinner und Verlierer, Kopfballduelle, zweite Bälle, Abschlüsse, xG, xA;
  je Verein Ballbesitz je Drittel (Field Tilt). Jede Kennzahl trägt ihre Herkunft (`FIELDS[].src`). Liest nur: Golden unverändert,
  gleicher Seed mit und ohne Mitschrift gleiches Spiel; Summen stimmen mit Spielprotokoll und Ticker überein. Gemessen: Mitschrift
  +0,6 % (Großfeld) bis +1,7 % (Hinterhof) Rechenzeit je Spiel (je 4 Spiele, Seeds 500–503); Spielstand nach 5 Saisons (8 Vereine,
  Seed 11) höchstens 5,6 KB zusätzlich, davon 2,3 KB dauerhaft (Chronik der Kaderspieler, 5 Saisons Vereinsbilanz). Nur
  Ligaspiele mit voller Simulation zählen; Pokal, Turniere, Relegation noch nicht. Schwellen (Zweikampf 1,0 m wie `tackles.js`,
  Kopfballduell 1,5 m, zweiter Ball 3 s) sind Spielwerte. Nächster Schritt: Phase 3 (Validierung).
- **Phase 3 – Validierung ✅ 2026-11-26** (`docs/ADVANCED-FOOTBALL-SYSTEM-03-VALIDATION.md`, `scripts/afs-validate.mjs`; 1600 Spiele,
  Rasenplatz und Großfeld, feste Paarungen). Frei für Phase 4: Pässe, Passquote (Mannschaft), Packing (Mannschaft, als Stufe),
  Zweikämpfe als Zählung, xG (Mannschaft als Stufe, Spieler ab einer Saison), xA (Saisonsumme), Field Tilt (als Stufe). Nicht
  frei: Druck-Kennzahlen (keine Reaktion auf Pressing, doppeln die Passquote), Zweikampfquote (hängt kaum an Tackling/Technik),
  Kopfballduelle (zu selten), Mannschaftsteile (doppeln Packing), zweite Bälle (keine Taktikreaktion, wartet auf D1). xG je
  Platz geeicht (`chances.js XG.pitch`: Hinterhof −0,37, Park −0,36, Großfeld +0,30; Gegenprobe auf neuen Seeds: alle acht Plätze
  im Intervall). Engine-Befunde für Phase 2: Pressing stört den Gegner kaum, `build:kurz` erhöht die
  Passzahl nicht, Mauern erzeugt so viel xG wie Offensiv.
- **Phase 4 – Anzeige ✅ 2026-11-26** (`ui/analyticsView.js`). Nur freigegebene Kennzahlen. Spielbericht: Pässe (angekommen,
  Quote), überspielte Gegner, xG, Feldvorteil – beschreibend, mit Erklärzeile. Spielerkarte: Saison-Pässe, Zweikämpfe, Abschlüsse,
  xG, xG-Spalte in der Chronik; „trifft wie erwartet / öfter / seltener“ erst ab 14 Einsätzen (Band 1,96·√xG, hergeleitet).
  Tabellenzeile des Vereins: xG für : gegen je Spiel, Passquote ab 8 Spielen, ab 3 Spielen Stufen (deutlich mehr / im Schnitt /
  deutlich weniger, z ≥ 1,96 mit den Streuungen je Spiel aus Phase 3) für Packing je Pass und xG gegen den Liga-Schnitt,
  Feldvorteil gegen die eigenen Gegner (Saisonsumme `attA`). Geprüft im Browser bei 360×780, 320×568 und quer: kein
  waagerechtes Scrollen, keine Fehler. Golden unverändert.
- **Phase 5 – Profile ✅ 2026-11-26** (`intel/profiles.js`, `docs/ADVANCED-FOOTBALL-SYSTEM-05-PROFILES.md`,
  `scripts/afs-profiles.mjs`). Spieler der eigenen Liga: Pässe, xG, Zweikämpfe je Spiel, zum Positionsmittel geschrumpft
  (k gemessen per Kreuzvalidierung auf den Phase-3-Spielen: 6,5 / 12,5 / 12), Perzentil je Position. Verein: Passquote, Packing,
  xG für/gegen, Feldvorteil. Trainer (CPU): KI-Befehle je Spiel und Gruppe. Andere Ligen: Werte-Profil (Stärke, Rang, Trainertyp),
  MODELED. Neu gespeichert nur Spielanteil je Spieler und Befehle je Verein: nach 5 Saisons höchstens 7,2 KB, 3,1 KB dauerhaft.
  Befund: xG je Spieler auf Großfeld nicht besser als das Rollenmittel.
- **Phase 7 – AFI-Kern ✅ 2026-11-26** (`intel/core.js`, `intel/levels.js`, `docs/ADVANCED-FOOTBALL-SYSTEM-07-CORE.md`,
  `scripts/afs-effects.mjs`). `diagnose → options → rank` ohne Zufall. Befunde: xG, Gegner-xG, Feldvorteil, überspielte Gegner,
  Passquote als Stufe gegen den Liga-Schnitt (z ≥ 1,96, Mindest-n), mit Belegen und Herkunft. Optionen nur mit auf beiden Plätzen
  gemessener Wirkung: `build:direkt`, `style:mauern`, `route:mitte`, `style:offensiv`; für xG-Probleme keine. Rangfolge mit
  Nebenwirkungen und Philosophie (`like` × 1,5 als Spielwert, `avoid`). In echten Saisons: Befund bei 38–50 % der Verein-Spieltage,
  erster Vorschlag meist `style:mauern`; unter 0,5 ms je Spieltag.
- **Phase 6 – Philosophien und Trainertyp „Ballbesitz“ ✅ 2026-11-26** (`intel/philosophy.js`, `opponents.js COACH5`,
  `docs/ADVANCED-FOOTBALL-SYSTEM-06-PHILOSOPHY.md`, `scripts/afs-philosophy.mjs`). Fünfter Typ aus etwa der Hälfte der
  Kumpeltypen (Schalter `COACH5`), auch im Präsidium (Bewerber mit Kurzpass). Handschrift `build:halten`: gemessen +2,2–3,2
  Prozentpunkte Ballbesitz, weniger eigene xG. Philosophie je Typ: like/avoid wie im Spiel plus Gewichte je Befund (Spielwert),
  in `rank`. Gleiche Befunde → in 80 % der Fälle verschiedene erste Vorschläge je Typ. Ballbesitz-Vereine −2,0 Punkte je Saison
  (t −1,4, 12 Saisons).
- **Phase 6b – Spielintelligenz: Antizipation, Übersicht, Stellungsspiel ✅ 2026-11-27, Wirkung aus** (`sim/mind.js`,
  `docs/ADVANCED-FOOTBALL-SYSTEM-06B-MIND.md`, `scripts/afs-mind.mjs`). Drei neue Werte, hergeleitet ohne Zufallsstrom (verwandte
  Werte, Erfahrung, stabiler Zufall; Pool-Mittel 0,50, SD 0,105), Migration alter Stände, Entwicklung aus eigenem Strom, Anzeige auf
  Spielerkarte und Profil, nicht in der Stärke, nicht mit dem Niveau. Engine-Wirkung als Schalter `MIND` gebaut und dreimal gemessen
  (um die Mitte, verdoppelt, Fehler-Modell; je 480 Spiele je Platz): kein Vorteil für bessere Werte. Nutzerentscheid: Schalter aus,
  Spiel exakt wie vorher. **Offen:** Zonendeckung der Engine zu passiv (zum Ball gezogene Verteidiger verteidigen besser), vor
  Phase 11 untersuchen; danach Wirkung neu aufsetzen.
- **Phase 8 – KI-Trainer vor dem Spiel (Matchplan) ✅ 2026-11-27** (`intel/matchplan.js`, `docs/ADVANCED-FOOTBALL-SYSTEM-08-MATCHPLAN.md`,
  `scripts/afs-plan.mjs`, `scripts/afs-plan-season.mjs`). CPU-Trainer setzen gegen die erkannte Handschrift des Gegners das
  gemessene Gegenmittel, wenn es zu ihrer Philosophie passt; gegen den Menschen nur nach dessen Plan im letzten Spiel (E5); Häufigkeit
  nach Reaktionsfreude und Schwierigkeit (E7); kein Zufallsstrom, Schalter `PLAN`. Neumessung der Gegenmittel in der heutigen Engine:
  nur „lang spielen gegen Pressing“ belegt; „tief stehen gegen lange Bälle“ und „ruhiges Tempo gegen Konter“ entfernt (auch beim
  Menschen). Keine Notiz nach dem Spiel, Aufstellung nach Rollenpassung mit Phase 9. 12 Saisons an/aus: Punkte ohne gesicherte
  Änderung (|t| ≤ 1,7), Tore je Spiel gleich.
- **Phase 5b – Messspiele der Nachbarligen ✅ 2026-11-27** (`intel/sample.js`, `docs/ADVANCED-FOOTBALL-SYSTEM-05B-SAMPLE.md`,
  `scripts/afs-sample.mjs`; E2 a). Die Nachbarn aus dem Transfermarkt (je Nachbarliga 3 Vereine mit Saisonkader) bestreiten je
  Spieltag ein Messspiel mit voller Engine, abwechselnd Liga darunter und darüber; das Ergebnis zählt nirgends (Tabellen bleiben
  Poisson). Spielerprofile daraus im Transfermarkt (Perzentil unter derselben Position der Nachbarliga, mit Zahl der Messspiele).
  Daten gelten eine Saison; Schalter `SAMPLE`. 3 Seeds × 5 Saisons: Tabellen gleich, Messdaten höchstens 3,1 KB während der
  Saison, danach 0; rund 0,5–0,9 s Rechenzeit je Spieltag (Node).
- **Balancing & Simulation QA** (Nutzerauftrag 2026-11-27, Wortlaut `docs/BALANCING-QA-AUFTRAG.md`). Eingeordnet nach 5b, vor 9:
  Phase 9 soll ihre Rollengewichte aus Attributversuchen ableiten, Phase 10 braucht einen Ausgangsstand für „Liga-Balance wie
  vorher“, Phase 2 das Regressionssystem. Neue Reihenfolge: … 8 → 5b → **QA Abschnitt A** (Audit, Simulationen, Berichte; keine
  Spielwerte ändern) → Freigabe → **QA Abschnitt B** (je Änderung ein Parameter, Vergleich gleicher Seeds) → 9 → 10 → 2 → 11 → 13.
  Anpassungen an den Bestand: vorhandene Skripte (`balance-audit`, `longrun`, `tactics-matrix`, `strength-*`, `golden`,
  `determinism`, `afs-validate`) und Berichte 00/03 werden weiterverwendet; Systeme je Format statt der 7 genannten (3-4-3, 5-3-2,
  4-1-4-1 gibt es nicht – ob sie kommen, ist eine Frage für B); Vergleichswerte echter Ligen nur recherchiert und gekennzeichnet;
  Saisonzahl nach gemessener Rechenzeit. AFS-Fragen aus Abschnitt 12 nur mit vorhandenen Kennzahlen.
  - **A1 ✅ 2026-11-28** Audit, Engine-Test, Tabellen (`docs/BALANCING-QA-01-AUDIT.md`, `-02-TESTS.md`, `-03-ISSUES.md`;
    `scripts/qa-league.mjs`, `scripts/qa-report.mjs`). 13 680 Spiele, 228 Saisontabellen, Vergleich mit 5 echten Ligen. Schwerster
    Befund: Großfeld – Kaderstärke entscheidet kaum (r −0,29 … 0,10), sehr wenige Tore; dazu kein Heimvorteil in der Engine,
    Führungen zu sicher. Offen in A: Werte und Spielertypen, Systeme und Stile, Extremfälle, Wirtschaft, Diagramme, Regression.
  - **A2 Teil 1 ✅ 2026-11-28** Ursache des Großfeld-Befunds (`docs/BALANCING-QA-04-ATTRIBUTES.md`, `scripts/qa-attr.mjs`): **Fehler
    B1** – sechs Stellen kappen Werte auf 0,98 (vor Stärkemodell 3 geschrieben), Technik über 1 geht verloren; eigener Verein in
    jedem Spiel, CPU über Berufsboni. Gleiche Mannschaft verliert dadurch 0,24 / 0,98 / 1,97 Tore je Spiel (Liga 5 / 7 / 9).
    **Behoben 2026-11-28** (Nutzer: vorgezogen): `sim/skill.js` bonusAttr, Schalter `BONUS_CAP`; r 0,13 → 0,39 auf dem Großfeld,
    Kleinfeld bitgleich. `docs/BALANCING-QA-06-CHANGELOG.md`.
  - **Rest von A ✅ 2026-11-28** (nur gemessen): Werte und Spielertypen, Diagnose Spielintelligenz (Bericht 04 Abschnitte 6–7),
    Taktik (Bericht 07), Extremfälle (08), Wirtschaft und Entwicklung (09), Statistik-Artefakt „Balancing-QA Statistik“
    (`scripts/qa-stats.mjs`), Vorschlag (`docs/BALANCING-QA-05-PROPOSAL.md`, V1–V10) und Regressionsplan (`-10-REGRESSION.md`).
    Wichtigste neue Befunde: Kleinfeld-Dominanz von Mauern (5er) und Konter (7er) – I16, S1; Zonendeckung zu passiv – I15;
    Unterzahl auf dem Großfeld ohne Wirkung – I17. **Abschnitt A abgeschlossen; B freigegeben 2026-11-29.**
  - **Abschnitt B (laufend)**: Regressionsprüfung `scripts/qa-regress.mjs` ✅; V1 Zonenverschiebung gemessen, Schalter aus
    (Bericht 11); **V4 ✅ 2026-11-29** Torarmut auf Großfeld/9er: Ursache Spieldauer, nicht Abschluss (Bericht 12) –
    `PITCH_HALVES` in `sim/match.js`, Halbzeit Großfeld 300 s, 9er 240 s; Großfeld 1,63 → 2,52 Tore, 0:0 20,8 → 10,2 %.
    **V3 ✅ 2026-11-29** Heimvorteil durch Platzgewöhnung (Bericht 13): `HOME_EDGE` in `sim/skill.js`, alle Werte außer
    Spielintelligenz +0,035 für den Gastgeber; Heim − Gast +0,04 → +0,33 Tore, H / U / A 44 / 23 / 33.
    **V2 ✅ 2026-11-30** Dominante Spielweise auf dem Kleinfeld (Bericht 14): Treiber war der lange Ball auf die gedeckte
    Spitze; `LONG_FREE` in `sim/ai.js` (nur zum Stürmer ohne Gegner im Umkreis von 5 m); 7er Konter +0,78 → +0,36,
    keine Spielweise schlägt mehr alle anderen.
    **V5 Teil 1 ✅ 2026-11-30** Unterzahl ohne Wirkung (Bericht 15): `SHORT_HANDED` in `sim/actions.js`, je Spieler
    weniger +100 % Kraftverbrauch beim Laufen; Großfeld Rot ab Anpfiff +0,06 → −0,80 Tore. Teil 2 (freier Mann, `FREE_MAN`) gemessen ohne Wirkung, Schalter aus.
    **V6a Teil 1 ✅ 2026-12-01** Technik wirkt kaum (Bericht 16): nicht die Dämpfung über 1; gegen die Grätsche half Technik nie.
    `SLIDE_DODGE` in `sim/tackles.js` (k = 1): der technisch Bessere zieht den Ball weg; Technik +0,3 Großfeld Niveau 5 +0,08 → +0,21 Tore. Teil 2 (Tricks nur mit Aussicht, `TRICK_SENSE`) gemessen ohne Wirkung, Schalter aus.
    **V6b ✅ 2026-12-02** Gewichte der Stärkezahl (Bericht 17): `RATING_WEIGHTS_V3` nach Wirkung im Spiel, Stärkemodell 4 (nur neue
    Karrieren), Skala je Position ausgeglichen; Vereinsstärke je Liga ±0,6. **I22 ✅** Bundespokal (Bericht 18): `BUND_ROTATION` 0,5,
    Oberligist gegen Profi weiter 0,5 → 6,3 / 3,0 %.
    **V7 ✅ 2026-12-02** Profile relativ zum Niveau (Bericht 19): `PROFILE_NIVEAU` in `sim/profiles.js`; Spielmacher auf Niveau 8
    89 → 11 %, Teamplayer, Einzelkämpfer, Ballmagnet wieder da.
    **V8 ✅ 2026-12-02** Leere Kasse (Bericht 20): `career/debt.js` – entspannt stilllegen, normal Vorstand zahlt gegen Vertrauen
    und Punktabzug, hart Schulden mit Punktabzug; stillgelegte Ausbauten zählen nicht für die Zulassung.
    **V9 ✅ 2026-12-02** Verletzungen (Bericht 21): je Spiel statt je Simulationssekunde (`KNOCK_PER_MATCH`), Faktor 0,5
    (`INJURY_SCALE`); 0,043–0,076 → 0,025 je Einsatz (echt ≈ 0,026).
    **V10 (offen) 2026-12-02** Streuung der Entwicklung (Bericht 22): `DEV_SPREAD`, `TALENT_SHARES` gemessen ohne Wirkung, aus;
    es fehlt eine Messgröße, die auf allen Stufen dasselbe bedeutet.
    **I4/I5, I8, I7/I14 2026-12-03** (Berichte 23–25): Müdigkeit der Verteidiger (`FATIGUE_DEF`, aus), Torchance je Platz (`XG.pitch`),
    Kopfballkette gemessen – Läufe, Flankenziel und Kopfballduell (`BOX_ATTACK`, `HEAD_REACH`, `CROSS_DUEL`) ohne Wirkung, aus.
    **I23 ✅ 2026-12-03** Abseits auf dem Großfeld (Bericht 26): `OFFSIDE_SENSE` 0,85 in `sim/ai.js` – kein Steilpass zum Stürmer
    klar im Abseits; 10,6 → 5,6 je Spiel (Bundesliga ≈ 4–5). Regress-Basis neu geschrieben (Freigabe 2026-12-03).
- **Phase 12 – Manager-Beratung ✅ 2026-11-26** (`intel/advice.js`, `docs/ADVANCED-FOOTBALL-SYSTEM-12-ADVICE.md`,
  `scripts/afs-advice.mjs`). Co-Trainer-Hinweis auf der Startseite: ab 5 Spielen, höchstens einer je Woche (selten: je zwei),
  derselbe Befund frühestens nach 4 Wochen, Beleg und genau ein Spielplan-Befehl, nie ein Stilwechsel (Nutzerentscheidung).
  Nachfassen nach 3 Spielen. Im Gegner-Check der stärkste Befund des Gegners. Einstellung an / selten / aus. Gemessen (6 Seeds,
  8 Vereine): 1–3 Hinweise je Saison, alle „wenig überspielte Gegner → Direkt spielen“; ohne Übernehmen Tabelle gleich wie „aus“.

Reihenfolge G–I: 24 → 32 → 35 → 25 → 26 + 27 → 33 → 34 → 28 → 29 → 42 → 41 → 36 → 37 → 30 → 31 → 38 → 39 → 40 → 43 → 44 → 45 → 46 → 47.
Begründung: Zuerst der kleine Rest der Ballphysik (24), dann zwei schnell spürbare Verbesserungen (32, 35). Danach die großen
Spielschichten (25–27), zwischendurch kleine Würze (33, 34). Persönlichkeit (29) vor Freundschaften und Kapitän (42, 41), weil
diese darauf aufbauen. Textmodus und die übrigen Punkte zum Schluss.

**K – Taktik sichtbar, Übersicht, Geschichten** (Brainstorming 2026-12-19, Reihenfolge vom Nutzer bestätigt: „Ok, so vorgehen“)
48. **Offene Befehle zu Ende** (M): „Tempo rein“ ✅ 2026-12-19 (`TEMPO_UP`); Flügelteams flanken zu selten → Punkt 54; Doppelpässe
    führen selten zu Abschlüssen → Punkt 55.
49. **Taktik sichtbar machen** (M): ✅ **2026-12-19** (`sim/orderfeedback.js`, `main.js`, `ui/Ticker.js`, `tests/orderfeedback.test.js`;
    Spielwerte): Greift ein eigener Befehl, kurze Einblendung bzw. Tickerzeile „Taktik: …“ – Pressing (Ballgewinn im gegnerischen
    Drittel), Block hält (Gegner im letzten Drittel ohne Abschluss), Ball läuft (8 Pässe), Konter (Abschluss ≤ 10 s), Flanke kommt an,
    Doppelpass klappt, Steilpass kommt an. Je Regel höchstens alle 15 %, insgesamt alle 5 % der Spielzeit; gemessen 1–6 je Spiel.
    Liest nur, das Spiel bleibt gleich. Ohne Pfeile auf dem Feld (einfachste Lösung zuerst). Ursprünglich: Wirkt ein Befehl, zeigt das Feld kurz Pfeile oder der Ticker einen Hinweis („Pressing greift:
    Ballgewinn in der gegnerischen Hälfte“). Liest nur aus der Simulation.
50. **Befehlswirkung im Menü** (S): ✅ **2026-12-19** (`ORDER_EFFECT` in `sim/commands.js`, `ui/PlanPanel.js`,
    `tests/ordereffects.test.js`): Tipp auf einen Befehl zeigt „Wirkung: Tore ↑ · …“, gut grün, schlecht rot; nur gesicherte,
    spürbare Unterschiede, nicht gemessene Befehle (Seite, Absichern, Stürmer lässt sich fallen) ohne Zeile. Ursprünglich: Jeder Befehl zeigt seine gemessene Wirkung als einfache Pfeile (Tore, Gegentore, Kraft) aus der
    Wirkungstabelle (`docs/FIS-2.0-45-ANGRIFF-2.md`).
51. **Ein Satz zum Spiel** (S): ✅ **2026-12-19** (`sim/verdict.js`, `ui/EndScreen.js` Titelseite, `ui/Ticker.js` Ende,
    `tests/verdict.test.js`): z. B. „Verdient gewonnen – Schüsse 17:7; 2 Tore nach Standards.“ Aus dem Spielprotokoll: Schüsse
    (deutlich mehr = 1,3-fach plus 1), Entstehung der Tore (Ballgewinn vorn, Konter ≤ 8 s, Standard ≤ 10 s), sonst Großchancen.
    Ursprünglich: Nach dem Abpfiff oben ein Satz, warum gewonnen oder verloren („Viele Ballverluste im Aufbau, zwei
    Gegentore nach Kontern“), die Zahlen darunter.
52. **Wochenübersicht als Startseite** (M): ✅ **2026-12-19** – war fast vollständig da (Startseite „Heute“: nächstes Spiel,
    Zu-/Absagen, nicht ganz fit, Gegner-Check mit Stärken/Schwächen, offene Entscheidungen, Schwarzes Brett). Ergänzt: Zeile
    „Verletzt: Name (Verletzung, noch n Wo.)“ (`ui/clubhouse/home.js`, `tests/wochenuebersicht.test.js`). Ursprünglich: nächster Gegner mit Stärken und Schwächen, Verletzte, ein offener Termin – auf einem Blick.
53. **Danach Karriere-Geschichten:** 39, 43, 44; weitere Ideen: Derby-Woche, Saisonziele mit Wahl, Gegnertrainer reagiert hörbar auf
    Umstellungen, Wetter und Platzzustand mit Wirkung, Spielerwünsche statt Gehalt, Fragezeichen an Fachwörtern, große Knöpfe für die
    vier häufigsten Befehle.

54. **Großer Umbau Flügelspiel** (L, Nutzerentscheid 2026-12-19 „Großer Umbau auf die Roadmap“): Ein Flügelteam (Stil „Flügelspiel“)
    flankt 8,8-mal je Spiel, schießt aber seltener (9,7 gegen 11,3) und trifft seltener (1,38 gegen 1,58) als ein ausgewogenes Team;
    der Ball ist nicht öfter außen im letzten Drittel (5,7 gegen 5,9 s je Spiel). Die Flügel-Werkzeuge nur für Flügelteams
    (`WING_TEAM` in `wing.js`, aus) brachten nichts (`docs/FIS-2.0-45-ANGRIFF-2.md` Abschnitt 21). Zu suchen: wo der Ball am Flügel
    verloren geht, warum Außen nicht frei werden, Hinterlaufen der Außenverteidiger nur für Flügelteams, Abnehmer im Strafraum.
    🟡 **Teil 1, 2026-12-20** (`WING_REBUILD` in `wing.js`, Abschnitt 23, `tests/fluegelumbau.test.js`): 44,5 % der Flanken eines
    Flügelteams gingen ohne Abnehmer in den Strafraum. Jetzt nur mit Abnehmer: Tore 1,34 → 1,64, Schüsse 9,4 → 10,6 – gleichauf mit
    ausgewogen (1,60). Eingeschaltet (Nutzerentscheid). Nachrücken des 8ers ohne Wirkung, aus.
    🟡 **Teil 2, 2026-12-21** (Abschnitt 23b): Hinterlaufen – der Außenverteidiger steht 31 m hinter dem Ball und kommt auch im Sprint nicht
    an, bevor der Angriff vorbei ist. Aufrücken (`av`, mit/ohne Sprint) ohne Wirkung, aus. Abspiel statt Dribbling zur Grundlinie
    (`release`, Abschnitt 23c) ohne Wirkung, aus. Offen: höher stehende Außenverteidiger im Aufbau.

55. **Großer Umbau Doppelpass** (L, 2026-12-19): Mit „Kombinieren“ 6,1 Rückpässe je Spiel, 40 % kommen nicht an; angenommen im
    Mittel 30,6 m vor dem Tor, danach Schuss 28 % (die Hälfte aus 25–35 m), Pass 65 %. Gemessen ohne Nutzen (`COMBO_ORDER.near`,
    `.drive` in `combos.js`, aus; `docs/FIS-2.0-45-ANGRIFF-2.md` Abschnitt 22): später starten halbiert nur die Doppelpässe, nach dem
    Rückpass aufs Tor gehen ändert nichts. Zu suchen: warum 40 % der Rückpässe nicht ankommen, Doppelpass an der Strafraumgrenze
    gegen die letzte Linie, Abnehmer und Laufwege der Mitspieler danach.
    🟡 **2026-12-20** (Abschnitt 24): 36 % der Rückpässe fängt der Gegner beim Läufer ab. Sicherer Rückpass (`safe`) und Lauf hinter die
    Kette (`line`) gemessen, beide ohne Wirkung auf Tore, aus. Vier Ansätze ohne Nutzen – offen, ob der Doppelpass hier überhaupt Tore bringen kann.

56. **Textmodus erweitern** (L, Nutzerwunsch 2026-12-19): mehr Aktionen und mehr Texte im Liveticker. Ideen: mehr
    Entscheidungsmomente (Wechsel nach Verletzung, Umstellung nach Platzverweis, Zeitspiel in der Schlussphase, Ansprache in der
    Trinkpause), Befehle direkt aus dem Ticker mit kurzer Rückmeldung (`sim/orderfeedback.js`), mehr Fassungen je Ereignis
    (Zweikampf, Parade, Abseits, Standard, Torjubel), Stimmen von Bank, Kapitän und Zuschauern, Wetter und Platz im Text.
    🟡 **Teil 1, 2026-12-20** (sim/commentary.js, sim/touchline.js, tests/textmodus.test.js): mehr Fassungen für Parade, Fausten,
    Fangen, Hohe Bälle, Vorbei und ruhige Phasen; neue Zeile für den geblockten Schuss mit Namen des Blockers; neue Frage bei
    Platzverweis (eigene Rote/Gelb-Rote Karte: umstellen; beim Gegner: Überzahl nutzen), Schalter `RED_MOMENT`. Texte wählen
    ohne den Zufall des Spiels, Simulation bitgleich.
    🟡 **Teil 2, 2026-12-20** (sim/commentary.js, Schalter `VOICES`): Zuschauer und Bank nach Toren (ab Minute 80 immer), der
    Kapitän der Mannschaft mit dem Gegentor, Stöhnen nach Pfosten/Latte, Wetter beim Anpfiff (Regen, Schnee, Nebel, Frost, Laub).
    ✅ **Teil 3, 2026-12-31** (sim/touchline.js `MOMENTS`, drei Schalter, eingeschaltet, Nutzer-OK 2026-12-31): `hurt` – der Trainer sucht
    den Ersatz für einen Verletzten selbst aus (erste Antwort = derselbe Mann wie die Automatik); `drinks` – Trinkpause bei Hitze, eine je
    Halbzeit, um die 30. und die 75. Minute (Empfehlung der Medizinischen Kommission des DFB, spätestens ab 30 °C); `clock` – in Führung
    kurz vor Schluss Zeit von der Uhr nehmen (Ball halten, Tempo raus), dazu trödelt im Ticker, wer knapp führt. Die Spieluhr steht bei
    Unterbrechungen, Trödeln beim Einwurf hat darum keine Wirkung aufs Ergebnis.
    ✅ **Anzeigefehler behoben, 2026-12-31** (ohne Schalter): Auf dem Handy lag jede Ticker-Frage unter dem Bildrand, der Ticker stand scheinbar
    grundlos. Im Querformat jetzt zwei Spalten (Stand und Bild links, Text und Knöpfe rechts), Frage und „Weiter“ immer im Bild.
62. **Steuerbarkeit: Herausspielen muss sich lohnen** (L, Nutzerauftrag 2026-12-21, `docs/FIS-2.0-46-URSACHEN.md`): Ursachenanalyse
    – Fernschüsse treffen zu oft und zu häufig, direktes Spiel schlägt jeden Gegner (auch die Mauer), Kopfbälle nach Flanke treffen zu
    selten, die Deckung reagiert ohne Zeitverzug. Gebaut, aus: `FAR_SHOT`, `DEF_REACT`. Plan: (1) Torwart- und Schussmodell nach
    Entfernung eichen und die KI-Schusswahl am Chancenwert ausrichten; (2) Kopfbälle; (3) Gegnerabhängigkeit: Mauer verteidigt lange
    Bälle und Fernschüsse, hohe Linie ist anfällig für Steilpässe; danach Flügelspiel und Doppelpass neu messen.
    🟡 **Teil 1, 2026-12-21** (Abschnitt 7): Schusswahl nach Chancenwert (`SHOT_VALUE`, min 0,1) und Torwart gegen Fernschüsse
    (`FAR_SHOT.keep` 1) eingeschaltet (Nutzerentscheid): Tore 3,00 → 2,91, Fernschüsse 13,7 → 8,3 je Spiel (2,5 % Tore). Stile danach
    weiter ohne Angriffswirkung; Konter erspielt gegen die Mauer echte Zusatzchancen – nächste Frage. Tests: temporein 8 statt 4 Seeds,
    wideroute 24 Seeds (Nutzerentscheide).

63. **Taktik-Kern: Spielweisen von Grund auf neu** (XL, Nutzerentscheid 2026-12-21, `docs/TAKTIK-KERN-01-ZIELBILD.md`): Taktik-Ebene
    neu nach Spielphasen (FIFA EFI) und Spielstil-Bausteinen (Stats Perform), Engine bleibt. Abnahme: messbares Profil je Spielweise,
    Gegenmittel-Matrix mit Stärken und Schwächen, kein Dauersieger, Gesamtwerte unverändert, KI-Trainer wählt Gegenmittel. Schritte:
    Zielbild → Ist-Messung (Profile, 7×7-Matrix) → Phasen-Erkennung → Kern je Phase → KI-Trainer/Scouting → Umschalten.
    🟡 **Schritt 1, 2026-12-21:** Zielbild abgenommen (Nutzer: „Grundlegend stimmen diese Annahmen“), Recherche
    `docs/TAKTIK-KERN-02-RECHERCHE.md`, drei neue Spielweisen (Gegenpressing, Langer Ball auf Zielspieler, Positionsspiel).
    🟡 **Schritt 2, 2026-12-21** (`docs/TAKTIK-KERN-03-IST.md`): Profile der sieben Spielweisen und 7×7-Matrix – Rangfolge statt
    Gegenmittel (4 von 16 Zielfeldern in richtiger Richtung), Mauern hält Konter nicht auf, kein Block kompakt.
    🟡 **Schritt 3, 2026-12-21** (`src/sim/phases.js`, nur lesen, `tests/phasen.test.js`, `docs/TAKTIK-KERN-04-PHASEN.md`):
    Phasen nach Jerome et al. 2024 (Stats Perform). Umschalten 18,9 % statt 8,9 %, schnelle Angriffe 9,8 % statt 3,8 %, Aufbau 9,0 %
    statt 18,2 % der Nettospielzeit; Spielweisen verschieben die Phasen nur um 1–2 Punkte.
    🟡 **Schritt 4, Zwischenstand 2026-12-22** (`src/sim/tacticcore.js` `TACTIC_CORE`, aus; `tests/taktikkern.test.js`;
    `docs/TAKTIK-KERN-05-KERN.md`): A1 + retreat (Stürmer arbeiten im Block mit) – Mittelfeldblock 40,6 → 25,9 m (WM 2022 27–29 m),
    Zielfelder der Matrix 4 → 8 von 16 richtig; A2 (Pressing nach Linie/Auslöser) allein ohne Wirkung; B1 (Ballsicherung) Aufbau
    9,0 → 10,5 %, Ballverluste −13 %; C1–C3 (langer Ball: Kopfballduell, Herausrücken, Kette aufrücken) Proben, C1 wirkt. Alles
    zusammen: Tore 3,14 → 2,08 je Spiel, Konter bleibt vorn – Angriff gegen den geordneten Block fehlt.
    Nutzerentscheid „Angriff gegen Block bauen“; Diagnose 2026-12-22: geordnete Angriffe liefern mit Kern-Abwehr gleich viele Tore
    (0,75 je Mannschaft), verloren gehen Umschalt-Tore. B2 `secure.strict` (aus) weniger Abfangen, aber steriler. Phasen: schneller
    Angriff mit Pass-Bedingung (9,8 → 5,2 %). Zielkonflikt Spieldauer 10 min gegen echte Struktur – Nutzerentscheid: Großfeld 2 × 4 min.
    **2026-12-22:** Großfeld 2 × 4 min (`PITCH_HALVES.grossfeld` 240, Realism Spec 2.0); Ergebnisverteilung 400 Spiele
    (`docs/TAKTIK-KERN-08-VERTEILUNG.md`): 2,67 Tore, 0:0 5,3 %, 1:1 11,8 %, Außenseiter q 0,43 – nah an echten Ligen; Ermüdung
    −39 % schnelle Läufe (Ziel −20 %, Nutzerentscheid). Recherche `TAKTIK-KERN-06`, Essenz-Papier `TAKTIK-KERN-07`, Spec
    `REALISM-SPEC-2.0.md`, Audit `AUDIT-REALISM-2.0.md` (Roadmap P0–P3 als Entwurf).
    ✅ **Kern-Abwehr eingeschaltet, 2026-12-24** (Audit P0-3, `docs/TAKTIK-KERN-05-KERN.md` Abschnitte 9–12): kompakter Block, Kopfball-
    duell beim langen Ball, Mittelfeld geht nach Ballverlust zuerst zum Ball (`stay`), Schussschwelle 0,12; Offensiv ohne überhastete
    Schüsse, Pressing mit echtem hohem Pressing, Konter steht tief. Großfeld (800 Spiele) 2,71 → 2,53 Tore, 0/1-Tor-Spiele 24,5 → 27,1 %,
    5+ Tore 12,4 → 11,9 %, Schüsse 16,2 → 12,0, Ecken 2,4 → 1,6; Spielweisen zwischen −0,11 und +0,22 Toren je Spiel. Offen: Konter auf
    dem Sportplatz (+0,57).
    ✅ **Öfter in den Strafraum, 2026-12-24 eingeschaltet** (`src/sim/boxplay.js` `BOX_PLAY`, `SHOT_BLOCK`, `docs/TAKTIK-KERN-09-STRAFRAUM.md`,
    `tests/strafraum.test.js`, `tests/beinblock.test.js`): Pass zum besser stehenden Mitspieler statt Fernschuss, Strafraum wird besetzt, Kette
    fällt mit, Schussbahn zugestellt, Schüsse werden mit dem Bein geblockt (eigene Bewegung), Klärungen gehen zur Ecke. Schüsse aus dem
    Strafraum 46 → 63 %, Ecken 1,3 → 2,5 je Spiel, 2,66 Tore; Konter und Mauern abgeschwächt.
    ✅ **Kopfballtore, 2026-12-24 eingeschaltet** (`src/sim/headshot.js` `HEAD_SHOT`, `docs/TAKTIK-KERN-10-KOPFBALL.md`, `tests/headshot.test.js`):
    Kopfbälle weiter in die Ecke, volles Flankentempo, Torwart öfter geschlagen. Großfeld: Kopfballtore 0,125 → 0,19 je Spiel, gehalten 36 →
    19 % (echt 19), 2,78 Tore, 23,4 % Spiele mit 0/1 Tor, 15,6 % mit 5+. Mehr Spiel über außen kostete Tore und wurde verworfen. Alle
    Stile mit neuen Paarungen und um die Kaderstärke bereinigt innerhalb ±0,2 Tore je Spiel. Offen: Zahl der Flanken halb so hoch wie echt.
    ✅ **Konterrisiko beim Passen, 2026-12-25 eingeschaltet** (`src/sim/lossrisk.js` `LOSS_RISK`, `docs/TAKTIK-KERN-11-KONTERRISIKO.md`,
    `tests/konterrisiko.test.js`): In der eigenen Hälfte kostet ein unsicherer Pass umso mehr, je näher am eigenen Tor. Großfeld (1.600
    Spiele): riskante Pässe trotz sicherer Station hinten 3,4 → 1,2 je Spiel, Tore 2,77 → 2,73. Vorsicht auch im Mittelfeld kostete Tore
    und wurde verworfen. Offen: schnelle Schüsse nach Ballgewinnen im Mittelfeld.
    ✅ **Platzbonus auf dem Großfeld entfernt, 2026-12-25** (`src/sim/fit.js`, `docs/TAKTIK-KERN-12-PLATZBONUS.md`): Konter und Flügelspiel
    bekamen dort in jedem Spiel +0,025 auf alle Werte. Konter +0,33 → +0,19 Tore je Spiel (864 Duelle), Flügelspiel +0,07 → −0,15.
    ✅ **Ruhigerer Aufbau, 2026-12-25 eingeschaltet** (`src/sim/actions.js` `PASS_FLAT`, `src/sim/tacticcore.js` `secure`,
    `docs/TAKTIK-KERN-13-AUFBAU.md`, `tests/aufbau.test.js`): Pässe über 16 m bleiben am Boden (zum freien Mitspieler 73 → 91 % angekommen);
    kommt im Aufbau ein Gegner heran, geht der Ball zum sicheren freien Mitspieler. Großfeld (1.600 Paarungen): Tore 2,70 → 2,78, Schüsse
    nach mindestens 4 Pässen 28 → 36 % (echt 57), alle Spielweisen innerhalb ±0,2 Tore.
    ✅ **Ball beruhigen, 2026-12-25 eingeschaltet** (`src/sim/settle.js` `SETTLE`, `docs/TAKTIK-KERN-15-BERUHIGEN.md`, `tests/settle.test.js`):
    Kurzpass-Mannschaften spielen nach dem Ballgewinn bis zu 3 s den freiesten Mann an, auch zurück; gegen einen ungeordneten Gegner
    kontern sie. Direkte Duelle −0,13 → +0,02 Tore, Pässe 137 → 152; alle Spiele zusammen 2,77 → 2,72 Tore, 0:0 5,6 → 7,5 %. Für alle
    Spielweisen kostete es 0,2–0,8 Tore und wurde verworfen: die vielen schnellen Schüsse nach Ballgewinnen (18 %, echt 4) sind
    größtenteils der Preis von 2 × 4 min.
    ✅ **Ball annehmen und abbremsen, 2026-12-26 eingeschaltet** (`src/sim/takeball.js` `TAKE`, `docs/TAKTIK-KERN-16-BALLANNAHME.md`,
    `tests/ballannahme.test.js`): Ob direkt gespielt wird, entscheidet der Abstand des Gegners nach echten Anteilen; vor Pässen nach hinten
    bremst der Spieler ab. Großfeld (1.600 Spiele): direkt weitergeleitet 61 → 39 % (echt 21), im Lauf nach hinten 13,3 → 6,8 % (echt 5,6),
    Tore 2,81 → 2,82, Pässe 226 → 205. Der alte Schalter `PERCEPTION` bleibt aus (ohne Wirkung).
    ✅ **Torwart nach echten Schüssen, 2026-12-26 eingeschaltet** (`src/sim/keepreal.js` `KEEP`, `docs/TAKTIK-KERN-17-TORWART.md`,
    `tests/torwartecht.test.js`): steht auf der Linie Ball–Tormitte, hält nach Abstand zur Schussbahn und Entfernung, Schützen zielen weniger genau.
    Großfeld (800 Paarungen): Tore 2,82 → 2,89, 0:0 5,8 → 5,4 %, Schüsse 17,4 → 16,3. Chancenwert in Ticker und Auswertung neu hergeleitet
    (erwartete Tore = Tore). Offen: Kopfballtore 0,20 → 0,13 je Spiel, Schüsse aus spitzem Winkel 3 % (echt 18).
    ❌ **Mehr Flanken und Kopfbälle, 2026-12-26 gemessen und verworfen** (`docs/TAKTIK-KERN-18-FLANKEN.md`): Mehr Spiel über außen bringt
    +0,28 Kopfbälle aufs Tor, kostet aber 0,32 Tore je Spiel (816 Paarungen). Laufwege allein und ein Torwart, der bei Ecken seltener eingreift,
    ändern nichts. Offen: Bei Ecken ist die Abwehr zu selten zuerst am Ball (15 %, echt 54).
    ✅ **Körperkontakt, 2026-12-26 auf allen Plätzen eingeschaltet** (`src/sim/contact.js` `CONTACT`, `docs/TAKTIK-KERN-19-KOERPERKONTAKT.md`,
    `tests/koerperkontakt.test.js`): Abstand halten, vor dem Ballführenden abbremsen, Zusammenstöße kosten Tempo und lassen taumeln (3D). Großfeld:
    Gegner näher als 0,6 m 137 → 41 je Spieler und Stunde (echt 47–50). 816 Paarungen: Tore 2,84 → 2,74, Spiele mit 5+ Toren 17,5 → 13,6 %.
    Offen: Flügelspiel auf Asche evtl. schwächer (−0,4 ± 0,2, nicht gezielt nachgemessen).
    ✅ **Pressing und Fallenlassen je Spielweise, 2026-12-26 eingeschaltet** (Großfeld, `src/sim/tacticcore.js` `TACTIC_CORE.press`,
    `docs/TAKTIK-KERN-20-PRESSING.md`): Nachsetzen nach Ballverlust 0–6 s je Spielweise, danach stellen bis zur Pressinglinie. Konter und Mauern
    lassen sich fallen (Gegner ≤ 3 m am Ball, Mitte 44 → 34 %, echt etwa 26 %). 504 Paarungen: Tore 2,71 → 2,74. Offen: Der Gegner ist nach einem
    Ballgewinn weiter schneller vorn als echt.
    ✅ **Was Spieler nicht tun sollen, 2026-12-26 eingeschaltet** (Großfeld, `src/sim/need.js` `NEED`, `docs/TAKTIK-KERN-21-OHNE-NOT.md`,
    `tests/ohnenot.test.js`): Weit weg vom Ball ruhig laufen statt rennen (22–28 → 7–10 % der Zeit, echt 1 %), nicht hin und her (Kehrtwenden halbiert).
    504 Paarungen mit nachgeeichter Ermüdung (0,67): Tore 2,74 → 2,63 (± 0,10), Spiele mit 0–1 Tor 21,6 → 29,0 %
    (echt 2,63 und 26,3 %). Nachgemessen: Konter und Mauern je Spiel 0,2 Tore schwächer als der Rest, vier Gegenmittel ohne klare Wirkung.
    Offen: Mitspieler stehen zu oft nah am eigenen Ballführenden (36 % der Zeit, echt 10; zwei Regeln verworfen, sie kosten Tore).
    ✅ **Ecken wie im echten Spiel, 2026-12-26 eingeschaltet** (Großfeld, `src/sim/cornerset.js` `CORNER_SET`, `docs/TAKTIK-KERN-22-ECKEN.md`,
    `tests/ecken_echt.test.js`): 6 gegen 9 statt 3 gegen 5 im Strafraum (echt 5,5 gegen 9), Abwehr zuerst am Ball 15 → 28 % (echt 54), Torverteilung gehalten.
    ✅ **Mann- und Raumdeckung, 2026-12-27 eingeschaltet** (Großfeld, `src/sim/manmark.js` `MAN_MARK`, `docs/TAKTIK-KERN-23-DECKUNG.md`,
    `tests/deckung_mann.test.js`): Im eigenen Strafraum hat jeder Angreifer seinen Mann (frei stehende 56 → 38 %, echt 38), beim Aufbau des Gegners
    stellt Pressing eng am Mann zu, Offensiv und Kurzpass locker, der Rest deckt Räume. 744 Paarungen: Tore 2,62 → 2,61, Torverteilung näher an echt,
    Konter und Mauern nicht mehr zu schwach.
    ✅ **Aufbau über außen, 2026-12-27 eingeschaltet** (Großfeld, `src/sim/wideout.js` `WIDE_OUT`, `docs/TAKTIK-KERN-24-LESEN.md`,
    Audit P2-11): Angriffe durch die Mitte 74 → 66 % (echt 20), Tore und Verteilung gleich. Gegner lesen (`READ_OPP`, der wichtigste Mann wird
    nach und nach zugestellt) gebaut und gemessen, bleibt aus: beides zusammen kostet 0,12 Tore und torreiche Spiele.
    ✅ **Trainerbefehl „Über links/rechts“ repariert, 2026-12-27** (Großfeld, `src/sim/sidefocus.js` `SIDE_FOCUS`,
    `docs/TAKTIK-KERN-25-ANGRIFFSSEITE.md`, `tests/angriffsseite.test.js`): Der Befehl kostete 0,19 Tore je Spiel, jetzt schadet er nicht mehr
    und lenkt weiter 42 statt 19 % der Angriffe auf die Seite. Offen: Gegen eine schwache Gegnerseite ist noch kein Vorteil gesichert.
    ✅ **Drei neue Spielweisen, 2026-12-31 gebaut und eingeschaltet (Nutzer-OK)** (nur Großfeld, `src/sim/newstyles.js` `NEW_STYLES`,
    `tests/neuespielweisen.test.js`, `docs/TAKTIK-KERN-36-NEUE-SPIELWEISEN.md`): Gegenpressing (3,1 statt 0,6 Mann jagen den Ball nach dem
    Verlust), Langer Ball (14 statt 7 lange Bälle, 75 % auf den Zielspieler), Positionsspiel (alle fünf Bahnen besetzt in 41 statt 16 % der
    Momente). Gegen die sieben alten in je 420 Spielen +0,12 (Positionsspiel), −0,11 (Langer Ball), +0,04 (Gegenpressing) Tore je Spiel.
    KI-Trainer nutzen sie nicht.

57. **3D-Modus erweitern** (L, Nutzerwunsch 2026-12-19): mehr Animationen und realistisches Verhalten auf und neben dem Platz.
    Ideen: Zweikampf mit Körperkontakt sichtbar (Schieben, Halten, Ausweichen), Grätsche und Abrollen, Ballannahme je Körperteil,
    Torwart-Paraden mehr Formen, Diskussion mit dem Schiri, Rudelbildung, Trösten nach Fehlern, Abklatschen bei Wechseln, Bank steht
    auf bei Chancen, Trainer und Betreuer reagieren, Zuschauer mit Gesten, Balljungen, Aufwärmen am Rand. Nur Darstellung aus den
    Simulationszuständen (wie Folgeauftrag 7), das Spiel bleibt bitgleich.
    🟡 **Teil 1, 2026-12-20** (render/coaches.js `COACH_CHANCES`, render/MatchView.js, tests/animationskurven.test.js): Die Trainer
    reagieren auf Großchancen – Hände an den Kopf bei Pfosten, Latte oder gehaltenem Schuss der eigenen Mannschaft, geballte Faust bei
    der Parade des eigenen Torwarts. Vieles aus der Liste gab es schon (Trösten, Abklatschen bei Wechseln, Aufwärmen, Schiri-Gesten).
    🟡 **Teil 2, 2026-12-20** (render/reactions.js `RUDEL`, tests/rudel.test.js): Rudelbildung bei Rot und Gelb-Rot – bis zu drei
    Spieler des Foulenden protestieren, zwei der anderen Mannschaft fordern, aus bis zu 20 m. Zuschauer bei Chancen und Spieler am
    Schiri nach Karten gab es schon.
    🟡 **Teil 3, 2026-12-20** (render/reactions.js `ONE_HAND`, render/player/keeper.js, tests/paraden.test.js): einhändige Parade – bei
    hohen Bällen, die er nicht fängt, streckt sich der Torwart in 60 % der Sprünge nur mit der oberen Hand (Spielwert). Breitmachen
    (`BLOCK_DIVE`): wirft er sich einem Dribbler vor die Füße, spreizt er Beine und Arme statt zur Seite zu hechten.
    🟡 **Teil 4, 2026-12-20** (render/reactions.js `slideDodger`, animate.js `hopLayer`, tests/ausweichen.test.js): Weicht ein Dribbler einer
    Grätsche aus (tackles.js SLIDE_DODGE, gemessen 14 in 40 Spielen), springt er jetzt sichtbar drüber. Am Trikot halten ohne Foul
    (`HOLD`, tests/trikothalten.test.js): Läuft der Gegner neben oder hinter dem Ballführenden, greift er in 40 % der Zweikämpfe ans
    Trikot, der Ballführende schlägt den Arm weg (Spielwerte). Offen: Balljungen (Grafik-Budget).

58. **Barrierefreiheit prüfen** (M, Nutzerwunsch 2026-12-19): ✅ **2026-12-20** Prüfbericht `docs/BARRIEREFREIHEIT.md`;
    behoben: Textgröße (Normal/Groß/Sehr groß), Bewegung reduzierbar per Einstellung, Gewitterblitz ohne Flackern
    (`ui/ds.js`, `ds.css`, `tests/barrierefreiheit.test.js`). Getrennte Lautstärkeregler ✅ 2026-12-20 (`audio/Sound.js` levels, `tests/lautstaerke.test.js`). Kontrast „Hoch“ und Meldungen zum Nachlesen (Spielinfo) ✅ 2026-12-20 (`tests/meldungen.test.js`).
    Offen laut Bericht: TalkBack-Test am Gerät, Tastenbelegung. Ursprünglich: Spiel gegen die Liste von gameaccessibilityguidelines.com
    (Grund/Mittel/Fortgeschritten) durchgehen; vorhanden sind u. a. Farbschutz-Trikots und reduzierte Bewegung. Lücken sammeln und
    beheben, z. B. Textgröße einstellbar, Untertitel zur Sprachausgabe (Stadionsprecher), Bedienung mit einer Hand am Handy,
    Mindestgröße der Tippflächen, Kontraste, Pausieren jederzeit. Ergebnis als Liste mit Stand je Punkt.
59. **Animationskurven** (S, Nutzerwunsch 2026-12-19; gehört zu 57): Einblendungen, Torjubel, Karten, Taktik-Hinweise und
    Menüwechsel mit passenden Kurven (easings.net: ease-out für Erscheinen, ease-in für Verschwinden, „back“/„elastic“ sparsam für
    Jubel). Nur Darstellung, Spiel bleibt gleich; reduzierte Bewegung schaltet sie ab.
    ✅ **2026-12-20** (ds.css `--ease-out`/`--ease-in`/`--ease-back`, ui/Hud.js, style.css): Meldungen erscheinen mit
    easeOutCubic, Tore und wichtige Meldungen mit easeOutBack, verschwinden mit easeInCubic; Trainerkarten gleiten statt zu springen.
60. **Mehr Soundeffekte** (M, Nutzerwunsch 2026-12-19): ✅ **2026-12-20** Teil 1 (`audio/Sound.js`, `tests/soundeffekte.test.js`):
    Abseits-Doppelpfiff, geblockter Schuss, Ball an Bande/Wand (beim Aufprall), Raunen bei Verletzung, Zweiklang beim
    Taktik-Hinweis; alles im Code erzeugt, über den Effekte-Regler. Menü-Klicks bewusst weggelassen (Vibration reicht). Ursprünglich: Ton entsteht bisher im Code (`src/audio/Sound.js`, keine Tondateien).
    Mit sfxr.me (Effekte) und beepbox.co (Chiptune-Musik) neue Klänge entwerfen und als Parameter in den Code übernehmen, z. B.
    Pfiff-Varianten, Pfosten, Parade, Jubel je Torart, Menü-Klicks, Taktik-Hinweis, Rekordmeldung. Ohne Fremddateien mit
    unklarer Lizenz (freesound nur mit geprüfter Lizenz je Datei).

61. **Bildschirme nach Vorbild aufräumen** (M, Nutzerwunsch 2026-12-19; zurückgestellt: gameuidatabase.com sperrt automatische
    Zugriffe mit 403, Nutzerentscheid „Punkt 61 später“; Nutzer hat dort selbst nachgesehen: keine passenden Managerspiele –
    bei Bedarf ohne Vorbild nach allgemeinen Regeln für Übersichtlichkeit, mit eigenen Bildschirmfotos am Handy): In gameuidatabase.com Bildschirme anderer Spiele nach
    Typ ansehen (Kader, Taktik, Tabelle, Startseite/Hub, Spielbericht, Transfers; v. a. Sport- und Managerspiele) und daraus Regeln
    für unsere Seiten ableiten: was steht oben, wie viel auf einen Blick, wie werden Werte und Zustände gezeigt. Nur Muster
    übernehmen, keine fremden Layouts oder Grafiken nachbauen. Zuerst Startseite „Heute“ und Taktik-Blatt, dann Kader und Tabelle;
    jede Änderung am Handy hoch und quer prüfen.
    **Teil 1 gebaut (2026-12-31)**, ohne Vorbild, alle 14 Vereinsseiten am Handy vermessen (844×390 und 390×844, Seitenlänge in
    Bildschirmen, alter Prüf-Spielstand): Vereinsleben & Museum quer 8,0 → 3,1, hoch 5,5 → 2,3 (Vereinsfest und offene Erfolge
    zugeklappt); Trikot & Wappen quer 3,5 → 1,5, hoch 2,8 → 1,1 (Hinweis „bestellt“ oben, gesperrte Auswahl zugeklappt); Aufstellung &
    Taktik quer 5,2 → 4,8 (Speichern zugeklappt am Ende, gespeicherte Taktiken weiter oben); Kader: Kadergrenze unter die Karten,
    im Querformat sind die Spieler sofort zu sehen; Heute: Anmeldung zum Hallenturnier als Knöpfe statt Hinweis; Kopfzeile hochkant
    zwei statt drei Zeilen; doppelte Überschrift „Alte Herren“ weg. Taktik-Blatt im Spiel: Grundstil direkt unter dem System (stand
    ganz am Ende, quer nach gut sechs Bildschirmen), Tastenziffern an den Zurufen am Handy weg, Überschriften quer enger. Die
    Browserprüfung aller Bereiche misst jetzt auch aufgeklappte Teile. Bewusst so gelassen: Kasse & Anlage (quer 4,2, schon fast nur
    Klappteile), Training & Teams (3,9, Aufbau vom Nutzer so gewünscht), Tabelle (2,7, Zeilenhöhe für den Daumen).
64. **Höhepunkte in 3D** (L, Nutzerwunsch 2026-12-22; Reihenfolge vom Nutzer: direkt nach der Fußstellung, Audit 4b): wählbar, was in 3D gezeigt wird – nur Tore, Höhepunkte
    (Tore, große Chancen, Elfmeter), alles Wichtige (dazu Fouls, Karten, alle Schüsse) oder das ganze Spiel. Der Schlüsselszenen-Modus
    (Punkt 32) erkennt Szenen erst, während sie passieren, und kann deshalb nur vorspulen. Weg: Die Simulation rechnet ungesehen
    voraus bis zur nächsten Szene, gezeigt wird ab einige Sekunden davor; Eingriffe des Trainers wirken nach der gezeigten Szene.
    Dieselbe Technik trägt Tor-Wiederholung und Zusammenfassung nach dem Abpfiff. Gemessen (12 Spiele Großfeld, Tempo „normal“,
    Fenster 8 s vor bis 5 s nach dem Ereignis, Spielwerte): ganzes Spiel 10:09 min, Schlüsselszenen heute 7:14, nur Tore 0:47,
    Tore und große Chancen 1:30, dazu Fouls und Karten 2:26, dazu alle Schüsse 4:39. Offen: Rechenzeit am Handy; bei „nur Tore“
    verrät jede Szene das Ergebnis.
    🟡 **2026-12-22 gebaut** (`sim/replay.js` kopiert ein laufendes Spiel, `sim/highlights.js` Regie, `ui/SceneOverlay.js`, Auswahl in
    den Einstellungen und im Spiel unter „Info“; Tests `replay`, `highlights`). Voreinstellung „Ganzes Spiel“: unverändert. Härtetest:
    368 Kopien auf allen acht Plätzen laufen 20 s bitgleich weiter. Halbzeit, Lagekarten, Vorfälle, eigene Verletzte und
    Elfmeterschießen werden nie übersprungen. Offen: Rechenzeit am echten Handy; auf kleinen Plätzen spart „Alles Wichtige“ kaum Zeit.
65. **Wiederholungen und Spielzusammenfassung** (M, Nutzerentscheid 2026-12-22; Technik gemeinsam mit 64): Tore in Zeitlupe aus einer
    zweiten Kamera, nach dem Abpfiff die besten Szenen des Spiels, im Kreisblatt das Tor des Monats. Heute gibt es keine
    Wiederholung (nur eine Idee im Archiv, 8.2). Nur Darstellung, das Spiel bleibt bitgleich; überspringbar.
    🟡 **2026-12-22 Tor-Wiederholung gebaut** (mit 64; Zeitlupe um den Schuss, zweite Kamera, Tippen überspringt), Schalter in den
    Einstellungen, aus.
    🟡 **2026-12-25 beste Szenen und Tor des Monats gebaut:** Knopf „Beste Szenen in 3D“ auf der Titelseite des Kreisblatts nach dem
    Abpfiff (`sim/bestscenes.js`: alle Tore, höchstens zehn, dazu bis zu drei große Chancen; Tippen = nächste Szene, „Zum
    Kreisblatt“ = Schluss). Dafür läuft die Regie jetzt in jedem Spiel mit (eine Kopie alle zehn Sekunden). Tor des Monats
    (`career/goalofmonth.js`): alle vier Spieltage im Kreisblatt mit den Ergebnissen, aus allen Ligaspielen, mit Bild der Szene;
    eigenes Tor kommt in die Chronik. Simulation bitgleich. Tests `bestscenes`, `goalofmonth`, Browser `bestScenes`, `goalMonth`.
    Offen: Rechenzeit und Speicher am echten Handy (am Rechner rund 1,5 ms je Kopie und 0,2 MB je Szene); Pokal- und
    Turnierspiele zählen nicht fürs Tor des Monats; im Liveticker gibt es keine 3D-Szenen.
66. **Eingespielte Spielidee** (L, Nutzerentscheid 2026-12-22; nach dem Taktik-Kern, Punkt 63): Was die Mannschaft über Wochen übt,
    sitzt; ein plötzlicher Wechsel der Spielweise bringt erst einmal Fehler. Heute verbessert das Training nur Spielerwerte
    (`career/teamtraining.js`), ein Stilwechsel kostet im Spiel nichts. Schalter aus, messen, Nutzerentscheid; Werte sind Spielwerte.
    Gebaut 2026-12-31 (`src/sim/drilled.js` Schalter `DRILL`, `src/career/playidea.js`, `docs/TAKTIK-KERN-34-SPIELIDEE.md`). Gemessen (1.200 Spiele): Eine ganz neue
    Spielweise kostet am Anfang 0,28 ± 0,07 Tore je Spiel, 2 bis 4 von 100 Pässen kommen weniger an. Bis zu
    drei Spielideen lassen sich nebeneinander einstudieren, je mehr, desto weniger sitzt jede (100/85/70 %, Nutzerwunsch 2026-12-31). ✅ Eingeschaltet (Nutzer-OK 2026-12-31).
67. **Vorbereitung mit Testspielen** (M, Nutzerentscheid 2026-12-22; gehört zu 66): im Sommer Spiele ohne Punkte, um eine Spielweise
    oder Jugendspieler auszuprobieren. Heute kommen Testspiele nur in Texten vor.
    Gebaut 2026-12-31 (`src/career/friendlies.js` Schalter `FRIENDLY`, ebenda Abschnitt 4), ✅ eingeschaltet (Nutzer-OK 2026-12-31).
68. **Einzelaufgaben und Standards** (M, Nutzerentscheid 2026-12-22): wenige klare Entscheidungen – einen Gegenspieler zustellen
    („Nimm ihren Zehner raus“), feste Schützen, zwei bis drei einstudierte Ecken. Heute bestimmt die Simulation Schützen und
    Eckenvariante selbst. Kein Regler je Spieler.
    Gebaut 2026-12-31 (`src/sim/tasks.js` Schalter `TASKS`, `docs/TAKTIK-KERN-35-AUFGABEN.md`), gemessen: neutral für das Ergebnis,
    kurze Ecken führen öfter zum Schuss. Zugestellt wird ihr stärkster Stürmer; einem Mittelfeldspieler nachzulaufen kostete Gegentore.
    ✅ eingeschaltet (Nutzer-OK 2026-12-31).
70. **Bewegungen überarbeiten** (XL, Nutzerwunsch 2026-12-23): alle Bewegungen und Bewegungsmuster der 3D-Figuren natürlich und
    realistisch. Schritte: (a) alles Vorhandene durchsehen und messen (Laufzyklus, Antritt, Bremsen, Richtungswechsel, Schuss, Pass,
    Annahme, Dribbling, Kopfball, Zweikampf, Grätsche, Sturz und Aufstehen, Torwart, Jubel, Gesten, Schiri, Trainer) – mit Bildfolgen
    je Bewegung und Mängelliste; (b) Recherche zu echten Bewegungsabläufen (Gelenkwinkel, Zeiten, Schrittfolgen) mit Quellen;
    (c) Bewegung für Bewegung neu bauen, die auffälligsten zuerst, jeweils mit Vorher/Nachher-Bildern. Nur Darstellung, das Spiel
    bleibt bitgleich. Zu klären: ob der gerasterte Laufzyklus (acht Posen je Schrittpaar, gewollter Pixel-Look) bleibt.
    ✅ Erster Baustein 2026-12-23: fester Standfuß (Audit P0-4, `render/player/stride.js`). Aufgefallen: Füße im Rasen bei der Torwart-
    Grundstellung, steif gestreckte Unterarme im Lauf, Kreuzschritt statt Seitschritt beim Verschieben.
    ✅ **Zweiter Baustein 2026-12-28 – eingeschaltet (`MOTION` in `render/player/motion.js`, Nutzer-OK „Ja weiter“)**: `run`, `kick`, `stand`, `smooth`,
    `touch`, `head`, dann `tackle` und `save` (Nutzer-OK „Ja“). Danach `drive` und `joy` (Nutzer-OK „Ja“). Mängelliste, gemessen:

    | Mangel | vorher | neu | Teil |
    |---|---|---|---|
    | Körper federt im Lauf verkehrt herum (tiefster Punkt beim Aufsetzen statt in der Mitte der Standphase) | 2,6 cm Hub bei 3,5 m/s | 4,9–7,1 cm Hub, Mitte am tiefsten | `run` |
    | Ellbogen im Trab zu gestreckt, im Gehen zu gebeugt, in jedem Schritt gleich | 49° / 32° | 63–97° / 11–24° | `run` |
    | Standfuß rutscht bei Schuss und Pass mit (Stand / 2,5 / 5 m/s) | 0,5 / 1,8 / 2,5 m | 0 / 0,3–0,45 / 0,35–0,5 m (Landen und Abrollen) | `kick` |
    | Alle stehen gleich, Füße zusammen, linker Fuß 2 cm über dem Boden | – | eigener Stand je Figur, beide Sohlen flach (200 Figuren, 0 cm) | `stand` |
    | Laufbewegung ruckt in acht Posen, Arme springen bis 39° | 67–86 % der Bilder unbewegt | fließend | `smooth` |
    | Sprint (7,5–9 m/s): Knie zu wenig gebeugt, Abdruck zu kurz? | kein Mangel, der alte Maßstab 148° stammte aus einer anderen Studie: Oberschenkel 34° zurück, Knie 116° gebeugt, wenn der andere Fuß aufsetzt | Mannschaftssportler 34–35° und 112–118° (Clark u. a. 2025, Innenwinkel 62–68° umgerechnet); bleibt | – |
    | Füße rutschen im Zweikampf mit (2,5 / 5 m/s), auch bei Rempler und Kurvenlage | 39 / 97 cm | 0 | `touch` |
    | Flache Annahme: Fuß geht erst nach der Berührung zum Ball und schleift (2,5 / 5 m/s) | 60 / 68 cm | Fuß ist bei der Berührung am Ball, 20 / 0 cm | `touch` |
    | Kopfball: feste Bewegung, Stirn trifft den Ball nicht (52 Kopfbälle, drei Plätze) | Lücke im Median 52 cm, 20 von 52 ganz ohne Absprung | 1 cm, alle mit Vorlauf; Sprunghöhe nach dem Ball, freier Fall | `head` |
    | Kopfball: Figur dreht sich im Bild der Berührung schlagartig, Hüfte ruckt (Median) | 7,6 m/s je Bild | dreht 0,35 s später weich; 1,6 m/s je Bild | `head` |
    | Grätsche: immer mit links, Fuß neben dem Ball (24 Ballgewinne, sechs Spiele) | Lücke im Median 24–30 cm | Fuß auf der Ballseite, 4–9 cm | `tackle` |
    | Grätsche: Körper schwebt beim Rutschen über dem Rasen (Hüfte 46 cm hoch) und fällt zu schnell | 7–8 m/s | liegt auf (20 cm), 3 m/s wie im freien Fall | `tackle` |
    | Sturz: Gefoulter liegt im nächsten Bild (Hüfte) | 32–38 m/s | strauchelt und fällt sichtbar, 4–6 m/s | `tackle` |
    | Parade: Ball stoppt oder lenkt ab, bevor eine Hand da ist (38 Paraden, sieben Spiele) | Lücke im Median Rasenplatz 0,55–0,87 m, Großfeld 1,9–2,3 m | gefangen 1–7 cm, abgewehrt 11–22 cm (ein halbes Bild Ballflug) | `save` |
    | Parade: Hechtsprung beginnt erst bei der Berührung (Hüfte) | bis 8–10 m/s, einmal 19 | Absprung 0,13–0,4 s vorher, Wurfparabel, meist 3–6 m/s | `save` |
    | Parade: Langsamer Ball (unter 5 m/s) oder zweiter Ball direkt danach | – | nachgemessen 2027-01-01: eine von 28 (Großfeld, Rasenplatz) ohne Plan, ein Ball 2,5 m neben ihm – bleibt so | – |
    | Antritt, Kurve: Füße stehen immer unter der Hüfte, nur der Oberkörper neigt sich (Rasenplatz, Großfeld, je 60 s; nötig wären rund 50 cm) | Antritt 5 cm dahinter, Kurve 1 cm auf der falschen Seite | Antritt 26 cm dahinter, Kurve 25 cm außen, Hüfte 5–6 cm tiefer, erste Schritte schneller | `drive` |
    | Bremsen: Füße hinten statt vorn, gebremst wird im Mittel nur 0,16 s | 6–7 cm auf der falschen Seite | 13–15 cm davor, Oberkörper fast aufrecht | `drive` |
    | Taumeln nach einem Rempler: Beine starr, die Figur gleitet mit 4–7 m/s über den Rasen | Standfuß gleitet mit bis zu 10 m/s | läuft weiter, nur der Oberkörper taumelt | `drive` |
    | Torwart hängt nach dem Gegentor im Hecht, Schütze jubelt mit hängendem Schussbein (32 Tore auf Bolz- und Rasenplatz) | 10 Hechte, 11 Sprünge und 3 Schüsse standen bis zum Anstoß still, dazu 1–5 je Spiel bei Standards und in der Halbzeit | laufen zu Ende (eigene Uhr der Anzeige) | ohne Schalter, Fehler behoben |
    | Torjubel und Gegentor: Haltung springt in einem Bild um | 149–155° (Median) beim Beginn | 8–13°, Arme gehen in 0,3 s hoch, jeder reagiert bis 0,35 s später | `joy` |
    | Hüpfen mit steifen Beinen, auch im Lauf (fünf Faustschläge je s) | Hüfte wippt, Knie gestreckt | Absprung aus den Knien, nur im Stand; Knierutscher geht zu Boden und steht auf | `joy` |
    | 39 Gesten (Zeigen, Karte, Fahne, Tafel, Dehnen …): Haltung springt am Anfang und am Ende | Median 53° und 88°, Karte und Fahne fallen in einem Bild um 174° | 1° und 1°, höchstens 4° | `joy` |
    | Nachstellschritt beim Drehen im Stand: gestrecktes Knie knickt in einem Bild ein (Trainer 222-mal über 30° in 150 s) | 34° | 20°, Trainer noch 1-mal | `drive` |
    | Laufen auf der Stelle, weil die Simulation das letzte Tempo stehen lässt: Halbzeit, Schiri beim Torjubel, offene Taktiktafel | 90–95 % der Spieler drei Sekunden lang, Schiri 82–100 % der Jubelzeit | laufen in 0,25 s aus und stehen | ohne Schalter, Fehler behoben |
    | Schiri und Trainer drehen sich in einem Bild, wenn ein Zeichen beginnt oder endet (150 s Rasenplatz) | Schiri 25-mal über 720 °/s, höchstens 6800 °/s, gleitet in 1 % der Bilder mit 4,9 m/s | nie über 401 °/s, 0,06 m/s | ohne Schalter, Fehler behoben |
    | Annahme mit dem Oberschenkel im Lauf: Standfuß rutscht (1–3,5 m/s) | 21–38 cm | 5–20 cm: das Schwungbein nimmt den Ball, das andere läuft weiter (`thighSide`) | ohne Schalter, Fehler behoben 2026-12-31 |

    Rechenzeit 22 Figuren: 0,11 ms je Bild, mit `smooth` 0,14 ms. Quellen: Körperhub hergeleitet nach Morin u. a. 2005 (J Appl Biomech
    21:167); tiefster Punkt in der Mitte des Bodenkontakts Hobara 2013 (PMC3786338); Gelenkwinkel im Sprint Miyashiro u. a. 2019
    (PMC7739839), Clark u. a. 2025 (Front Sports Act Living 7:1535798); Armhaltung Yegian u. a. 2019 (J Exp Biol 222:jeb197228, nur
    Richtung). Ausschlag der Ellbogen, eigener Stand und Vorlauf der Annahme (0,14 s) sind Spielwerte; Abstand des Balls bei der
    Berührung 0,55 m gemessen (446 Annahmen, drei Plätze). Kopfball: Reichweite und Mindesthöhe des Balls
    aus der Simulation, Steigen und Fallen mit 9,81 m/s², Neigung und Knietiefe Spielwerte. Grätsche:
    Rutschlage und Zeiten sind Spielwerte, die Fallzeit ist hergeleitet (freier Fall). Parade:
    Reichweite und Regeln aus der Simulation (`handReach`), der sichtbare Ball fliegt bis zu den Händen weiter; Vorlauf und Haltung sind
    Spielwerte, die Flugbahn ist hergeleitet (Wurfparabel). Elfmeterschießen und Fußabwehr bleiben wie vorher. Antritt und Bremsen:
    Abstand der Füße hergeleitet (h · a / g), höchstens 0,34 m; 1,82 Schrittpaare je s und Kontaktzeit nach Murphy u. a. 2003 (PMC3963247),
    Fuß vor dem Körper beim Bremsen nach Harper u. a. 2022 (PMC9474351), Neigung Spielwert. Danach: fertig (Schiri und Trainer sind mitgemessen).

**D – Zum Schluss**
15. **Test auf einem echten Android-Gerät** (durch den Nutzer): Bildrate, Akku, Touch-Ziele, Ton und Sprachausgabe; Mängelliste
    abarbeiten.
74. **Animationen ausbauen: jeder Spieler bewegt sich anders** (XL, Nutzerwunsch 2026-12-23; nach Punkt 70, baut auf dem festen
    Standfuß auf): Heute laufen und schießen alle Figuren gleich, nur Körperbau und Frisur unterscheiden sich. Vorhanden: 11 Jubel,
    rund 30 Gesten, Tricks, Torwartparaden, Stürze. Alles nur Darstellung, fest aus Aussehen und Eigenschaften des Spielers abgeleitet
    (nie gewürfelt), damit man ihn am Bewegungsbild wiedererkennt. Reihenfolge nach Wirkung je Aufwand:
    a. **Laufstile** als wenige Regler (Schrittlänge, Kniehub, Oberkörperneigung, Armhaltung, Federn, Schulterrolle): Sprinter, Trabender,
       Dauerläufer, Schwerer Typ, Techniker mit kurzen Schritten, Dorfkicker mit hängenden Armen. Kraft wirkt sichtbar: müde Spieler
       schleppen, stützen die Hände in die Hüften, nach Verletzung hinken sie.
       ✅ 2026-12-28 eingeschaltet (Nutzer-OK „Ja“; `MOTION.style`, `render/player/style.js`): Schrittfrequenz ±5 % und Bodenkontakt ±7,5 %
       je Person ([Patoz u. a. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9760857), 115 Läufer), Rumpfneigung ±3,6° ([Teng & Powers 2014](https://pubmed.ncbi.nlm.nih.gov/25155651/)),
       Hub daraus berechnet; Arme, Schultern, Knie, Fersen, Fußstellung, Einfluss von Tempo, Technik und Bauch: Spielwerte. Gemessen: Die
       richtige von 22 Figuren am Bewegungsbild (Gelenkwinkel, anderes Tempo) wiedererkannt 3 → 95 %. Dazu gefunden: Im Traben (2,5–3,6 m/s)
       sollte der Fuß 40–47 % der Zeit am Boden sein, echt 33–38 %; mit dem Teil 38/35/33 %. Müde: Arme hängen, Knie und Fersen tiefer,
       Hände in die Hüften; Schürfwunde: kurzer Tritt auf dem wunden Bein.
    b. **Richtungswechsel und Tempo:** Antritt mit Vorlage, Bremsschritt, Abstoppen und Drehen über den Außenfuß, Seitschritt statt
       Kreuzschritt, Rückwärtslauf, Kopf und Schultern drehen vor dem Körper zum Ball.
       ✅ Rückwärtslauf und Seitschritt 2026-12-26 eingeschaltet (vorgezogen, Nutzerwunsch; `render/player/heading.js`, Schalter `BACKSTEP`, nur
       Darstellung, Spiel bitgleich): Wer langsam läuft, schaut zum Ball und geht rückwärts oder im Seitschritt (die Füße kreuzen nicht
       mehr), erst zum schnellen Laufen dreht er sich um. Verteidiger seitwärts/rückwärts 3,6 → 24 % der Zeit, echt ~22–25 %
       ([Premier League](https://pmc.ncbi.nlm.nih.gov/articles/PMC3778701/)).
    c. **Schussstile:** Anlauf und Ausholen je Spieler (kurzes Ausholen, weiter Durchschwung, Vollspann mit Absprung, Schlenzer mit
       Körperlage), sichtbar passend zur Fußfläche; Freistoß- und Elfmeterrituale je Schütze (Schritte zurück, Verzögern).
       ✅ 2026-12-28 eingeschaltet (Nutzer-OK „Ja“; Nutzerwunsch „verschiedene Anläufe … mit Streuung“; Schalter `MOTION.runup` und `MOTION.shot`,
       `render/player/runup.js`, `style.js` `kickStyle`; nur Darstellung, Schussergebnis unverändert): neun Anläufe vor Elfmeter, Freistoß
       und Ecke – kurz (1–2 Schritte), gehen, normal (zwei kurze, ein langer), Stopp, lang (4–5 große), Stottern, Hopser, weit (6 schnelle),
       Trippeln (8 winzige). Jeder Schütze hat seine Variante, Schrittlänge, Tempo und Winkel streuen von Spieler zu Spieler und etwas von
       Schuss zu Schuss; in höchstens 15 % nimmt er eine andere. Elfmeter wie in der Bundesliga ([Pinheiro & Feber 2024](https://dergipark.org.tr/en/download/article-file/3824311),
       220 Elfmeter): 1–3 Schritte 50 %, 4–5 42 %, mehr 8 %, mit Unterbrechung 35 %, schnell 26 %. Winkel 30° ± 15°, Ausholen je Schütze:
       Knie ±27 %, Becken ±44 % ([Scurr & Hall 2009](https://www.jssm.org/volume08/iss2/cap/jssm-08-230.pdf)). Häufigkeiten bei Freistoß und Ecke, Schrittmaße, Schwungzeiten: Spielwerte.
       Gemessen (Großfeld): Schussfuß beim Kontakt 0,40 → 0,15 m vor der Ballmitte, Standfuß rutscht nicht. Ohne Platz (Ecke in
       der Halle) kein Anlauf. Offen: Die Pause vor dem Elfmeter ist 1,8 s kurz, längere Rituale bräuchten mehr (ändert die Spielzeit, Nutzerentscheid).
    d. **Ballkontakte:** Annahme mit Brust, Oberschenkel, Sohle und Innenseite, Mitnahme in den Lauf, Abschirmen, Hacke, Direktpass,
       Flugkopfball, Seitfallzieher; der Fuß trifft den Ball wirklich (Kontaktpunkt wie beim Standfuß berechnet).
       **Abspiel** 2026-12-28 **eingeschaltet** (Nutzer-OK „Ja“, Schalter `MOTION.strike`, `render/player/strike.js`; nur Darstellung, Spiel bitgleich): Die Simulation
       spielt den Ball meist sofort und dreht den Spieler im selben Bild zum Ziel; man sah den Fuß neben dem Ball und die Figur sprang herum.
       Jetzt dreht sie sich, holt mit gebeugtem Knie aus und schwingt durch (0,07 bis 0,12 s), der gezeigte Ball wartet so lange am Fuß und
       holt seine Bahn in 0,25 s ein. Der Schuss klingt 0,09 s später: Mehr als 45 ms zu früher Ton fällt auf ([ITU-R BT.1359-1](https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1359-1-199811-I!!PDF-E.pdf)).
       Zeiten, Weiten und Winkel: Spielwerte. Gemessen am gezeichneten Ball (Radius 20 cm; 52 flache Direktpässe, Rasenplatz / Großfeld): Fuß höchstens 5 cm am Ball 73 → 100 % / 53 → 97 %; der Schuh steckt dabei meist 6 bis 10 cm im Ball, weil die Beine mit dem echten Radius (11 cm) rechnen;
       größter Gelenksprung je Bild (Mitte) 59 → 40° / 67 → 41°. Beim nächsten Ballkontakt sitzt der Ball in 9 von 10 Fällen wie bisher, außer ein
       Gegner geht sofort dazwischen.
       **Annahme mit der Sohle** (✅ eingeschaltet (Nutzer-OK 2026-12-31): `MOTION.sole`, `MatchView.js` SOLE; nur Darstellung): In der Halle 77 % der ruhigen Annahmen
       von vorn ([Futsal-Nationalmannschaft, 1.279 Annahmen](https://pmc.ncbi.nlm.nih.gov/articles/PMC7249802)), auf Hinterhof und Parkplatz 40 % (Spielwert), auf Rasen nie.
       Fuß höchstens 5 cm am Ball wie vorher (Halle 97 %, Hinterhof 83 %).
       **Mitnahme in den Lauf**: braucht nichts Eigenes. Wer schneller als 4 m/s ist, trifft den Ball schon im Schritt (Rasen-, Sportplatz und Großfeld: Fuß höchstens 5 cm am Ball
       in 10 von 12 Fällen, gemessen 2026-12-31), danach übernimmt das Ballführen.
       **Ballführen** 2026-12-28 **eingeschaltet** (Nutzer-OK „Ja“, Schalter `MOTION.lead`, `render/player/lead.js`; nur Darstellung, Spiel bitgleich): der häufigste Ballkontakt,
       470 bis 790 Berührungen je Spiel (gezählt). Bisher lief der Spieler neben dem Ball her, jetzt geht das Bein, das gerade nach vorn schwingt, zur
       Berührung mit der Spitze an den Ball; auf dem ruhenden Ball steht die Sohle. Zeiten, Weiten, Winkel: Spielwerte. Gemessen am gezeichneten Ball
       (Großfeld 126 / Rasenplatz 96 Berührungen): Fuß höchstens 5 cm am Ball 76 → 93 % / 72 → 82 %; größte Gelenkdrehung je Bild (95 %) 20 → 25°.
       **Platz für die Beine** 2026-12-31 gebaut und eingeschaltet (Nutzer-OK; Schalter `MOTION.room`, `lead.js` ROOM; nur Darstellung): Nach einer Drehung liegt der Ball
       hinter dem Spieler und rollt in der Simulation unter ihm durch. Gezeigt wird er neben den Beinen, von vorn kommend vor den Füßen. Bilder beim Führen, in denen ein
       Bein über 8 cm im Ball steckt (Großfeld und Rasenplatz, je zwei Spielverläufe): 18 bis 21 → 7 bis 9 %, über 14 cm 9 bis 10 → 2 bis 4 %. Der Fuß trifft
       den Ball so oft wie vorher (93 / 95 %). Der gezeigte Ball liegt dafür in 5 % der Bilder 24 bis 39 cm oder mehr neben dem echten. Werkzeuge: Arbeitsstand `balldurch.mjs`, `raumstreifen.mjs`.
       Hohe Bälle über 0,7 m gezählt (2026-12-31, `hochball.mjs`, vier Spiele): 7 von 493 Abspielen und Schüssen – lohnt keine eigene Bewegung.
       Flugkopfball weggelassen (2026-12-29 gezählt, Arbeitsstand `kopfhoehe.mjs`): Von 24 Kopfbällen (Großfeld und Rasenplatz) war keiner tiefer als 1,2 m, er käme
       nur mit einer Änderung der Simulation vor. Die Hacke hat ihre Bewegung schon (`poses.js` heelPose).
    e. **Zweikampf:** Schulter an Schulter mit Gegendruck, Arm ausfahren, Stolpern mit Abfangschritten, Tackling von vorn und hinten,
       verschiedene Stürze und Arten aufzustehen.
       Schon da (2026-12-28 nachgesehen): anlehnen, Ellbogen, abschirmen, am Trikot halten, Rempler, Taumeln, Stürze, Aufstehen. Gemessen (je 120 s):
       Schulter an Schulter 3,6 % der Zeit auf dem Rasenplatz, 1,5 % auf dem Großfeld, meist 0,28 s lang, Arme dabei 22 bis 45 cm auseinander;
       sichtbare Rempler 20 bzw. 7 je Minute. Abfangschritte aus dem Stand probiert und verworfen: in 59 Remplern kaum Wirkung auf rutschende Füße.
       **Gegendruck** 2026-12-28 **eingeschaltet** (Nutzer-OK „Ja“, Schalter `MOTION.press`, `render/player/save.js` pressArm; Spielwerte): Der Arm auf der Seite des Gegners ist
       ausgefahren, die Hand liegt an ihm. Hand höchstens 5 cm am Gegner: Rasenplatz 20 → 48 % der Zweikampf-Bilder, Großfeld 42 → 54 % und 36 → 51 %;
       größter Armsprung je Bild (95 %) 9–10 → 15–18°. Bei Abschirmen und Festhalten des Ballführenden bleibt es wie bisher.
       Verschiedene Stürze und Arten aufzustehen: schon da (2026-12-29 nachgesehen, `poses.js` fallPose, risePose): rücklings, zur Seite, vornüber, durch die Luft, je mit
       Variation (abrollen oder Bauchrutscher, Armrudern), Aufstehen passend zur Lage. Grätsche von vorn und hinten: nachgesehen 2026-12-31,
       braucht nichts Eigenes – der Fuß geht je nach Lage links oder rechts an den Ball, und der Gefoulte fällt schon je nach Richtung.
    f. **Torwart:** Grundstellung mit Trippelschritten, Fallen, Hechten, Fußabwehr, Fausten, Abrollen, Abwurf und Abschlag je nach Typ.
       **Schritte in Bereitschaft (2026-12-28), eingeschaltet** (Nutzer-OK; Schalter `MOTION.keeper`, `stride.js` GUARD, Werkzeug: Arbeitsstand `torwartfuss.mjs`): Die
       Haltung in der Hocke überschrieb die Beine, er glitt über den Rasen. Jetzt steht er tief und breit und setzt mit kurzen, schnellen Schritten nach, ohne
       zu kreuzen. Beide Füße gleiten beim Verschieben (bis 2 m/s) noch in 6 % der Bilder auf dem Rasenplatz (vorher 99 %), im Park 18 % (vorher 97 %).
       **Anzeigefehler behoben (2026-12-28):** Nach dem ersten Angriff blieb ein winziger Rest der Bereitschaft stehen und hielt die Beine steif. Er glitt auch
       beim normalen Gehen (Rasenplatz 61 → 18 % der Bilder), und beim Abschlag schwang kein Bein.
       **Abschlag und Abwurf je nach Typ (2026-12-28), eingeschaltet** (Nutzer-OK; Schalter `MOTION.hands`, `release.js`, Werkzeug: Arbeitsstand `abschlagmass.mjs`): Wann er
       den Ball freigibt, steht fast immer vorher fest (77 von 83 Fällen auf das Bild genau). Er beginnt deshalb 0,5 bis 0,7 s früher: Ball vorstrecken, fallen lassen, ausholen, treffen.
       Drei Arten: aus der Luft, seitlich, Dropkick; dazu ein seitlicher Wurf zu nahen Mitspielern. Der Fuß ist genau dann am Ball, wenn er losfliegt (vorher
       0,15 s zu spät), der gezeigte Ball fliegt höchstens so schnell wie der echte (vorher bis 4-mal so schnell, um aufzuholen). Nach einer Parade noch wie bisher.
       Offen: Rollen (die Simulation wirft jeden kurzen Ball hüfthoch). Abrollen nach dem Hechtsprung war schon da (`keeper.js` diveRise).
       **Grundstellung und Auftaktsprung (2026-12-29), eingeschaltet (Nutzer-OK 2026-12-30), Schalter `MOTION.alert`** (`keeper.js` ALERT, splitStep; Werkzeuge: Arbeitsstand
       `auftaktmass.mjs`, `auftaktbild.mjs`): Beim Schuss stand der Torwart auf dem Großfeld noch aufrecht mit geraden Beinen (11 von 11 Schüssen), er ging erst in
       die Hocke, wenn der Ball schon flog. Jetzt steht er bereit, sobald ein Gegner in Schussweite am Ball ist (Mitte der Bereitschaft beim Schuss 0 → 0,65 auf
       Großfeld und Rasenplatz, 11 und 23 Schüsse), und macht beim Schuss den kleinen Sprung aus den Knien: 0,2 s in der Luft, abgehoben fast genau beim Treffer, wie 17 echte Torhüter in 430 Versuchen
       ([Numazu u. a. 2022](https://doi.org/10.5432/jjpehss.21157)). Schussweite, Tiefe, Kniebeuge und Abfedern: Spielwerte. Füße gleiten beim Schieben 11 → 3 % (Rasenplatz).
    g. **Gesten und Charakter:** Anweisungen (nach vorn, ruhig, Mann!), Ball fordern, Ärger, Entschuldigen, Applaus, Diskussion mit dem
       Schiedsrichter – häufiger bei passenden Typen (Kapitän dirigiert, Meckerer beschwert sich, Nervöse zupfen am Trikot).
       2026-12-28 **eingeschaltet** (Nutzer-OK; Schalter `MOTION.talk`, `render/talk.js`; nur Darstellung, Spiel bitgleich): Ball fordern, auf Mann oder
       Lücke zeigen, Daumen hoch, beruhigen, aufrücken lassen, Arm hoch bei Einwurf und Abseits, klatschen, „Ich war doch frei!“, abwinken,
       entschuldigen; Zurufe (`calls.js`) bekommen die Geste dazu. So oft wie bei der WM 2022 ([143 Spieler, 33 Spiele](https://pmc.ncbi.nlm.nih.gov/articles/PMC12865708/)):
       je Spieler und Minute taktisch 2,03, negativ 0,45, positiv 0,23; Innenverteidiger 3,05, Flügel 1,69, Stürmer 1,79, Kapitäne +20 % (dort nicht gesichert).
       Meckerer, Anführer, Teamchemie, Ruhe am Ball, Torwart, Außenverteidiger, Anlässe, Dauern: Spielwerte. Gemessen (Großfeld, vier
       Spiele): alle Gesten 0,33 → 2,5–3,0 je Minute (echt 2,7), Abwehr 0,12 → 2,7; Sportplatz 0,54 → 3,5, Halle 0,39 → 3,2.
       Vergleichshaltung „abwinken“ (`playermodel.json`) erneuert (Nutzer-OK): Der weiche Übergang verschluckte den Schlag, man sah ihn
       kaum. Offen: am Trikot zupfen (kommt mit h).
    h. **Zwischen den Szenen:** Stutzen hochziehen, Schuh binden, trinken, dehnen, Trikot in die Hose, bei Kälte reiben, bei Hitze Wasser
       über den Kopf; Mauer springt und schützt sich; Einlaufen, Seitenwahl, Mannschaftskreis, Handschlag nach dem Spiel.
       2026-12-28 erster Teil gebaut und **eingeschaltet** (Nutzer-OK, Schalter `MOTION.quiet`, `render/quiet.js`; nur Darstellung, Spiel bitgleich): Wer weit weg
       vom Ball steht oder geht, zieht die Stutzen hoch, steckt das Trikot in die Hose, zupft am Kragen, wischt sich den Schweiß ab, reibt sich
       die Hände, lockert den Nacken, dehnt sich, bindet den Schuh oder stützt sich auf die Knie – je nach Hitze, Frost, Kraft, Position und
       Typ. Nach dem Abpfiff jubeln und klatschen die Sieger, die Verlierer greifen sich an den Kopf (vorher standen alle still da).
       Häufigkeiten: keine Zählungen gefunden, alles Spielwerte. Gemessen (Großfeld): Unterbrechungen dauern nur rund 1 s, dafür steht oder
       geht jeder 1,2-mal je Minute mindestens 2 s lang mehr als 18 m vom Ball entfernt; rund eine Bewegung je Spieler und Minute, drei von
       vier werden fertig, der Rest bricht weich ab, weil er loslaufen muss. Die Mauer springt und schützt sich schon länger (Punkt 27).
       **Handschlag** (Nutzerwunsch 2026-12-28, gleicher Schalter, `render/handshake.js`): Nach kurzem Jubel gehen Gegner, die höchstens 11 m
       auseinander stehen, aufeinander zu und geben sich die rechte Hand; das Kreisblatt wartet so lange (3,3 bis 5,4 s statt 1,2 s), Tippen,
       Enter oder „Weiter“ zeigt es sofort. Wer jemandem in den Weg käme, bleibt stehen; der Meckerer gibt nach einer Niederlage keinem die
       Hand. Gemessen (je 5 Spiele): 47 % der Spieler auf dem Großfeld, 56 bis 64 % auf den kleineren Plätzen. Alles Spielwerte. Dazu ohne
       Schalter: Der Ball rollt nach dem Abpfiff aus, statt mitten im Rollen stehen zu bleiben (vorher in 23 von 24 Spielen).
       **Vor dem Anpfiff** (2026-12-29, eingeschaltet, Nutzer-OK 2026-12-30, Schalter `MOTION.prelude`; `render/prelude.js`, Test `anpfiff.test.js`, Werkzeuge: Arbeitsstand `vorspielbild.mjs`,
       `vorspielmass.mjs`): Jede Elf steckt 3 s im Kreis die Köpfe zusammen, am Mittelpunkt geben sich die Kapitäne die Hand und der Schiedsrichter wirft die
       Münze, dann klatschen alle und laufen an ihre Plätze. Der Anstoß wartet so lange (gemessen 5,2 bis 5,8 s je Platz), Tippen oder Enter überspringt. Nur
       im ganzen Spiel mit eigener Mannschaft, nicht vor einer Schweigeminute und nicht in den Höhepunkten. Auf den Wegen bleiben 0,6 m Platz (8 Plätze,
       je 8 Spiele). Ohne Schiedsrichter (kleine Plätze) treffen sich nur die Kapitäne. Alles Spielwerte.
       Weggelassen (2026-12-29): Trinken und Wasser über den Kopf – Unterbrechungen dauern rund 1 s, und wer mehr als 26 m vom Ball weg Zeit hätte, ist nicht im
       Bild. Einlaufen aus der Kabine: Der Kreis vor dem Anpfiff erfüllt denselben Zweck in kürzerer Zeit.
    i. **Rand:** Bank springt auf, Trainer je Typ (ruhig, tobend), Zuschauer mit Wellen, Schals und Enttäuschung (Balljungen: Punkt 80).
       2026-12-28 **eingeschaltet** (Nutzer-OK „Ja“, Schalter `MOTION.edge`, render/edge.js, crowd.js). **Trainer:** vier Typen, fest je Verein (ruhig 30 %, dirigent 30 %,
       antreiber 25 %, tobend 15 %); meist sehen sie zu, dazwischen Anweisungen (Smith & Cushion 2006, PubMed 16492600), sie gehen bis 1 m auf und
       ab und reagieren je Typ. **Bank:** eigenes Tor – alle springen auf, Gegentor – ein Teil sinkt zusammen, dazu Chancen und Pfiffe.
       **Zuschauer:** Schals hoch zum Anpfiff und nach dem Sieg (nur wer einen trägt), nach Gegentor und Niederlage Hände an den Kopf, dann
       hängende Schultern. **Welle** nur in Stadion und Großfeld mit Tribüne: 12 m/s, 9 m breit (Farkas, Helbing & Vicsek 2002, Nature 419, 131),
       höchstens eine je Spiel, ab Minute 55 bei zwei Toren Abstand und gut besetzten Rängen. Anteile, Zeiten und Auslöser sind Spielwerte.
       Gemessen: höchstens 0,05 ms je Takt bei 1.116 Leuten, in der vollen Hütte kein Dreieck mehr (sonst vier je Figur), Trainer nie näher als 0,96 m an anderen.
    Vorher klären: Rechenzeit am Handy je Baustein messen (Punkt 72c); ein Bewegungs-Prüfstand (alle Figuren und Bewegungen auf einer Seite, mit
    Zeitlupe) erleichtert Beurteilung durch den Nutzer.
72. **Grafik ausreizen** (XL, Nutzerwunsch 2026-12-23): Die Spielgrafik polieren, ohne den Pixel-Charme zu verlieren – alles prüfen, vom
    kleinsten Platz bis zum Stadion. Heute: sieben Stufen in `render/quality.js` (PC_LOW … PC_ULTRA, ANDROID_LOW … ANDROID_HIGH; interne
    Bildhöhe 250–500 Pixel), Licht, Wetter, Kantenzeichnung und Post-Effekte in einem Durchgang.
    a. **Bestandsaufnahme:** Bilder von jedem Platz bei Tag, Abend, Flutlicht, Regen und Schnee, aus jeder Kamera; je Platz Mängelliste
       (flache Flächen, leere Ränder, Tore und Netze, Linien, Bäume, Häuser, Zuschauer, Übergänge) und Rechenzeit.
       **Gemacht 2026-12-30** (120 Bilder, alle zehn Plätze bei Tag, Abend, Regen, Schnee; Mitte, Tor, Ecke). Nach Wirkung je Aufwand:
       1. ✅ **Tornetze** (Nutzerwunsch 2026-12-30): an jedem richtigen Tor eine durchscheinende Fläche mit Maschen statt 2 cm dünner Schnüre, die
          aus der Entfernung niemand sah (`props.js` makeGoalFrame). Der Ball bleibt im Netz (`ball.js` catchInNet) statt bis zum Zaun zu fliegen.
          ✅ **Fangzäune** (Nutzer-OK 2026-12-30, Schalter `OUTFLY` in render/outfly.js, an): Nach dem Toraus fiel der Ball an der Linie herunter und kam am
          Zaun nie an. Der gezeigte Ball fliegt jetzt weiter, bleibt im Zaun hängen, fällt herunter und kommt außen am Tor vorbei zurück; höher als der
          Zaun: im Bogen darüber. Nur Darstellung, die Simulation bleibt bitgleich. Gemessen (je 6 Spiele): 6 (Großfeld) bis 20 (Sportplatz) Bälle je Spiel
          gehen in den Zaun, fast keiner darüber. Klang des Zauns 2026-12-31 gebaut und eingeschaltet (Nutzer-OK; `Sound.js` `FENCE_SOUND`: Stoß und
       Rasseln je nach Tempo, an der Bande ein Klopfen).
          **An der Seitenlinie** eingeschaltet 2026-12-31 (Nutzer-OK, Schalter `OUTSIDE` in render/outfly.js): Beim Einwurf rollt oder fliegt der Ball
          bis zur Bande, zum Geländer oder zur Bank, prallt ab und kommt zum Einwerfer zurück; auf freier Wiese rollt er im hohen Gras aus. Gemessen:
          5 bis 11 Bälle je Spiel, fast alle flach; keine Sprünge, am Ende liegt er vor dem Einwerfer.
       2. ✅ **Regen zu grau:** Der Dunst legt sich auch über Spieler und Trikots, oben im Bild verschwinden Farben und Tore. Die Luft darf grau
          sein, die Figuren nicht; dafür nasser, dunkler Rasen mit Glanz. Klarerer Regen übernommen (`LOOKS.rain`, Nutzer-OK 2026-12-30).
       3. ✅ **Schnee: weiße Linien auf Weiß.** Eingeschaltet (Nutzer-OK 2026-12-30, Schalter `SNOW_PLAY` in `weather.js`): Linien und
          Elfmeterpunkt sind freigeräumt (Streifen rund 0,8 m, Spielwert), der Ball ist orange. Quellen: „bei Schnee farbige Bälle“
          ([DFB-Durchführungsbestimmungen](https://www.dfb.de/fileadmin/_dfbdam/282942-Heft_05_Durchfuehrungsbestimmungen_20230201.pdf), § 36, gilt
          ab der 3. Liga, für untere Ligen übernommen), und die Linien müssen deutlich zu sehen sein (Regel 1). Mit Rasenheizung bleibt alles, wie es ist.
       4. ✅ **Mastschatten eingeschaltet** (Nutzer-OK 2026-12-30, Schalter `MASTS` in render/lighting.js). **Abendspiel ohne Flutlichtgefühl:** Spieler werfen kaum Schatten, das Stadion sieht aus wie ein dunkler Tag. Echt: mehrere schwache
          Schatten je Figur von den Masten, heller Platz, dunkles Drumherum. (M)
       5. ✅ **Große leere Rasenflächen** (Großfeld, Stadion). Eingeschaltet (Nutzer-OK 2026-12-30, Schalter `THIN` in `textures.js`): dünnere,
          stumpfe Flecken im Strafraum und weniger im Torraum, im Stadion halb so viele. Grundlage ist eine Messung über zehn Jahre
          ([Scientific Reports 2023](https://www.nature.com/articles/s41598-023-42562-8), Dichte im Herbst): Strafraum 3,98, Torraum 4,69,
          Vergleichsfläche 6,26, übriges Feld 6,20, Mitte 6,90. Mittelkreis und Laufwege bleiben deshalb, wie sie sind.
       6. ✅ **Dünne Linien rissen** auf dem Großfeld und im Stadion (Mittelkreis und Strafraum gestrichelt): in der Tiefe zwei
          Bodenpunkte stärker gezeichnet (`textures.js` painter, deep), 2026-12-30.
       7. **Kleine Plätze:** ✅ Parkplatz am Abend mit schwarzen Flecken (Flicken an den 2026-11-04 aufgehellten Asphalt angepasst, 2026-12-30).
          ✅ Asche war sehr kräftig orange, jetzt matteres Rotbraun (Nutzer-OK 2026-12-30): nur die Asche (`textures.js` ash), nicht das ganze Bild.
          ✅ Parkplatz: Randsteine vor den Parkbuchten, wo der Ball abprallt, und jede Bucht besetzt (Nutzerfund 2026-12-30).
       Halle und Hinterhof sehen schon gut aus.
    b. **Browser:** höhere Stufe für starke Rechner – feineres Raster, bessere Schatten und Lichtstimmung, Rasen mit Mähmustern und
       Abnutzung, Material je Untergrund, mehr Leben am Rand. Jede Verbesserung einzeln, mit Vorher/Nachher-Bild.
       **Sechs Teile** ✅ eingeschaltet 2027-01-01 (Nutzer-OK „Ja, alle sechs“), jeder mit eigenem Schalter: Auslöser war eine Messung: Auf Rasen war der Blauanteil in gut 60 %
       der Bildpunkte abgeschnitten, das Grün dadurch grell, der Abend olivfarben.
       1. `TOE` (lighting.js): Dunkle Farbanteile laufen weich aus statt abzureißen.
       2. `LAMPS` (lighting.js): Flutlicht hell und neutral, Laternen und eine neue Hoflampe warm, die Umgebung kühl. Spielfeld nirgends unter 0,6.
       3. `TURF` (textures.js): Halme und klarere Mähbahnen in der Bodentextur, auch im Park.
       4. `GLOSS` (textures.js): Fensterglanz auf dem Hallenparkett, dazu das Fensterband in der Rückwand.
       5. `FRONT` (venues/scenery.js): Vordergrund in Halle (eingeschobene Tribüne, Matten, Bänke) und Hinterhof (Straße mit Autos) statt leerer Fläche.
       6. `MIRROR` (PixelRenderer.js): Spiegelungen auf Parkett und nassem Asphalt, nur PC_HIGH und PC_ULTRA.
       Bildzeit mit allen Teilen (Software-Grafik, nur als Verhältnis): Handystufen ±2 %, Halle +6 %; PC_HIGH mit Spiegelung +10 bis 15 %. Keine neuen Texturen.
       Nebenbei behoben: Verbrauchte Teilchen waren in der Halle als helle Punkte zu sehen. Offen: feinere Stufe über PC_ULTRA (nur als Wahl).
    c. **Android:** dasselbe Aussehen so weit wie möglich bei fester Bildrate. Budget je Stufe für Bildzeit, Speicher und Akku festlegen
       und messen (Nutzer-Gerät), automatische Anpassung bei Wärme oder Rucklern, sparsames Bild in Menüs und Pausen.
       Bildtakt ✅ gebaut 2026-12-30, eingeschaltet 2026-12-31 (Nutzer-OK „Alle 8“), Schalter `PACE` in `render/pace.js`: im Spiel höchstens jedes zweite Bild auf
       120-Hz-Handys (60 Bilder, so viele Schritte rechnet die Simulation), im Menü und Vereinsheim 30, bei offener Wechseltafel 20. Im Browser
       gezählt (60 Hz): Spiel 60 wie bisher, Menü 60 → 30, Spielzeit unverändert. Offen: Messung von Akku und Wärme auf dem Nutzer-Gerät.
       **Zeichenaufrufe der Kulisse** ✅ 2027-01-01 (`render/merge.js`): Alle einfarbigen Teile sind jetzt je 40 m Breite ein Objekt, die Farbe steckt in den Ecken.
       Gleiches Bild (Punkt für Punkt verglichen), Dreiecke unverändert. ANDROID_MEDIUM: Halle 63 → 47, Hinterhof 100 → 35, Parkplatz 109 → 45, Park 72 → 47,
       Asche 73 → 50, Rasenplatz 103 → 62, Sportplatz 102 → 65, Großfeld 109 → 73, mit Tribüne 114 → 73, Stadion 92 → 72, große Arena 113 → 71, volles
       Vereinsgelände 121 → 73. Die Grenzen in `modes.mjs` `BUDGET` sind noch die alten.
       **Kurzzeitdaten (REN-01) nachgemessen:** 430 KB je Bild auf dem Großfeld, das Aufräumen kostet 0,3 % der Bildzeit (mit nur 1 MB Zwischenspeicher 2,3 %).
       Simulation höchstens 0,9 ms, Darstellung 1,4 ms je Bild auf dem Rechner hier, keine Ausreißer. Ein Umbau lohnt sich nicht.
    d. **Eigene Pixel-Symbole für die Menüs** (S, Nutzerentscheid 2026-12-26). ✅ Gebaut 2026-12-30,
       eingeschaltet 2026-12-31 (Nutzer-OK „Alle 8“), Schalter `PIXEL` in `ui/ds.js`: 33 neue, selbst gezeichnete Symbole (9 × 9, kleine Zeichen im Text 7 × 7, Farbe = Textfarbe) vor den Reitern im Vereinsheim, bei Wetter,
       Schiedsrichter, Verträgen, Sperren, Verletzungen und Fitness, dazu statt ★ ✓ ✗ ✕ ⇄ ✚ ⚠ ➜ und der Bildzeichen (Anstecknadel, Glühbirne, Ball). `sign()`
       liefert ausgeschaltet das alte Zeichen; Sterne und Haken haben Text für Vorleseprogramme. Geprüft: Handy hoch und quer, kleines Handy,
       Desktop, ohne Überbreite. [game-icons.net](https://game-icons.net/) nicht übernommen (anderer Stil, Namensnennung nötig).
    e. **Zwei Versuche nach dem Blick in [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing)** (Nutzer-OK 2027-01-01). ✅ Beide eingeschaltet 2027-01-01 (Nutzer-OK „Ja, beides“). Die Bibliothek
       selbst nicht übernommen: Ihren größten Vorteil, viele Effekte in einem Durchgang, haben wir schon, und ihre Effekte sind auf glatte Bilder ausgelegt.
       1. `SOFT` (render/softbackdrop.js): In Tor-Wiederholungen und besten Szenen wird die Kulisse mit dem Abstand zum Spielfeld weicher (ab 4,1 m, voll ab 7 m, Spielwerte).
          Platz, Figuren, Ball und Tornetz bleiben scharf (auf dem Platz höchstens 1 von 255 Abweichung). Kostet 15 bis 20 % Bildzeit, nur während der Wiederholung;
          nicht auf PC_LOW und ANDROID_LOW.
       2. `CORNERS` (PixelRenderer.js): Eckenschatten mit der Hälfte der zusätzlichen Tiefenabfragen, Bild Punkt für Punkt gleich, 3 bis 7 % weniger Bildzeit (ANDROID_MEDIUM, Software-Grafik, nur als Verhältnis). Die geplante halbe
          Auflösung spart nicht mehr (6 %), ändert aber das Bild und braucht ein weiteres Ziel, deshalb verworfen.
       3. Ohne Schalter: Die Leinwand hat keinen eigenen Tiefenspeicher mehr (rechnerisch rund 10 MB bei 1080 × 2400), sie wurde nie benutzt.
       [wet-pixels](https://github.com/DeadInternetStudios/wet-pixels) angesehen (2027-01-01): Werkzeug für handgezeichnete 2D-Bilder und Godot, nicht einsetzbar. Nasser Boden, Regenringe,
       Spiegelung und Schnee haben wir schon. Zwei Ideen daraus, beide am 2027-01-01 geprüft. Regenringe in der Spiegelung: gebaut und
       verglichen, praktisch nicht zu sehen (die Spiegelung ist auf Asphalt schwach), wieder entfernt. Kontrast Trikot gegen Boden: 87 Trikotfarben auf neun Plätzen, tags und abends, trocken, bei Regen und
       Schnee gemessen (Farbabstand CIEDE2000, Werkzeuge `kontrast.mjs`/`.py` im Arbeitsstand). Ähnlich sind nur Grün auf Rasen, Grau auf Asphalt, Weiß auf Schnee, Braun auf Asche. Von 163
       Vereinstrikots haben zwei auch die Hose in Rasengrün, keines ist ganz weiß; der dunkle Rand trennt die Figuren. Keine Änderung nötig.
    Reihenfolge: a zuerst, dann nach Wirkung je Aufwand. Gehört zusammen mit Punkt 70 (Bewegungen) und 73 (Plätze).
77. **Kollisionen und Clipping** (M, Nutzerwunsch 2026-12-27) ✅ **2026-12-27**: alle Plätze, Ausbaustufen und Vorfälle vermessen
    (34 Läufe), Knochenpunkte jeder Figur gegen Boden, Bauten, Ball und andere Figuren. Behoben: Füße, Knie und Hände steckten bei
    Grätsche, Sturz, Aufstehen und Hechtsprung bis 45 cm im Rasen (`player/ground.js`); bei Standards, Torjubel und Vorfällen standen
    Figuren ineinander (`render/spacing.js`, nur Darstellung); Zuschauerbeine in den Stufen, vor allem in den Kurven; Gefoulte fielen
    durch die Hinterhofmauer; Autos in der Geschäftsstelle, Hund im Auto, Budenwirt in der Theke; Gespann nicht in der Halle.
    Bleibt: kurze Berührungen von wenigen Zentimetern an Wand, Bande und Pfosten im Lauf, Baumkronen ineinander. Tests:
    `ground_contact`, `spacing`, `crowd`.
76. **Tablet und große Bildschirme** (M, Nutzerwunsch 2026-12-25; zusammen mit 72): Keine eigene Version und kein Schalter
    Tablet/Smartphone – dieselbe APK, das Spiel richtet sich nach der Bildschirmgröße (auch bei Faltgeräten, die sie im Betrieb wechseln).
    Stand 2026-12-25 im Browser nachgestellt (1280 × 800, 800 × 1280, 960 × 600; nur Startmenü, „Heute“, Tabelle und Spiel).
    a. **Kamera „nah / normal / weit“** ✅ 2026-12-30 als Einstellung (Spiel → Abstand der Kamera), für Handy und Tablet, Vorgabe überall normal.
       Weit zeigt auf dem Großfeld quer am Tablet (1280 × 800) 36,7 m statt 26,8 m Breite, so viel wie das Handy quer (gemessen im Browser);
       Zeichenaufrufe und Dreiecke bleiben gleich (108 Aufrufe, rund 51.000 Dreiecke). Weit als Vorgabe auf großen Bildschirmen quer:
       ✅ eingeschaltet 2026-12-31 (Nutzer-OK „Alle 8“), Schalter `WIDE` in `ui/prefs.js`.
    b. **„Heute“** ✅ 2026-12-30: auf Tablets quer steht die Spielkarte neben dem Raum, der Anpfiff-Knopf verdeckt keine Angaben mehr.
    c. **Kleinigkeiten** ✅: Hinweis heißt „Quer halten“, der Titel auf dem Turnierplakat steht immer auf Blau; Tore und Punkte in der Tabelle
       (2026-12-25).
    d. **Übrige Seiten** ✅ 2026-12-30 in allen drei Größen angesehen, behoben: Spielplan hochkant (Liste neben dem Kalender war abgeschnitten),
       Sponsorenangebote nebeneinander statt in einem schmalen Turm (auch am Rechner), Finger vor den Nachrichten auf kleinen Tablets,
       „Schattenverlauf“ lief aus dem Knopf. Die Tablet-Größen laufen in der Menüprüfung mit (`TABLETS` in `scripts/e2e/lib.mjs`).
       Offen: Test auf einem echten Tablet durch den Nutzer.
78. **Rolle zum Start wählen: Spielertrainer, Trainer oder Präsident** (M, Nutzerwunsch 2026-12-27): Alle drei Rollen stehen beim Anlegen
    einer neuen Karriere gleichberechtigt zur Wahl. Stand heute (`CoachCreator.js`, `president.js`): „Spielertrainer“ und „Nur Trainer“ sind
    schon wählbar; Präsident wird man erst später, wenn die Trainerzeit endet und man den Nachfolger selbst einstellt.
    a. **Präsident als dritte Karte** in der Startauswahl, mit kurzer Beschreibung, was man entscheidet und was nicht: Geld, Ausbau, Sponsoren,
       Saisonziele und Trainerwahl – Aufstellung und Taktik macht der eingestellte Trainer. Gespielt wird in keiner Rolle selbst.
    b. **Erster Schritt als Präsident:** gleich einen Trainer aus drei Bewerbern einstellen (`CoachHire.js` ist da). `appointCoach` verlangt heute
       eine beendete Trainerzeit und schreibt „Ende einer Ära“ in Chronik und Kreisblatt; der Start braucht eigene Texte und keine alte Ära.
    c. **Zu klären:** Reicht die Startkasse für den ersten Trainer (alle Schwierigkeitsgrade)? Alter und Angaben zur Person des Präsidenten,
       Einführung und Tipps für die Rolle, Abwahl schon in der ersten Saison, Rückweg auf die Trainerbank (`clubchange.js`).
    d. **Prüfen:** je Rolle eine ganze Saison durchspielen, Spielstand laden, Deutsch und Englisch, alte Spielstände unverändert.
    ✅ **Gebaut 2026-12-28** (`personal.js` `startedAsPresident`, `president.js` `firstHire`, `CoachCreator.js`, `CoachHire.js`, `Tutorial.js`,
    Test `startpraesident`): dritte Karte „Präsident“; nach der Gründung kommen gleich drei Bewerber, die Startkasse reicht in allen
    Schwierigkeitsgraden (60 Karrieren gerechnet). Keine alte Ära, eigene Texte und Einführung. Wer als Präsident begonnen hat und abgewählt
    wird, führt auch den neuen Verein als Präsident. Alter wie beim Trainer 25 bis 70 (Spielwert).
79. **Lebenswege: Abschied, Krankheit, Sportinvalidität, Psyche** (L, Nutzerwunsch 2026-12-27; nach der Alterung aus dem Master-Test):
    Menschen im Verein werden alt, krank und sterben auch einmal. Selten, ruhig erzählt, und der Verein hält zusammen.
    **Gibt es schon:** sieben Verletzungsarten bis zum Kreuzbandriss, danach Sportinvalidität mit neuem Amt im Verein (`injuries.js`,
    6 bis 19 % der schweren Verletzungen je nach Entscheidung), Burnout beim Trainer und Stress bei Spielern (`personal.js`, `life.js`), Tod des
    Vaters (`privat.js`) und der Schalter „Schwere Ereignisse“ im Privatleben.
    a. **Abschied:** Ehrenamtler, Ehemalige, Legenden und Alte Herren können sterben, meist im hohen Alter, sehr selten plötzlich.
       Wahrscheinlichkeit je Alter aus der amtlichen Sterbetafel (Männer 2022/24, [Destatis über lifetable.de](https://www.lifetable.de/File/GetDocument/data%5CDEU%5CDEU000020222024CU1.pdf)):
       mit 40 Jahren 0,13 %, 50: 0,33 %, 60: 0,93 %, 70: 2,3 %, 80: 5,8 % im Jahr. Nachgerechnet an zwei Test-Spielständen: Saison 5 im Mittel
       ein Fall in rund 28 Saisons, Saison 14 (52 Ehemalige bis 57 Jahre) in rund 6. Fünf Ehrenamtler zwischen 55 und 76 kämen mit einem Fall in
       rund 10 Saisons dazu.
    b. **Was der Verein daraus macht:** Nachruf im Kreisblatt, Schweigeminute und Trauerflor in 3D beim nächsten Heimspiel, eigene Ecke im
       Museum, Gedenkspiel oder Benennung von Platz oder Turnier, Nachfolge im Amt. Keine Belohnung in Punkten oder Geld.
    c. **Krankheit:** Grippewelle im Kader, längere Krankheit eines Ehrenamtlers mit Vertretung und Rückkehr, Herzprobleme als Warnzeichen
       („kürzertreten“). Vorsorge als Entscheidung: Gesundheitscheck, Erste-Hilfe-Kurs, Defibrillator im Vereinsheim.
    d. **Sportinvalidität:** die vorhandene Regel prüfen und ausbauen: Angst vor der Rückkehr (20 bis 30 % wählen nach einem Kreuzbandriss aus Angst
       einen anderen oder ruhigeren Sport, [gesund.bund.de](https://gesund.bund.de/kreuzbandriss)), zweiter Riss, Umschulung zum Trainer oder Schiri.
    e. **Psyche:** Formtief, Druck, Heimweh, Burnout, Depression als Geschichte mit Hilfe: zuhören, Pause geben, Fachleute einschalten. In einer
       FIFPRO-Umfrage nannten rund 38 % der aktiven Profis Anzeichen von Angst oder Depression
       ([Sky Sports](https://www.skysports.com/football/news/19024/10019698/fifpro-survey-reveals-mental-health-concerns-for-footballers)). Hilfe wirkt langsam, Druck macht es schlimmer.
    f. **Grenzen (Nutzerentscheid 2026-12-27):** keine Suizide, keine Kinder und Jugendlichen, kein Tod aktiver Spieler auf dem Platz (dort höchstens
       ein Zusammenbruch, der gut ausgeht), die eigene Figur stirbt nicht, sondern gibt das Amt ab (`legacy.js`). Keine Witze, keine Einzelheiten zur Ursache.
       Schalter „Schwere Ereignisse“ gilt dann für den ganzen Verein.
    g. **Vorher prüfen:** erst nur rechnen und mitschreiben, nichts anzeigen: 1.000 Karrieren über 20 Saisons, Häufigkeit gegen die Sterbetafel. Sperren:
       nichts in den ersten zwei Saisons, mindestens zwei Saisons Abstand, nie während Hochzeit, Aufstieg oder Fest. Test, dass Verstorbene
       nirgends mehr auftauchen (Chat, Alte Herren, Angebote, Ämter, Sprüche). Alte Spielstände unverändert, Deutsch und Englisch, dann dem Nutzer
       alle Texte zum Lesen geben, bevor es eingeschaltet wird.
    **Reihenfolge:** g (Rechenlauf) → a und b → c → d → e. Erst nach der Alterung, weil erst dann auch die übrige Spielerwelt ein Karriereende hat.
    h. **Wie es weitergeht (Nutzerwunsch 2026-12-28, gebaut, eingeschaltet 2027-01-01; `src/career/afterwards.js`):** Der Gerettete kommt nach sechs Wochen wieder, lädt
       ein oder sammelt Spenden (46 € je Gast, Durchschnittsspende 2025, [Deutscher Spendenrat](https://www.evangelisch.de/inhalte/252938/18-02-2026/spendenbilanz-2025-weniger-spender-hoehere-einzelbetraege)) und
       bleibt als Stammgast. Nach einem Todesfall bringt die Familie fünf Wochen später ein Erinnerungsstück, bei jedem vierten ein Erbe. Nutzerentscheid 2026-12-28: 100 bis 1.000.000 €,
       hohe Summen sehr selten (60 % bis 1.000 €, 30 % bis 10.000 €, 9 % bis 100.000 €, 1 % darüber; Spielwerte, Zahlen für Sportvereine gibt es nicht. Private Erbschaften
       liegen zwischen 750 und 772.400 € im untersten und obersten Prozent, [DIW 5/2021](https://www.diw.de/documents/publikationen/73/diw_01.c.809862.de/21-5-2.pdf)). Die Stimmung sinkt drei Wochen lang, bei jeder Antwort gleich. Bei einer Depression leidet der beste
       Freund mit, nach der Rückkehr will der Genesene für andere da sein. Damit gilt „keine Belohnung in Geld“ aus b nur noch für den Abschied selbst.
    **Stand 2027-01-01: a bis h gebaut und eingeschaltet** (`LIFEPATHS.on` in `farewell.js`, Nutzer-OK).
    - **Nutzerentscheid 2026-12-28:** „Es trifft nicht nur alte Menschen, dann halte dich an die Statistiken bei Sterberaten.“ Deshalb gilt für jeden ab 18 genau
      die amtliche Rate seines Alters (`src/data/mortality.js`, Sterbetafeln 2022/24 für Männer und Frauen), niemand wird bevorzugt oder geschont. Dazu gehören
      drei ältere Vereinsmitglieder als ganz normale Leute (Gründungsmitglied, Stammgast am Zaun usw.), die man vorher im Chat kennenlernt.
    - **Rechenlauf (3 Karrieren über 20 Saisons):** ohne die drei Älteren 0,38 bis 0,51 Todesfälle je Karriere, mit ihnen 2,4, also etwa einer in acht Saisons
      (Alter im Mittel 81). Sperren wie in g.
    - **a, b:** Nachruf, Schweigeminute im Mittelkreis und Trauerflor beim nächsten Heimspiel in 3D (`silence.js`), Gedenkturnier, Erinnerung im Museum.
    - **c, d, e (`health.js`):** Grippe 14 % des Kaders je Winter, lange Krankheit im Amt 7,5 % im Jahr, Herz und Depression nach Alter (RKI), Angst nach
      dem Kreuzbandriss 25 %, zweiter Riss 20 bis 23 % (Wiggins 2016); alle Quellen stehen im Kopf der Datei. Schwere Fälle höchstens jede zweite Saison, dieselbe
      Art frühestens nach fünf (Spielwert, damit seltener als in Wirklichkeit). Im Rechenlauf über 108 Saisons: Depression 13, lange Krankheit im Amt 7,
      Grippe 0,9 Spieler je Saison. Bei Depression steht immer die Nummer der TelefonSeelsorge dabei. Der Defibrillator ändert keine Sterberate.
    - **Nicht gebaut:** Heimweh und Burnout gibt es schon (`teenlife.js`, `personal.js`), deshalb keine zweite Fassung.
73. **Mehr Plätze für die unteren Ligen** (L, Nutzerwunsch 2026-12-23): Abwechslung statt immer desselben Hinterhofs. Heute acht Spielorte
    und das Stadion. Neu als Varianten vorhandener Maße (gleiche Spielregeln und Eichung, andere Umgebung), damit das Spiel nicht neu
    ausbalanciert werden muss: verschiedene Parks, Fußballkäfig im Sportpark (mit Bande), verschiedene Parkplätze (Supermarkt,
    Werksgelände, Parkdeck), verschiedene Sportplätze (Dorf, Stadtrand, Schule, Industriegebiet, am Deich, am Waldrand), Asche- und
    Kunstrasenplätze. Jeder Verein bekommt fest seinen Platz, passend zu Ort und Liga; Auswärtsspiele sehen dadurch verschieden aus.
    ✅ **Gebaut 2026-12-30, eingeschaltet 2026-12-31 (Nutzer-OK „Alle 8“), Schalter `GROUNDS` in `render/venues/looks.js`.** 18 Umgebungen auf den vorhandenen Maßen
    (Tore, Wände, Unterstände und Spielregeln unverändert, nur Darstellung): Hinterhof → Fußballkäfig, Klinkerhof, Plattenbau; Parkplatz →
    Supermarkt, Werkhof, Parkdeck; Park → Fluss, Spielplatz, Schlosspark; Asche → Zeche (schwarze Asche), Kleingärten, Bahndamm; Rasen-, Sport-
    und Großplatz → Wald, Dorf, Werk, Deich, Schule, Siedlung, dazu fünf Mähmuster und drei Farbtöne. Jeder Gegner hat fest seinen Platz, passend
    zum Namen (Hafen → Werk, Ufer → Deich), im Pokal denselben wie in der Liga; am Vereinsheim steht sein Name. Ab der Oberliga keine Dorf-, Deich-
    und Schulplätze. Der eigene Platz und Testspiele bleiben, wie sie sind. Der Käfig nutzt die Maße des Hinterhofs, also keine neue Eichung.
    Zuordnung, Maße und Farben: Spielwerte. Je Seite ein Mesh mit Farben in den Ecken, Draw Calls nicht mehr als vorher.
    Ansehen: `?venue=rasenplatz&look=dorf,schach,trocken`. **Kunstrasen** ✅ 2026-12-31 gebaut und eingeschaltet (Nutzer-OK; Schalter `ARTIFICIAL`,
    `career/kunstrasen.js`; anfangs fielen 0,57 ± 0,14 Tore weniger als auf Rasen, weil der Ball fast doppelt so weit rollte; mit dem
    neuen Rollwert 0,00 ± 0,11, 408 Spielpaare): Wer den Ausbau hat, spielt darauf (bisher änderte er nur Pflege und
    Miete), dazu etwa jeder zehnte Gegner auf Rasen; ab der 3. Liga Naturrasen (DFB-Statut). Der Ball rollt etwas weiter und verspringt kaum, keine Pfützen.
    **Eigener Platz wählbar** (✅ eingeschaltet (Nutzer-OK 2026-12-31): `looks.js` `OWN_GROUND`): Umgebung und Mähmuster im Reiter Anlage, je
    Spielort, kostenlos und nur Optik; bei ausgebauten Tribünen steht die Umgebung dahinter. Lage des Gegnerplatzes in der Vorschau ✅ 2026-12-31 („Platz am Deich“, `looks.js` `placeText`).
80. **Leute am Spielfeldrand** (L, Nutzerwunsch 2026-12-28): Ordner, Polizei, Balljungen, Sanitäter, in höheren Ligen dazu Kameraleute,
    Fotografen, Moderatoren und Kommentatoren am Seitenrand. Je höher die Liga, desto mehr Betrieb rund um den Platz.
    **Gibt es schon:** Ordner nur beim Fan in der Halle, Polizei nur nach der Lärmbeschwerde (`incidents.js`); Betreuerstab auf der Bank
    (Punkt 17), vierter Offizieller, Assistenten und Bildschirm des Videobeweises (Punkt 18).
    a. **Wer ab welcher Liga:** vorher recherchieren (Vorgaben der Verbände zu Ordnungsdienst, Sanitätsdienst und Medien), mit Quelle
       festhalten; wo es keine gibt, als Spielwert kennzeichnen.
       **Quellen (2026-12-30):** mindestens acht Balljungen bei Bundesspielen ([DFB, § 36](https://www.dfb.de/fileadmin/_dfbdam/282942-Heft_05_Durchfuehrungsbestimmungen_20230201.pdf));
       bei Verbandsspielen der Herren mindestens zwei Ordner mit Binde oder Leibchen ([Württemberg](https://www.wuerttfv.de/app/uploads/2023/10/2023-10-11-Sicherheit-im-Amateurfussball.pdf)),
       darüber nach Zuschauern und Gefahr ([Oberliga Südwest](https://frv-suedwest.de/wp-content/uploads/2025/07/DUFUe-OL-2025-2026-Stand-07072025.pdf)); Fotografen
       mit Leibchen hinter der ersten Bandenreihe ([Bundesliga-Medienrichtlinien 2026/27](https://www.scfreiburg.com/fileadmin/01_Content/02_PDFs/04_Verein/Presse/20260713_Durchfuehrungsbestimmungen-Medienrichtlinien-2026-2027-2026-07-01-Stand.pdf)).
       Sanitätsdienst je nach Lage: Krankenwagen oder Sanitäter vor Ort, Zahl mit dem Rettungsdienst abgestimmt
       ([FVM-Leitfaden 2025](https://www.fvm.de/fileadmin/FVM/XX_Downloads/Engagement/Soziales_Engagement/25_07_25_Leitfaden_Sicherheit_Amateurfussball.pdf), Abschnitt 9).
    b. **Ordner und Polizei:** Ordner mit Warnweste vor den Zuschauern, Blick zum Publikum; mehr davon bei Derbys und vollem Haus, Polizei nur bei
       brisanten Spielen in höheren Ligen. Greifen bei Vorfällen ein (Platzsturm, Pyrotechnik), wo es solche Vorfälle gibt.
    c. **Balljungen und Ballmädchen:** hinter den Toren und an den Linien, holen den Ball und reichen ihn beim Einwurf und Abstoß an. Erst nur
       Darstellung; ein schnelleres Weiterspielen würde die Ergebnisse ändern und müsste gemessen werden.
    d. **Sanitäter:** sitzen am Rand, laufen bei Verletzungen aufs Feld, Trage bei schweren (die Verletzungen selbst bleiben, wie sie sind).
    e. **Medien ab den Profiligen:** Kameras an der Mittellinie und hinter den Toren, Fotografen mit Leibchen hinter der Werbebande, Moderator mit
       Mikrofon vor dem Spiel, in der Pause und beim Interview danach, Kommentatoren am Tisch. Nur Figuren, keine neue Kameraperspektive.
    f. **Technik:** wie der Betreuerstab als Teil der Zuschauer-Figuren (`crowd.js`, kein zusätzlicher Zeichenaufruf; im Stadion und auf dem
       Tribünenplatz zwei, weil die Leute am Rand dort richtige Körper haben und das Publikum flach ist), Grafik-Budget je Platz bleibt,
       auf schwachen Handys weniger Leute. Niemand steht im Weg: Abstand zu Assistenten, Aufwärmbahnen, Bänken und Werbebanden prüfen.
    Nimmt die offenen Balljungen aus 57 (Teil 4) und 74 i auf.
    ✅ **2026-12-30 gebaut, eingeschaltet 2026-12-31 (Nutzer-OK „Alle 8“), Schalter `RIM`** – `src/render/rim.js` (wer, wo, was; ohne three.js), `rimGear.js` (Kamera,
    Hocker, Trage, Tisch), Figuren in `crowd.js`, `tests/rim.test.js`. Je Liga: ab Kreisklasse 2 Ordner, ab Oberliga 4 Ordner, 4 Balljungen,
    2 Sanitäter, ab Regionalliga 1 Kamera und 2 Fotografen, ab 3. Liga 8 Ordner, 8 Balljungen, 4 Sanitäter, 3 Kameras, 4 Fotografen (1. Liga 6),
    Moderator und 2 Kommentatoren; beim Derby 2 Ordner mehr, ab Regionalliga dazu 2 Polizisten. Nur 2 Ordner und 8 Balljungen sind belegt
    (Quellen oben), der Rest sind Spielwerte. Der nächste Balljunge läuft zum Einwurf, zur Ecke oder zum Abstoß und reicht den Ball an, die
    Sanitäter laufen zu dem, der nicht weiterspielen kann. Kein zusätzlicher Draw Call; auf Handys weniger Leute, und sie ersetzen dort
    ebenso viele Zuschauer: Großfeld 53,9 statt 53,4 Tsd. Dreiecke (Grenze 55). Wer in der Menge geht, bewegt jetzt die Beine.
    **Verletzte vom Platz bringen (2027-01-01):** Bisher sprang ein liegender Verletzter beim Wechsel an die Mittellinie und klatschte ab. Jetzt steht er auf und humpelt von seiner Stelle zur
    Linie (Fehler behoben, ohne Schalter). Trage: eingeschaltet (Nutzer-OK 2027-01-01) (`src/render/hurtoff.js` `CARRY`, `tests/hurtoff.test.js`). Bei schweren Verletzungen (Muskelfaserriss,
    Knie, Achillessehne) tragen ihn zwei Sanitäter vom Platz, ab Oberliga. Nur Darstellung: Das Spiel läuft nach der Unterbrechung weiter, auch wenn sie noch unterwegs sind. Tempi sind Spielwerte.
    **Interview nach dem Spiel (Nutzerwunsch 2027-01-01), eingeschaltet (Nutzer-OK 2027-01-01)** (`src/render/interview.js` `INTERVIEW`, Texte DE/EN in `src/data/interviews.js`, `tests/interview.test.js`):
    Nach dem Handschlag steht ein Reporter mit Mikrofon und Notizblock an der Seitenlinie und stellt einem Spieler der eigenen Mannschaft zwei Fragen: erst zum Ergebnis, dann zu dem, was er
    wirklich gemacht hat (Tore, spätes Siegtor, Kopfball, Vorlage, Paraden, zu Null, Kapitän). Danach kommt das Kreisblatt. Tippen zeigt den nächsten Satz, Knopf, Esc oder die Zurück-Taste führen
    sofort zur Zeitung; ohne Tippen läuft es von allein durch. Verletzte und vom Platz Gestellte reden nicht. Gleiche Kamera, naher Ausschnitt. Nur Darstellung, Texte und Zeiten sind Spielwerte.
    **Medien je Liga und Moderatorentisch (Nutzerwunsch 2027-01-01), eingeschaltet (Nutzer-OK 2027-01-01), am selben Schalter** (`src/data/media.js`, `src/data/tvtalk.js`, `src/render/tvtable.js`, `src/career/preview.js`,
    `tests/medien.test.js`): Neun erfundene Medien mit 25 festen Leuten, jedes mit eigener Art zu fragen: Kreisblatt (bis Oberliga), Radio Kanalwelle (Kreisklasse B bis Regionalliga), Nebenplatz live (Netzkanal, Bezirksliga bis Regionalliga),
    Hügelland-Kurier, ab der Regionalliga Der Abstauber (bundesweites Heft), ab der 3. Liga Schlagzeile (Boulevard), Tribüne Eins und Bundesfunk (Fernsehen), ab der 2. Liga Die Weitsicht. Die
    Zeitung nach dem Spiel heißt danach: Kreisblatt, ab der Oberliga Hügelland-Kurier, ab der 3. Liga Der Abstauber. Ab der 3. Liga steht ein Moderatorentisch hinter der Gegengerade: vor
    besonderen Spielen (erster und letzter Spieltag, Derby, Spitzenspiel, Abstiegskampf, Bundespokal, Europapokal, Relegation) reden Moderator und zwei Experten, gemessen gut vier Ligaspiele je
    Saison; nach dem Abpfiff kommt dort ein eigener Spieler dazu (besondere Spiele immer, sonst jedes dritte, sonst fragt der Reporter an der Linie). Gesagt wird, was die Zahlen hergeben: Lauf,
    Abstand, Hinspiel, bester Angriff, beste Abwehr, Torjäger; danach erwartete Tore, Platzverweis, spätes Siegtor, Paraden, Ballbesitz. Abschaltbar unter Einstellungen → Spiel. Echte Vorlage:
    feste Presenter-Position vor, während und nach dem Spiel, Kurzinterviews am Feld mit höchstens zwei Fragen
    ([DFL, Durchführungsbestimmungen 2026/27](https://www.scfreiburg.com/fileadmin/01_Content/02_PDFs/04_Verein/Presse/20260713_Durchfuehrungsbestimmungen-Medienrichtlinien-2026-2027-2026-07-01-Stand.pdf)),
    jedes Spiel der 3. Liga live im Fernsehen ([Telekom](https://www.telekom.com/de/newsroom/aktuelles/medieninformationen/2026/10/telekom-erwirbt-die-exklusiven-live-rechte-an-der-3-liga-bis-203)).
    **Montagsausgabe (Nutzerwunsch 2027-01-01 „Zeitung käme dann einen Schritt später“), eingeschaltet (Nutzer-OK 2027-01-01)** (`src/career/mondaypaper.js` `PAPER`, Texte DE/EN in `src/data/mondaypaper.js`,
    `src/ui/clubhouse/mondaypaper.js`, `tests/montagsausgabe.test.js`): Nach dem Spieltag liegt im Vereinsheim statt des Ergebniszettels die Zeitung der eigenen Liga. Titelseite: Schlagzeile und
    Absatz zum eigenen Spiel (Sieg, Remis, Niederlage, Kantersieg, Klatsche, Derby, neue Tabellenführung, Serie, Krise; drei Blätter, drei Töne), Ergebnisse, Tor des Monats, Tabelle. Seite
    „Vermischtes“: was in der Liga los war (Führungswechsel, Überraschung, Kantersieg, viele oder keine Tore, neues Schlusslicht), nächster Spieltag mit Spitzenspiel, Schlagzeile aus der
    Presserunde des Präsidenten, Vereinsmeldungen, Leserbrief, Kleinanzeigen. Die Zeitung direkt nach dem Spiel druckt den letzten Satz aus dem Interview. Meldungen im Handy, der Tisch im
    Vereinsheim und das Sonderheft tragen den Namen des Blatts der eigenen Liga. Alles wird aus dem Spielstand abgelesen, nichts davon wirkt auf das Spiel; Schwellen sind Spielwerte.
    Ligen, Anteile, Zeiten und Aussehen sind Spielwerte.
    Nicht gebaut: Trainer-Interview mit Auswahl der Antworten; Eingreifen bei Platzsturm und Pyrotechnik (beides gibt es nur als Text, nicht in 3D).
81. **Echte Ligagrößen und Ligavereine im Bundespokal** (L, Nutzerwunsch 2026-12-28) ✅ **2026-12-28**, Regeln, Vereine und Quellen in
    `src/career/realleagues.js`:
    a. **Vereine:** Freizeitliga 10, Kreisklasse C bis Verbandsliga 16, Oberliga und Regionalliga 18, 3. Liga 20, 2. und 1. Liga 18
       (77 neue erfundene Vereine). Auf- und Abstieg mit Relegation an jeder Grenze wie in echt; Gegner in der Relegation ist der
       Verein auf dem Platz in der anderen Liga. Voreinstellung für neue Karrieren; 8 und 6 Vereine (kurze Saison) bleiben wählbar,
       laufende Karrieren wechseln über die Einstellung zur nächsten Saison.
    b. **Schnellspiele** (`quickmatch.js`): je Spieltag drei fremde Spiele voll gerechnet (zuerst die der nächsten Gegner), der Rest nach
       einem Modell, an 2000 vollen Spielen eingemessen (Tore, Heimvorteil, Außenseiter, Streuung, Torschützen, Wechsel).
    c. **Bundespokal:** alle Vereine der 1. und 2. Liga, vier aus der 3. Liga, dazu Amateure; ein Gegner aus der eigenen Liga spielt mit
       seinem Kader. Die Schonung der Profis richtet sich nach dem Gegner – vorher waren sie gegen Drittligisten schwächer als diese.
    d. **Kalender und Europapokal:** 30 bis 38 Spieltage von August bis Mai mit Winterpause, Termine unter der Woche; mit 18 Vereinen
       Plätze 1–4, 5 und 6, der Platz des Pokalsiegers zählt auch, wenn ein anderer Verein gewinnt.
    e. **Was am Tabellenplatz hängt:** Saisonziele, Rückhalt im Vorstand (über die Saison so stark wie bisher), Duelle oben und unten,
       Sponsoren, Saisonende, Relegation; Tabelle mit farbigen Auf- und Abstiegsplätzen.
    f. **Behoben:** Nach einem Vereinswechsel hatte eine Liga einen Verein zu wenig.
82. **Bessere Stimmen** (M, Nutzerwunsch 2026-12-28: „Die digitalen Stimmen finde ich nicht so gut“): fertige Aufnahmen statt künstlicher Töne, erzeugt
    mit [tiny-voca-de](https://github.com/marselnenaj/tiny-voca-de) (Modell und Code Apache-2.0, eine Männer- und eine Frauenstimme, entworfen, keine echten Personen).
    **Heute:** Zurufe baut der Browser aus einem Sägezahnton (`audio/Sound.js` call); der Stadionsprecher nutzt die Sprachausgabe des Geräts, je
    nach Gerät mal gut, mal blechern. In der App bleibt er stumm: Die Android-WebView hat keine ([MDN](https://github.com/mdn/browser-compat-data/blob/main/api/SpeechSynthesis.json)).
    a. **Vorab erzeugen, nicht im Spiel rechnen:** Das Modell wiegt 19,7 MB und braucht dazu eSpeak NG (GPL-3.0). Beides bleibt draußen, ins Spiel kommen
       nur kurze Tondateien (Opus, gemessen 3,6 KB je Sekunde). Werkzeug und Textliste liegen im Repo, damit sich alles neu erzeugen lässt.
    b. **Zurufe:** alle Rufe aus `calls.js` in mehreren Stimmlagen, gerufen statt gesprochen (höher, gepresst, Nachhall im Freien); Ort und Hall wie bisher.
    c. **Stadionsprecher:** feste Sätze ganz, dazu Bausteine für Zahlen, Vereine und Namen (rund 1.100 Vor- und Nachnamen ohne die der Profis, geschätzt 3 bis 4 MB); mit
       Lautsprecher-Klang, damit die Nahtstellen nicht auffallen. Selbst eingegebene Namen kennt er nicht: dann „unsere Nummer neun“.
    d. **Englisch:** gleiches Verfahren mit dem englischen Vorbild [tiny-voca](https://github.com/n4ze3m/tiny-voca) (Apache-2.0, Datensatz CC BY 4.0: Namensnennung).
    e. **Laden:** erst bei Bedarf, nicht beim Start; Größe der App (heute 6,2 MB) im Blick. Abschaltbar wie bisher, fehlt eine Datei, bleibt die Einblendung.
    f. **Kennzeichnung:** Hinweis „Stimmen KI-erzeugt“ und Lizenzangaben bei den Mitwirkenden; das unhörbare Wasserzeichen des Modells bleibt drin.
    g. **Verschiedene Stimmen:** aus den zwei Grundstimmen durch Klangfarbe (Körpergröße), Tonhöhe, Tempo und Stimmung. Ausprobiert mit zehn Spielern
       (tief, kräftig, jung, hektisch, meckernd, ruhig, zwei Spielerinnen …) und vier Sprechern (älterer Herr, Stimmungsmacher, seriös, Sprecherin): Grundton
       138 bis 343 Hz. Passend zu Alter und Typ des Spielers, Sprecher je Verein und Liga.
    Hörprobe vom 2026-12-28 (acht Zurufe, fünf Durchsagen): Nutzer „Stimmen sind so besser“.
    ✅ **Teil b, 2026-12-31, eingeschaltet (Nutzer-OK)** (`src/audio/voices.js` `VOICES`; `scripts/stimmen`, `tests/rufstimmen.test.js`): alle 18 Zurufe
    deutsch und englisch in je 14 Stimmen: sieben Männerstimmen in zwei Lagen, die zweite Lage auf Nutzerwunsch dazu. Gemessener Grundton („normal“):
    deutsch 222 und 242 Hz, englisch 255 und 319 Hz (gerufen echt 259 Hz, Raitio u. a. 2013). 590 und 540 KB, geladen zum Spiel, entpackt wird nur der
    gebrauchte Ruf. Stimme nach Eigenschaft, Alter und Größe. Hinweis „KI-erzeugt“ in den Einstellungen und in jeder Aufnahme, Lizenzen in der Readme.
    Die künstliche Rufstimme ist ausgebaut.
    ✅ **Teil c und d, 2026-12-31, eingeschaltet (Nutzer-OK)** (`src/audio/speaker.js` `SPEAKER`, `speakertext.js`, `scripts/stimmen/sprecher.py`,
    `tests/stadionsprecher.test.js`; Nutzerwunsch: „Seriös, aber auch bei Toren emotional, freudig, das Publikum mitnehmend“). Eine Männerstimme je
    Sprache in vier Tonlagen, 4.289 deutsche und 2.340 englische Bausteine: Sätze, Zahlen, Spielstände bis 7:7, alle Vor- und Nachnamen, alle
    Vereine. Beim Heimtor ruft er den Vornamen, die Leute antworten zweimal mit dem Nachnamen, je mehr Zuschauer, desto voller; Gegentore, Karten
    und Wechsel sagt er sachlich an. Größe 3,2 und 1,8 MB (App 7,1 → etwa 12 MB), im Browser wird nur die eigene Sprache geladen und erst, wenn er
    spricht. Gegengelesen mit einer Spracherkennung: Sätze, Zahlen und Vereine werden verstanden. Unbekannte Namen: Rückennummer. Anders als die
    Sprachausgabe des Geräts geht er auch in der App. „Mit Stimme“ ist die Voreinstellung, die
    Sprachausgabe des Geräts ist ausgebaut.
83. **Sponsoring als Verhandlung** (L, Nutzerwunsch 2026-12-30: „so ist es einfach nur Knöpfedrückerei“). Stand heute (`sponsors.js`,
    `sponsorwish.js`): Angebote nur vor dem ersten Spieltag; „Nachverhandeln“ ist ein einziger Würfelwurf, ein Wunsch ein einziger Klick.
    a. **Gespräch in Runden:** über Geld, Laufzeit, Bonus und Gegenleistung, die Laune des Chefs ist zu sehen; seine Eigenart (treu, ehrgeizig,
       knauserig, großzügig) bestimmt, womit man ihn bekommt. Wer überzieht, verliert ihn.
    b. **Selbst suchen:** Firmen ansprechen, begrenzte Zeit je Woche; Kontakte über Kneipe, Berufe der Spieler und Ehemalige. Auch in der Saison.
    c. **Entscheidungen mit Preis:** Gegenleistungen kosten Training, Ruhe oder Ansehen; manche Firma passt nicht zu den Fans; Konkurrenz am Ort.
    d. **Beziehung über Jahre:** Einladung zum Spiel, Sponsorenabend, Reaktion auf Ergebnisse, Empfehlung an andere Firmen.
    Einnahmen insgesamt wie heute (vorher und nachher je Liga messen), alle Zahlen Spielwerte.
    **Stand 2026-12-30: a bis d gebaut und eingeschaltet, Nutzer-OK** (`TALK` in `sponsortalk.js`, `MEET` in `sponsormeet.js`, Oberfläche
    `ui/clubhouse/sponsortalk.js`):
    - Gespräch: zwei Argumente mit Belegen aus dem Verein (Stimmung, Platzierung, Zuschauer, gemeinsame Jahre), dann Vorschläge über Geld, Bonus,
      Laufzeit, feste Zusage und Konkurrenzschutz. Geduld sichtbar; wer überzieht, hört das letzte Wort oder verliert ihn.
    - Termine: drei vor dem ersten Spieltag, danach einer je Woche. Wege: Klinken putzen, Kneipe, ein Spieler mit passendem Beruf,
      Vereinslegende, Empfehlung eines zufriedenen Sponsors; oder Besuch und Einladung zum Heimspiel. Für kleinere Flächen meldet sich nur
      noch in 7 von 10 Fällen von selbst jemand.
    - Preis: Autogrammstunde und Jugendcamp kosten einen Trainingsabend (Entwicklung), gebrochene Zusagen Geld und Wohlwollen, eine Firma, die
      auch beim Rivalen wirbt, die Stimmung, ein zweiter Sponsor aus derselben Branche das Wohlwollen des ersten.
    - Gemessen über 5 Jahre in 6 Ligen (früher einfach annehmen = 100 %): früher immer nachverhandeln 127 %; neu nur annehmen 89 %, annehmen und
      suchen 97 %, gut verhandeln und suchen 129 %.
84. **Präsident: mehr zu tun** (L, Nutzerfrage 2026-12-30). Stand heute (`president.js`, `pressure.js`): Trainer wählen und entlassen, Saisonziel,
    Sponsoren, Ausbau, Kasse; während der Saison bleibt fast nur Zuschauen.
    a. **Schreibtisch:** jede Woche ein bis drei Anliegen mit Folgen (Platz, Jugend, Nachbarn, Verband, Kabine), die Zeit reicht nicht für alle.
    b. **Haushaltsplan** vor der Saison: Geld auf Trainer, Kader, Jugend, Gelände verteilen; Kassenwart warnt.
    c. **Gespräch mit dem Trainer:** Lage, Wünsche nach Spielern freigeben oder ablehnen, Vertrag verlängern, Rückendeckung vor der Presse.
    d. **Mitgliederversammlung** einmal im Jahr: Versprechen, Abstimmung, Vorstandsämter besetzen.
    e. **Spieltag auf der Tribüne:** Gäste und Sponsoren neben sich, kurze Entscheidungen in der Pause, kein Eingriff in die Taktik.
    Stand 2026-12-30: a bis e gebaut und eingeschaltet (Nutzer-OK, Schalter `DESK` in `career/desk.js`).
    - Zwei freie Abende je Woche (hergeleitet: Vorsitzende geben 40,4 Stunden im Monat an, Sportentwicklungsbericht), drei mit einem
      Organisationstalent als zweitem Vorsitz. 19 Anliegen, drei davon nur für Profivereine; liegen gebliebene haben Folgen.
    - Haushalt: vier Töpfe (Training, Mannschaft, Jugend, Gelände), ein Nachtrag je Saison. Trainervertrag läuft aus, wenn niemand redet.
      Versammlung bis zum dritten Spieltag, das Versprechen wird im nächsten Jahr geprüft. Pause auf der Tribüne im 3D-Spiel und im Liveticker.
    - Gemessen (9 Karrieren × 2 Jahre, Liga 1, 3 und 5, gewürfelte Ergebnisse, gegen „aus“): alles liegen lassen kostet Stimmung
      (0,25 → 0,05), Trainerlaune (−18) und Jugendentwicklung (−12 %). Großzügig: −20 bis −44 Trainer-Wochenlöhne im Jahr, Jugend +20 %,
      Mannschaft +10 %. Sparsam: +10 bis +27 Wochenlöhne, Stimmung −0,3, Mannschaft −8 %. Alle Beträge und Wirkungen sind Spielwerte.
    - **Sponsor als Gast auf der Tribüne (2027-01-01), eingeschaltet (Nutzer-OK 2027-01-01)** (`stand.js`, Schalter `DESK.sponsor`): Neben dem Präsidenten kann auch ein Firmenchef sitzen –
      wer diese Woche in der Kasse eingeladen wurde, sonst der unzufriedenste. Gelingt der Nachmittag, steigt die Beziehung um 4, sonst sinkt sie um 1 (halb so viel wie bei einer Einladung, Spielwerte).
    - **Echte Preise** (Nutzerwunsch 2026-12-30: „ein Aufsitzmäher kostet mehr als 30 Euro“): Vorher hingen alle Beträge am Trainerlohn der
      Liga (Mäher in Liga 1 für 30 €, Kuchen für die Nachbarin in der 1. Liga 13.000 €). Jetzt steht jeder Betrag mit Quelle, Herleitung oder
      als Spielwert in `career/deskprices.js`. Käufe halten (Mäher vier, Boiler drei, Trikots vier Saisons), dazu ein gebrauchter Mäher;
      Geflicktes geht öfter schief. Schiedsrichter-Soll und Ferien-Camp kommen höchstens einmal je Saison.
      Gemessen (8 Karrieren × 2 Jahre, gewürfelte Ergebnisse): In Liga 1 bringen nur kostenlose Wege rund 230 € je Saison, zufällige
      Entscheidungen kosten rund 360 € (vorher 50 €); jeder vierte Bezahlweg ist dort zu teuer. Stimmung in Liga 8: kostenlos 0,10, gemischt 0,20.
86. **Termine des Präsidenten** (L, Nutzerwunsch 2026-12-30: „Regelmäßige Meetings mit Trainerstab, Scouts, Sponsoren, Stadt, Ordnungsamt,
    Polizei … Jahreshauptversammlung, Zukunftsplanung, Expertenteam“). Baut auf dem Schreibtisch auf (84), nutzt dieselben freien Abende.
    Schon da: Mitgliederversammlung, Haushaltsplan, Gespräch mit dem Trainer (84), Sponsorentreffen (83), einzelne Anliegen zu Stadt, Lärm
    und Sicherheitsgespräch (`deskmatters.js`). Es fehlen feste Runden, ein Plan über Jahre und Berater.
    a. **Terminkalender:** feste Runden statt Zufall, wählbar wie oft: Trainerstab, Scouts, Sponsoren, Stadt und Ordnungsamt, Polizei
       (erst ab höheren Ligen). Jede Runde hat Tagesordnung, Teilnehmer mit eigener Haltung und einen Beschluss, der beim nächsten Treffen
       geprüft wird. Wer absagt, verliert Vertrauen; wer zu viel tagt, hat keinen Abend mehr für den Schreibtisch.
    b. **Trainerstab und Scouts:** Gemeinsam festlegen, welche Position gesucht wird, wie viel sie kosten darf und wer den Zuschlag gibt; der
       Trainer und das Scouting suchen danach. Keine Eingriffe in die Taktik.
    c. **Sicherheitsrunde vor großen Heimspielen:** Stadt, Ordnungsamt, Polizei, Feuerwehr, Ordnerdienst und Fanbetreuung. Entscheidungen
       (mehr Ordner, Einlass, Anreise der Gäste) wirken auf Kosten, Stimmung und Vorfälle am Spieltag. In echt heißt das Gremium Örtlicher
       Ausschuss Sport und Sicherheit; Mitglieder zum Beispiel in
       [Düsseldorf](https://aachen.polizei.nrw/sites/default/files/2018-06/OeASS_NRW_Duesseldorf_20130724.pdf) und
       [Chemnitz](https://dortmund.polizei.nrw/sites/default/files/2018-06/OeASS_SN_Chemnitz_20120221.pdf) (Stand 2012/13).
    d. **Zukunftsplan** über drei bis fünf Jahre: Leitbild wählen (Jugend, Aufstieg, Dorfverein, solide Kasse), Etappen je Saison, jährlich in
       der Mitgliederversammlung vorgelegt. Der DFB nennt Leitbild, Vereinsphilosophie, Strukturen und Sportstättenplanung als Teile
       ([DFB](https://www.dfb.de/news/detail/vereinsfussball-2024-ein-leitbild-ist-noetig-198889/)).
    e. **Expertenteam:** zwei bis vier Berater für Recht, Finanzen, Bau, Medizin oder Öffentlichkeitsarbeit (Ehemalige, Mitglieder, Sponsoren; in
       oberen Ligen bezahlt). Sie zeigen vor einer Entscheidung die Folgen genauer und nehmen einzelne Termine ab.
    Wie oft solche Runden tagen: keine belastbare Quelle gefunden (Suche 2026-12-30); die Abstände werden Spielwerte.
    Reihenfolge (Vorschlag): a mit b, dann d, c, e; jeder Teil mit eigenem Schalter, gemessen wie 84.
    ✅ **a bis e gebaut 2026-12-30, eingeschaltet 2026-12-31 (Nutzer-OK „Alle 8“)** (`DESK.council`, `safety`, `plan`, `experts` in `career/desk.js`; `councils.js`,
    `futureplan.js`, `experts.js`).
    - Gemessen (5 Karrieren × 2 Jahre, Liga 1, 4, 8, 11): Kluge Beschlüsse heben die Entwicklung der Ersten um 4 bis 5 Prozentpunkte und den
      Kader um gut einen Spieler; dafür bleiben am Schreibtisch 11 bis 23 Prozentpunkte mehr Anliegen liegen. Wer Runden ausfallen lässt,
      verliert Rückhalt (−2 bis −9) und Trainerlaune (−4 bis −10). Geld nahezu gleich.
    - Zukunftsplan: 70 bis 80 % der Etappen geschafft. Beraterteam: weniger bleibt liegen (Liga 4: 10 → 6 %), sonst neutral.
87. **Echte Preise im ganzen Verein** (L, Nutzerwunsch 2026-12-30 „Die Preise müssen angeglichen werden“; Entscheidung: „Ja, echte Ausbau-Preise mit
    Zuschüssen und höhere Einnahmen bauen“). ✅ Gebaut 2026-12-30, eingeschaltet 2026-12-31 (Nutzer-OK „Alle 8“),
    Schalter `ETAT` (`career/etat.js`).
    - **Ausbau:** Jeder Ausbau bis zur Oberliga hat seine echten Baukosten. Sportanlagen fördert der Landessportbund mit 30 % (höchstens
      100.000 €), den Rest trägt die Gemeinde, der Verein zahlt 25 % (große Anlagen 3 bis 20 %, Geräte 70 %). Theke, Bus, Büro und Laden zahlt er
      allein. Beispiele: Duschen 6.000 € (Verein 1.500 €), Flutlicht 44.500 € (11.125 €), Kunstrasen 650.000 € (65.000 €), Ausbau für die Regionalliga
      1,5 Mio. € (45.000 €). Gute Nachbarschaft senkt den Anteil um bis zu 15 %, schlechte hebt ihn. Arbeitseinsatz: halber Anteil, aber höchstens
      15.000 € gespart (600 Stunden zu 25 €); Bus, Ballmaschine und Schulkooperation gibt es nur zum Kaufen. Ein geförderter Bau beginnt eine Woche später, erst kommt der Bescheid.
    - **Ganzer Verein:** Ab der Kreisklasse zahlen alle Mitglieder Beitrag (150 bis 600, Bezirksliga 335 wie im Schnitt aller Vereine), je 5 € im Monat;
      dazu Zuschüsse und Spenden, dagegen Übungsleiter, Geräte und Anlage. Freizeitliga: 10 € im Monat je Spieler, doppelt so viel von Sponsoren.
    - **Übrig je Saison** (2 Karrieren je Liga, aktiv geführt, ohne Ausbau, Beitrag normal), vorher → jetzt: Liga 1 880 → 1.500 €, Liga 2 710 → 4.600 €, Liga 3
      1.520 → 7.700 €, Liga 4 1.470 → 9.200 €, Liga 5 6.500 → 16.100 €, Liga 6 12.600 → 26.300 €, Liga 7 20.100 → 34.500 €, Liga 8 32.000 → 50.400 €.
    - **Dazu:** Trikots für heim und auswärts 500 € statt 60 €, Gründung der Alten Herren 350 € statt 60 €, 16 Ereignisse mit zu kleinen Beträgen
      (Mähroboter 900 €, C-Lizenz 400 €, Festzelt 600 €, Platzsanierung 900 €), Miete für den Kunstrasen 44 € statt 8 € je Woche. Statt das Grundstück für 900 €
      zu kaufen, bekommt der Verein ein Erbbaurecht über 99 Jahre (ab 3.000 € für Notar und Grundbuch).
    - Alte Spielstände laden ohne Umrechnung: Gebautes und Angefangenes bleibt, die Kasse auch. Ab der Regionalliga ist alles wie bisher.
    - Quellen: Sportentwicklungsbericht 2023–2025 (drweb.de/etat-amateurverein-einnahmen-ausgaben), DFB-Statistik 2025, Übersicht der
      Landessportbünde (lsb-rlp.de/media/896), schwaebische.de (Kunstrasen, Eigenleistung in Nusplingen), nordkurier.de (Neustrelitz), Bayerischer
      Landtag Drucksache 19/10792 (Kabinen). Ohne Quelle, also Spielwerte: Mitglieder je Liga außer der Bezirksliga, Tribünen, Jugendhaus, Internat.
    - Offen: Gehälter der Trainer je Amateurliga und Kosten der Profi-Ausbauten (keine Quelle), Kredite, Nebenkosten der Ausbauten einzeln.
85. **Aufstellen bei Standards** (M, Nutzerfund 2026-12-30: „Gleitende Spieler beim Einwurf; Freistöße sollten nicht direkt geschossen werden,
    sondern die Teams stellen sich dafür bereit“). ✅ Eingeschaltet (Nutzer-OK 2026-12-30), Schalter `LINEUP` (`sim/lineup.js`).
    - Bei Einwurf, Freistoß, Ecke, Abstoß und Elfmeter läuft jeder an seinen Platz, der Ball rollt zum Punkt, der Einwerfer hebt ihn auf; erst
      wenn alle stehen, geht es weiter. Freistoß mit Mauer: Angreifer und Gegenspieler vor dem Tor. Die Spieluhr steht dabei.
    - Gemessen 2026-12-30, je 400 Spielpaare (Großfeld, Sportplatz, Park): Tore je Spiel −0,05 ± 0,06, gleiche Verteilung (0 bis 8+ Tore, Remis,
      knappe Spiele). Dauer eines Aufstellens im Mittel 2,5 s (Abstoß) bis 4,2 s (Ecke); ein ganzes Spiel dauert etwa 1 bis 2 min länger.
    - Beim Durchgehen aller Tests mit eingeschaltetem Aufstellen gefunden und behoben: Der Torwart sprang bei der letzten Ecke die letzten 30 m
      nach vorn (Grenze 9 s, er braucht 15 s; jetzt 16 s), und beim Schuss nach dem Anlauf zielte der Fuß auf die alte Ballposition (0,4 bis
      1,4 m daneben; jetzt genau am Ball).
    - Tests dafür angepasst (Nutzer-OK 2026-12-30), 20 Dateien: 12 warten das Aufstellen ab
      (`tests/aufgestellt.js`), 6 brauchen ein anderes Spiel, `abspiel` lässt weitergespielte Bälle weg, `gegendruck` nimmt zwei Spiele statt
      eins; dazu neue Vergleichsspiele (`golden`). Keine Schwelle gelockert, nur beim Hinlaufen zum Elfmeter gilt Sprinttempo (9 m/s).
    - **Nach einem Tor** (Stand 2026-12-30): alle traben zurück, der Ball rollt zum Anstoßpunkt, ✅ eingeschaltet 2026-12-31 (Nutzer-OK „Alle 8“),
      Schalter `LINEUP.goal`. Vorher stand jeder mit einem Schlag an der Mittellinie (Sprung bis 79 m). Dauert je Tor etwa 11 s auf dem Großfeld (Wege bis
      63 m, höchstens 7 m/s) und 6 s im Park; die Spieluhr steht dabei, am Ende steht jeder wie bisher.
75. **Taktik je Platzgröße** (XL, Nutzerwunsch 2026-12-24: „jedes Spielfeld für sich messen … Manche Taktiken fallen auf kleinen Plätzen
    weg, dafür kommen andere Vorgaben hinzu, die es später nicht mehr gibt“). Heute gelten dieselben sieben Spielweisen mit denselben
    Werten vom Hinterhof (4 gegen 4) bis zum Großfeld (11 gegen 11); nur Systeme, Abseits, Banden und die Großfeld-Schichten
    unterscheiden sich. Schritte:
    a. **Messen je Platz:** alle acht Plätze einzeln – Tordifferenz je Spielweise, Gegenmittel-Matrix, Wirkung jedes Trainerbefehls,
       Ergebnisverteilung. Welche Spielweise verändert auf welchem Platz wirklich etwas, welche ist nur ein Name?
       Erste Messung 2026-12-24 (je 400 Spiele, Tordifferenz je Spiel, Standardfehler 0,15–0,22): auffällig sind Ascheplatz
       (Kurzpass −0,58, Konter +0,46), Sportplatz (Konter +0,35), Parkplatz (Pressing +0,34, Konter +0,28), Park (Offensiv +0,28,
       Flügelspiel −0,27); Hinterhof, Halle und Rasenplatz liegen innerhalb ±0,2. Tore je Spiel: Park 2,4, Parkplatz 2,7, Halle 2,8,
       Asche 3,4, Rasenplatz 3,8, Hinterhof und Sportplatz 3,9.
       ✅ **Neu gemessen 2026-12-31** (sieben Plätze, je 1.512 Spiele, Fehler ± 0,1; `docs/TAKTIK-KERN-33-JE-PLATZ.md`): Flügelspiel verliert im
       Hinterhof (−0,35) und in der Halle (−0,22), Kurzpass ist auf dem Rasenplatz zu stark (+0,35), auf dem Sportplatz Mauern +0,31 und
       Offensiv −0,34. Alles andere liegt innerhalb ±0,26.
       **Trainerbefehle je Platz gemessen 2026-12-31** (ebenda, Abschnitt 6): eigene Wirkungstabelle je Platzgröße im Taktik-Blatt (vorher überall die
       Werte vom Großfeld). „Stürmer lässt sich fallen“ kostete überall 0,2–0,7 Tore; neue Fassung eingeschaltet 2027-01-01
       (Nutzer-OK, `FALSE_NINE`): Großfeld −0,30 → −0,01, Sportplatz −0,64 → −0,20, auf kleineren Plätzen gibt es den Befehl nicht mehr.
       „Über außen“ auf dem Sportplatz nachgemessen (760 Spiele): −0,17 ± 0,07, im Ziel; weniger Breite half nicht, bleibt unverändert.
    b. **Recherche** Futsal, Kleinfeld (5er/7er), Bolzplatz: echte Systeme, Rollen und Abläufe je Format mit Quellen.
       ✅ Futsal 2026-12-31 (ebenda, Abschnitt 2); für Bolzplatz und Hinterhof gibt es keine Zahlen.
    c. **Auswahl je Platz:** Spielweisen, die dort nichts bewirken, werden nicht angeboten (Kandidaten: Flügelspiel im Hinterhof, Kette und
       Abseitsfalle ohne Abseits). Dafür kleine Plätze mit eigenen Vorgaben, die es später nicht mehr gibt (Kandidaten: Manndeckung
       über den ganzen Platz, Spiel über die Bande, Viereck 2-2 halten oder rotieren, Torwart als zusätzlicher Feldspieler bei Rückstand,
       Dauerdruck mit kurzen Wechseln, Draufhalten aus der Distanz).
       ✅ **Gebaut, gemessen und eingeschaltet 2026-12-31** (Nutzer-OK, `STYLE_SITES` und `SMALL_ORDERS`): kein Flügelspiel im Hinterhof und in
       der Halle; auf den Plätzen bis 5 gegen 5 „Über die Bande“, „Draufhalten“, „Mann gegen Mann“ und „Torwart spielt mit“, alle vier
       ausgeglichen. Viereck und Dauerdruck mit kurzen Wechseln sind nicht gebaut.
    d. **Werte je Platzgröße** statt überall gleich; Ausgleich je Platz geprüft (Ziel wie Großfeld: keine Spielweise über etwa ±0,2 Toren).
       ✅ Gemessen 2026-12-31: Mit neuen Spielen bleiben Mauern (+0,09) und Offensiv (−0,16) auf dem Sportplatz im Ziel. Kurzpass auf dem
       Rasenplatz liegt etwas darüber (+0,28 ± 0,20); eigene Werte machen es nicht gesichert kleiner, deshalb keine.
    e. **Aufstieg als Lernweg:** Beim Wechsel auf den nächstgrößeren Platz erklärt der Co-Trainer, was wegfällt und was neu dazukommt; alte
       Spielstände und KI-Vereine bekommen die nächstliegende Spielweise.
       ✅ Gebaut und eingeschaltet 2026-12-31 (Nutzer-OK, `PITCH_LESSON`).
    f. ✅ **Platzbonus verkleinert, 2026-12-25** (`fit.js` `PITCH_BONUS`, `docs/TAKTIK-KERN-12-PLATZBONUS.md` Abschnitte 5–6): 0,025 machte
       auf Asche, Rasen-, Sportplatz, Park und im Hinterhof 0,2–0,5 Tore je Spiel aus, mit 0,010 rund 0,15.
    g. ✅ **Flügelspiel auf dem Sportplatz (9 gegen 9), 2026-12-25** (`src/sim/wing.js`, `docs/TAKTIK-KERN-14-FLUEGEL-9ER.md`): Flanken nur mit
       Mitspieler im Strafraum, wie auf dem Großfeld. Tordifferenz −0,52 → −0,17 je Spiel (480 Duelle).
89. **Präsident auf Dauer** (XL, Nutzerfrage 2027-01-01 „Ist es schon ausreichend, um Spielspaß auf Dauer zu haben?“, Nutzer-OK „Ja alles“). Gemessen in 12 Karrieren über je
    drei Saisons (10er-Ligen, gewürfelte Ergebnisse): keine Woche leer, aber in der ersten Saison kommen schon 11 bis 15 verschiedene Anliegen, danach fast nur Bekanntes, jedes etwa
    viermal in drei Saisons; von der 1. bis zur 8. Liga sind es fast dieselben. Jeder Teil mit Schalter, aus bis zum Nutzer-OK:
    - a) ✅ **Geschichten über mehrere Wochen**: Eine Entscheidung kommt Wochen später mit Folgen zurück; dazu eigene Anliegen je Ligastufe.
      Eingeschaltet 2027-01-01 (Nutzer-OK; `DESK.stories`, `DESK.leagues`): 14 Geschichten mit zusammen 49 Abschnitten (`deskstories.js`) und 25 eigene Anliegen, fünf
      je Stufe (`deskleagues.js`). Gemessen mit echten Ligagrößen, je 8 Karrieren über drei Saisons in der 1., 3., 5., 8., 9. und 11. Liga: statt 13 bis 20 kommen 50 bis 69
      verschiedene Anliegen, jedes 4- bis 6-mal statt 7- bis 13-mal. Etwa drei Geschichten beginnen je Saison (Freizeitliga zwei), dazu 0,3 bis 0,5 Anliegen mehr je Woche.
    - b) ✅ **Presse für den Präsidenten**: Pressekonferenzen mit Auswahl der Antworten gab es bisher nur für Trainer.
      Eingeschaltet 2027-01-01 (Nutzer-OK; `DESK.press`, `pressroom.js`, `data/pressquestions.js`): Ein Medium der Liga stellt zwei Fragen aus 24, passend zur Lage; je
      drei Antworten, ein Abend Zeit oder „Kein Kommentar“. Eine der beiden Antworten wird Schlagzeile, freundlich oder bissig je nach Verhältnis zum Medium. Elf Versprechen
      werden später geprüft; wer eines bricht, verliert Rückhalt und wird in der nächsten Runde danach gefragt. Gemessen (je drei Karrieren über zwei Saisons): 3 Runden je
      Saison in der Freizeitliga, 6 bis 7 in Liga 3 und 6, 11 ab Liga 9; rund 60 % freundliche Schlagzeilen; etwa zwei von drei Versprechen gehalten. Rückhalt, Stimmung und
      Kasse ändern sich dabei nicht erkennbar (kleine Stichprobe).
    - c) **Gegenspieler**: ein Rivale im eigenen Verein, der das Amt will, und Präsidenten anderer Vereine bei Transfers.
      Der Rivale ist gebaut 2027-01-02 als PM-06 (Punkt 90 b, `DESK.election`, an). Präsidenten anderer Vereine folgen mit PM-14.
90. **Präsidentenmodus: Gesamtprüfung und Plan für Jahrzehnte** (XL, Nutzerauftrag 2027-01-01, voller Text in `docs/audits/AUFTRAG-PRAESIDENT.md`): erst den Bestand am
    Code aufnehmen, dann zwölf Gruppen von Ideen bewerten (Vorstand, Gelände, Geld, Transfers, Jugend, Tradition, Vereinsleben, Fans und Medien, Wettbewerbe, Krisen, Vermächtnis
    und Generationen, lebendige Fußballwelt), daraus ein Bauplan mit Reihenfolge und Testfällen. Leitgedanke: nicht einen Verein verwalten, sondern seine Geschichte schreiben;
    eine Entscheidung aus Saison 1 soll in Saison 10 noch zählen.
    a. **Nur prüfen und aufschreiben, nichts ändern.** Ergebnis: zwölf Dokumente unter `docs/PRESIDENT_MODE/` samt Punktetabelle, Empfehlung je Idee (übernehmen, erweitern,
       zusammenlegen, später, streichen …) und klarem Urteil.
       ✅ Fertig 2027-01-01, Einstieg: [Zusammenfassung](docs/PRESIDENT_MODE/00_EXECUTIVE_SUMMARY.md). Kern: in den ersten fünf Saisons stark, ab etwa Saison 10
       Wiederholung, und mit dem ersten Präsidenten endet der Modus (der Nachfolger wird Trainer). 480 gerechnete Saisons ohne Fehler, sieben kleine Funde (F-01 bis F-07),
       155 bewertete Ideen, daraus 20 Pakete (PM-01 bis PM-20).
    b. **Gebaut wird erst nach Freigabe** durch den Nutzer, Teil für Teil, jeder mit Schalter. Vorschlag für den Anfang: PM-04 (die sieben Funde) und PM-01 (Präsident
       folgt auf Präsident), danach PM-05 und PM-10. 89 c steckt in PM-06 und PM-14.
       ✅ Gebaut 2027-01-02 (Nutzer-OK „Ja“): vier Funde behoben (Wimpel nur einmal in der Chronik, Chronik früherer Vereine bleibt, die Gemeinde meldet sich drei Jahre
       vor Pachtende, alte Auszeichnungen und Rückblicke werden gekürzt). Dazu Trainerlohn nach Liga auch ab der Regionalliga, dort auch eine Grenze für den
       Zuschuss des Vorstands, Prämien nach Ligastufe und die Nachfolge im Präsidium: am selben Tag eingeschaltet (Nutzer-OK „Ja einschalten“). Werte und Messung:
       [09](docs/PRESIDENT_MODE/09_IMPLEMENTATION_ROADMAP.md).
       ✅ Gebaut und eingeschaltet 2027-01-02 (Nutzer-OK „Schalte es an, wenn du mit dem Du fertig bist“): PM-05 Lage (`DESK.situation`: höchstens fünf Zeilen oben im Büro,
       zwei auf der Startseite, jede führt zur passenden Stelle), die Seite „Du“ in drei Unterseiten (`DESK.pages`: Diese Woche, Langfristig, Ich; 1,5 bis 2,9 statt 9 Bildschirme)
       und PM-10 frischer Schreibtisch (`DESK.fresh`: ein Anliegen ruht eine ganze Saison, zwanzig neue Anliegen, Erinnerung an das letzte Mal).
       Gebaut und **eingeschaltet** 2027-01-02 (Nutzer-OK „Ja einschalten“): PM-03 schlanke Spielstände (`SLIM.on` in `src/career/slim.js`: 347 bis 557 KB werden 287 bis 486 KB, gleiche
       Karrieren nach 30 Saisons) und PM-02 Vereinsgedächtnis (`ANNALS.on` in `src/career/annals.js`: jede Chronikzeile hat Art, Gewicht und Personen, die Chronik zeigt
       „Wichtig“ oder „Alles“, ein Tipp auf einen Namen zeigt alles zu diesem Menschen). Einschalten wartet auf den Nutzer.
       Dazu auf Nutzerwunsch, sofort wirksam: Die Chronik fasst Wiederholungen eines Jahres in einer Zeile zusammen („… wurde dreimal Trainer des Monats“).
       **Reihenfolge (Nutzerauftrag 2027-01-02, „4 bis 6, dann neue Version, dann weiter mit 7 und 8“):** Schritt 4 PM-07 + PM-08, Schritt 5 PM-06, Schritt 6 PM-09 mit
       zehn Ketten, dann Version 176, dann Schritt 7 PM-12 + PM-11 und Schritt 8 PM-15 + PM-16. Jeder Teil kommt zuerst ausgeschaltet; vor Version 176 entscheidet der Nutzer.
       Gebaut und **eingeschaltet** 2027-01-02 (Nutzer-OK „Ja einschalten“): PM-07 Präsidium mit Gesichtern (`DESK.cabinet`: Kasse als drittes Amt, jeder sagt vorher seine Meinung, Treue, Rücktritt, Hilfe)
       und PM-08 Ruf des Präsidenten (`DESK.standing`: geht beim Vereinswechsel mit, fünf Beinamen, bestimmt die Angebote nach einer Abwahl).
       Gebaut und **eingeschaltet** 2027-01-02 (Nutzer-OK „Ja einschalten“): PM-06 echte Wahlen (`DESK.election`: alle drei Saisons, Gegner nur mit Anlass, zwei Abende Wahlkampf, fünf Lager, Versprechen
       werden nachgeprüft).
       Gebaut und **eingeschaltet** 2027-01-02 (Nutzer-OK „Ja einschalten“): PM-09 Folgen über Jahre (`DESK.chains`, braucht `ANNALS.on`: zehn Ketten mit 59 Stationen, jede sagt, welche Entscheidung sie
       ausgelöst hat; der entlassene Trainer steht später beim Rivalen an der Linie, das Versprechen an die Eltern misst sich am gebauten Platz). Damit sind die Schritte 4 bis 6
       gebaut; mit Version 176 eingeschaltet (Nutzer-OK 2027-01-02).
       Gebaut und eingeschaltet 2027-01-02 (Nutzer-OK „Alles einschalten“; Schritt 7 und 8): PM-12 Jahresrechnung (`BOOKS`) und schwankende Mitglieder (`SWING`), PM-11 Erhalt und Sanierung (`WEAR`), PM-15 Vom Kind
       ins Amt (`KNOWN`) und PM-16 Vermächtnis (`BALANCE`). Messwerte in `docs/PRESIDENT_MODE/09_IMPLEMENTATION_ROADMAP.md`. Der Überschuss in Liga 8 bleibt mit 38 % über dem Ziel von 15 bis 30 %.
    c. **Anders zu lesen als im Auftrag:** JavaScript statt TypeScript. Keine Spielersteuerung. Nur erfundene Vereine, Orte, Medien und Personen. Für private Probleme, Krankheit
       und Tod gelten die Grenzen aus Punkt 79. Langzeitläufe über 5, 10, 20 und 30 Saisons lassen sich hier wirklich rechnen und müssen nicht nur gedacht werden.
    d. **Verhältnis zu 89:** Die Gruppen A, K und L überschneiden sich mit 89 c (Gegenspieler). Vorschlag: 89 a und b fertig machen, dann diese Prüfung, und 89 c aus ihrem
       Ergebnis bauen, damit nichts doppelt entsteht.
91. **Trainer und Spielertrainer: Gesamtprüfung und Plan für Jahrzehnte** (XL, Nutzerauftrag 2027-01-01, voller Text in `docs/audits/AUFTRAG-TRAINER.md`): erst den Bestand
    beider Modi am Code aufnehmen, dann bewerten: Trainerpersönlichkeit und -entwicklung, Stab, Taktik und Spielvorbereitung, Training, Kabine, die Doppelrolle des
    Spielertrainers bis zum Karriereende, Wirkung auf das Spiel, gegnerische Trainer, Vermächtnis. Daraus ein Bauplan mit Reihenfolge und Testfällen. Leitgedanke: die Geschichte
    einer Trainerkarriere erzählen, die aus den Spielsystemen entsteht und nicht vorgegeben ist.
    a. **Nur prüfen und aufschreiben, nichts ändern.** Ergebnis: fünfzehn Dokumente unter `docs/TRAINER_MODES/` samt Punktetabelle, Empfehlung je Idee und klarem Urteil, getrennt
       nach Trainer und Spielertrainer. Noch nicht begonnen.
    b. **Gebaut wird erst nach Freigabe** durch den Nutzer, Teil für Teil, jeder mit Schalter.
    c. **Anders zu lesen als im Auftrag:** JavaScript statt TypeScript. Auch der Spielertrainer wird auf dem Platz vom Spiel gesteuert, nicht vom Nutzer (reine 3D-Simulation).
       Nur erfundene Vereine, Orte und Personen, für private Probleme und Krankheit gelten die Grenzen aus Punkt 79. Die Verteilung der Ergebnisse bleibt, wie sie ist.
       Ob Taktik, Anweisungen und Vorbereitung wirken, lässt sich hier wirklich messen; vieles davon steht schon in `docs/TAKTIK-KERN-*.md` und `docs/FIS-2.0-*.md`.
    d. **Verhältnis zu 90:** gemeinsame Grundlage sind Personen, Vereine, Verlauf und Ereignisse. Vorschlag: 90 zuerst, den gemeinsamen Teil (Vermächtnis, lebendige Fußballwelt,
       Ereignisketten, Spielstände) dort einmal prüfen und hier nur darauf verweisen.
92. **Abschlussfahrten nur noch unten, Trainingslager und Werbereisen oben** (M, Nutzerwunsch 2027-01-02). Heute fährt jede Mannschaft bis zur 1. Liga auf Kegeltour,
    in den Harz oder nach Mallorca (`trip.js`), das Trainingslager ist eine einzige Frage vor dem ersten Spieltag (`clublife.js`), und im Winter gibt es keines.
    a. **Abschlussfahrt:** ab höheren Ligen nicht mehr. Ab welcher Liga, klärt die Recherche.
    b. **Trainingslager:** im Sommer ausbauen (Ort, Dauer, Schwerpunkt, Testspiele; Anschluss an die Testspiele aus Punkt 67), eventuell ein zweites im Winter.
    c. **Werbereisen in der 1. Liga:** im Sommer eine Reise etwa nach Asien, in die USA oder nach Afrika mit Testspielen und Terminen für Sponsoren. Sie bringt Antrittsgeld,
       Bekanntheit, Fanartikel und Partner und kostet Kraft und Vorbereitungszeit. Entscheidung für den Präsidenten, der Trainer hat dazu eine Meinung.
    d. **Zuerst recherchieren:** wer wohin fährt, wie lange, was es einbringt und kostet, was Trainer und Spieler davon halten, wie es Vereine der 2. bis 4. Liga machen. Erst danach
       Zahlen, mit Quelle oder als Spielwert gekennzeichnet. Nur erfundene Vereine und Gegner. Mit Schalter, zunächst aus. Die Verteilung der Ergebnisse bleibt, wie sie ist.
    e. **Gebaut 2027-01-02, ausgeschaltet** (`CAMPS` in `src/career/camps.js`), Recherche, Plan und Messung in `docs/RECHERCHE-LAGER-UND-REISEN.md`:
       Abschlussfahrt ab der 3. Liga nur nach einem Aufstieg. Trainingslager im Sommer (Baggersee, Sportschule, Berge) und ab der Kreisliga A in der Winterpause (Belek, statt des
       Hallenturniers) mit Schwerpunkt Kondition, Spielidee oder Zusammenhalt; als Präsident wählt ihn der Trainer. Jedes sportliche Lager bringt
       Ausdauer (lässt von Spieltag zu Spieltag nach), Eingespieltheit und Freundschaften. Werbereise der 1. Liga nach Asien, in die USA oder nach Südafrika,
       sieben oder zwölf Tage, zwei oder vier Spiele in 3D oder im Ticker. Sie steigert die Bekanntheit dort und bringt
       danach an jedem Spieltag Geld aus Fanartikeln nach Übersee. Offen: Nutzerentscheid zum Einschalten.
71. **Master-Test am Ende des Audits** (L, Nutzerwunsch 2026-12-23): Betatest aller Funktionen, alles kreuz und quer, so genau und
    differenziert wie möglich; Umfang in `docs/AUDIT-REALISM-2.0.md` Punkt 15. Vor Punkt 69.
    **Erledigt 2026-12-28** (Version 174): Ergebnis und Mängelliste in `docs/MASTERTEST-02-ERGEBNIS.md`. Behoben: Spielerwelt erneuert sich,
    Gerüchteküche, Abbruch beim Saisonwechsel. Die übrigen Mängel nach Nutzerentscheid.
88. **Technische Prüfung des ganzen Codes** (XL, Nutzerauftrag 2027-01-01, voller Text in `docs/audits/AUFTRAG-CODE-AUDIT.md`): Aufbau, Code,
    Spielablauf, Spieler- und Team-KI, Physik, 3D und Leistung, Daten, Fehlerbehandlung, Tests, Sicherheit und Abhängigkeiten, Build. Die Leitfrage:
    Was würde ein erfahrenes Team kritisieren, was zuerst beheben, worauf würde es nicht aufbauen? Vor Punkt 69, damit das Ergebnis dort einfließt.
    a. ✅ **Nur prüfen, nichts ändern** (2027-01-01). Ergebnis ist ein Bericht, `docs/audits/SUNDAY_LEAGUE_TECHNICAL_AUDIT.md`: Überblick, Befunde mit Nummer, Schwere,
       Fundstelle und Beleg, gute Stellen, Listen für Altlasten, Leistung und fehlende Tests, dazu ein Plan in sechs Phasen.
    b. **Jede Änderung danach erst nach Freigabe** durch den Nutzer, Phase für Phase (Abschnitt 9 des Berichts, 35 Befunde).
       ✅ Phase 1 (2027-01-01) mit allen 5 schweren Befunden: Das Spiel läuft nach einem Fehler weiter und meldet ihn, der Spieltag hängt nicht mehr,
       beschädigte Spielstände bleiben erhalten, gescheitertes Speichern fällt auf, Namen werden nie zu HTML, App und Webseite entstehen erst nach
       grünen Tests samt kurzer Browserprüfung (`npm run e2e -- kurz`). Offen: Phasen 2 bis 6.
    c. **Anders zu lesen als im Auftrag:** Das Spiel ist in JavaScript geschrieben, nicht in TypeScript; das Modul H prüft deshalb Datenaufbau und Gültigkeit der
       Werte. Eine Spielersteuerung gibt es nicht (reine 3D-Simulation). Leistung auf echten Handys kann hier nur geschätzt werden (Punkt 15).
    d. **Vorarbeiten nutzen, aber am Code nachprüfen:** `docs/AUDIT-REALISM-2.0.md`, `docs/BALANCING-QA-01-AUDIT.md`, `docs/FIS-2.0-21-ABSCHLUSSAUDIT.md`,
       `docs/MASTERTEST-02-ERGEBNIS.md`, `docs/audit/`.
69. **Fertigstellung festlegen** (S, Nutzerentscheid 2026-12-22: ganz am Ende, wenn alles andere durch ist): eine Seite mit drei
    Listen – muss noch rein, wird poliert, fällt weg –, der Nutzer entscheidet Punkt für Punkt. Bis dahin wächst die Roadmap nur,
    nirgends steht, wann das Spiel fertig ist. Dazu gehören auch die ausgeschalteten Schalter ohne Wirkung (Audit Realism 2.0).
    Idee aus dem Skill „cut“ von [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios).

## 2. Kleinere Vorhaben aus der Durchsicht vom 2026-11-11
- ~~Wechsel auf dem Platz statt in Listen~~ ✅ 2026-12-28 (`SubPanel.js`: Spieler als Marken auf dem Feld, tippen, ziehen oder Tastatur).
- ~~Stadionsprecher ausbauen~~ ✅ 2026-12-28 (Aufstellungen vor dem Anpfiff, Karten, Nachspielzeit; `announcer.js`).
- ~~Preisprotest sichtbar~~ ✅ 2026-12-28 (Spruchband in 3D, nach der Pause bleibt ein Teil der Plätze leer; `protestDue`).
- ~~Ladezeit~~ gemessen 2026-12-28, kein Umbau: Hauptdatei 3,6 MB, übertragen 1,2 MB. Bis zum Menü 1,5 s, auf einem viermal langsameren Gerät 2,4 s,
  dort mit 4G 3,8 s. Vereinsheim und Changelog später zu laden brächte mit 4G rund 0,1 s und in der App nichts (alles liegt auf dem Gerät).
- **career.js teilen** (1830 Zeilen): nur schrittweise, wenn dort ohnehin gearbeitet wird.
- ~~Supercup als fester Browser-Test~~ gibt es schon (`superCup` in `scripts/e2e/modes.mjs`).
- **Barrierefreiheit:** teilweise da (reduzierte Bewegung, Beschriftungen, Farben auch ohne Rot-Grün-Unterschied lesbar).

## 3. Reste bereits gebauter Punkte
Aus den „Offen“-Vermerken des Archivs übernommen. Was durch spätere Arbeit sicher erledigt ist, wurde weggelassen
(Regionalliga, Vertragsspieler, Stadionausbau in 3D, Gegnerberichte, Wetter, Großfeld, Abstimmungen zu Punkt 17).
Einträge mit „(prüfen)“ könnten ebenfalls schon überholt sein.

**Trainer und Verein**
- Privatleben (11.17 Punkt 17): ~~eigenes Kind im Nachwuchs als Ereignis, Presse-Meldungen zu Käufen~~ ✅ 2026-12-28 (Bank, Endspiel, Aufhören; `privat.js`),
  ~~Patchwork-Familie~~ ✅ 2026-12-28 (Kind des neuen Partners, Wochenende mit den eigenen Kindern nach einer Trennung). Offen: Besitz in 3D
  (Auto auf dem Parkplatz), bessere Quellen für Gehälter unterhalb der 1. Liga.
- ~~Vereinswechsel (11.17 Punkt 2): Anfragen von unten nach einer Entlassung mitten in der Saison~~ ✅ 2026-12-28 (die neue Liga ist genauso weit,
  ihre bisherigen Spieltage kommen aus dem Schnellmodell; `clubchange.js` `catchUp`).
- Trainerteam (11.17 Punkt 5): auch für CPU-Vereine; Co-Trainer als bezahlte Stelle in den Profiligen.
- Nationaltrainer (11.17 Punkt 15): ~~Entlassung bei Misserfolg~~ ✅ 2026-12-28 (zwei schwache Saisons nacheinander, Schwelle je Länderstärke aus
  421 gerechneten Saisons); Gehalt (keine belegten Zahlen); Hauptamt bewusst nicht.
- Vereinsgelände (11.17 Punkt 16): Stadion-Erweiterung in mehr Stufen, Mehrzweckhalle, Fan-Treff, Wohnheim; Ausbau auch auf
  kleineren Plätzen als dem Rasenplatz; Wirkungen nach Rückmeldung nachjustieren.
- ~~Scouting (11.10): Scout als Ehrenamt~~ ✅ 2026-12-28 („Spielerbeobachter“, eine Beobachtung je Woche von selbst).
- Training (11.10): **Trainingsbeteiligung** ✅ eingeschaltet (Nutzer-OK 2026-12-31) (`src/career/turnout.js` `TURNOUT`, `tests/beteiligung.test.js`): Wer kommt unter der Woche?
  Im Mittel 70 % (hergeleitet aus den Absagen fürs Spiel mal zwei, keine Quelle gefunden), Schichtarbeiter seltener. Wer öfter da ist, entwickelt sich 10 bis 15 % schneller,
  wer fehlt, langsamer; für die Mannschaft bleibt es gleich (Mittel 1,00, je 8 Karrieren auf Stufe 1, 4 und 7). Einmal je Woche mit einem reden, einer von vieren ist
  beleidigt. Bis zur Regionalliga, Profis sind immer da. Einzelne Einheiten im Wochenverlauf: nicht gebaut, der Trainingsplan deckt es ab.
- ~~Rivalitäten (11.10): Retortenclub mit reichem Sponsor, Rivalitäten der Fans, Relegationsgegner~~ ✅ 2026-12-28 (`investor.js`: jeder achte Sommer,
  Kreisklasse bis Verbandsliga; 5 bis 10 Punkte stärker, nach zwei bis vier Jahren ist das Geld weg; Fans klauen das Vereinsschild).
- ~~Schiedsrichter (11.10)~~ ✅ 2026-12-28: Er merkt sich, wie mit seiner Beschwerde umgegangen wurde; der feste Stamm pfeift auch Kreis- und
  Bezirkspokal und die Relegation; Assistenten als Figuren gibt es seit Audit P2-12.

**Wettbewerbe und Regeln**
- Europapokal (11.17 Punkt 13): ~~Startplatz für den Pokalsieger~~ ✅ 2026-12-28 (dazu Titelverteidiger; `europadata.js` `CUP_QUAL`, `TITLE_QUAL`).
  ~~Qualifikationsrunden~~ ✅ 2026-12-28 (echte Ligagröße: Platz 6 spielt im August Hin- und Rückspiel um die Ligaphase des dritten Wettbewerbs;
  `europa.js` `startQuali`). 
  **Lostöpfe wie in echt (Nutzerwunsch 2027-01-01), eingeschaltet (Nutzer-OK 2027-01-01)** (`src/career/eurocoef.js` `COEF`, Regeln und Quellen dort, `tests/eurocoef.test.js`): Töpfe nach dem
  Klubkoeffizienten (Ergebnisse der letzten fünf Jahre, mindestens 18,58 wie ein deutscher Neuling) statt nach der Stärke, der Titelverteidiger des obersten Wettbewerbs in Topf 1, höchstens zwei Gegner
  aus einem Land. Dritter Wettbewerb: sechs Töpfe zu sechst, sechs Spieltage bis Mitte Dezember. Töpfe und Koeffizienten stehen unter Saison → Pokal. Gemessen in 432 Auslosungen: kein Regelverstoß,
  im Mittel 17 ms, höchstens 72 ms. Ein Neuling beginnt in Topf 4; gewinnt er jedes Jahr, steht er nach zwei Jahren in Topf 1. Offen: Stadien und Atmosphäre der Gegner in 3D, Fernsehgeld-Effekt auf Sponsoren,
  Feinheiten der Prämienverteilung.
- Nationalteams (11.17 Punkt 14): ~~Stimmung, ausländische Schiedsrichter~~ ✅ 2026-12-31 (Nominierung und Titel heben die Stimmung, `PRIDE`; `neutralReferee`); Qualifikation anderer Verbände über zwei Saisons;
  Reform der Nations League ab 2028/29 (Einzelheiten fehlen noch).
- Regelwerke (11.17): höchstens neun Ersatzspieler ab der 3. Liga (✅ eingeschaltet (Nutzer-OK 2026-12-31): `src/career/benchsize.js` `BENCH_LIMIT`, `tests/ersatzbank.test.js`; Quellen dort: DFL-Spielordnung, DFB-Durchführungsbestimmungen § 30); ~~Gelb-Rot sperrt auch für die Zweite~~ (ist schon so, `unavailable` in `career.js`);
  ~~Zeitstrafen unterhalb der Oberliga~~ (geprüft 2026-12-28, wird nicht gebaut: 2025/26 duldet der DFB sie nur noch bei Unsportlichkeiten, nicht
  mehr bei Fouls; Hessen hat sie deshalb abgeschafft, [hessenschau](https://www.hessenschau.de/sport/fussball/zeitstrafen-im-hessischen-fussball-wieder-abgeschafft-v1,amateurfussball-zeitstrafen-100.html)); Gruppenregeln der übrigen Kontinentalturniere.
- ~~Sommerturnier in einer eigenen Vorbereitungswoche (11.10)~~ (geprüft 2026-12-28: läuft schon vor dem ersten Spieltag, `tournament.js` `summerCupRunning`).

**Geld (nur mit Quelle)**
- Logen und Business-Plätze, Aufpreis für Sitzplätze unterhalb der Regionalliga (bisher keine belastbaren Zahlen).
- Ticketschnitt der 3. Liga, Lizenzgebühren (11.14); echte Ligaschnitte für die 6. und 7. Liga (11.10; geprüft 2026-12-28: weiter keine Quelle, Wert hergeleitet in `finances.js`).
- Fahrtkosten der Schiedsrichter; Ausrüster-Logo auf dem Trikot (Grafik).

**3D-Spiel und Darstellung**
- Eckentore noch über dem echten Wert (2,6–4,6 %), vor allem Abpraller und Nachschüsse; Kopfballtore auf 7er-Feld und Großfeld
  selten (11.6, 11.9). → gehört zu 11.18 Punkt 6.
- Vorfälle (11.1): beim Gewitter rutscht einer aus, der Schiri ist zuerst unterm Vordach; die Polizei redet mit dem Trainer.
- Kleinigkeiten: Glatze/Bauch mit dem Alter (keine Quelle).
- Frauenteam (11.9): 3D-Spiele mit eigenen Spielerinnen-Modellen.
- Vereinsheim („Heute“) als 3D-Raum, Prosten als gemeinsame Geste, Wimpel nach Pokalerfolgen (11.12).
- Retro-Trikots (11.16): Vorlagen aus Frankreich und Spanien (Quellen ohne Musterbeschreibung).

**Texte und Regionales**
- Chat (11.5, 11.13): Chat-Zusagen wiederholen sich am meisten; Banter-Lob, Wechselmeldungen, mehr Vorlagen für höhere Ligen.
  → gehört zu 11.18 Punkt 9.
- Dialektfärbung bei Spitznamen und Ereignistexten; mehr Vereinsnamen je Region; Herkunftsmischung und Sponsoren-Namen je
  Bundesland; Vereinsspieler ohne Länderspiel bei den Nationalteams (11.10).
