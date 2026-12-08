# FIS 2.0 – Abgleich am Fachkompendium

Stand 2026-12-08. Nutzerauftrag 2026-12-08: nach dem Strang „Spielerrollen und Positionen“ am Kompendium entlang prüfen, was das Spiel
schon kann und was fehlt – als Weg zum Masterprompt (`docs/FIS-2.0-MASTERPROMPT.md`, Folgeaufträge `docs/FIS-2.0-FOLGEAUFTRAEGE.md`).
Fortschreibung von `docs/FIS-2.0-01-ARCHITEKTUR.md` Abschnitt 12 (Stand Schritt 5) und des Ist-Audits (`docs/FIS-2.0-00-AUDIT.md`).

**Regel (ROADMAP):** Das Kompendium ist kein Bauauftrag. Je Kapitel: Gibt es das schon? Wo? Wie gut (gemessen)? Was fehlt? Kein zweites
System neben einem vorhandenen. Umsetzung nur auf Nutzerentscheid, mit fachlichem Nachweis (beobachtbares Verhalten, Messgröße).

Bewertung: **da** (an und wirksam), **gebaut, aus** (Schicht vorhanden, gemessen ohne Gewinn oder vom Nutzer aus), **teilweise**,
**fehlt**. Berichtsnummern = `docs/FIS-2.0-NN-*.md`.

## Teil 1: Kapitel 1–4 (Entscheidung, Ebenen, Formation, Raum)

### Kapitel 1 – Entscheidungsfindung, Wahrnehmung, Antizipation

| Kompendium | Stand im Code | Bewertung |
|---|---|---|
| 1.1 Entscheidung aus der Situation: Passweg, Erreichbarkeit durch Gegner, Anschlussaktion, Risiko | `src/sim/options.js` `choosePassTarget` (Passweg, Abfangrisiko `passRisk` mit Laufzeit des Gegners), `src/sim/ai/decide.js` aiDecide (Schuss, Flanke, Steilpass `throughTarget` mit Laufduell, Ablage, Doppelpass), Stil-Risiko `styleOf.risk` | **da** – Entfernung ist nicht das einzige Maß. Anschlussaktion (was macht der Empfänger danach) fehlt. |
| 1.1 Keine allwissende KI | Ohne `PERCEPTION` sieht jeder alles | **gebaut, aus** – siehe 1.2 |
| 1.2 Wahrnehmungsmodell: Entfernung, Blickrichtung, Sichtbehinderung, Bewegung, Spieltempo, Reaktionszeit, Übersicht, Erfahrung | `src/sim/perception.js` `PERCEPTION` (Sichtfeld 200°, Reichweite 25–55 m nach Übersicht, Schulterblick-Takt, Gedächtnis 2 s, Übersehen `miss`, Verdeckung `block`, eigener Zufall); Teil 2: `decide` (ob gepasst wird), `rush` (Druck kürzt Bedenkzeit) | **gebaut, aus** (Bericht 06): Pressing wirkt damit auf 5er/7er (Passquote des Gegners −3…−5 Punkte), auf 9er/Großfeld nicht; Übersicht gut/schwach kaum sichtbar. Erfahrung als eigener Faktor fehlt (kein Attribut; ableitbar aus Alter/Niveau). |
| 1.2 Weniger Zeit unter Druck | `PERCEPTION.rush`; `PRESS_RESIST` (Bericht 14) | **gebaut, aus** |
| 1.3 Antizipation: wahrgenommen / erwartet / eingetreten | `ANTICIPATE` (`src/sim/ai/support.js`, **an**): Abpraller – hinlaufen, wo man den Ball zuerst erreicht. `LINE_TRAP.antic` (Kette liest den Pass, Bericht 17, **aus**). `RUN_TIMING` (Stürmer schätzt die Linie). Zweite Bälle nach Kopfball/Klärung über `ANTICIPATE` | **teilweise** – nur nach dem Ereignis (Abpraller) und an der Abseitslinie. Ein getrennter Zustand „erwartete Entwicklung“ (z. B. wahrscheinlicher Passempfänger aus der Körperstellung, Start in die Tiefe) fehlt. |

Gemessene Befunde dazu: Mit vollem Wissen wird fast jeder Ballempfänger sofort angelaufen (Großfeld 47 % der Pässe mit Gegner < 2 m,
echt etwa 10,5 % unter Druck; Bericht 36). Wahrnehmung allein senkte das nicht.

### Kapitel 2 – Drei Ebenen und ihre Verbindung

