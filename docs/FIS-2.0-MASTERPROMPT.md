# FIS 2.0 – Masterprompt (Wortlaut)

Nutzerauftrag 2026-12-03, unverändert abgelegt. Dazu kommen 8 Folgeaufträge (noch nicht übergeben).
Einordnung: `ROADMAP.md` Abschnitt 1. Erster Schritt: Phase 0 (Ist-Audit, nur lesen), danach Freigabe.

---

MASTER PROMPT – SUNDAY LEAGUE FOOTBALL INTELLIGENCE SYSTEM (FIS) 2.0
Entwicklung einer realistischen Mannschafts-KI und Einzelspieler-KI für eine dynamische 3D-Fußballsimulation
Repository: https://github.com/MrPavian/sunday-league
Projektziel: Eine möglichst realistische, taktisch glaubwürdige und individuell differenzierte Fußballsimulation entwickeln, in der Mannschaften als taktische Einheiten funktionieren und einzelne Spieler eigenständig, situationsabhängig und entsprechend ihrer Fähigkeiten handeln.
Projektcharakter: Grundlegende Weiterentwicklung der bestehenden Simulation. Kein Neubau.
TEIL A – VISION UND ZIELSETZUNG
1. Die Vision
Sunday League soll eine Fußballsimulation werden, in der man tatsächlich Fußball sieht.
Nicht 22 Figuren, die unabhängig voneinander dem Ball hinterherlaufen.
Nicht eine Ansammlung geskripteter Spielzüge.
Nicht eine Simulation, bei der jeder Spieler dieselben Entscheidungen trifft und sich nur die Erfolgswahrscheinlichkeit unterscheidet.
Das Ziel ist eine lebendige Fußballwelt, in der:

* Mannschaften unterschiedliche Spielphilosophien besitzen.
* Taktische Anweisungen das kollektive Verhalten verändern.
* Einzelspieler eigene Entscheidungen treffen.
* Spieler unterschiedliche Fähigkeiten und Persönlichkeiten besitzen.
* Gute Spieler Situationen früher erkennen.
* Schlechte Spieler Fehler machen.
* Spieler miteinander kommunizieren und sich koordinieren.
* Räume geschaffen, besetzt und verteidigt werden.
* Spielzüge dynamisch entstehen.
* Pressing als Mannschaftsleistung funktioniert.
* Abwehrketten aufeinander abgestimmt sind.
* Glück und Pech organisch entstehen.
* Die 3D-Darstellung die tatsächliche Simulation widerspiegelt.

Die Simulation soll Fußball in unterschiedlichen Leistungsniveaus abbilden können: vom einfachen Freizeitfußball über Kreisklasse und Kreisliga bis zur Bezirksliga und höheren Spielklassen.
Die Unterschiede müssen sich nicht nur in den Spielerwerten zeigen, sondern vor allem im Verhalten auf dem Platz.
2. Das zentrale Architekturprinzip
TEAM AI UND PLAYER AI SIND GLEICHWERTIGE SYSTEME.
Sie müssen miteinander kommunizieren und sich gegenseitig beeinflussen.
Die Mannschaft entwickelt gemeinsame taktische Ziele.
Der Einzelspieler interpretiert diese Ziele aus seiner eigenen Perspektive und setzt sie entsprechend seiner Fähigkeiten um.
Die Mannschaft darf nicht jede Aktion diktieren.
Der Einzelspieler darf nicht isoliert von der Mannschaft agieren.
Es entsteht ein kontinuierlicher Kreislauf:

1. Mannschaft entwickelt eine taktische Absicht.
2. Spieler erhalten Rollen und Aufgaben.
3. Spieler nehmen ihre Umgebung individuell wahr.
4. Spieler treffen eigene Entscheidungen.
5. Spieler führen Aktionen aus.
6. Das kollektive Verhalten verändert sich.
7. Die Mannschaft passt ihre taktischen Absichten an.

Das ist die Grundlage des gesamten FIS-Systems.
TEIL B – BESTEHENDE TECHNISCHE GRUNDLAGE
3. Repository und Architektur
Vor jeder Implementierung das gesamte Repository untersuchen.
Besonders wichtige Dateien und Bereiche:

