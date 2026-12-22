# Taktik-Kern – 07: „Die Essenz des modernen Fußballs“ – Kernpunkte für die Simulation (2026-12-22)

Quelle: Konzeptpapier des Nutzers „Sunday League – Die Essenz des modernen Fußballs. Ein Grundlagenwerk für die Entwicklung einer
realistischen Fußballsimulation“ (14 Seiten, hochgeladen 2026-12-22). Kernthese: *Fußball ist ein dynamisches System aus Raum, Zeit,
Entscheidungen, technischer Ausführung, kollektiver Organisation und menschlicher Unberechenbarkeit.* Höchstes Qualitätskriterium:
*Ein Spiel muss taktisch verständlich, physisch glaubwürdig, statistisch plausibel und emotional unvorhersehbar sein.*

Diese Datei zieht die Punkte heraus, die die Simulation braucht, und stellt jedem den heutigen Stand gegenüber
(✅ vorhanden · 🟡 teilweise/Schalter aus · ❌ fehlt). Sie ist Leitlinie für Schritt 4 ff. des Taktik-Kerns (ROADMAP 63).

## 1. Leitsätze (verbindlich)

1. **Keine starren Skripte** – die KI reagiert auf das Verhalten des Gegners (Kap. 1.3).
2. **Jede taktische Änderung hat Nebenwirkungen** – eine gute Fußball-KI denkt in Zielkonflikten (Kap. 4.2).
3. **Statistik entsteht aus dem Spiel** – nie künstlich vorgegeben (Kap. 5.4; deckt sich mit „keine erfundenen Werte“).
4. **Zufall entsteht aus Spielsituationen**, nicht als gleichverteilter Bonus/Malus (Kap. 6.2): viele hohe Flanken → mehr zweite
   Bälle und Abpraller; riskante Pässe → mehr Ballverluste.
5. **Psychologie ändert konkretes Verhalten**, kein willkürlicher Momentum-Bonus (Kap. 8.5) – deckt sich mit der Recherche
   (`TAKTIK-KERN-06`: echtes Momentum kaum belegt).
6. **Können und Entscheidung getrennt** (Kap. 3.2, Grundgesetz 06).
7. **Kollektiv vor Einzel-KI** – keine 22 isolierten Einzel-KIs (Kap. 10).
8. **Leistung und Ergebnis trennen** – 2,1 xG ohne Tor und 0,7 xG mit Tor sind kein Fehler (Kap. 6.3).
9. **Jedes Spiel erzählt eine eigene Geschichte**; der Schwächere kann gewinnen, der Dominante verlieren, ein Einzelfehler kann
   entscheiden (Kap. 13/14).
10. **Reproduzierbar** über festen Zufalls-Seed (Kap. 12.2).

## 2. Punkte und heutiger Stand