| Kompendium | Stand im Code | Bewertung |
|---|---|---|
| 2.1 Player AI (wahrnehmen, erwarten, Aufgabe, Optionen, Wahl, Ausführbarkeit) | `src/sim/ai/decide.js` (Entscheidung), `src/sim/actions.js` (Ausführung mit Streuung aus Technik, Druck, Müdigkeit, Boden), `src/sim/options.js` | **da**, Wahrnehmung aus (1.2). Entscheidung und Ausführung beim Pass getrennt (Bericht 06), beim Schuss/Dribbling zum Teil vermischt. |
| 2.2 Gruppenebene: Doppelpass, Dritter Mann, Pressinggruppe, Überzahl am Flügel, Absicherung des AV, IV–6er, Kette | `src/sim/combos.js` (Doppelpass, Ablage mit Lauf, Rückpass in den Rückraum – **da**), `src/sim/coord.js` (Aufgaben mit Dauer), `ai/team.js` (Jäger, Absicherer, zweiter Presser, `LINES` Kette – **da**), `INTENT.lane` (Passweg zustellen, **aus**), `WING_PLAY` (Flügel, **aus**), `ROLE_PLAY.fb`/`.six` | **teilweise** – Dritter-Mann-Lauf fehlt als eigenes Muster; Überladen eines Flügels ohne Gewinn gemessen (Bericht 22/34). |
| 2.3 Team AI: System, Philosophie, Pressinghöhe, Breite, Tiefe, Tempo, Risiko, Umschalten, Anpassung | `src/sim/tactics.js` (Systeme, Stile), `src/sim/plan.js` (`styleOf`: press, line, width, risk, tempo, channel …), Befehle (`commands.js`), KI-Trainer (`aicoach.js`), Umschalten über Spielphasen `INTENT` (aus) | **da** für Ausrichtung und Anpassung (KI-Trainer, Vorlagen, Umschalten im Spiel). Spielphasen als eigener Zustand gebaut, aus (Bericht 05). |
| 2.4 Rückmeldung Spieler → Mannschaft (verlorener Zweikampf, vorgerückter AV, Überforderung) | `m.lostAt` (Ballverlust → kurz „raus“, `caughtUp`), Absicherung bleibt hinten bei vorrückendem AV (`staysBack`), KI-Trainer reagiert auf Spielstand und Statistik | **teilweise** – Rückmeldung wirkt nur über die Lage (wer steht wo), nicht als Ereignis an die Mannschaftsabsicht (Neubewertung nach überspielter Linie fehlt). |

### Kapitel 3 – Grundordnung, dynamische Formation, Abstände

| Kompendium | Stand im Code | Bewertung |
|---|---|---|
| 3.1 Formation als Ausgangspunkt, Strukturen je Phase (3-2-5 im Aufbau, 4-1-4-1 gegen den Ball …) | `src/sim/formation.js`, `src/sim/ai/support.js` `anchor` (Höhe nach Ballposition, Stil, Ballbesitz; AV rückt auf `overlap`, Stürmer lauern/fallen, Mittelfeld vor den Ball), Feinrollen `src/sim/roles.js` (**da**, alle Formate) | **teilweise** – die Form verschiebt sich mit dem Ball, aber es gibt keine benannten Phasen-Strukturen (Aufbau-Dreierkette, abkippender 6er). `ROLE_PLAY.six` (6er tiefer, **an**), `ROLE_PLAY.build` (IV breit beim Torwart, **aus**). |
| 3.2 Position nach Rolle interpretieren (AV breit/hinterlaufen/einrücken/absichern; ZM zwischen den Linien, zweiter Ball, Passweg) | Rollen wirken über Grundrolle (def/mid/fwd) und Feinrolle (`roleOf`, Bericht 27); AV-Aufrücken `overlap`/`fb`; Passweg zustellen `INTENT.lane` | **teilweise** – AV-Einrücken, 10er zwischen den Linien und gezieltes Attackieren zweiter Bälle fehlen als Rollenverhalten; Mittelfeld-Läufe gebaut, ohne Wirkung (Bericht 35). |
| 3.3 Abstände, Kompaktheit, Breite, Tiefe in Balance | Stil `compact`, `width`, `line`; `LINES` (Kette), Breite im Ballbesitz `STRETCH`; Messung `qa-fis` C (Kompaktheit) | **da** als Stellgrößen und messbar; Abstand vorderster–hinterster Verteidiger 6,0 m (Bericht 39). |

### Kapitel 4 – Raumkontrolle

| Kompendium | Stand im Code | Bewertung |
|---|---|---|
| 4.1/4.2 Raum dynamisch: Entfernung, Geschwindigkeit, Richtung, Beschleunigung, Reaktion, Körperstellung, Zeit bis Ballankunft | `src/sim/space.js` `SPACE` (Ankunftszeit mit Tempo, Richtung, Reaktion 0,15–0,45 s; `support` Freilaufen, `options` Passwahl) – **gebaut, aus** (Bericht 08: abgefangene Pässe nicht weniger; Freilaufen +1–2,5 Punkte Passquote, +12 % Rechenzeit). Außerdem: Laufduell beim Steilpass (`throughTarget`), Abfangrisiko (`passRisk`) und Abpraller (`ANTICIPATE`) rechnen Ankunftszeiten – **da** | **teilweise** – das Prinzip „wer kommt zuerst hin“ ist an drei Stellen da, ein gemeinsames Raummodell ist gebaut, aber aus. |
| 4.2 Raumwert nach Lage (eigener Strafraum ≠ gegnerischer Halbraum) | Freilaufen bewertet Punkte nach Abstand zu Gegnern und Ball (`supportSpot`), `ATTACK_SET` Strafraum-Bonus (aus) | **teilweise** – kein durchgehender Raumwert (z. B. Gefahr je Zone). |
| 4.3 Lokal statt Vollfeld; deterministisch, performant, messbar | `space.js` rechnet nur Kandidatenpunkte; deterministisch (bitgleich geprüft) | **da** (als Bauweise) |

**Fazit Teil 1:** Entscheidungen, Mannschaftsebene und Formation sind da und messbar. Die drei großen Bausteine aus Kapitel 1 und 4 –
Wahrnehmung, Antizipation als eigener Zustand und ein gemeinsames Raummodell – sind gebaut (`PERCEPTION`, `SPACE`) oder angefangen
(`ANTICIPATE`), aber aus, weil sie bisher keinen messbaren Gewinn brachten. Fehlend: Dritter-Mann-Lauf, benannte Phasen-Strukturen
(Aufbau mit Dreierkette), erwartete Entwicklung als eigener Zustand, Rückmeldung als Ereignis an die Mannschaftsabsicht.

## Teil 2: Kapitel 5–9 (Angriff ohne Ball, Pass, Verteidigen, Umschalten, Kette und Abseits)

### Kapitel 5 – Bewegungen ohne Ball, Überzahl, Kombinationen

