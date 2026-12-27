# Audit nach Realism Master Spec 2.0 (Kap. 17) – Stand 2026-12-22

Auftrag: `docs/REALISM-SPEC-2.0.md` (Spec „Football is alive“). Nutzerentscheid 2026-12-22: Audit und Taktik-Kern parallel. Dieser
Audit liest nur; er beruht auf Code-Stellen (Pfade), eigenen Messungen und den Diagnosen der letzten Wochen (`docs/FIS-2.0-*`,
`docs/TAKTIK-KERN-*`). Status: ✅ vorhanden · 🟡 teilweise · ❌ fehlt · ⚠ fehlerhaft/widerspricht der Spec.

## 1. Projekt, Laufzeit, Build

- JavaScript (ES-Module), Rendering mit three.js 0.187, Build mit Vite 8, Android über Capacitor 8 (`package.json`,
  `npm run android:apk`). Tests: Vitest, 346 Testdateien (`tests/`), dazu Mess-/Prüfskripte in `scripts/` (u. a. `fis-hash.mjs`
  Bitgleichheit, `determinism.mjs`, `golden.mjs`, `longrun.mjs`, `e2e/`).
- Spielschleife live: fester Schritt 1/60 s mit Akkumulator (`src/main.js` `STEP`, Zeile ~496–559), Rendering unabhängig.
  Hintergrundspiele der Liga in Web-Workern (`src/career/bgsim.js`, `simworker.js`).
- Simulationszeit Großfeld 2 × 240 s (`src/sim/match.js` `PITCH_HALVES`, seit 2026-12-22), Anzeige auf 90 Minuten hochgerechnet
  (`src/sim/minute.js`, bewusste Ausnahme – Nutzerentscheid).

## 2. Architektur (tatsächliche Pfade) gegen Spec Kap. 3

| Spec-Schicht | Umsetzung | Status |
|---|---|---|
| Match Director | `src/sim/match.js` `createMatch`/`stepMatch` (Reihenfolge: `step` → `trackStep` → `trackNerves` → `stepLog` → `stepAnalytics` → `stepSituations` → Schalter/KI-Trainer), Standards `setpieces.js`, Zwischenfälle `incidents.js`, Elfmeterschießen `shootout.js` | ✅ |
| Tactical AI | Stil/Plan `tactics.js`, `plan.js` (`STYLES`, `styleOf`), KI-Trainer `aicoach.js`, Situationen `situations.js`, Taktik-Kern `tacticcore.js` (aus) | 🟡 Stilwerte ungekoppelt (Ursachenanalyse `FIS-2.0-46`) |
| Team AI | `src/sim/ai/team.js` (`updateTactics`: Jäger, Absicherung, Deckung, Linie `holdLine`), `intent.js` (Phasen, Gegenpressing, Auslöser – aus), `restdef.js`, `coord.js` | ✅/🟡 |
| Player AI | `src/sim/ai/decide.js` (`aiDecide`, Bedenkzeit, Zweikampfwahl), `ai/support.js` (Anker, Freilaufen, Annahmepunkt), `options.js` (Passwahl), `actpick.js`, `mind.js` | ✅ |
| Referee AI | `src/sim/referee.js` (Schiri-Typen mit Sichtchance `sees`), `fouls.js` (Vorteil, Karten) | 🟡 Sicht ist eine Wahrscheinlichkeit, keine Position/Sichtlinie |
| Perception/Awareness/Memory | `src/sim/perception.js` (Sichtfeld, Schulterblick, Gedächtnis 2 s – Schalter `PERCEPTION` **aus**), `passread.js` (Übersicht, an) | 🟡 |
| Movement & Locomotion | `src/sim/actions.js` (Bewegung, `INERTIA`, `arriveScale`), Kraft `pitch.js` `STAMINA_FIT` | ✅ |
| Physics/Ball | `src/sim/ball.js` (Flug mit Luftwiderstand/Effet `BALL_AIR`, Rollreibung je Boden `ground.js`, Bande, Pfosten), Abpraller/Blocks `actions.js` `bodyBlock` | ✅ |
| Contact System | Zweikampf `ai/decide.js` `DUEL`/`chooseTackle`, `tackles.js`, Fouls `fouls.js`, Stärke `strength.js` | 🟡 Kontakt als Ergebnisregel; Abstand, Zusammenstoß und Straucheln seit 2026-12-26 (`contact.js`) |
| Animation/IK | `src/render/player/animate.js` (geordnete Ebenen), `poses.js` `locomotion`, `keeper.js`, `gestures.js`, Reaktionen `render/reactions.js` | 🟡 prozedural, keine Fußfixierung/IK |
| Broadcast/Audio/Crowd | `render/CameraRig.js` (120 Zeilen, eine Kamera), `audio/Sound.js` (Stereo-Panner), `render/crowd.js`, `spectators.js`, `coaches.js` | 🟡 |