| Punkt (Kapitel) | Inhalt | Stand im Spiel | Folgerung für den Kern |
|---|---|---|---|
| Raum und Zeit (1.1) | Raum, Zeit bis zur Entscheidung, Überzahl, Dynamik | 🟡 Raumkontrolle `space.js` (aus), Passrisiko `passRisk`, Freilaufen `offball.js` | Zeitdruck als Größe nutzen (B1/B2) |
| Fünf Grundprinzipien (1.2) | Raumgewinn, Raumverknappung, Zeitdruck, Umschalten, Chancenverwertung | 🟡 je einzeln vorhanden | Phasen-Kern ordnet sie zu |
| Formation ≠ Realität (2.1) | Grund-, Aufbau-, Angriffs-, Defensivstruktur (4-3-3 → 3-2-5 / 2-3-5 / 4-1-4-1) | 🟡 Anker mit/ohne Ball, Außenverteidiger rücken auf; keine echte Umformung je Phase | **Struktur je Phase** als Kern-Baustein (z. B. 2-3-5 im Ballbesitz) |
| Vier Phasen + Übergänge (2.2) | Übergänge zentral, nicht nur Ballbesitzwechsel | ✅ Erkennung `phases.js` (Jerome et al. 2024); 🟡 Verhalten je Phase (A1, B1 aus) | weiter wie geplant |
| Pressing als Mannschaftsaktion (2.3) | Auslöser (Rückpass, schlechte Annahme, geschlossener Körper, Seitenlinie, langsamer Querpass), Arten hoch/mittel/tief, Gegenpressing, Mann-/Zonenorientierung, Pressingfalle; kostet Kraft und Konzentration | 🟡 Auslöser `INTENT.trigger`, `BLOCK.hold`, A2 `press` (aus); Mannorientierung fehlt | Auslöser + Pressinghöhe je Stil; **Mann- vs. Zonenpressing** als Stilwert |
| Restverteidigung (2.4) | Absicherung schon im eigenen Ballbesitz planen | ✅ `REST` an | mit Phasen koppeln (Anzahl je Stil) |
| Positionsspiel, Halbräume, 5 Korridore, Überzahlarten (2.5) | numerisch, positionell, qualitativ | 🟡 Korridore (`laneScore`, `WIDE_LANE`), Zwischenlinienraum wird genutzt (Messung 4D) | Halbraum-Besetzung als Stilwert |
| Torwart als Feldspieler (2.6) | Aufbau, Absicherung, getrennte Fähigkeiten | 🟡 `ROLE_PLAY.build`, Torwart als Rückpassstation (B2) | – |
| Fähigkeitsbereiche (3.1) | Technik, Physis, Defensive, Kognition, Offensive, Mentalität, Taktik; Torwart eigen | ✅ Attribute, `mind.js` (Antizipation, Übersicht, Stellungsspiel), Profile | – |
| Spielertypen/Rollen (3.3) | Spielmacher, Box-to-Box, Abräumer, inverser Flügel, Zielspieler, falsche Neun, offensiver/invertierter AV, Raumdeuter, Pressingstürmer; Rollen = Präferenzen, keine Skripte | 🟡 Feinrollen `roleplay.js`, Profile (Wand, Spielmacher …), Einschneiden `habits.js` | invertierter AV, falsche Neun fehlen |
| Persönlichkeit (3.4) | situationsabhängig, keine Pauschalboni | 🟡 Profile, `nerves.js`, `mentality.js` | – |
| Mannschaftsprofil (4.1) | Ballbesitz, Passspiel, Tempo, Pressinghöhe/-intensität, Linie, Breite, Vertikalität, Risiko, Umschalten, Flanken/Dribbling – **voneinander abhängig** (hohe Linie braucht Torwart, Gegenpressing, kurze Abstände) | 🟡 `STYLES` als ~13 unabhängige Zahlen (Ursachenanalyse `FIS-2.0-46`) | **gekoppelte Stilwerte** – deckt sich mit Recherche (Gegenmittel aus Mechanismen) |
| Anpassungen mit Nebenwirkungen (4.2) | Spielstand, Minute, Gegner, Karten, Ermüdung | ✅ KI-Trainer, Aufholjagd `comeback.js`, Führung `LEAD` | Zielkonflikt bei jeder Kern-Stellschraube messen |
| Kennzahlen (5.1–5.3) | xG, xGA, xGOT, xA, xT, PPDA, Field Tilt, progressive Pässe, High Turnovers, VAEP | 🟡 xG `chances.js`, PPDA/hohe Ballgewinne in Messskripten; xT/VAEP fehlen | Messgrößen der Abnahme |
| Glück/Pech (6) | Abfälschung, Pfosten, Abpraller, Ausrutscher, Fehlentscheidung, knappes Abseits | 🟡 Abpraller, Blocks, Pfosten, Torwartfehler, Holperboden | Anteil Zufallstore messen (Bezug 40–50 %, `TAKTIK-KERN-06`) |
| Ermüdung (7.1–7.2) | physisch, neuromuskulär, kognitiv, technisch, mental, situativ; kurzfristig vs. Grundausdauer; positionsabhängig | ✅ Kraft (`STAMINA_FIT`), mentale Ermüdung `MFAT` (aus), müde Form `tiredshape` | Pressingstile müssen Kraft kosten (Klopp: Sprints, nicht km) |
| Zweikämpfe, Flanken, zweite Bälle, Standards (8) | Arten der Duelle; zweiter Ball nach Flanke; Eckvarianten | ✅ weitgehend; 🟡 zweite Bälle (C1, `TAKTIK-KERN-05`) | – |
| Begrenzte Wahrnehmung (10.3) | Spieler übersehen Gegner/Passwege | 🟡 `PERCEPTION` (aus), `PASS_READ` an | – |
| Bewegung ohne Ball bewerten (10.4) | Stürmer zieht IV heraus, Lauf öffnet Außenbahn | 🟡 Läufe `runs.js`, `offball.js` | Wert von Läufen ohne Ball in die Passwahl |
| Nutzenfunktion (10.2) | U(a) = w₁·Raumgewinn + w₂·Sicherheit − w₃·Ballverlustrisiko − w₄·Konterrisiko; Gewichte nach Taktik, Persönlichkeit, Spielstand, Minute, Druck | 🟡 `options.js` hat Raumgewinn, Sicherheit, Passrisiko – **Konterrisiko fehlt** | Konterrisiko (wo verliere ich den Ball, wie viele hinter dem Ball) als Term; Gewichte je Phase/Stil |
| Mehrstufige Architektur (10.1) | Kontext → Taktik-Gehirn → Team-KI → Spieler-KI → Physik → Auswertung | ✅ FIS-2.0-Architektur (`context.js`, `intent.js`, `ai/team.js`, `ai/decide.js`) | Taktik-Kern = „Tactical Brain“ |