| Kompendium | Stand im Code | Bewertung |
|---|---|---|
| 5.1 Mehr als „zurück zur Position“ | `src/sim/ai/support.js` `supportSpot` (Freilaufen: freien Punkt suchen, zugestellte Punkte neu wählen, `SUPPORT_FREE` **an**), Abseitslinie halten (`RUNS` **an**) | **da** |
| 5.2 Entgegenkommen | Stürmer „lässt sich fallen“ (`dropK`, Stil `fwdDrop`), Ablage-Wand (`combos.js` layoff) | **da** |
| 5.2 Tiefenlauf | Lauern an der Linie (`lurking`), Start in die Tiefe (`RUN_TIMING.depth` **an**), Steilpass mit Laufduell (`throughTarget`), tiefer Zielpunkt `DEEP_PASS` (**an**, Großfeld) | **da** |
| 5.2 Hinterlaufen | AV rückt auf (`overlap`), `ROLE_PLAY.fb` (**aus**, kaum Wirkung, Bericht 27) | **teilweise** – nur abhängig vom Engagement des Stils |
| 5.2 Diagonallauf, Unterlaufen, Gegenbewegung, Bindungslauf | – | **fehlt** als eigene Laufart |
| 5.2 Rückraumbewegung | Rückpass in den Rückraum (`combos.js` cutback, `cutbackMate`) | **teilweise** – der Pass ist da, ein gezielter Lauf in den Rückraum nicht |
| 5.2/5.5 Dritter-Mann-Lauf | – | **fehlt** (Doppelpass und Ablage sind Zwei-Mann-Muster) |
| 5.3 Freilaufziele unterscheiden (Ballnähe, Winkel, Raum öffnen, binden, Tiefe, Absicherung) | Freilaufen bewertet Abstand zu Gegnern, Ball und Passweg; Absicherung über `staysBack`/Absicherer | **teilweise** – ein Ziel (frei sein); „Raum öffnen“ und „Gegner binden“ fehlen |
| 5.4 Überladung, Überzahl, Dreiecke | Stil `focus`/`channel` (Angriffsseite), `WING_PLAY` (**aus**, Bericht 22/34: mehr Ballbesitz außen, weniger Tore), Überzahl-Wertung im Pressing (`docs/FIS-2.0-12-UEBERZAHL.md`, **aus**, ohne Wirkung) | **teilweise** |
| 5.5 Kombinationen über `combos.js` | Doppelpass, Ablage mit Lauf, Rückpass in den Rückraum, Bandenpass (Halle); Messung `tests/combos.test.js` | **da**; Steil-Klatsch-Tief und Seitenverlagerung als Muster fehlen (Seitenverlagerung entsteht nur über die Passwahl: Großfeld 3,5–4,3 % der Pässe im geordneten Angriff) |

### Kapitel 6 – Passspiel und Entscheidungsqualität

| Kompendium | Stand im Code | Bewertung |
|---|---|---|
| 6.1 Empfänger-Bewegung, Passweg, Gegner-Tempo, Druck, Zeit, Anschluss, Aufgabe, Ertrag | `options.js` (Vorhalt auf die Laufrichtung des Empfängers, Passweg, `PASS_SAFETY` mit Laufzeit der Gegner – **an**), Stil-Risiko, Rückpass bei Druck (`CARRY_PASS`, `CARRY_SAFE.lay` **an**) | **da** bis auf die Anschlussaktion |
| 6.2 Bewertung mehrdimensional | `choosePassTarget`: Erreichbarkeit, Passweg, Druck am Empfänger, Raumgewinn (nach vorn), Risiko | **da**; „taktischer Nutzen“ nur über Stil-Gewichte |
| 6.3 Entscheidung und Ausführung trennen | Pass: Ziel in `options.js`, Ausführung mit Streuung in `actions.js` `pass` (**da**, Bericht 06). Verfallende geplante Pässe behoben (`POSSESS.exec` **an**, Bericht 28). Übersehen nur mit `PERCEPTION` (**aus**). Zu spät/zu früh: Bedenkzeit `decideTimer` je Spieler | **da** für den Pass; Schuss und Flanke wählen und führen im selben Schritt aus |

Gemessen (Bericht 28/36): 2,0–2,6 Pässe je geordnetem Ballbesitz auf dem Großfeld (Opta 2,84–5,1 je Spielzug), Passquote „ausgewogen“
63–67 %. Ursache für die kurzen Ballbesitze ist vor allem der Dauerdruck (Kapitel 7).

### Kapitel 7 – Verteidigen und Pressing

| Kompendium | Stand im Code | Bewertung |
|---|---|---|
| 7.1/7.2 Druck, Deckung, Balance, Kompaktheit | `src/sim/ai/team.js`: Jäger (Druck), Absicherer (`cover`), Zonen und Manndeckung, Kette `LINES` (**da**) | **da** |
| 7.2 Passwegkontrolle | `INTENT.lane` (**aus**, Bericht 05: Passweg besetzt, aber kein Ballgewinn mehr) | **gebaut, aus** |
| 7.2 Gemeinsames Verschieben | Zonen folgen dem Ball (`anchor`, Stil `cover`/`COVER_SHIFT`) | **da** |
| 7.3 Rollen in der Pressingaktion (angreifen, absichern, Passweg, verschieben) | Jäger + Absicherer + zweiter Presser (**da**); Passweg (`lane`, **aus**); Aufgaben mit Dauer `coord.js` | **teilweise** |
| 7.4 Pressingauslöser | `INTENT.trigger` (Rückpass, langsamer Pass, Seitenlinie, Rücken zum Spielfeld, schlechte Annahme – **aus**, Bericht 11: Verhalten ändert sich, Ertrag nicht); Kette rückt nach Rückpass auf (`LINES.step` **an**) | **gebaut, aus** |
| 7.4 „Pressing muss nicht immer“ – Grunddruck nach Stil und Zone | `PRESS_BASE` (**aus**, Bericht 13), Mittelfeldblock `BLOCK` (**aus**, Bericht 24/36: realistischer Druck, aber deutlich weniger Tore; Nutzerentscheid 2026-12-08) | **gebaut, aus** – **Hauptabweichung:** Großfeld 47 % der Pässe mit Gegner < 2 m (echt etwa 10,5 % unter Druck) |
| 7.5 Pressinghöhe, Reaktion auf überspielte Linie | Stil `pressZone` (hoch/mittel), Kette `line`; Neuordnung nach überspielter Linie nur über die Lage | **teilweise** |

