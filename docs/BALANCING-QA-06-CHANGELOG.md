# Balancing & Simulation QA – 6. BALANCING CHANGELOG

Alle freigegebenen und durchgeführten Änderungen am Spiel aus diesem Auftrag. Je Eintrag: Problem, Beleg, Parameter, Änderung,
Nebenwirkungen, Prüfung (Auftrag Abschnitt 10).

## 2026-11-28 – B1: Boni kappen Werte über 1 nicht mehr

- **Freigabe:** Nutzer, 2026-11-28 („Jetzt beheben“, vor Abschnitt B, weil Fehler statt Balancing).
- **Problem:** Ab Liga 5 spielte der eigene Verein deutlich schwächer als seine Stärke (Liga 9 rund 2 Tore je Spiel);
  Kaderstärke entschied auf dem Großfeld kaum (r 0,13).
- **Beleg:** `docs/BALANCING-QA-04-ATTRIBUTES.md` Abschnitt 2 (6 975 Ligaspiele, 640 Diagnosespiele).
- **Parameter:** kein Spielwert – Deckel 0,98 an sechs Stellen (Form, Berufsboni, Chemie, Kneipe, Halbzeit, Spieltagsereignis).
- **Änderung:** `sim/skill.js` bonusAttr: Deckel nur, wenn der Wert vorher höchstens 0,98 war. Schalter `BONUS_CAP.keepLift`.
- **Nebenwirkungen:** Werte unter 1 unverändert (Kleinfeld bitgleich). Höhere Ligen: eigener Verein spielt so stark, wie seine
  Werte sind – Aufstiege werden leichter als bisher. Berufsboni wirken jetzt auch bei Spielern über 1 (+0,01 bis +0,02).
- **Prüfung:** an/aus, 2 × 1 440 Spiele (Bericht 04 Abschnitt 5): r 0,13 → 0,39, Favorit ≥ 10 Punkte S 40 → 55 %.
  Tests 1 666 + 4 neue grün, Golden unverändert.

## 2026-11-29 – Freigabe Abschnitt B

- **Freigabe:** Nutzer, 2026-11-29: „Freigeben, Reihenfolge wie vorgeschlagen“ (`docs/BALANCING-QA-05-PROPOSAL.md`); Heimvorteil (V3):
  „Ja, etwa +0,3 Tore wie Poisson“.
- **Vorarbeit (kein Spielwert):** Regressionsprüfung `scripts/qa-regress.mjs` mit Basis `tests/fixtures/qa-baseline.json` (Stand vor
  V1), `docs/BALANCING-QA-10-REGRESSION.md`. `scripts/qa-extreme.mjs` nimmt eine Fall-Auswahl als 6. Argument.

## 2026-11-29 – V4: Längere Halbzeiten auf Großfeld und 9er

- **Freigabe:** Nutzer 2026-11-29 „Großfeld/9er länger (Empfohlen)“, nach Abschnitt-B-Freigabe.
- **Problem:** Torarmut auf dem Großfeld (I2): 1,6 Tore, 21 % 0:0, halb so viele Schüsse wie echt.
- **Beleg:** `docs/BALANCING-QA-12-V4-ATTACK.md` (Angriffsweg, Schussreichweite, Passweg, Flügel verworfen; Tore wachsen linear mit der
  Spieldauer bei gleicher Torquote je Schuss).
- **Parameter:** `sim/match.js` HALF_BY_PITCH grossfeld 180 s, sportplatz 165 s (Einstellung „kurz“).
- **Änderung:** Schalter `PITCH_HALVES` (an): Großfeld 300 s, 9er-Sportplatz 240 s je Halbzeit; Stadion und Tribünenplatz über base.
- **Nebenwirkungen:** Live-Spiele dort länger (10 bzw. 8 Minuten bei „kurz“); Saisonsimulation ab Liga 4 rund 40 % mehr Rechenzeit;
  mehr Pässe, Fouls und Karten je Spiel (mehr Spielzeit). Ermüdung bis 600 s unverändert geeicht.
- **Prüfung:** Ligasaisons Großfeld 1,63 → 2,52 Tore, 0:0 20,8 → 10,2 %, Remis 33 → 23 %, r unverändert 0,32; Regressionsprüfung
  meldet die gewollten Änderungen; alle Tests grün; E2E siehe Commit.
- **Verworfen (nicht im Spiel):** V1 Zonendeckung (pull 0,45 halbiert die Tore), Schussreichweite 22 m (kostet Ecken und Kopfbälle),
  Passweg relativ zur Platzlänge und stärkerer Bonus für Flügelspiel (kaum Wirkung).