## 3. Sieben Qualitätsszenarien (Kap. 11.1) – Abnahmeszenarien für den Kern

| Szenario | Erwartetes Verhalten | Messung im Spiel |
|---|---|---|
| Dominanz ohne Ertrag | Ballbesitzteam findet gegen tiefen Block kaum Lösungen, verliert durch Konter | Kurzpass/Positionsspiel gegen Mauern: hoher Ballbesitz, wenige Großchancen, Niederlagen möglich |
| Pressing gegen Ballbesitz | Ballverluste und Umschaltmomente entstehen | Pressing gegen Kurzpass: hohe Ballgewinne, Tore nach Ballgewinn |
| Der Außenseiter | Schwächere Mannschaft verteidigt diszipliniert, nutzt Standards, kann glücklich gewinnen | Außenseiter-Quote ~0,40–0,45 (Remis = ½), Anteil Standardtore |
| Das offene Spiel | Hohe Linien → Tiefenläufe, Eins-gegen-eins, Konter | Offensiv gegen Offensiv: mehr Tore, mehr Steilpässe |
| Die Schlussphase | Zurückliegendes Team erhöht Druck, führendes verteidigt und kontert | Ballbesitz/Schüsse nach Spielstand ab 75 % der Spielzeit |
| Unterzahl | Rote Karte verändert Organisation, Räume, Belastung | vorhanden (V5); mit Kern neu prüfen |
| Taktischer Schlagabtausch | Trainer reagieren aufeinander | KI-Trainer wählt Gegenmittel (Abnahme 5) |

Diese Szenarien ergänzen die Abnahme in `TAKTIK-KERN-01` (Punkte 1–8) und werden mit dem Kern als Messskripte/Tests gebaut.

## 4. „Nicht verhandelbar“ (Kap. 14) – Prüfliste

Keine geskripteten Ergebnisse · keine künstlichen Ballbesitz-/Schussstatistiken · kein identisches Verhalten aller Spieler · keine
dauerhaft starren Formationen · keine perfekte Spielerintelligenz · keine deterministische Chancenverwertung · keine unbegrenzte
Ausdauer · keine isolierte Spieler-KI ohne kollektive Koordination. Heute verletzt: „dauerhaft starre Formationen“ (keine
Umformung je Phase) und teilweise „identisches Verhalten“ (Spielweisen unterscheiden sich kaum, `TAKTIK-KERN-03/04`).

## 5. Was sich daraus für die Reihenfolge ergibt

1. Gekoppelte Stilwerte statt unabhängiger Zahlen (Kap. 4.1) – Grundlage für Gegenmittel aus Mechanismen.
2. Struktur je Phase (2-3-5 / 4-4-2-Block) als Kern-Baustein (Kap. 2.1).
3. Konterrisiko in der Entscheidung (Kap. 10.2) – verbindet Ballsicherung (B) und Restverteidigung.
4. Mann- vs. Zonenpressing als Stilwert (Kap. 2.3; Recherche: Bielsa/Gasperini, Atalanta gegen Leverkusen).
5. Sieben Szenarien + Ergebnisverteilung als Abnahme.

Die Quellenliste des Papiers (Kap. 15) nennt Rechercheanker (u. a. Forcher et al. 2021/2023 zu Gegenpressing und Restverteidigung,
Decroos et al. 2020 VAEP, Holzmeister & Johannesson 2025 Können und Glück); laut Papier vor Verwendung im Original zu prüfen.