* `src/sim/match.js`
* `src/sim/ai.js`
* `src/sim/actions.js`
* `src/sim/ball.js`
* `src/sim/players.js`
* `src/sim/formation.js`
* `src/sim/tactics.js`
* `src/sim/plan.js`
* `src/sim/offside.js`
* `src/sim/profiles.js`
* `src/sim/habits.js`
* `src/sim/analytics.js`
* `src/sim/matchlog.js`
* `src/sim/combos.js`
* `src/sim/situations.js`
* `src/sim/mind.js`
* `src/render/MatchView.js`
* `src/render/player/`
* `src/core/rng.js`
* `tests/`
* `scripts/`
* `docs/`

Diese Liste ist nicht abschließend.
Weitere relevante Dateien selbstständig identifizieren.
Verbindliche technische Anforderungen

* JavaScript ES Modules.
* Vite.
* three.js.
* Bestehende deterministische Simulation.
* Fester Simulationsschritt mit 60 Hz.
* Vorhandene RNG-Architektur.
* Bestehende Spielstands- und Speicherformate.
* Bestehende Spielmodi.
* Bestehende Match-Analytics.
* Bestehende Tests und Audit-Skripte.

Die Simulation darf three.js nicht importieren oder benötigen.
Die Render-Schicht darf keine eigenen Fußballentscheidungen treffen.
Die Match-Engine bleibt die einzige Quelle der Wahrheit.
Keine parallele Match-Engine entwickeln.
Keine unnötigen externen KI-Bibliotheken einführen.
Keine Machine-Learning-Architektur als Voraussetzung einführen.
Neue Module nur dann erstellen, wenn dadurch eine nachvollziehbare funktionale Trennung entsteht.
Bestehende Mechaniken möglichst weiterentwickeln.
4. Analysepflicht
Erstelle vor Änderungen eine vollständige Bestandsaufnahme.
Für jede gewünschte Funktion dokumentieren:

* Existiert bereits?
* Wo ist sie implementiert?
* Wie funktioniert sie?
* Welche Attribute und Zustände nutzt sie?
* Welche anderen Systeme beeinflussen sie?
* Welche Probleme sind bekannt?
* Welche Tests existieren?
* Was fehlt für den gewünschten Realismus?

Bestehende Mechaniken nicht erneut implementieren, nur weil sie noch nicht perfekt sind.
Insbesondere `ai.js` gründlich analysieren. Das Modul ist umfangreich und enthält bereits viele relevante Systeme.
Vor einem Refactoring müssen die bestehenden Abhängigkeiten verstanden werden.
TEIL C – NEUE KI-ARCHITEKTUR
5. Die sechs Hauptkomponenten
Das FIS soll logisch aus sechs Funktionsbereichen bestehen:
5.1 Match Context
Enthält die für Entscheidungen relevanten Spielsituationen:

* Ballposition und Ballbewegung.
* Ballbesitz.
* Spielerpositionen.
* Spielerzustände.
* Gegnerdruck.
* Spielphase.
* Spielstand.
* Restspielzeit.
* Formation.
* Taktische Vorgaben.
* Ereignisse.
* verfügbare Räume.

Keine zweite Speicherung der Match-Wahrheit einführen.
5.2 Team Intelligence
Verantwortlich für:

* Mannschaftsstrategie.
* Spielphasen.
* kollektive Positionierung.
* taktische Rollenverteilung.
* Angriffsmuster.
* Pressingstrategie.
* Defensivorganisation.
* Umschalten.
* taktische Anpassungen.

5.3 Player Intelligence
Verantwortlich für:

* individuelle Wahrnehmung.
* Antizipation.
* individuelle Rolleninterpretation.
* Entscheidungsfindung.
* Laufwege.
* technische Möglichkeiten.
* Persönlichkeit.
* taktische Disziplin.
* individuelle Fehler.

5.4 Tactical Coordination
Verantwortlich für:

* Aufgabenverteilung.
* Abstimmung zwischen Mitspielern.
* Laufwegkoordination.
* Vermeidung doppelter Aufgaben.
* Unterstützung und Absicherung.
* kollektives Verschieben.