**Simulation vor Inszenierung:** ✅ Die Darstellung liest den Spielzustand nur (`render/MatchView.js` schreibt nur an eigene
Figurenobjekte); seit Folgeauftrag 7 wird jede Darstellungsänderung mit `scripts/fis-hash.mjs` auf Bitgleichheit geprüft.
**Eine Wahrheit:** Positionen, Ball, Kontakte, Fouls, Ereignisse liegen in `m` (Spielzustand); Ereignisse in `m.events`, Protokoll
`m.log` (`matchlog.js`), Analysen `analytics.js` – alle lesen nur. Doppelte Zustandsquelle gefunden: Ballbesitz wird zweifach
geführt – `m.lastTouchTeam`/`possession` (`ai/team.js`, sofort) und `m.log.cur` (bestätigt nach 0,7 s, `matchlog.js`); der
Taktik-Kern nutzt die bestätigte, die übrige KI die sofortige (bewusst, aber zu dokumentieren).

## 3. Gap-Analyse je Spec-Kapitel

| Kap. | Anforderung | Status | Beleg / Lücke |
|---|---|---|---|
| 3 | fester Tick, Render getrennt, Event-Log, Seeds | ✅ | `main.js` STEP, `m.events`, `core/rng.js`, `fis-hash.mjs` |
| 4.1 | Mikro-Bewegungen (Schulterblick, Korrekturschritte, Auftakt) | 🟡 | Schulterblick nur als Wahrnehmungsmodell (aus); Darstellung hat Gesten/Blick, keine Auftaktschritte in der Simulation |
| 4.2 | Körperorientierung als spielmechanischer Zustand | 🟡 | `p.facing` steuert Passkegel und Dribbelrichtung; **erste Ballberührung hängt nicht davon ab** (`actions.js` ~1207) |
| 4.3 | Beschleunigung, Höchsttempo, Bremsen, Richtungswechsel getrennt | ✅ | `INERTIA`, Drehrate `actions.js` ~151, Tempo aus Pace `context.js` |
| 5 | Off-Ball: Breite, Tiefe, Halbräume, Drittmann-Läufe, kein Ballmagnet | 🟡 | `offball.js`, `runs.js`, Klumpen behoben (Folgeauftrag 8); Drittmann-Läufe nur über Doppelpass `combos.js` |
| 5 | Defensive Bewegung: Kompaktheit, Passwege, Pressing-Auslöser, Restverteidigung | 🟡 | Block 35–51 m lang (`TAKTIK-KERN-04`), mit Kern-Teil A1 ~26 m (aus); Auslöser `INTENT.trigger` aus; `REST` an |
| 5 | Negative Decision System | ❌ | keine ausdrückliche Bewertung unterlassener Aktionen (nur Einzelregeln, z. B. Abseits erkennen `OFFSIDE_SENSE`) |
| 6 | Ballphysik (Trägheit, Gravitation, Luftwiderstand, Reibung, Rotation, Abprall) | ✅ | `ball.js`, `BALL_AIR`, `ground.js` |
| 6 | Kontaktmodelle je Körperteil (Innenrist, Spann, Kopf, Brust …) | 🟡 | Schuss/Pass/Kopfball/Akrobatik getrennt; Annahme ohne Körperteil |
| 6 | First Touch aus Passtempo, Flugbahn, Spin, Körperorientierung, Technik, schwachem Fuß, Druck | ⚠ | nur Technik und Balltempo (`actions.js` ~1207 `pControl`); schwacher Fuß nur in Gewohnheiten (`habits.js`) |
| 7 | Zweikampf aus Position, Tempo, Balance, Timing, Geometrie; Foul getrennt von Kontakt | 🟡 | Zweikampf-Reichweite und Wahl in `decide.js`, Fouls nach Wucht/Winkel in `fouls.js`; Rempeln und Straucheln seit 2026-12-26 mit Wirkung (`contact.js`); Halten nur Darstellung |
| 8 | Torwart als eigenes System (Positionierung, Antizipation, Fausten/Fangen, Profile) | ✅ | `ai/keeper.js`, Paraden `actions.js`, Darstellung `render/player/keeper.js` |
| 9 | Personality beeinflusst Entscheidungen; Awareness begrenzt; Memory/Anpassung | 🟡 | Profile/Eigenschaften (`profiles.js`, `traits`), Fehler-Modell `mind.js`; Wahrnehmung aus; Gegner-Muster lernen gebaut (`READ_OPP`), aus |
| 10 | Match Tempo: Ruhephasen, kontrollierter Aufbau, Beschleunigung | 🟡 | Phasen messbar (`phases.js`); heute Dauer-Umschalten (Umschalten 20 % statt 9 %, `TAKTIK-KERN-04/05`) |
| 10 | Ermüdung auf 8 Minuten abgestimmt | ✅ | seit 2026-12-22 `STAMINA_FIT` auf −20 % schneller Läufe geeicht (Nutzerentscheid, `TAKTIK-KERN-08`) |
| 11 | Schiri: Positionierung, Sichtlinien, Vorteil, Konsistenz | 🟡 | Vorteil/Karten ✅; Sicht als Typ-Wahrscheinlichkeit, Schiri-Position ohne Sichtlinienprüfung |
| 12 | Animation: Motion Matching/Blending, Foot Planting/IK, Kontaktpunkte | 🟡 | Ebenen-System mit Überblendung; fester Standfuß seit 2026-12-23 (`stride.js`); übrige Bewegungen ROADMAP 70 |
| 13 | Broadcast Director (Schnitte, Modi), räumliches Audio, Crowd | 🟡 | Kameraregie zeigt Jubel, Ecken, Freistöße, Karten und Wechsel (`TAKTIK-KERN-31`); Ton nach Ort, Hall im Stadion und Zurufe der Spieler (`TAKTIK-KERN-32`); Publikum/Bank/Trainer reagieren |
| 14 | Emergenz, glaubwürdiges Chaos, keine geskripteten Tore/Comebacks | 🟡 | keine Ergebnis-Skripte; Aufholjagd `comeback.js` wirkt über Verhalten (Laufbereitschaft), nicht über Torbonus – zu prüfen; Zufallstore 37 % (echt 47, `TAKTIK-KERN-30`) |
| 15 | Football Turing Test, Telemetrie, Replays | 🟡 | Telemetrie/Analysen und Seeds ✅; kein Bewertungsverfahren mit Videosequenzen |
| 16 | Kurzformat-Tempo | ⚠ | siehe Kap. 10 |