## 2026-11-29 – V3: Heimvorteil durch Platzgewöhnung

- **Freigabe:** Nutzer 2026-11-29 „Ja, etwa +0,3 Tore wie Poisson“, Wirkweg „Platzgewöhnung“, nach erstem Versuch „Bonus auf alle Werte“.
- **Problem:** Kein Heimvorteil in der Engine (I3): Heim − Gast +0,04 ± 0,05 Tore, H / U / A 40 / 24 / 36 (echt 43,5 / 25,7 / 30,8).
- **Beleg:** `docs/BALANCING-QA-13-V3-HOME.md` (Ligaläufe 5er bis Großfeld, Einstellung 0 / 0,03 / 0,06, verworfener Versuch nur
  Technik und Passen).
- **Parameter:** neu `sim/skill.js` `HOME_EDGE.bonus` = 0,035 (Spielwert, aus der Einstellmessung hergeleitet).
- **Änderung:** Schalter `HOME_EDGE` (an): Gastgeber spielt mit allen Werten außer Spielintelligenz +0,035 (Startelf und Bank),
  gesetzt über `sim/match.js` `setVenueHome` in Liga, Relegation, Pokalen und Europapokal; neutral im Endspiel am festen Ort, im
  Turnier, bei Länderspielturnieren und Testspielen. Nebenbei behoben: `m.homeTeam` in Relegation und Pokalen (außer Bundespokal)
  fehlte bei Auswärtsspielen des eigenen Vereins (Sprecher und Kurve hielten ihn für den Gastgeber).
- **Nebenwirkungen:** Heimspiele zählen mehr; r Stärke–Tordifferenz unverändert 0,446, Tore 2,57 → 2,59, Remis 23,8 → 23,4 %.
- **Prüfung:** Heim − Gast +0,33 ± 0,05 Tore, H / U / A 44 / 23 / 33; vitest 1 675 grün, Golden unverändert; Regressionsprüfung ohne
  Warnung (Laufzeit-Rauschen im ersten Lauf), E2E 87 / 87.

## 2026-11-30 – V2: Langer Ball nur zum freien Stürmer

- **Freigabe:** Nutzer 2026-11-30 „Nur zum freien Stürmer“; Testanpassungen „Ja, so anpassen“, Combos-Schwelle „auf 1,1 senken“;
  Regressionsbasis neu „Ja“.
- **Problem:** 5er Mauern und 7er Konter schlugen jede andere Spielweise (I16).
- **Beleg:** `docs/BALANCING-QA-14-V2-STYLES.md` (Diagnose je Stilwert: Treiber langer Ball, tiefe Linie schadet sogar;
  Einstellung des Radius 2 / 3 / 4 / 5 m).
- **Parameter:** neu `sim/ai.js` `LONG_FREE.radius` = 5 m (Spielwert, per Messung eingestellt; hergeleitet aus Flugzeit des hohen
  Balls gut 1,5 s und Laufweg eines Verteidigers 6–9 m).
- **Änderung:** Schalter `LONG_FREE` (an): Der lange Ball aus der eigenen Hälfte geht nur zu einem Stürmer, bei dem kein Gegner
  näher als 5 m steht.
- **Nebenwirkungen:** 7er Schüsse 23,4 → 21,9 je Spiel (Warnung), Pässe −1,6 %; auf dem Großfeld weniger Ecken (6 Testspiele
  26 → 17).
- **Prüfung:** Regressionsprüfung voll: taktik.5er tief +0,48 ± 0,17, 7er Konter +0,36 ± 0,15, Großfeld Konter +0,10 ± 0,14 –
  keine schlägt mehr alle (vorher alle drei). vitest 1 679 grün (neu `tests/longFree.test.js`, 4 Tests), Golden neu (gewollt).
- **Teständerungen:** `habits.test.js` 20 statt 6 Seeds (in den 6 kein passendes Dribbling mehr; 60 Seeds: 0,85);
  `switches.test.js` Seed 10 statt 9 (KI-Trainer ergänzte im geänderten Verlauf eine Anweisung); `corner_runin.test.js` Zeitbudget
  300 statt 120 s (weniger Ecken, mehr Spiele bis 6 Prüfungen); `combos.test.js` Ablage-Pass-Schwelle 1,2 → 1,1 (gemessen 1,14–1,29,
  vorher 1,31; das freie Spiel legt öfter ab). Alle anderen Schwellen unverändert.