5.5 Action Evaluation
Bewertet die konkreten Handlungsoptionen:

* Pass.
* Dribbling.
* Schuss.
* Flanke.
* Rückpass.
* Freilaufen.
* Tackling.
* Pressing.
* Abschirmen.
* Ballhalten.

Die Entscheidung und die technische Ausführung müssen getrennt bleiben.
5.6 Movement Execution
Setzt die Entscheidung physisch um:

* Beschleunigung.
* Bremsen.
* Richtungswechsel.
* Körperstellung.
* Laufgeschwindigkeit.
* Ballkontakte.
* Animationen.

Die vorhandene Bewegungsphysik aus `actions.js` ist dabei die Grundlage.
TEIL D – TEAM AI
6. Mannschaftsintelligenz
Die Team AI muss die Mannschaft als zusammenhängendes taktisches System verstehen.
Sie besitzt eine gemeinsame Spielphilosophie und reagiert auf die aktuelle Situation.
6.1 Taktische Identität
Folgende Spielphilosophien berücksichtigen:

* Ballbesitzfußball.
* Kurzpassspiel.
* Positionsspiel.
* Direktes Spiel.
* Konterfußball.
* Flügelspiel.
* Hohes Pressing.
* Gegenpressing.
* Mittelfeldpressing.
* Tiefes Verteidigen.
* Kompaktes Verteidigen.

Vorhandene Spielstile aus `tactics.js` integrieren.
Keine parallelen Spielstildefinitionen einführen.
6.2 Spielphasen
Unterscheide:

1. Eigener Ballbesitz.
2. Gegnerischer Ballbesitz.
3. Umschalten nach Ballgewinn.
4. Umschalten nach Ballverlust.

Jede Spielphase verändert die taktischen Prioritäten.
6.3 Dynamische Mannschaftsformationen
Die Grundformation ist nur die Ausgangsstruktur.
Die tatsächliche Formation verändert sich dynamisch.
Beispiele:

* 4-3-3 wird im Aufbau zu 3-2-5.
* 4-2-3-1 wird im Angriff zu 2-3-5.
* 4-3-3 verteidigt als 4-1-4-1.
* 4-2-3-1 presst als 4-2-4.
* Eine Mannschaft zieht sich bei Führung in einen kompakten Block zurück.

Diese Strukturen sind dynamische Verhaltensmuster, keine starren Positionen.
6.4 Kollektive Raumkontrolle
Die Mannschaft muss:

* Räume öffnen.
* Räume besetzen.
* Räume absichern.
* Überzahl erzeugen.
* Unterzahl vermeiden.
* Gegenspieler aus Positionen ziehen.
* Passwege öffnen.
* Passwege schließen.
* Kompaktheit herstellen.
* Räume zwischen Mannschaftsteilen kontrollieren.

6.5 Mannschaftliche Aufgabenverteilung
Die Team AI soll Aufgaben vergeben, nicht jede Bewegung vorschreiben.
Beispiele:

* Ballführer unterstützen.
* Raum hinter dem Ball sichern.
* Flügel überladen.
* Tiefenläufe ermöglichen.
* Strafraum besetzen.
* Pressing absichern.
* Abwehrkette koordinieren.

Die Spieler dürfen Aufgaben situativ verändern, wenn die Situation es sinnvoll macht.
TEIL E – PLAYER AI
7. Individuelle Fußballintelligenz
Jeder Spieler muss ein eigenständiges Verhalten besitzen.
Die Player AI darf nicht einfach die Entscheidungen der Team AI übernehmen.
Sie interpretiert die taktischen Aufgaben individuell.
7.1 Individuelle Wahrnehmung
Entwickle ein Perception Model.
Ein Spieler soll relevante Informationen unterschiedlich gut erkennen.
Berücksichtigen:

* Übersicht.
* Antizipation.
* Konzentration.
* Erfahrung.
* Körperstellung.
* Blickrichtung.
* Entfernung.
* Gegnerdruck.
* Sichtbehinderungen.
* Spielsituation.