## 4. Performance (Kap. 17)

Großfeld, 2 × 240 s, ohne Darstellung (Node, `scratchpad/tick.mjs`, gemessen während paralleler Testläufe – Werte daher zu hoch):
0,22–0,39 ms je Simulationsschritt im Mittel, Ausreißer bis 10–28 ms (wahrscheinlich Speicherbereinigung bzw. Last). Budget bei
60 Hz: 16,7 ms. Nachmessung ohne Last und auf dem Gerät offen (kein Android-Gerät in dieser Umgebung).

## 5. Tests und Reproduzierbarkeit

346 Testdateien, volle Suite grün (2026-12-22, 1936 Tests); Zeitlimits von 9 Tests auf langsamer Umgebung verdoppelt
(Nutzer-OK). Bitgleichheit über `scripts/fis-hash.mjs`; Seeds deterministisch. Lücke: keine Szenario-Tests der Spec
(z. B. „Serie identischer Schüsse aus verschiedenen Winkeln gegen den Torwart“, Kap. 8) und keine Abnahme-Szenarien aus
`TAKTIK-KERN-07` Abschnitt 3.

## 6. Technische Schulden und Risiken (priorisiert)

1. **Schalter-Wildwuchs:** 112 Schalter mit `on` in `src/sim` (69 an, 43 aus); viele ohne Wirkung gemessen, Wechselwirkungen
   unübersichtlich (`FIS-2.0-46`). Risiko: neue Systeme bauen auf aus-geschaltete Bausteine. CLAUDE.md verlangt, verwaisten Code zu
   entfernen – Sammelaufräumen offen.
2. **Ungekoppelte Stilwerte** (`STYLES`): Spielweisen unterscheiden sich kaum (`TAKTIK-KERN-03`); Spec und Essenz-Papier fordern
   gekoppelte Einstellungen.
3. ~~Ermüdung auf 90 Minuten geeicht~~ – erledigt 2026-12-22 (−20 %).
4. **First Touch zu einfach** (nur Technik und Tempo) – P0 laut Spec.
5. **Zwei Ballbesitz-Begriffe** (sofort/bestätigt) – dokumentieren, gezielt einsetzen.
6. ~~Kontakt/Balance fehlen in der Simulation~~ – Zusammenstoß und Straucheln seit 2026-12-26 (`CONTACT`); Halten am Trikot weiter nur Darstellung.
7. **Kamera ohne Modi** (P3, niedrig). ✅ 2026-12-27 Kameraregie.