### Kapitel 8 – Umschalten

| Kompendium | Stand im Code | Bewertung |
|---|---|---|
| 8.1 Nach Ballgewinn: vorwärts, Konter, sichern, verlagern – je nach Unordnung des Gegners | Konter entstehen ohne eigene Schicht (Großfeld: Ballgewinn gegen ungeordneten Gegner im Angriffsdrittel → 14 % Tor, `transdiag`); `TRANSITION` (sichern, Läufe, Blick nach vorn – **aus**, Bericht 18: ohne Gewinn) | **da** (als Ergebnis), Schicht **gebaut, aus** |
| 8.2 Nach Ballverlust: Gegenpressing / Verzögern / Rückzug / Absichern | `INTENT.counterpress` mit `duel` und `choose` (Lage, eigene Überzahl, Stil – **aus**, Bericht 05/07); ohne Schicht: wer vor dem Ball stand, ist kurz „raus“ (`caughtUp`), der Nächste verzögert als Jäger | **gebaut, aus** |
| 8.3 Keine starre Reaktion | `counterpress.choose` (aus) | **gebaut, aus** |

Gemessen (Bericht 37): Die meisten Tore fallen kurz nach Ballgewinnen (Großfeld 66 % ≤ 10 s); eigene Ballverluste im Aufbau gegen
ungeordnete Abwehr bringen etwa 1 Tor je Spiel. Seit `BUILD_SAFE.gk` (**an**) fallen Verluste nach kurzem Abstoß weg.

### Kapitel 9 – Abwehrkette, Abseitsfalle, Abseitsregel

| Kompendium | Stand im Code | Bewertung |
|---|---|---|
| 9.1 Herausrücken, Fallenlassen, Verschieben, Übergaben, Tiefensicherung, Abstände | `LINES` (gemeinsame Linie, fällt bei ungestörtem Ballführenden, rückt nach Rückpass auf – **an**), Absicherer, Zonen-Übergabe über die Zuordnung je Schritt | **da**; Befund (Bericht 39): Kettenspieler stehen im Mittel 6,6 m vor ihrem Linienziel, die Linie fällt nicht vorausschauend; `LINE_DROP` (**aus**, ohne Wirkung) |
| 9.2 Abseitsfalle mit Timing, Wahrnehmung, Fehlern | `LINE_TRAP` (**an**: Kette rückt beim Pass heraus, einzelne reagieren verspätet `lag`), `antic` (**aus**, Bericht 17), Angreifer schätzen die Linie falsch `RUN_TIMING.misjudge` (**an**) | **da** |
| 9.3 IFAB Regel 11: Stellung beim Spielen des Balls, aktive Beteiligung, bewusstes Spielen gegen Abfälschen/Parade, Ausnahmen | `src/sim/offside.js` `OFFSIDE_LAW` (**an**): Stellung beim Pass, Direktspiel aus der Abseitsstellung, Abpraller nach Schuss/Kopfball, nur bewusstes Spielen hebt auf (nicht Abfälschen/Parade), Eingreifen ohne Ballberührung (Gegner angreifen, Sicht), Ausnahmen Einwurf/Abstoß/Ecke | **da** – „absichtliche Torverhinderung“ (deliberate save) wird wie Parade behandelt; Schiedsrichter übersieht 15 % (Bezirksliga ohne Assistenten, `MISS`) |

**Fazit Teil 2:** Angriffsbewegungen, Passwahl, Grundverteidigung, Kette und Abseitsregel sind da. Gebaut, aber aus: Passwegkontrolle,
Pressingauslöser, Gegenpressing-Wahl, Umschalt-Schicht, Mittelfeldblock – sie ändern das Verhalten, nicht den Ertrag. Fehlend:
Dritter-Mann-Lauf, Diagonal-, Unter-, Gegen- und Bindungslauf, Steil-Klatsch-Tief, Seitenverlagerung als Muster, vorausschauendes
Fallen der Kette. Die größte gemessene Abweichung ist der Dauerdruck (Kapitel 7.4).

## Teil 3: Kapitel 10–13 (Einzelspieler, Fehler, Ermüdung und Psyche, Torwart)

### Kapitel 10 – Einzelspielerintelligenz und Spielertypen