Ein guter Spielmacher erkennt früh mehrere Passmöglichkeiten.
Ein Spieler mit geringer Übersicht erkennt möglicherweise nur die naheliegende Option.
Keine künstliche Allwissenheit.
Die Wahrnehmung muss deterministisch reproduzierbar sein.
7.2 Individuelle Entscheidungsfindung
Ein Spieler bewertet mögliche Aktionen anhand seiner Wahrnehmung.
Die Entscheidung wird beeinflusst durch:

* individuelle Fähigkeiten.
* Position.
* Rolle.
* Persönlichkeit.
* taktische Aufgabe.
* Gegnerdruck.
* Spielstand.
* Erfahrung.
* Fitness.
* Zeitdruck.

Die Entscheidung muss von der technischen Ausführung getrennt sein.
Beispiel:
Ein Spieler erkennt einen guten Steilpass und versucht ihn, besitzt aber nicht die Passqualität, um ihn zuverlässig auszuführen.
Ein anderer Spieler erkennt den Pass gar nicht.
Ein dritter erkennt ihn, entscheidet sich aber bewusst für einen sicheren Rückpass.
7.3 Individuelle Persönlichkeiten
Vorhandene Profile aus `profiles.js` und Gewohnheiten aus `habits.js` weiterentwickeln.
Spielertypen:

* Spielmacher.
* Techniker.
* Sprinter.
* Pressingspezialist.
* Abräumer.
* Mannschaftsspieler.
* Solist.
* Ballmagnet.
* Ruhepol.
* Nervöser Spieler.
* Kreativer Spieler.
* Taktisch disziplinierter Spieler.
* Unerfahrener Spieler.
* Kopfballspieler.
* Strafraumstürmer.
* Falsche Neun.

Profile müssen tatsächlich das Verhalten verändern.
Nicht nur Erfolgswahrscheinlichkeiten.
7.4 Individuelle taktische Disziplin
Spieler reagieren unterschiedlich auf taktische Vorgaben.
Ein disziplinierter Spieler hält seine Position.
Ein kreativer Spieler erkennt gelegentlich alternative Lösungen.
Ein unerfahrener Spieler verlässt möglicherweise seine Position zur falschen Zeit.
Ein Solist vernachlässigt gelegentlich die bessere Mannschaftsoption.
Die Team AI muss auf diese Unterschiede reagieren können.
7.5 Individuelle Spielqualität
Spieler müssen unterschiedliche technische und taktische Fähigkeiten besitzen.
Vorhandene Attribute nutzen und nur bei nachgewiesenem Bedarf erweitern.
Mögliche abgeleitete Fähigkeiten:

* Erster Kontakt.
* Ballkontrolle.
* Übersicht.
* Antizipation.
* Entscheidungsqualität.
* Passvariabilität.
* Pressingresistenz.
* Stellungsspiel.
* Spiel ohne Ball.
* Laufwegtiming.
* Balance.
* Konzentration.
* Beidfüßigkeit.

Keine unnötige Aufblähung der Spielerdaten.
TEIL F – TEAM UND PLAYER KOORDINATION
8. Die Wechselwirkung beider Systeme
Dies ist einer der wichtigsten Entwicklungsschwerpunkte.
Die Team AI und die Player AI müssen sich gegenseitig beeinflussen.
Beispiel: Angriff über rechts
Die Team AI möchte eine Überzahl erzeugen.

* Außenverteidiger soll hinterlaufen.
* Flügelspieler hält Breite.
* Achter besetzt den Halbraum.
* Sechser sichert ab.