## 2026-11-30 – V5 Teil 1: Unterzahl kostet Kraft

- **Freigabe:** Nutzer 2026-11-30 „1 und 3“ (mehr Laufarbeit und freier Mann, nacheinander); Testanpassungen „Schwellen leicht
  senken“.
- **Problem:** 10 gegen 11 auf dem Großfeld ohne messbare Wirkung (I17).
- **Beleg:** `docs/BALANCING-QA-15-V5-SHORT.md` (neue Fälle nach Rolle und Anzahl, Einstellung Faktor 0,5 / 1 / 2).
- **Parameter:** neu `sim/actions.js` `SHORT_HANDED.drain` = 1 (Spielwert, per Messung eingestellt: je Spieler weniger +100 %
  Kraftverbrauch beim Laufen).
- **Änderung:** Schalter `SHORT_HANDED` (an). Rot ab Anpfiff: Großfeld +0,06 → −0,80, Sportplatz −0,26 → −0,81, Rasenplatz
  −0,24 → −0,68, Ascheplatz −1,15 → −1,36 Tore je Spiel (echt etwa −0,87).
- **Prüfung:** Regressionsprüfung schnell 0 Warnungen; vitest 1 682 grün (neu `tests/shortHanded.test.js`, 3 Tests); Golden
  unverändert.
- **Teständerungen:** `corners.test.js` 7er > 2,8 statt > 3 Ecken; `headers.test.js` Großfeld > 2,5 % statt > 3 %;
  `corner_runin.test.js` 450 statt 300 s. Gegenprobe mit neuen Seeds ohne echten Unterschied (Bericht 15, Abschnitt 5).

## 2026-11-30 – V5 Teil 2: Freier Mann in Überzahl (gemessen, aus)

- **Freigabe:** Nutzer 2026-11-30 „1 und 3“.
- **Änderung:** Schalter `FREE_MAN` in `sim/actions.js` (Passbonus für ungedeckte Mitspieler der Mannschaft in Überzahl),
  **aus**. Gemessen mit Bonus 0,3 / 0,6 / 1,2 auf allen Plätzen: kein messbarer Unterschied (Bericht 15, Abschnitt 6).
- **Prüfung:** Golden unverändert; neuer Test in `tests/shortHanded.test.js` (Schalter aus).

## 2026-12-01 – V6a Teil 1: Technik gegen die Grätsche

- **Freigabe:** Nutzer 2026-11-30 „Erst a, danach b“, dann „Technik im Spiel stärker machen“.
- **Problem:** Technik +0,3 wirkt kaum (I18), auf Niveau 5 gar nicht; Dämpfung über 1 ist nicht die Ursache (Bericht 16, Abschnitt 1).
- **Beleg:** `docs/BALANCING-QA-16-V6-TECHNIK.md` (Einzelwerte im Vergleich, Ballverluste nach Ursache, Einstellung k 0,5 / 1).
- **Parameter:** neu `sim/tackles.js` `SLIDE_DODGE.k` = 1, `max` = 0,5 (Spielwerte, per Messung eingestellt).
- **Änderung:** Schalter `SLIDE_DODGE` (an): Der technisch bessere Dribbler weicht einer Grätsche, die den Ball trifft, mit
  k × Vorsprung aus. Technik +0,3 Großfeld: Niveau 1 +0,17 → +0,34, Niveau 5 +0,08 → +0,21 Tore je Spiel; Tore und Fouls gleich.
- **Werkzeug:** `scripts/qa-extreme.mjs` Fälle `alle_technikwerte`, `plus_<Wert>`, Schalter `--soft=`, `--dodge=`.
- **Prüfung:** Regressionsprüfung schnell 0 Warnungen, 2 Hinweise (Rauschen); vitest grün (neu `tests/slideDodge.test.js`, 3 Tests);
  Golden neu geschrieben (gewollte Spieländerung).
- **Teständerung:** `xg38.test.js` xG je Tor < 1,8 statt < 1,6 (6 Spiele, 1,69; Gegenprobe 100 Spiele 1,04 mit und ohne Schalter).

## 2026-12-01 – V6a Teil 2: Tricks nur mit Aussicht (gemessen, aus)

- **Freigabe:** Nutzer 2026-12-01 „Weiter“.
- **Änderung:** Erfolgschance der Tricks als `trickOdds` in `sim/tricks.js` (Formel unverändert); Schalter `TRICK_SENSE` (KI
  versucht Tricks nur ab Erfolgschance min), **aus**. Gemessen mit min 0,5 / 0,6 / 0,7 und ohne Tricks: kein messbarer Unterschied
  (Bericht 16, Abschnitt 7).