| Kompendium | Stand im Code | Bewertung |
|---|---|---|
| 10.1 Gleiche Lage, andere Entscheidung (Technik, Tempo, Ausdauer, Übersicht, Antizipation, Taktik, Risiko, Erfahrung, Persönlichkeit, Verfassung) | Attribute (Technik, Passen, Schießen, Kopfball, Zweikampf, Tempo, Ausdauer, Torwart) wirken auf Ausführung und Wahl (Schussreichweite, Dribbling, Steilpass-Sicht); Spielintelligenz `src/sim/mind.js` (Antizipation, Übersicht, Stellungsspiel – `MIND` **aus**, Nutzerentscheid 2026-11-27: ohne Vorteil gemessen); Profile und Merkmale (`profiles.js`, `src/data/traits.js`); Kraft wirkt auf Tempo und Streuung | **teilweise** – Fähigkeiten wirken vor allem auf die Ausführung; Übersicht/Antizipation als Entscheidungsfaktor sind gebaut, aber aus. Erfahrung ist kein eigener Wert. |
| 10.2 Spielertypen | `src/sim/profiles.js` (9 Profile): Spielmacher (4 Stellen im Code), Kämpfer (3), Sprinter (3), Einzelkämpfer/Solist (6), Ruhepol (2), Ballmagnet, Mannschaftsspieler, Nervös, Zweite Luft (je 1); Merkmale (`traits.js`, 13: z. B. Gutes Auge, Kopfballungeheuer, Strammer Schuss, Ruhe am Ball, Ex-Profi); Gewohnheiten (`habits.js`: starker Fuß, „zieht nach innen“) | **teilweise** – Spielmacher, Sprinter, Solist, Mannschaftsspieler, Nervös/Ruhepol da. **Fehlen:** Techniker, Pressingspezialist, Abräumer, Kreativer, Unerfahrener (Kompendium 10.2); Profile mit nur 1 Stelle im Code (Ballmagnet, Mannschaftsspieler, Nervös) wirken schwach. |
| 10.2 Keine starren Skripte | Profile verschieben Wahrscheinlichkeiten (z. B. Solist: mehr Dribbling, längere Bedenkzeit), keine festen Abläufe | **da** |
| 10.3 Fähigkeit und Entscheidung trennen | Pass: Entscheidung `options.js` / Ausführung `actions.js` (Bericht 06); Übersicht übersieht Optionen nur mit `MIND`/`PERCEPTION` (**aus**) | **teilweise** – bei ausgeschalteter Wahrnehmung sieht jeder gleich gut; nur die Ausführung unterscheidet. |

### Kapitel 11 – Fehler und Zufall

| Kompendium | Stand im Code | Bewertung |
|---|---|---|
| 11 Fehlerarten (erster Kontakt, Fehlpass, falsche Laufentscheidung, verspätete Reaktion, überhasteter Abschluss, verlorener Zweikampf, Fehleinschätzung, Abstimmung, Druck) | Annahme: verunglückte Ballkontakte (`grip` aus Technik, Kraft, Merkmal; holpriger Boden `HUMAN.underFoot`); Pass/Schuss: Streuung aus Technik, Druck (`pressureChaos`, Profil Nervös), Müdigkeit, Boden, Wetter; Zweikampf aus Zweikampf/Technik/Kraft (`contest`, `strength.js`); Verunsicherung nach vergebener Großchance und Torwartpatzer (`src/sim/nerves.js` `HUMAN` **an**) | **da** für technische Fehler; Entscheidungs- und Wahrnehmungsfehler (falsche Lauf-/Lageeinschätzung) nur mit `MIND`/`PERCEPTION` (**aus**) bzw. an der Abseitslinie (`RUN_TIMING.misjudge` **an**) |
| 11.1 Fehler kausal statt beliebig | Streuung hängt an Technik, Druck, Kraft, Boden, Körperstellung (Drehung beim Schuss) | **da** |
| 11.2 Entscheidung und Ausführung getrennt auswertbar | Nicht gemessen: keine Kennzahl „gute Entscheidung, schlecht ausgeführt“ | **fehlt** als Messung |
| 11 Keine Comeback-Mechanik, keine versteckten Boni | (1) `src/sim/mentality.js`: nach Anschlusstreffer/Ausgleich in der 2. Hälfte mit Chance 0,6 ein Kraftschub für das aufholende Team (Quelle: Laufleistung hängt vom Spielstand ab, Lago-Peñas 2012; Werte Spielwerte). (2) `src/sim/bonus.js` „verdeckte Boni“ (nur Stärkemodell 3): Weltklasse-Spieler in engen Schlussphasen genauer, Führungsspieler beruhigen, Star wird enger gedeckt. (3) Heimvorteil `src/sim/skill.js` `HOME_EDGE` (Nutzerentscheid V3 2026-11-29: Wirkweg Platzgewöhnung, Bonus auf die Werte der Gastgeber) | **zu prüfen** – (1) ist eine Comeback-Regel im Sinn von Kompendium 11.2 (gilt für jedes aufholende Team); (2) sind situationsabhängige Spielerboni, nicht ergebnisabhängig, aber „verdeckt“; (3) ist ein vom Nutzer gewählter, realer Effekt. Alle drei zur Nutzerentscheidung vorlegen. |

### Kapitel 12 – Ermüdung und psychologische Einflüsse

| Kompendium | Stand im Code | Bewertung |
|---|---|---|
| 12.1 Körperliche Ermüdung aus Belastung (Sprints, Richtungswechsel, Wege, Pressing, Zweikämpfe) | `src/sim/actions.js`: Kraft sinkt mit Tempo und Sprint (`drain`, Platz `STAMINA_DRAIN`, Hitze, tiefer Boden, Ausdauer, Merkmale Pferdelunge/Raucher, Anführer); wirkt auf Höchsttempo (72–100 %), Streuung (`fatigue`), Ballkontrolle (`grip`), Zweikampf der Verteidiger (`FATIGUE_DEF` **aus**), Rückweg nach Ballverlust | **da** für Tempo und Technik; Richtungswechsel und Zweikämpfe kosten keine eigene Kraft; Konzentration/Reaktion nicht an die Kraft gebunden |
| 12.2 Mentale Ermüdung (mild) | – | **fehlt** |
| 12.3 Selbstvertrauen, Nervosität, Druck, Spielstand, Spielzeit, Fehler, Erfolge, Erfahrung | Profile Nervös/Ruhepol, Ergebnisdruck in der Schlussphase und „Zittern“ nach Anschlusstreffer (`mentality.js`), Verunsicherung nach Fehlern (`nerves.js`), Form/Moral der Karriere | **da** (subtil, über Streuung) |