Die Player AI entscheidet individuell:
Der Flügelspieler erkennt eine Eins-gegen-eins-Situation und versucht ein Dribbling.
Der Achter erkennt eine Lücke und startet in den Strafraum.
Der Außenverteidiger erkennt, dass das Dribbling noch läuft, und passt seinen Lauf an.
Der Sechser bleibt hinter dem Ball.
Die Situation entwickelt sich dynamisch.
Beispiel: Verteidigung
Der Gegner spielt auf seinen Flügelspieler.
Die Team AI entscheidet sich für ein Pressing nach außen.
Der Außenverteidiger attackiert.
Der Flügelspieler arbeitet zurück.
Der Sechser schließt den Passweg ins Zentrum.
Der Innenverteidiger sichert den Raum hinter dem Außenverteidiger.
Ein schlechter Außenverteidiger könnte zu früh attackieren und dadurch einen Raum öffnen.
Die Mannschaft muss auf diesen Fehler reagieren.
Beispiel: Taktische Abweichung
Ein Stürmer soll die gegnerische Abwehrkette beschäftigen.
Er erkennt jedoch, dass der gegnerische Sechser frei steht.
Er lässt sich fallen und bietet sich an.
Das ist eine sinnvolle individuelle Abweichung.
Ein anderer Stürmer bleibt möglicherweise zu weit vorne und isoliert sich.
Beide Verhaltensweisen müssen möglich sein.
TEIL G – SPEZIALSYSTEME
9. Raum- und Druckmodell
Ein deterministisches, leichtgewichtiges Pitch-Control-Modell entwickeln.
Berücksichtigen:

* Position.
* Geschwindigkeit.
* Bewegungsrichtung.
* Beschleunigung.
* Reaktionszeit.
* Antizipation.
* Reichweite.
* Gegnerdruck.
* Passweg.
* Raumwert.

Nicht jeden Punkt des Spielfelds permanent berechnen.
Lokale relevante Räume und mögliche Passziele bevorzugt bewerten.
10. Freilaufen und Laufwege
Unterstützen:

* Entgegenkommen.
* Tiefenläufe.
* Diagonalläufe.
* Hinterlaufen.
* Unterlaufen.
* Gegenbewegungen.
* Dritter-Mann-Läufe.
* Rückraumläufe.
* Bindungsläufe.
* Halbraumläufe.

Spieler dürfen nicht dieselben Räume besetzen.
Laufwege müssen auf die tatsächliche Spielsituation reagieren.
11. Pressing und Gegenpressing
Pressingauslöser:

* Rückpass.
* Rückpass zum Torwart.
* schlechte Ballannahme.
* langsamer Pass.
* Annahme mit dem Rücken zum Spielfeld.
* Ball an der Seitenlinie.
* fehlende Anspielstationen.
* technischer Fehler.

Koordination:

* erster Spieler attackiert.
* zweiter Spieler sichert.
* dritter Spieler schließt Passwege.
* Mannschaft verschiebt.
* Abwehrlinie passt sich an.

Pressingresistenz individuell entwickeln.
12. Abwehrkette und Abseitsfalle
Die vorhandene `LINES`-Mechanik weiterentwickeln.
Die Abwehr muss:

* gemeinsam vorrücken.
* gemeinsam zurückfallen.
* Abstände halten.
* Gegenspieler übergeben.
* Räume absichern.
* Laufwege antizipieren.
* Abseitsfallen situativ einsetzen.

Die Abseitsfalle darf scheitern.
Die individuelle Qualität der Verteidiger und Angreifer beeinflusst Timing und Erfolg.
Die IFAB-Regel 11 vollständig berücksichtigen.
Abseitsposition und tatsächliches Abseitsvergehen unterscheiden.
13. Angriff und Kombinationen
Dynamische Kombinationen ermöglichen:

* Doppelpass.
* Dritter Mann.
* Seitenverlagerung.
* Flügelüberladung.
* Halbraumkombination.
* Steil-Klatsch-Tief.
* Gegenbewegung.
* Rückraumspiel.
* Konter.
* kontrollierten Spielaufbau.

Die vorhandene `combos.js` integrieren und verbessern.
Keine konkurrierende Kombinationsengine bauen.
14. Zweite Bälle und Antizipation
Spieler müssen Abpraller und zweite Bälle antizipieren.
Berücksichtigen:

* Torwartparaden.
* Pfosten und Latte.
* geblockte Schüsse.
* Kopfballverlängerungen.
* abgefälschte Pässe.
* Befreiungsschläge.
* geklärte Flanken.

Die Spieler sollen sich bereits vor dem Abpraller sinnvoll positionieren.
15. Individuelle Fehler und Unvorhersehbarkeit
Glück und Pech müssen aus der Situation entstehen.
Beispiele:

* schlechter erster Kontakt.
* Fehlpass.
* misslungener Abschluss.
* Stolpern.
* falsche Entscheidung.
* unglücklicher Abpraller.
* Torwartfehler.
* Pfostenschuss.
* überraschend gelungene Einzelaktion.