- **Prüfung:** Golden unverändert; neuer Test in `tests/slideDodge.test.js` (Schalter aus).

## 2026-12-02 – V6b: Gewichte der Stärkezahl (Stärkemodell 4)

- **Freigabe:** Nutzer 2026-12-02 „Anzeige und Anheben“, „Nur neue Karrieren“, „Voll umsetzen (Modell 4)“, „Zuschlag je Position“.
- **Problem:** Anzeige-Stärke und Wirkung auseinander (I10).
- **Beleg:** `docs/BALANCING-QA-17-V6B-GEWICHTE.md` (Regression 6 000 Spiele, Skala, Vereinsstärke je Liga, Wirkung je Punkt).
- **Parameter:** neu `sim/generator.js` `RATING_WEIGHTS_V3` (hergeleitet aus der Regression), `RATING_OFFSET_V3` (Torwart +3,7,
  Abwehr +0,7, Mittelfeld +4,3, Sturm 0; hergeleitet aus dem Poolmittel); `career/career.js` `STRENGTH_MODEL` 3 → 4.
- **Änderung:** neue Karrieren bewerten und heben Spieler mit V3 an; Profi-Zuschlag je Position. Vereinsstärke je Liga ±0,6,
  Wirkung je Punkt gleich (0,0275). Im Spiel steigen Mittelfeld- und Sturmspieler je Niveau stärker in ihren Technikwerten.
- **Prüfung:** vitest 1 687 grün, Golden unverändert; keine Teständerungen.

## 2026-12-02 – I22: Rotation der Profis im Bundespokal

- **Freigabe:** Nutzer 2026-12-02 „Als nächsten Schritt“, „Mit I22 zusammen“.
- **Problem:** Oberligist kommt gegen Profis nur noch in 0,5–1 % weiter (Vorgabe 3–5 %), seit den längeren Halbzeiten (V4).
- **Beleg:** `docs/BALANCING-QA-18-I22-POKAL.md`.
- **Parameter:** neu `career/pokal.js` `BUND_ROTATION.share` = 0,5 (Spielwert, per Messung); `QUICK_BUND3.perPoint` 0,02 → 0,034
  (an der Engine gemessen).
- **Änderung:** Schalter `BUND_ROTATION` (an): Zuschlag der Profis über dem Oberliga-Niveau gegen Amateure halbiert. Weiter:
  Zweitligist 0,5 → 6,3 %, Erstligist 0,5 → 3,0 % (je 400 Spiele).
- **Prüfung:** vitest 1 687 grün; keine Teständerungen.

## 2026-12-02 – V7: Profile relativ zum Niveau

- **Freigabe:** Nutzer 2026-12-02 „Weiter“; Basis: „Annehmen, Basis neu“.
- **Problem:** Profile sättigen ab Niveau 5 (83–89 % Spielmacher), Teamplayer, Einzelkämpfer, Ballmagnet verschwinden (I13).
- **Beleg:** `docs/BALANCING-QA-19-V7-PROFILE.md`.
- **Änderung:** Schalter `PROFILE_NIVEAU` in `sim/profiles.js` (an): Schwellen gegen die Werte ohne den Niveau-Aufschlag. Verteilung
  auf allen Niveaus wie Niveau 1; Großfeld Niveau 5 Pässe 168 → 160 je Spiel, Passquote 61,5 → 60,2 %, Tore und Schüsse gleich.
- **Prüfung:** vitest 1 690 grün (neu `tests/profileNiveau.test.js`), Golden unverändert.
- **Teständerung:** `tests/fixtures/qa-baseline.json` neu geschrieben (Freigabe).

## 2026-12-02 – V8: Leere Kasse je Schwierigkeitsgrad

- **Freigabe:** Nutzer 2026-12-02 „Je nach Schwierigkeitsgrad ein Mix aus 1, 2, 3“, „auch im normalen Schwierigkeitsgrad irgendwann
  Punktabzug und Entlassung“, Zulassung „Stilllegen blockiert“.
- **Problem:** Nebenkosten buchten ins Minus ohne Folge (I19).
- **Beleg:** `docs/BALANCING-QA-20-V8-KASSE.md`.
- **Parameter:** neu `career/debt.js` `CASH_RULE` (Spielwerte: Reserve 4 Wochen, Vertrauen −4 je Zuschuss, 3 freie Zuschüsse, dann
  1 Punkt; Schulden: Stimmung −0,02 und Vertrauen −3 je Woche, je 8 Wochen 3 Punkte).