### Kapitel 13 – Torwart

| Kompendium | Stand im Code | Bewertung |
|---|---|---|
| 13 Position zu Ball und Tor, Winkel, Distanz, Flanken, Rückpässe, Raum hinter der Abwehr, Standards | `src/sim/ai/keeper.js`: Winkel verkürzen auf der Linie Ball–Tormitte, Stellung nach Distanz (`keeperSweep` stance), Herauslaufen ins 1-gegen-1 (bis 18 m, `duelFrom`), Flanken abfangen/fausten (`KEEPER_CLAIM`), Elfmeter raten, bei der letzten Ecke mit nach vorn; Rückpass mit dem Fuß (sofort weg, kurz oder lang) | **da** |
| 13.1 Nicht auf der Linie kleben | Stellung 0,8–2,5 m vor dem Tor je nach Ballabstand, Herauslaufen bis 5,5 m | **da** |
| 13.2 Halten, festhalten, ablenken, herauslaufen, fausten, eröffnen, Tempo herausnehmen | Paraden (`save`, `catch`, `punch`), Abwurf/Abstoß kurz oder weit (`openMate`, `BUILD_SAFE.gk` **an**: kurz nur bei 8 m Platz), Ball halten bis 3 s | **da**; Raum hinter hoher Linie absichern (mitspielen) nur über Herauslaufen beim 1-gegen-1 |
| 13.2 Entscheidung und Ausführung trennen | Herauslaufen (Entscheidung) und Parade (Ausführung mit Torwartwert, Reaktion, Distanz) getrennt | **da** |

Gemessen (Bericht 40): Paradenquote 77,5 % (beste Premier-League-Torhüter 73,5–82,4 %), 50 % der Schüsse aufs Tor (PL etwa 45–50 %);
Schüsse aus 11–25 m gehen zu oft rein. Nutzerentscheid 2026-12-08: so lassen.

**Fazit Teil 3:** Fehler entstehen kausal aus Technik, Druck, Kraft und Boden; Torwart und Ermüdung sind da. Spielertypen sind zur Hälfte
da; es fehlen Techniker, Pressingspezialist, Abräumer, Kreativer, Unerfahrener (nur aus vorhandenen Werten ableiten, keine neuen
Attribute). Die Spielintelligenz (`MIND`) ist gebaut, aber aus. Mentale Ermüdung fehlt. **Zur Entscheidung:** Kraftschub nach
Anschlusstreffer (`mentality.js`), verdeckte Boni (`bonus.js`) und Heimvorteil gegen das Verbot in Kompendium 11.2 prüfen.

## Teil 4: Kapitel 14–18 (Architektur, Messung, Grundsätze, Kontrollliste, Szenarien)

### Kapitel 14 – Simulation, Zeitsteuerung, Architektur

| Kompendium | Stand im Code | Bewertung |
|---|---|---|
| 14.1 Simulation in `src/sim`, Darstellung in `src/render`, keine Render-KI | `src/sim` importiert three.js nicht (geprüft: 0 Dateien); die Darstellung liest den Spielzustand | **da** |
| 14.2 Ebenen strategisch / taktisch / situativ / motorisch, abgestimmte Takte | strategisch: Stil, System, KI-Trainer (`aicoach.js`, `switches.js`); taktisch: `ai/team.js` updateTactics je Schritt (60 Hz); situativ: `ai/decide.js` mit Bedenkzeit `decideTimer`; motorisch: `actions.js` | **da**; die Mannschaftsabsicht (`INTENT`, eigener Takt) ist gebaut, aber aus |
| 14.3 Ereignisse lösen Neubewertung aus (Ballgewinn, -verlust, Pass, Annahme, Abpraller, Durchbruch, überspielte Linie, Wechsel) | Ballverlust (`m.lostAt`), Pass (`m.pass`, Pressingauslöser beim Pass), Abpraller (`ANTICIPATE`), Rückpass (`LINES.step`), Auswechslung/Systemwechsel (Rollen neu, `roleOf` alle 2 s) | **teilweise** – „überspielte Pressinglinie“ und „Durchbruch“ lösen nichts aus |
| 14.4 Determinismus, eine RNG-Quelle, keine Abhängigkeit von FPS | `src/core/rng.js`; fester Schritt 1/60 s; Wahrnehmung mit eigenem Zufall (Entscheid E1); Prüfsumme 8 Plätze × 2 Seeds bei jeder Schicht (bitgleich); `qa-fis` H; Golden-Fingerabdrücke | **da** |

### Kapitel 15 – Messgrößen und Datenklassifikation