Einflussfaktoren:

* Fähigkeit.
* Druck.
* Fitness.
* Konzentration.
* Erfahrung.
* technische Schwierigkeit.
* Untergrund.
* Wetter.

Keine pauschalen Ergebnisboni.
Keine künstlichen Comeback-Mechanismen.
16. Torwartintelligenz
Torwartverhalten erweitern:

* Positionierung.
* Winkelverkürzung.
* Herauslaufen.
* Strafraumkontrolle.
* Flankenverhalten.
* Abpraller.
* Eins-gegen-eins.
* Mitspielen.
* Absicherung einer hohen Abwehrlinie.

Torwartfähigkeiten müssen das tatsächliche Verhalten verändern.
17. Physische und psychische Faktoren
Ermüdung beeinflusst nicht nur Laufgeschwindigkeit.
Auch:

* Konzentration.
* Reaktionszeit.
* Entscheidungsqualität.
* taktische Disziplin.
* technische Ausführung.
* Pressingbereitschaft.
* Zweikampfverhalten.

Erfahrung, Nervosität und Selbstvertrauen sollen das Verhalten beeinflussen, ohne künstliche Ergebnismanipulation.
TEIL H – 3D-DARSTELLUNG
18. Simulation und Darstellung
Die Render-Schicht bleibt strikt von der Simulation getrennt.
Die 3D-Ansicht muss das tatsächliche Verhalten zeigen.
Erweitere vorhandene Animationen nur dort, wo die Simulationsmechanik es erfordert.
Beispiele:

* Körperstellung bei Ballannahme.
* Unterschiedliche Ballkontrolle.
* Drehungen.
* Tempowechsel.
* Beschleunigung.
* Abbremsen.
* Dribbling.
* Abschirmen.
* Körpertäuschungen.
* Zweikämpfe.
* Grätschen.
* Flanken.
* Kopfball.
* Stolpern.
* Reaktion auf Ballverlust.

Gute und schlechte Spieler sollen auch visuell unterscheidbar sein.
Keine rein optischen Aktionen, die nicht zur Simulationsentscheidung passen.
TEIL I – MESSUNG UND QUALITÄTSSICHERUNG
19. Analytics
Die vorhandene Analytics-Architektur erweitern.
Messgrößen:

* Pässe pro Ballbesitzphase.
* Passquote.
* Passquote unter Druck.
* erfolgreiche Kombinationen.
* erfolgreiche dritte-Mann-Aktionen.
* Laufwege.
* erfolgreiche Tiefenläufe.
* geschaffene Räume.
* Raumkontrolle.
* Ballverluste.
* gewonnene zweite Bälle.
* Pressingauslöser.
* Pressingerfolg.
* überspielte Mannschaftsteile.
* Abstände der Mannschaftsteile.
* individuelle Fehler.
* Chancenqualität.
* Umschaltgeschwindigkeit.

Kennzahlen sauber kennzeichnen:

* MEASURED: direkt gemessen.
* DERIVED: nachvollziehbar abgeleitet.
* MODELED: durch ein Modell geschätzt.