## 7. Roadmap-Entwurf P0–P3 (zur Abnahme durch den Nutzer – noch nichts davon begonnen)

Kleine, einzeln messbare Schritte; je Schritt Schalter (aus), Messung, Test, Nutzerentscheid zum Einschalten (bestehende Regeln).

**P0 – Fundament**
1. First Touch nach Spec Kap. 6: Annahmequalität aus Balltempo, Flughöhe, Körperorientierung (Winkel Ball ↔ Blick), Druck
   (nächster Gegner), Technik, schwacher Fuß. Dateien `actions.js` (Annahme), `habits.js`. Abnahme: Fehlerquote steigt messbar mit
   Druck und ungünstiger Orientierung; Gesamtwerte (Ballverluste, Tore) im Rahmen; Test mit festen Szenarien.
   ✅ **2026-12-22 gebaut, gemessen, eingeschaltet** (`FIRST_TOUCH`, `TAKTIK-KERN-08` Abschnitt 3c): Orientierung und Flughöhe wirken
   klar, Druck nur schwach, Ergebnisverteilung unverändert.
2. ✅ Ermüdung kurzformat-kalibriert (2026-12-22, −20 %).
3. ✅ **Teamabstände/Kompaktheit, 2026-12-24 eingeschaltet** (`TACTIC_CORE` mit `block`, `aerial`, `stay`; `TAKTIK-KERN-05` Abschnitte
   9–12): Mittelfeldblock 42 → 26 m (WM 2022 27–29 m), Kette nach Ballverlust 10,0 → 8,8 m, Spielweisen zwischen −0,11 und +0,22
   Toren je Spiel (vorher −0,22 … +0,20). Nebenwirkung: 2,71 → 2,53 Tore, Schüsse 16,2 → 12,0, Ecken 2,4 → 1,6 je Spiel – Punkt 7b.