| Kompendium | Stand | Bewertung |
|---|---|---|
| 15.1 Angriff: Pässe je Ballbesitz, Passquote, unter Druck, vertikal, überspielte Linien, Kombinationen, Doppelpass, Dritter Mann, Tiefenläufe, Überladung, Verlagerung, Ballverluste, Chancenqualität | `src/sim/analytics.js` (Pässe, angekommen, unter Druck, Packing, überspielte Mannschaftsteile, xG, xA); `qa-fis` (Pässe je Ballbesitz, Passquote, Druck); Messwerkzeuge dieses Strangs (`posdiag`: vertikal/quer/zurück, Verlagerung, Steilpässe; `throughdiag`; `tests/combos.test.js`: Doppelpass, Ablage, Rückraum) | **da** bis auf Dritter Mann (es gibt die Aktion nicht) und Überladung |
| 15.2 Verteidigung: Pressingaktionen, Auslöser, Ballgewinne, überspielte Pressinglinien, Kompaktheit, Abstände, zugelassene Passoptionen, Zweikämpfe, Fehler, Raumverteidigung | `qa-fis` D (Pressing, hohe Ballgewinne, PPDA-artig), C (Kompaktheit), `analytics.js` Zweikämpfe; `linediag`, `kettediag`, `recvdiag` (Druck) | **da**; „zugelassene Passoptionen“ und „erfolgreiche Raumverteidigung“ fehlen |
| 15.3 Umschalten: Reaktionszeit, Gegenpressing, Konter, Rückzug, Verlust kurz nach Gewinn | `qa-fis` F (Zeit bis Gegendruck, Rückgewinn < 5 s, Abschluss < 10 s), `transdiag` (Ballgewinn je Zone, weg < 3 s, Schuss < 10 s, Tor < 15 s), `builddiag` | **da** |
| 15.4 Einzeln: Entscheidungsqualität, Ausführung, Wahrnehmungsfehler, Antizipation, Laufwege, Positionsdisziplin, Zweikampf, Fehler, Ermüdung | `qa-fis` A (Klasse), `roldiag` (je Feinrolle: Position, Laufweg, Aktionen), Spielerbewertung | **teilweise** – Entscheidungsqualität getrennt von der Ausführung und Wahrnehmungsfehler werden nicht gemessen |
| 15.5 MEASURED / DERIVED / MODELED | `analytics.js` (`src` je Feld), `qa-fis` (° / * Kennzeichen), Berichte mit Spielwert / hergeleitet / Modell / Quelle | **da** |

Vergleich mit echten Werten nach dem Maßstab je Tor oder je Schuss bzw. je 10 Minuten (`docs/FIS-2.0-33-MASSSTAB.md`).

### Kapitel 16 – Grundsätze

| Grundsatz | Stand |
|---|---|
| 1 Keine Allwissenheit | **verletzt, solange `PERCEPTION` aus ist** (gebaut, Bericht 06) |
| 2 Keine perfekten Entscheidungen | **teilweise** – Ausführung streut, Entscheidungsfehler nur mit `MIND`/`PERCEPTION` (aus); Stürmer schätzen die Linie falsch (an) |
| 3 Keine starren Laufskripte | **eingehalten** (Läufe aus Lage, Rolle und Stil) |
| 4 Keine statischen Formationen | **eingehalten** (Anker verschieben sich mit Ball und Stil) |
| 5 Keine Balltrauben | **eingehalten** (ein Jäger, Absicherer, Freilaufen auf Abstand) – Dauerdruck auf den Ballführenden (Kapitel 7) |
| 6/7 Team und Player nicht isoliert | **eingehalten** (Aufträge je Schritt, Spieler entscheiden selbst) |
| 8 Keine reine Distanzlogik | **eingehalten** (Laufzeiten bei Pass, Steilpass, Abpraller) |
| 9 Keine pauschalen Fehler | **eingehalten** |
| 10 Keine künstlichen Ergebnisse | **zu prüfen** – Kraftschub nach Anschlusstreffer, verdeckte Boni, Heimvorteil (Kapitel 11) |
| 11 Keine doppelten Systeme | **eingehalten** (neue Schichten erweitern Vorhandenes; ausgeschaltete Schichten bleiben im Code, E5) |
| 12 Keine Render-KI | **eingehalten** |
| 13 Keine unbegründete Komplexität | **teilweise** – viele ausgeschaltete Schichten im Code (E5: bleiben); Rechenzeit gemessen (`qa-fis` I) |
| 14 Keine unbelegten Behauptungen | **eingehalten** (Spielwert / hergeleitet / Modell / Quelle) |
| 15 Keine abgeschwächten Tests | **eingehalten** (Teständerungen nur mit Nutzerzustimmung, Grenzen unverändert oder breiter gemessen) |

### Kapitel 17 – Kontrollliste

| Bereich | Erwartung | Stand |
|---|---|---|
| Wahrnehmung | begrenzte Information | gebaut, aus |
| Antizipation | wahrscheinliche Entwicklung erkennen | teilweise (Abpraller, Abseitslinie) |
| Player AI | eigene Entscheidungen | da |
| Team AI | kollektive Ziele | da (Stil, Befehle, KI-Trainer); Phasen-Absicht gebaut, aus |
| Tactical Coordination | Gruppenaktionen abgestimmt | teilweise (Doppelpass, Ablage, Pressing zu zweit; Dritter Mann fehlt) |
| Dynamische Formation | Grundordnung verändert sich | teilweise (verschiebt sich, keine Phasen-Strukturen) |
| Raumkontrolle | dynamisch bewertet | teilweise (Laufzeit-Prinzip an drei Stellen; `SPACE` aus) |
| Freilaufen | Optionen schaffen und nutzen | da |
| Kombinationsspiel | abgestimmte Anschlussaktionen | da (`combos.js`), ohne Dritter Mann / Steil-Klatsch-Tief |
| Passspiel | Raum, Risiko, Druck | da |
| Pressing | attackieren, sichern, Passwege | teilweise (Passweg aus); Dauerdruck |
| Abwehrkette | gemeinsam verschieben, sichern | da (Linie fällt nicht vorausschauend) |
| Umschalten | Reaktion auf Gewinn und Verlust | da als Ergebnis; Schichten aus |
| Individuelle Profile | erkennbar unterschiedlich | teilweise (9 Profile, 5 Typen fehlen) |
| Technische Ausführung | Fähigkeiten wirken | da |
| Ermüdung | Belastung wirkt | da (körperlich); mental fehlt |
| Torwart | eigene Logik | da |
| Analytics | messbar | da |
| Determinismus | reproduzierbar | da |