Keine Kennzahlen als gemessene Realität darstellen, wenn sie nur modelliert wurden.
20. Verbindliche Vergleichstests
Mindestens folgende Testgruppen:
Test A – Unterschiedliche individuelle Klasse
Gleiche Mannschaft, gleiche Formation, gleicher Seed.
Nur einen Spieler durch einen Spieler mit deutlich anderen Fähigkeiten ersetzen.
Prüfen, ob sich das Verhalten nachvollziehbar verändert.
Test B – Unterschiedliche Mannschaftstaktik
Zwei Mannschaften mit identischen Spielern, aber verschiedenen Spielphilosophien.
Prüfen, ob tatsächlich unterschiedliche Spielweisen entstehen.
Test C – Unterschiedliche taktische Disziplin
Identische Mannschaften mit unterschiedlichen Disziplinwerten.
Prüfen, ob die Mannschaft unterschiedlich gut auf taktische Aufgaben reagiert.
Test D – Pressing
Hohes Pressing gegen Kurzpassspiel und gegen direktes Spiel.
Prüfen, ob die taktischen Wechselwirkungen plausibel sind.
Test E – Spielstärke
Schwache gegen starke Mannschaft.
Prüfen, ob sich Unterschiede in Technik, Übersicht, Bewegung und Entscheidungsqualität zeigen.
Test F – Umschalten
Ballgewinn und Ballverlust in unterschiedlichen Spielfeldzonen.
Prüfen, ob Mannschaften angemessen reagieren.
Test G – Spielformate
5er, 7er, 9er und 11er.
Keine Mechanik darf ausschließlich auf Großfeld funktionieren.
Test H – Reproduzierbarkeit
Gleicher Seed und gleiche Eingaben müssen identische Ergebnisse liefern.
Test I – Performance
Vergleich der Simulationslaufzeit vor und nach den Änderungen.
TEIL J – ENTWICKLUNGSABLAUF
21. PHASE 0 – VOLLSTÄNDIGES IST-AUDIT
Ausschließlich analysieren.
Keine Dateien ändern.
Erstelle:

1. Bestandsaufnahme aller vorhandenen KI-Systeme.
2. Abhängigkeitsübersicht.
3. Übersicht vorhandener Player-AI-Funktionen.
4. Übersicht vorhandener Team-AI-Funktionen.
5. Übersicht der Koordinationsmechanismen.
6. Liste fehlender Funktionen.
7. Liste doppelter oder konkurrierender Logiken.
8. Performance-Risiken.
9. Test- und Audit-Infrastruktur.
10. Priorisierte Handlungsempfehlung.

Alle Aussagen mit konkreten Dateiverweisen belegen.
22. PHASE 1 – ARCHITEKTURKONZEPT
Keine Implementierung.
Entwickle:

* endgültige Systemarchitektur.
* Verantwortlichkeiten der Module.
* Datenfluss.
* Update-Zyklen.
* Schnittstellen.
* Perception Model.
* Team Intent.
* Player Intent.
* Tactical Coordination.
* Action Evaluation.
* Messkonzept.

Erkläre, welche bestehenden Module erweitert werden und welche neuen Module wirklich erforderlich sind.
Erstelle eine technische Roadmap.
23. PHASE 2 – TEAM UND PLAYER AI
Implementiere zunächst die grundlegende gegenseitige Kommunikation.
Die beiden Systeme müssen mit den vorhandenen Spielzuständen arbeiten.
Erst die Architektur und die Koordination stabilisieren.
Danach schrittweise die einzelnen Verhaltensmechaniken erweitern.
24. PHASE 3 – SPEZIALSYSTEME
In dieser Reihenfolge:

1. Raumkontrolle.
2. Freilaufen.
3. Passentscheidungen.
4. Pressing.
5. Abwehrkette.
6. Umschalten.
7. Individuelle Aktionen.
8. Fehler und Unvorhersehbarkeit.
9. Torwartintelligenz.
10. Animationen.

Die Reihenfolge darf nach dem Audit angepasst werden, muss aber begründet sein.
25. PHASE 4 – GESAMTINTEGRATION
Alle Komponenten gemeinsam testen.
Prüfen:

* Team AI und Player AI widersprechen sich nicht dauerhaft.
* Keine unnötigen Laufwegkonflikte.
* Keine Ballknäuel.
* Keine unrealistischen Positionswechsel.
* Keine übermäßige Zahl an Einzelaktionen.
* Kein künstlich perfektes Passspiel.
* Keine übertriebene Pressingintensität.
* Keine übermäßige Rechenlast.
* Alle Spielformate funktionieren.

26. PHASE 5 – ABSCHLUSSAUDIT
Durchführen:

* vollständige Tests.
* Build.
* relevante E2E-Tests.
* Match-Audits.
* Langzeitsimulationen.
* Performancevergleich.
* Golden-Vergleich.
* deterministische Wiederholbarkeit.

Dokumentiere die tatsächlichen Ergebnisse.
TEIL K – ARBEITSREGELN FÜR CLAUDE
27. Verbindliche Regeln