- **Änderung:** Entspannt stilllegen, Normal Vorstand gleicht aus (Vertrauen, Punktabzug), Hart Schulden mit Punktabzug; Punktabzug in
  der Tabelle; stillgelegte Ausbauten zählen nicht für die Zulassung.
- **Prüfung:** vitest 1 696 grün (neu `tests/debt.test.js`), Golden unverändert.

## 2026-12-02 – V9: Verletzungen je Spiel, seltener

- **Freigabe:** Nutzer 2026-12-02 „Weiter“; Teständerung „12 statt 6 Spiele“.
- **Problem:** Verletzungen zwei- bis dreimal so häufig wie echt (I20); mit voller Spiellänge ab Liga 5 0,07–0,08 je Einsatz.
- **Beleg:** `docs/BALANCING-QA-21-V9-VERLETZUNGEN.md`.
- **Parameter:** neu `sim/knocks.js` `KNOCK_PER_MATCH.perMatch` = 0,00875 (Stand Freizeitliga, hergeleitet), `INJURY_SCALE.k` = 0,5
  (Spielwert, per Messung auf ≈ 0,026 je Einsatz, Gurau et al. 2023).
- **Änderung:** Verletzungen ohne Gegner je Spiel statt je Simulationssekunde; Faktor 0,5 auf Foul-, Ohne-Gegner- und Grundchance.
  Zusammen 0,025 je Einsatz (vorher 0,043–0,076).
- **Prüfung:** vitest grün (neu `tests/injuryScale.test.js`), Golden neu geschrieben (gewollt).
- **Teständerung:** `decisions36.test.js` 12 statt 6 Spiele, Zeitgrenze 480 s (Gegenprobe 40 Spiele ohne Unterschied).

## 2026-12-02 – V10: Streuung der Entwicklung (gemessen, aus)

- **Freigabe:** Nutzer 2026-12-02 „Streuung angleichen“, „Ziel relativ zur Liga“, „Talentanteile senken“, „Messgröße: Median“.
- **Änderung:** Schalter `DEV_SPREAD` und `TALENT_SHARES` in `career/development.js`, beide **aus** – kein messbarer Unterschied
  (Bericht 22). Die Durchbruchsquote hängt an der Messgröße, nicht an Talenten oder Streuung.
- **Prüfung:** Golden unverändert; Tests Entwicklung grün.

## 2026-12-02 – I4/I5: Spielverlauf nachgemessen (Diagnose, Schalter aus)

- **Freigabe:** Nutzer 2026-12-02 „Weiter“, „Mache dann einfach weiter, bis du mich wieder brauchst“.
- **Änderung:** Schalter `FATIGUE_DEF` in `sim/actions.js` (Müdigkeit senkt Stochern, Block, Ballklau), **aus** – kein messbarer
  Unterschied (Bericht 23). Treiber des frühen Torgipfels ist der Kraftverbrauch beim Laufen.
- **Prüfung:** Golden unverändert.

## 2026-12-02 – I8: xG neu geeicht

- **Freigabe:** Nutzer 2026-12-02 „Mache dann einfach weiter, bis du mich wieder brauchst“.
- **Problem:** xG überschätzt (I8); Auswertung, Urteil und Ratschläge bauen darauf.
- **Beleg:** `docs/BALANCING-QA-24-I8-XG.md`.
- **Parameter:** `sim/chances.js` `XG.pitch`: Parkplatz −0,14, Rasenplatz −0,12, Sportplatz −0,29 (neu), Großfeld 0,3 → 0,14
  (an der Engine gemessen).
- **Änderung:** Tore je xG 0,77–0,90 → 0,96–0,99 auf den vier Plätzen; Spiel unverändert.
- **Prüfung:** vitest 1 698 grün, Golden unverändert.

## 2026-12-03 – I7/I14: Kopfball auf dem Großfeld (Diagnose, Schalter aus)

- **Freigabe:** Nutzer 2026-12-03 „nur Großfeld“, „Strafraum-Läufe bauen“, Hinweis „Spieler suchen Räume, sprinten in Schnittstellen“.
- **Änderung:** Schalter `BIG_CROSS`, `BOX_ATTACK` (`sim/ai.js`) und `HEAD_REACH` (`sim/actions.js`), alle **aus** – mehr Flanken,
  Läufe in den Strafraum und größere Kopfballreichweite ändern die Kopfballtore nicht (Bericht 25).
- **Prüfung:** Golden unverändert.