### Kapitel 18 – Validierungsszenarien

| Szenario | Messung heute | Stand |
|---|---|---|
| A Kurzpass gegen hohes Pressing | `qa-fis` D | gemessen; Pressing wirkt kaum auf den Gegner (Dauerdruck überall) |
| B Umschalten nach Ballgewinn | `qa-fis` F, `transdiag` | gemessen |
| C Gegenpressing nach Ballverlust | `qa-fis` F (Zeit bis Gegendruck, Rückgewinn), `INTENT.counterpress` (aus) | gemessen; „wann nicht mehr sinnvoll“ nur mit `choose` (aus) |
| D Angriff gegen tiefen Block | `qa-fis` B („mauern“), `posdiag`, `widediag` | gemessen; Breite da, Halbräume/Überladung schwach |
| E Abwehrkette gegen Tiefenläufe | `linediag`, `kettediag`, `throughdiag`, Abseits `tests/offsidelaw.test.js` | gemessen |
| F Spielertypen | `qa-fis` A (Klasse eines Spielers), `roldiag` | teilweise (Typen-Vergleich je Profil fehlt) |
| G Ermüdung | – | **fehlt** als Szenario |
| H Mannschaftstaktiken | `qa-fis` B, D | gemessen |

## Gesamtübersicht und Vorschlag

**Da und wirksam:** Entscheidungen aus der Lage, Passwahl mit Risiko, Freilaufen, Steilpass mit Laufduell (tief in den Strafraum auf
dem Großfeld), Kombinationen aus `combos.js`, Grundverteidigung (Jäger, Absicherer, Zonen, Kette), Abseitsfalle mit Fehlern,
IFAB-Abseits, Torwart, kausale technische Fehler, körperliche Ermüdung, Psyche über Streuung, Determinismus, Messrahmen.

**Gebaut, aber aus** (gemessen ohne Gewinn oder vom Nutzer aus): Wahrnehmung `PERCEPTION`, Raummodell `SPACE`, Spielintelligenz `MIND`,
Mannschaftsabsicht `INTENT` (Gegenpressing-Wahl, Passweg, Pressingauslöser), Umschalten `TRANSITION`, Mittelfeldblock `BLOCK`,
`PRESS_BASE`, `PRESS_RESIST` und die Schichten aus dem Rollenstrang (Bericht 41).

**Fehlt:** Dritter-Mann-Lauf und Steil-Klatsch-Tief; Diagonal-, Unter-, Gegen- und Bindungslauf; Seitenverlagerung als Muster;
benannte Phasen-Strukturen (z. B. Aufbau mit Dreierkette); Antizipation als eigener Zustand (erwartete Entwicklung); Neubewertung nach
überspielter Linie; vorausschauendes Fallen der Kette; Spielertypen Techniker, Pressingspezialist, Abräumer, Kreativer, Unerfahrener;
mentale Ermüdung; Messung der Entscheidungsqualität getrennt von der Ausführung; Szenario G (Ermüdung).

**Nutzerentscheid 2026-12-08 zu Kompendium 11.2 / Grundsatz 10:** Alle drei bleiben.
- (1) Kraftschub nach Anschlusstreffer: ein mentaler Schub (man will unbedingt den Ausgleich), also ein psychologischer Faktor nach
  Kompendium 12.3 (Spielstand, Erfolgserlebnis), keine künstliche Comeback-Mechanik. Die Gegenseite reagiert ebenfalls: Das führende
  Team kann nervös werden (`mentality.js` „Zittern“, gedämpft durch Ruhepol und Führungsspieler) oder abgezockt bleiben – über
  Ballbesitz oder Konter. Ob „abgezockt“ heute als Verhalten sichtbar ist (z. B. KI-Trainer stellt auf Ball halten/Konter um), ist für
  den Folgeauftrag 3 (Persönlichkeit, Druck) vorgemerkt.
- (2) Verdeckte Boni (`bonus.js`) und (3) Heimvorteil (`skill.js` `HOME_EDGE`): bleiben.

**Beobachtung über alle Kapitel:** Mehrere fachlich richtige Schichten (Wahrnehmung, Gegenpressing-Wahl, Pressingauslöser, Block,
Passweg) ändern das Verhalten, aber nicht den Ertrag – meist wegen des Dauerdrucks: Fast jeder Ballführende ist bedrängt, und die
meisten Tore fallen nach Ballgewinnen. Weniger Druck kostete in jeder Messung Tore. Dieser Zielkonflikt (Realismus beim Druck gegen
Torzahl) ist die zentrale offene Frage für die Folgeaufträge 2 (Team Intelligence) und 5 (Pressing und Defensivorganisation).

**Vorschlag für die Folgeaufträge** (Reihenfolge laut Masterprompt, nach Nutzerfreigabe):
1. Folgeauftrag 1 (Architektur): Konzept `docs/FIS-2.0-01-ARCHITEKTUR.md` mit diesem Abgleich fortschreiben – kein Neubau.
2. Folgeauftrag 3 (Player Intelligence) vor 2: Wahrnehmung und Spielintelligenz sind gebaut; zuerst klären, warum sie nicht wirken
   (Test A: Spielmacher sieht mehr), dann einschalten – das ist Grundsatz 1 (keine Allwissenheit).
3. Folgeauftrag 4 (Raum, Laufwege, Kombinationen): Dritter Mann und fehlende Laufarten in `combos.js` / `ai/support.js`.
4. Folgeauftrag 5 (Pressing): Dauerdruck – nur zusammen mit einer Lösung für die Torzahl (Nutzerentscheid nötig).