1. Nicht alles auf einmal ändern.
2. Vorhandene Mechaniken vollständig verstehen.
3. Keine unnötigen Refactorings.
4. Keine doppelten Systeme.
5. Keine ungetesteten großen Änderungen.
6. Bestehende Spielstände erhalten.
7. Keine Änderung der Spielbalance ohne Messung.
8. Keine Tests abschwächen oder entfernen.
9. Keine künstlichen Torchancen oder Ergebnisboni.
10. Keine versteckte Allwissenheit der Spieler.
11. Keine starren Spielzugskripte.
12. Keine zweite Match-Engine.
13. Keine unnötigen neuen Attribute.
14. Determinismus erhalten.
15. Performance kontinuierlich messen.
16. Alle relevanten Änderungen dokumentieren.

28. Arbeitsweise je Implementierung
Jeder einzelne Auftrag muss folgende Struktur einhalten:
A. Problem
Was soll verbessert werden?
B. Ist-Zustand
Welche bestehende Mechanik ist betroffen?
C. Lösung
Wie soll das Verhalten technisch umgesetzt werden?
D. Änderungen
Welche Dateien werden angepasst?
E. Tests
Welche Tests werden erstellt oder erweitert?
F. Messung
Wie wird die Verbesserung nachgewiesen?
G. Ergebnis
Was hat sich tatsächlich verbessert?
H. Risiken
Welche Wechselwirkungen bleiben?
Erst nach erfolgreicher Prüfung zum nächsten Entwicklungsschritt übergehen.
TEIL L – ABSCHLIESSENDE ZIELDEFINITION
Sunday League soll am Ende ein Fußballspiel zeigen, in dem man die Qualität einer Mannschaft und ihrer einzelnen Spieler tatsächlich erkennt.
Eine technisch starke Mannschaft soll den Ball besser laufen lassen.
Eine taktisch disziplinierte Mannschaft soll Räume gemeinsam verteidigen.
Ein guter Spielmacher soll Situationen erkennen, die andere Spieler übersehen.
Ein schneller Stürmer soll die Abwehr durch intelligente Tiefenläufe vor Probleme stellen.
Ein guter Innenverteidiger soll Gefahren antizipieren.
Ein schwacher Spieler soll Fehler machen können, auch wenn seine Mannschaft taktisch gut organisiert ist.
Ein kreativer Spieler soll überraschende Lösungen finden.
Ein nervöser Spieler soll unter Druck die Kontrolle verlieren können.
Eine Mannschaft soll sich nach Ballverlust gemeinsam verhalten.
Ein Angriff soll aus mehreren aufeinander abgestimmten Entscheidungen entstehen.
Und trotzdem darf ein Spiel jederzeit durch eine unvorhersehbare Einzelaktion entschieden werden.
Das Ziel ist kein perfekter Fußball. Das Ziel ist glaubwürdiger Fußball.
ERSTER ARBEITSAUFTRAG
Beginne ausschließlich mit PHASE 0 – VOLLSTÄNDIGES IST-AUDIT.
Untersuche das aktuelle Repository `MrPavian/sunday-league` vollständig.
Berücksichtige insbesondere die bereits vorhandenen Systeme in `ai.js`, `actions.js`, `combos.js`, `plan.js`, `tactics.js`, `profiles.js`, `habits.js`, `analytics.js` und der Render-Schicht.
Liefere einen ausführlichen, technisch konkreten Audit-Bericht mit:

1. Was bereits gut funktioniert.
2. Was nur teilweise umgesetzt ist.
3. Was fehlt.
4. Wo Doppelstrukturen existieren.
5. Wo die aktuelle Architektur Grenzen hat.
6. Welche Funktionen unbedingt erhalten bleiben müssen.
7. Welche konkreten Erweiterungen den größten Gameplay-Gewinn bringen.
8. Wie Team AI und Player AI am besten integriert werden.
9. Welche Module erweitert und welche gegebenenfalls neu erstellt werden sollten.
10. Einen priorisierten Implementierungsplan.

WICHTIG: Noch keine Dateien ändern, keine Refactorings und keine Implementierung beginnen.
Warte nach der Präsentation des Audit-Berichts auf die Freigabe des nächsten Auftrags.