4. ✅ **Fester Standfuß, 2026-12-23** (`render/player/stride.js`, `tests/standfuss.test.js`; nur Darstellung, Spiel bitgleich): Der Fuß
   bleibt beim Aufsetzen am Platz liegen, das Bein wird aus Hüfte und Fuß berechnet; Ferse setzt auf, Spitze stößt ab. Gilt vorwärts,
   rückwärts, schräg und seitwärts; beim Drehen auf der Stelle setzen die Füße mit kleinen Schritten nach. Schrittfolge nach Messwerten
   (Gehen [J NeuroEng Rehab 6:9](https://jneuroengrehab.biomedcentral.com/articles/10.1186/1743-0003-6-9/tables/1), Laufen
   [PMC8473258](https://pmc.ncbi.nlm.nih.gov/articles/PMC8473258/), Fußballer im Sprint
   [PMC12047830](https://pmc.ncbi.nlm.nih.gov/articles/PMC12047830)), dazwischen linear.

   | Tempo (Großfeld) | Rutschen am Boden vorher → nachher (Anteil der Körperstrecke) | Fuß im Rasen vorher → nachher |
   |---|---|---|
   | 1–2 m/s | 149 → 7 % | 35 → 0,5 % der Zeit |
   | 2–3,5 m/s | 131 → 3 % | 21 → 0,1 % |
   | 3,5–5 m/s | 104 → 0 % | 14 → 0 % |
   | über 5 m/s | 101 → 0 % | 12 → 0 % |

   Rechenzeit 0,07 → 0,23–0,29 ms je Bild für 23 Figuren (Node, unter Last gemessen).

4b. **Kontaktfläche des Fußes** (Nutzerfrage und Freigabe 2026-12-22; nach P0-1, danach ROADMAP 64/65) (Spec Kap. 6 „Kontaktmodelle je Körperteil“).
   Ist: starker Fuß je Spieler (`habits.js` `footOf`) wirkt auf die gezeigte Schussseite und das Nach-innen-Ziehen, nicht auf
   Schuss- und Passgenauigkeit; Schuss und Pass ohne Fläche; Effet nur bei Flanke und Freistoß, **Drehrichtung ausgewürfelt**
   (`actions.js` `CURL`) statt aus Fuß und Seite; Hacke nur als Dribbling-Trick; Außenrist und Picke fehlen; eine Schusspose für
   alles (`poses.js` `kickPose`, Pass = kleinere Ausholbewegung).
   Teile: (a) Drehrichtung aus Fuß und Seite; (b) Pose je Fläche, nur Darstellung, bitgleich; (c) Fläche wirkt auf Tempo und
   Streuung, Schalter aus, messen. Die Fläche wählt der Spieler aus der Lage, kein neuer Trainerbefehl.
   ✅ **2026-12-22 gebaut, gemessen, eingeschaltet** (Nutzerentscheid „beide“): (b) gebaut (`sim/footwork.js` wählt Fuß und Fläche, `render/player/poses.js` `KICK_SURF`), dazu der
   Fehler behoben, dass Rechtsfüße in 3D mit dem linken Bein schossen (`render/reactions.js` `legPref`) und das Schussbein bis zu
   20 cm in den Boden tauchte. (a) und (c) mit Schalter `FOOT` (`spin`, `effect`), Messung unten. Anteile im Spiel (8 Spiele Großfeld, Pässe): Innenseite
   70,7 %, Innenspann 13,0 %, Außenrist 8,5 %, Spann 7,3 %, Hacke 0,5 %; Schüsse: Spann 55 %, Innenspann 30,5 %, Innenseite 13,7 %,
   Picke 0,8 %. Schwacher Fuß 16,8 % der Abspiele. **Kein Abzug für den schwachen Fuß:** Profis nutzen ihn selten, aber nicht
   schlechter ([Carey u. a. 2001](https://pubmed.ncbi.nlm.nih.gov/11695507)); für Amateure wurde kein Messwert gefunden.
   Messung Großfeld, je 800 Spiele, gleiche Seeds:

   | Größe | aus | (a) Drehrichtung nach Fuß | (c) Wirkung der Fläche |
   |---|---|---|---|
   | Tore je Spiel | 2,69 | 2,74 | 2,70 |
   | Remis / 0:0 | 25,3 / 6,4 % | 25,2 / 6,7 % | 23,8 / 7,3 % |
   | Tordifferenz ≥ 3 / 6 und mehr Tore | 14,8 / 4,2 % | 16,4 / 5,3 % | 14,3 / 5,8 % |

   Kein Unterschied ist gesichert (höchstens 1,8 Standardfehler). Flanken und Ecken mit (a), 160 Spiele: Ecken ins Aus oder
   unberührt 23 → 17 %, mit Effet 100 → 72 % (Ecken vom Tor weg bekommen nur so viel Effet, dass der Ball im Feld startet), Tor
   binnen 8 s nach einer Ecke 6,0 → 9,2 % (1,5 Standardfehler, beobachten).

   Kleinere Plätze: Dort kommen die meisten Schüsse mit der Innenseite (Hinterhof 81 %, Großfeld 23 %). Mit einem Mittel für alle
   Plätze fielen auf den vier kleinsten 0,25–0,67 Tore je Spiel weniger (je 100 Spiele). Deshalb teilt `FOOT_MEAN` Tempo und
   Streuung je Platz durch das Mittel der dortigen Anteile. Danach, beide Teile an:

   | Platz | Tore aus → an | Spiele je Spalte |
   |---|---|---|
   | Hinterhof / Parkplatz | 3,71 → 3,60 / 2,63 → 2,56 | 200 |
   | Park / Ascheplatz | 2,47 → 2,43 / 4,11 → 3,94 | 200 |
   | Rasenplatz / Sportplatz | 3,49 → 3,65 / 4,08 → 3,85 | 200 |
   | Halle | 2,79 → 2,71 | 200 |
   | Großfeld | 2,69 → 2,58 | 800 |

   Kein Unterschied ist gesichert (höchstens 1,4 Standardfehler); die sieben kleineren Plätze zusammen −0,07 ± 0,07 Tore je Spiel,
   Großfeld Remis 25,3 → 26,0 %, 0:0 6,4 → 8,4 % (1,5 Standardfehler).
   Bezug Häufigkeit: 28.271 Pässe EM 2012 – Innenseite 59,6 %, Innenspann 14,6 %, Spann 9,1 %, übrige (Außenrist, Zehen, Kopf …)
   16,7 % ([Mitschke/Milani 2014](https://lida.sport-iat.de/dfb/Record/4034768?lng=en)). Bezug Tempo/Genauigkeit (19 erfahrene
   Spieler): Vollspann 103, Innenspann 101, Innenseite 90 km/h; mittlere Abweichung beim genauen Schuss 46 / 40 / 29 cm
   ([Sterzing u. a.](https://ojs.ub.uni-konstanz.de/cpa/article/view/3241/3043)).

**P1 – Spielqualität**
5. Awareness: `PERCEPTION` mit Kern messen (Schulterblick, begrenztes Sichtfeld) – heute aus.
   ✅ **2026-12-26:** `PERCEPTION` gemessen, ohne Wirkung, bleibt aus. Stattdessen **Ball annehmen und abbremsen** eingeschaltet (`TAKE`,
   `TAKTIK-KERN-16-BALLANNAHME.md`): sofort weitergeleitet 61 → 39 % (echt 21), Pässe im Lauf nach hinten 13,3 → 6,8 % (echt 5,6), Tore gleich.
6. Entscheidung: Konterrisiko in der Passwahl (`options.js`, Essenz-Papier Kap. 10.2), Negative-Decision-Regeln (nicht in besetzte
   Räume, Position nicht ohne Not verlassen).
   ✅ **Konterrisiko 2026-12-25 eingeschaltet** (`LOSS_RISK`, `TAKTIK-KERN-11-KONTERRISIKO.md`): riskante Pässe trotz sicherer Station im
   eigenen Drittel 3,4 → 1,2 je Spiel, Tore 2,77 → 2,73 (±0,05). Offen: schnelle Schüsse nach Ballgewinn im Mittelfeld 16,5 % (echt 4,0 %,
   siehe Punkt 10).
   ✅ **Negative-Decision-Regeln 2026-12-26 eingeschaltet** (`NEED`, `TAKTIK-KERN-21-OHNE-NOT.md`): nicht rennen, wo Laufen reicht, und nicht
   hin und her: rennt fern vom Ball 22–28 → 7–10 % (echt 1), Kehrtwenden 4,1 → 1,9 je Minute. Ihren Platz halten die Spieler schon. Offen: Mitspieler zu
   nah am eigenen Ballführenden (36 % der Zeit, echt 10), zwei laufen auf denselben Fleck.
7. Pressing/Restverteidigung je Spielweise (Kern A2 mit Auslösern, Mann- vs. Zonenpressing), Restverteidigung je Stil. Spielweise
   Pressing nutzt seit 2026-12-23 das hohe Pressing des Befehls (`pressZone`); offen: Konter auf dem Sportplatz zu stark (+0,57).
   Konter auf dem Großfeld 2026-12-25 von +0,33 auf +0,19 Tore je Spiel (Dauerbonus entfernt, `TAKTIK-KERN-12-PLATZBONUS.md`).
   ✅ **Pressing je Spielweise 2026-12-26 eingeschaltet** (`TACTIC_CORE.press`, `TAKTIK-KERN-20-PRESSING.md`): Nachsetzen 0–6 s, dann stellen bis zur
   Pressinglinie; Tore 2,71 → 2,74. Die Restverteidigung ist gemessen und stimmt (8,0 Feldspieler hinter dem Ball, echt 7,6).
   ✅ **Mann- und Raumdeckung 2026-12-27 eingeschaltet** (`MAN_MARK`, `TAKTIK-KERN-23-DECKUNG.md`): freie Angreifer im Strafraum 56 → 38 % (echt 38),
   Zustellen je Spielweise; 744 Spiele: Tore 2,62 → 2,61, Konter und Mauern nicht mehr zu schwach.
7b. **Schussausgang und Eckenherkunft** (Fund 2026-12-23 beim Abwehr-Paket): Ausgezählt aus 80 Spitzenspielen
   ([StatsBomb Open Data](https://github.com/statsbomb/open-data): Premier League 2015/16, WM 2022, EM 2024; 24,6 Schüsse, 9,3 Ecken je Spiel):

   | | echt | Spiel (Großfeld, 48 Spiele) |
   |---|---|---|
   | Schuss geblockt | 27 % | 2 % |
   | gehalten / Tor / Pfosten / daneben | 23 / 11 / 2 / 37 % | 33 / 19 / 5 / 36 % |
   | geblockter Schuss → Ecke / Einwurf | 26 / 8 % | fast nie |
   | gehaltener Schuss → Ecke | 20 % | 32 % |
   | Ecken je Schuss | 0,38 | 0,15 |
   | Ecken ohne Schuss davor (Klärung, Pass, Flanke) | ~65 % | keine |

   Probe mit `SHOT_BLOCK` (aus) und Abfälschen ins Aus: 12 % geblockt, 2,5 Ecken je Spiel, aber nur noch 1,9 Tore und 48 % Spiele mit 0
   oder 1 Tor. Deshalb nur zusammen mit mehr und besseren Chancen (Punkt „Angriff gegen den geordneten Block“, `TAKTIK-KERN-05`
   Abschnitt 8) umsetzen; dazu Klärungen und Flanken, die hinter die eigene Grundlinie gehen.
   Ecken je Abwehraktion am eigenen Tor (gleiche Quelle, im Strafraum / daneben): Block eines Passes 31 / 28 %, Zweikampf 17 / 10 %,
   abgefangener Pass 13 / 8 %, Klärung mit dem Fuß 12 / 2 %, mit dem Kopf 8 %. Im Spiel gibt es im Strafraum nur ~2 solche Aktionen je
   Spiel (echt ~50 auf 90 min) – mit echten Quoten nur +0,3 Ecken. Ursache ist, dass zu selten in den Strafraum gespielt wird.
   ✅ **2026-12-24 gebaut, gemessen, eingeschaltet** (`BOX_PLAY`, `SHOT_BLOCK`, `TAKTIK-KERN-09-STRAFRAUM.md`): Schüsse aus dem Strafraum
   46 → 63 % (echt 60), geblockt 1 → 18 %, Ecken 1,3 → 2,5, Schüsse 13,4 → 15,8 je Spiel; 2,66 Tore, 25,8 % Spiele mit 0/1 Tor, 14,9 % mit 5+.
   ✅ **Kopfballtore 2026-12-24 eingeschaltet** (`HEAD_SHOT`, `TAKTIK-KERN-10-KOPFBALL.md`): 0,125 → 0,19 je Spiel, 2,78 Tore.
   ❌ **Mehr Flanken 2026-12-26 gemessen, verworfen** (`TAKTIK-KERN-18-FLANKEN.md`): mehr Spiel über außen bringt +0,28 Kopfbälle, kostet aber 0,32
   Tore je Spiel. Torwart bei Ecken seltener am Ball: keine Wirkung.
   ✅ **Ecken wie echt 2026-12-26 eingeschaltet** (`CORNER_SET`, `TAKTIK-KERN-22-ECKEN.md`): Abwehr zuerst am Ball 15 → 28 % (echt 54), Torverteilung gehalten.
8. Physical Interaction: Balance/Stolpern nach Kontakt, Halten/Rempeln mit Wirkung (Foul getrennt).
   ✅ **2026-12-26 gebaut, gemessen, eingeschaltet** (`CONTACT`, `TAKTIK-KERN-19-KOERPERKONTAKT.md`, `tests/koerperkontakt.test.js`): Abstand,
   Stellen, Zusammenstoß mit Tempoverlust nach Kraft und Taumeln; Gegner näher als 0,6 m 137 → 41 je Spieler und Stunde (echt 47–50), 2,74 Tore.
   Offen: Halten am Trikot bleibt nur Darstellung.
9. Torwart-Szenario-Test (identische Schüsse aus verschiedenen Winkeln).
   ✅ **2026-12-26 gebaut, gemessen, eingeschaltet** (`KEEP`, `TAKTIK-KERN-17-TORWART.md`, `tests/torwartecht.test.js`): Stellung, Halten und
   Zielbereich nach 4.160 echten Fußschüssen; Schüsse auf den Mann 33 → 8 % drin (echt 10), 2,89 Tore. Offen: Kopfballtore 0,20 → 0,13 je Spiel.
10. Kurzformat-Tempo: Ruhephasen/geordneter Aufbau (Phasenanteile Richtung Jerome et al.).
   ✅ **2026-12-25 eingeschaltet** (`PASS_FLAT`, `TACTIC_CORE.secure`, `TAKTIK-KERN-13-AUFBAU.md`): Schüsse nach mindestens 4 Pässen 28 → 36 %
   (echt 57), Pässe je Ballbesitz 2,1 → 2,6; 2,78 Tore.
   ✅ **Ball beruhigen 2026-12-25 eingeschaltet**, nur Kurzpass (`SETTLE`, `TAKTIK-KERN-15-BERUHIGEN.md`). Schnelle Schüsse nach Ballgewinnen
   im Mittelfeld bleiben sonst bei 18 % (echt 4): größtenteils der Preis von 2 × 4 min, Ruhe für alle kostete 0,2–0,8 Tore.

**P2 – Tiefe**
11. Memory/Anpassung: Muster des Gegners erkennen (wiederholte Passwege), graduell.
   ✅ **2026-12-27 gemessen und gebaut** (`TAKTIK-KERN-24-LESEN.md`): Es gab kaum Seiten zu lesen, Angriffe kamen zu 74 % durch die Mitte (echt 20).
   `WIDE_OUT` (Aufbau über außen) an: 66 %, Torverteilung gleich. `READ_OPP` (wichtigsten Mann zustellen) bleibt aus (Nutzerentscheid).
12. Schiri-Sichtlinien und Position. Erweitert um den Nutzerwunsch vom 2026-12-27 („In höheren Ligen helfen Seitenlinienschiri und 4. Offizieller, ab
    2. Liga dann auch der VAR aus“), Teil für Teil mit Schalter und Messung: (a) Stellung und Sicht des Schiris; (b) zwei Assistenten an der
    Linie ab Kreisliga A, darunter Linienrichter aus dem Verein; (c) vierter Offizieller mit Wechseltafel und Nachspielzeit ab der 3. Liga
    (Roadmap 11.18 Punkt 18); (d) VAR ab der 2. Liga: Tore, Elfmeter, Rot (echt 5,6 Prüfungen und 0,3 Korrekturen je Spiel, DFB 2018/19).
   ✅ **2026-12-27** (a) bis (c) an (`TAKTIK-KERN-26-SCHIRI.md`, `TAKTIK-KERN-27-GESPANN.md`, Nutzerentscheid); (d) gebaut und gemessen
   (`TAKTIK-KERN-28-VAR.md`): Torverteilung gleich, 0,10 Eingriffe je Spiel; an (Nutzerentscheid).
   Dabei aufgefallen: Die KI wechselte zu früh, nie in der Pause und höchstens dreimal (`TAKTIK-KERN-29-WECHSEL.md`).
13. Emergente Chaos-Ketten messen (Anteil Zufallstore 40–50 %, `TAKTIK-KERN-06`).
   ✅ **2026-12-27 gemessen** (`TAKTIK-KERN-30-ZUFALLSTORE.md`): 34 % statt 47 %, abgefälschte Tore gab es nicht. `GRAZE` (gestreifte Schüsse) an,
   jetzt 5,2 % der Tore (echt 4,8), knappe Spiele 73 → 68 % (echt 61; Nutzerentscheid).

**P3 – Präsentation**
14. Broadcast Director (Modi, Schnitte bei Konter/Flanke/Tor), räumliches Audio, Spieler-Zurufe.
   ✅ **2026-12-27 Kameraregie** (`TAKTIK-KERN-31-REGIE.md`): Torjubel, Ecken, nahe Freistöße, Karten, Wechsel, Schuss knapp vorbei, näher bei
   Chancen. In den Einstellungen abschaltbar.
   ✅ **2026-12-27 Ton nach Ort und Zurufe der Spieler** (`TAKTIK-KERN-32-TON.md`): leiser und dumpfer mit der Entfernung, Hall im Stadion.

**Abschluss – Master-Test** (Nutzerwunsch 2026-12-23: „alle Auswirkungen, alle Tests … alles kreuz und quer, so genau und differenziert wie
möglich“)
15. Betatest aller Funktionen, wenn P0–P3 durch sind. Bericht mit Mängelliste nach Schwere, danach Fehler beheben und wiederholen:
    a. alle automatischen Tests und Browser-Tests (hoch und quer);
    b. Vergleich gegen den Stand vor dem Audit (Version 173) und gegen Quellen – alle Kennzahlen, nicht nur Tore: Schüsse, Ecken, Blocks,
       Paraden, Fouls, Karten, Abseits, Pässe, Ballbesitz, Laufwege, Blocklänge, Verletzungen, Ergebnisverteilung, Außenseiter;
    c. jede Spielweise × Gegner-Spielweise × Platz, jedes System, jeder Trainerbefehl (Wirkung wie angekündigt?), Wetter, Unterzahl;
    d. jeder Schalter des Audits einzeln aus: Wer verursacht was, welche Teile beeinflussen sich;
    e. Karriere über mehrere Saisons, alle Bereiche des Vereins, alte Spielstände laden, Speichern in jedem Zustand;
    f. alle Bildschirme und 3D-Szenen von Hand durchspielen: Texte, Anzeigen, Animationen, Ton, Barrierefreiheit;
    g. Rechenzeit und Speicher; Gerätetest durch den Nutzer;
    h. Tests prüfen, die `m.events` nie leeren (Fund 2026-12-24, 17 von 81 Testdateien mit ganzen Spielen): Im Spiel wird die Liste nach
       jedem Schritt geleert. Ohne das zählt jeder Schritt alle alten Ereignisse neu – anderer Spielverlauf (Großfeld und Rasenplatz
       nachgewiesen) und bis zu 14-fache Rechenzeit. Liste: `grep -L "events.length = 0" $(grep -l stepMatch tests/*.test.js)`.
    Anlass: Beim Abwehr-Paket (P0-3) halbierten sich Schüsse und Ecken unbemerkt, weil nur Tore und Ergebnisse verglichen wurden.

Offene Entscheidungen beim Nutzer: Reihenfolge P0 1–4 und ob der Taktik-Kern (P1 6/7/10) parallel weiterläuft (entschieden:
parallel); Zielwerte für Ermüdung und Tore im 8-Minuten-Format nach Messung.
