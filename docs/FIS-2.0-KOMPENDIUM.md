<!-- Nutzerauftrag 2026-12-03 („Nach dem Masterprompt“), unverändert abgelegt. Fachliche Referenz für FIS 2.0 (docs/FIS-2.0-MASTERPROMPT.md).
     Abgleich mit dem Konzept: docs/FIS-2.0-01-ARCHITEKTUR.md Abschnitt 12. Quellen wie vom Nutzer angegeben. -->

# SUNDAY LEAGUE
# FOOTBALL INTELLIGENCE SYSTEM
## Fachkompendium – Sportwissenschaftliche, taktische und technische Grundlagen

**Version:** 1.0  
**Geltungsbereich:** Team AI, Player AI, Tactical Coordination, Match Simulation und 3D-Matchdarstellung  
**Projekt:** Sunday League  
**Verbindlichkeit:** Fachliche Referenz für alle zukünftigen Arbeiten am Football Intelligence System

---

# 0. Zweck und Verbindlichkeit dieses Kompendiums

Dieses Dokument definiert die fachlichen Grundlagen, nach denen die Fußballintelligenz von Sunday League entwickelt werden soll.

Ziel ist eine Fußballsimulation, in der Mannschaften und einzelne Spieler nachvollziehbar, situationsabhängig, taktisch sinnvoll und individuell unterschiedlich handeln.

Das System soll nicht lediglich Fußballbewegungen imitieren. Es soll die wesentlichen Entscheidungs- und Interaktionsprozesse des Fußballs modellieren.

Dazu gehören:

- individuelle Wahrnehmung und Entscheidungsfindung
- taktische Aufgaben und Rollen
- kollektive Mannschaftsorganisation
- Raumkontrolle und Raumgewinn
- Bewegungen mit und ohne Ball
- Pass- und Kombinationsspiel
- Pressing und defensive Organisation
- Umschaltverhalten
- technische Ausführung und Fehler
- individuelle Fähigkeiten und Persönlichkeit
- Ermüdung und psychologische Einflüsse
- regelkonformes Spielverhalten

**Grundsatz: Fußballintelligenz ist kein einzelner Algorithmus. Sie entsteht aus dem Zusammenspiel von Wahrnehmung, Entscheidung, Handlung, Mitspielern, Gegnern und Spielsituation.**

Dieses Kompendium ist als fachliche Leitlinie zu verstehen, nicht als Aufforderung, sämtliche beschriebenen Mechanismen unabhängig von der vorhandenen Codebasis neu zu implementieren.

Claude muss zunächst die bestehenden Systeme untersuchen und feststellen, welche Prinzipien bereits vorhanden sind, welche unvollständig umgesetzt wurden und wo tatsächliche Lücken bestehen.

---

# 1. Wissenschaftliche Grundlagen der Entscheidungsfindung

## 1.1 Fußballentscheidungen sind situationsabhängig

Ein Fußballspieler entscheidet nicht unabhängig von seiner Umgebung.

Seine Entscheidung wird unter anderem beeinflusst durch:

- Position und Bewegung des Balls
- Positionen und Bewegungen der Mitspieler
- Positionen und Bewegungen der Gegner
- verfügbare Zeit
- verfügbare Räume
- eigene technische und körperliche Fähigkeiten
- Spielphase und taktische Aufgabenstellung
- bisherige Erfahrungen und erkannte Spielsituationen
- körperliche und mentale Verfassung

Eine Passentscheidung kann deshalb nicht allein anhand der Entfernung zum Mitspieler getroffen werden.

Ein Spieler muss beispielsweise beurteilen, ob der Mitspieler anspielbar ist, ob der Passweg offen ist, wie schnell ein Gegner den Raum erreichen kann, ob eine bessere Anschlussaktion existiert und ob das Risiko zur Spielsituation passt.

Die Forschung zur Entscheidungsfindung in Mannschaftssportarten beschreibt verschiedene, teilweise ergänzende Erklärungsansätze:

1. Informationsverarbeitung und Auswahl einer Handlung
2. Erkennen vertrauter Spielsituationen und Handlungsmuster
3. Wahrnehmungs-Handlungs-Kopplung im unmittelbaren Spielgeschehen

Eine systematische Übersichtsarbeit von Ashford, Abraham und Poolton (2021) untersuchte 53 Studien zur Entscheidungsfindung in Mannschaftssportarten. Sie zeigt, dass die Bedeutung dieser Prozesse unter anderem von Komplexität, Vertrautheit, verfügbarer Zeit und situativem Kontext abhängt.

**Quelle:** [Understanding a Player’s Decision-Making Process in Team Sports – Systematic Review, 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8156213/)

### Konsequenz für Sunday League

Die KI darf keine vollständig informierte, allwissende Entscheidungsinstanz sein.

Ein Spieler darf nur solche Informationen berücksichtigen, die er unter den gegebenen Bedingungen plausibel wahrnehmen und verarbeiten kann.

Die Entscheidung muss aus der konkreten Spielsituation entstehen.

## 1.2 Wahrnehmung vor Entscheidung

Die Player AI benötigt ein eigenes Wahrnehmungsmodell.

Es muss mindestens folgende Faktoren berücksichtigen:

- Entfernung zu einem Objekt
- Blick- beziehungsweise Körperrichtung
- Sichtbehinderungen
- relative Bewegung
- Geschwindigkeit des Spiels
- verfügbare Reaktionszeit
- individuelle Wahrnehmungsfähigkeit
- Antizipationsfähigkeit
- Erfahrung und Spielverständnis

Ein Spieler, der mit dem Rücken zum gegnerischen Tor steht, verfügt nicht automatisch über dieselben Informationen wie ein Spieler, der das gesamte Spielfeld vor sich hat.

Ein Spieler unter unmittelbarem Gegnerdruck kann weniger Zeit für die Informationsverarbeitung haben als ein Spieler ohne Druck.

Ein erfahrener Spielmacher kann Bewegungsmuster früher erkennen als ein unerfahrener Spieler.

### Technische Anforderungen

Die Wahrnehmung muss Informationen gewichten und gegebenenfalls unvollständig sein.

Ein mögliches Modell:

`PerceivedSituation = f(Visibility, Distance, BodyOrientation, Movement, TimeAvailable, Awareness, Experience)`

Das ist eine technische Modellierungsentscheidung und keine wissenschaftlich vorgeschriebene Formel.

Die Wahrnehmung muss von der tatsächlichen Spielwelt getrennt bleiben.

Die Match-Engine kennt die tatsächlichen Positionen. Die Player AI erhält dagegen eine individuell begrenzte Wahrnehmung dieser Informationen.

## 1.3 Antizipation

Gute Spieler reagieren nicht ausschließlich auf bereits eingetretene Ereignisse. Sie erkennen wahrscheinliche Entwicklungen.

Beispiele:

- Ein Mittelfeldspieler erkennt, dass ein Pass auf einen Flügelspieler wahrscheinlich ist.
- Ein Verteidiger erkennt, dass ein Stürmer gleich in die Tiefe startet.
- Ein Angreifer erkennt, dass ein Abpraller entstehen könnte.
- Ein Spieler positioniert sich bereits vor einem möglichen Ballverlust für die Anschlussaktion.
- Ein Mittelfeldspieler erkennt eine mögliche zweite-Ball-Situation.

Antizipation darf nicht mit Hellsehen verwechselt werden.

Sie muss auf beobachtbaren Hinweisen beruhen:

- Körperstellung des Ballführenden
- Bewegungsrichtung
- Drucksituation
- Passoptionen
- Spielmuster
- Ballflug und Ballgeschwindigkeit
- Verhalten der beteiligten Spieler

### Technische Konsequenz

Die KI muss zwischen drei Zuständen unterscheiden:

1. Wahrgenommenes Ereignis
2. Erwartete mögliche Entwicklung
3. Tatsächlich eingetretenes Ereignis

Die Antizipation beeinflusst die Positionierung und Handlungsauswahl, darf aber nicht garantieren, dass die Vorhersage richtig ist.

---

# 2. Die drei Ebenen der Fußballintelligenz

Sunday League muss Fußball auf drei miteinander verbundenen Ebenen modellieren.

## 2.1 Individuelle Ebene – Player AI

Die Player AI beantwortet:

- Was nehme ich wahr?
- Was passiert wahrscheinlich als Nächstes?
- Was ist meine aktuelle Aufgabe?
- Welche Handlungen sind möglich?
- Welche Handlung ist für mich sinnvoll?
- Kann ich diese Handlung technisch ausführen?

Sie ist für die individuelle Entscheidung und Ausführung verantwortlich.

## 2.2 Gruppenebene – Tactical Coordination

Die Gruppenebene koordiniert das Verhalten mehrerer Spieler.

Beispiele:

- Doppelpass
- dritter-Mann-Kombination
- Pressinggruppe
- Überzahl am Flügel
- Absicherung eines vorstoßenden Außenverteidigers
- Abstimmung zwischen Innenverteidigern und defensivem Mittelfeld
- gemeinsame Bewegung einer Abwehrkette

Diese Ebene ist entscheidend, weil viele taktische Aktionen weder rein individuell noch vollständig mannschaftsweit entschieden werden.

## 2.3 Mannschaftsebene – Team AI

Die Team AI definiert die kollektive Ausrichtung.

Sie bestimmt beispielsweise:

- Spielsystem und Grundordnung
- Spielphilosophie
- Angriffsausrichtung
- defensive Grundorganisation
- Pressinghöhe
- Pressingintensität
- Breite und Tiefe
- Tempo und Risikobereitschaft
- Umschaltverhalten
- taktische Anpassungen

Die Team AI gibt jedoch nicht jeden einzelnen Laufweg vor.

Sie definiert Ziele, Prioritäten und Rollen. Die Spieler setzen diese entsprechend ihrer Wahrnehmung, Fähigkeiten und Spielsituation um.

## 2.4 Bidirektionale Zusammenarbeit

Die Verbindung zwischen Team AI und Player AI muss in beide Richtungen funktionieren.

**Team AI → Player AI**

- taktische Absicht
- Rollenauftrag
- Positionierungsziele
- Pressingverhalten
- Spielphasen
- kollektive Prioritäten

**Player AI → Team AI**

- tatsächliche Positionierung
- erkannte Probleme
- verfügbare Handlungsmöglichkeiten
- verlorene Zweikämpfe
- misslungene Aktionen
- individuelle Überforderung
- unerwartete Spielsituationen

Die Mannschaft muss auf das tatsächliche Verhalten ihrer Spieler reagieren können.

Ein Außenverteidiger, der sich offensiv einschaltet, verändert beispielsweise die Absicherung seiner Mannschaft. Ein verlorener Zweikampf kann eine defensive Neuordnung erzwingen.

**Verbindliche Architekturregel:** Team AI und Player AI sind gleichwertige, miteinander interagierende Intelligenzsysteme. Keine der beiden Ebenen darf sämtliche Entscheidungen der anderen Ebene ersetzen.

---

# 3. Taktische Grundordnung und dynamische Formationen

## 3.1 Formation ist Ausgangspunkt, nicht Bewegungsanweisung

Eine Formation beschreibt zunächst eine Grundordnung.

Ein 4-3-3 bedeutet nicht, dass die Spieler während des gesamten Spiels auf festen Koordinaten stehen.

Die Formation verändert sich abhängig von:

- Ballbesitz
- Ballposition
- Gegnerpositionen
- Spielrichtung
- Spielphase
- taktischen Vorgaben
- individuellen Rollen

Eine Mannschaft kann beispielsweise mit einem 4-3-3 beginnen und folgende Strukturen entwickeln:

| Spielsituation | Mögliche Struktur |
|---|---|
| Grundordnung | 4-3-3 |
| Spielaufbau | 3-2-5 |
| Kontrollierter Angriff | 2-3-5 |
| Defensivorganisation | 4-1-4-1 |
| Hohes Pressing | 4-3-3 oder 4-2-4 |
| Tiefes Verteidigen | 4-5-1 |

Das sind Beispiele, keine verpflichtenden Formationswechsel.

## 3.2 Dynamische Positionsinterpretation

Spieler müssen ihre Position anhand ihrer Rolle und der aktuellen Situation interpretieren.

Ein Außenverteidiger kann:

- breit bleiben
- hinterlaufen
- ins Mittelfeld einrücken
- absichern
- nach Ballverlust sofort zurücksprinten

Ein zentraler Mittelfeldspieler kann:

- den Spielaufbau unterstützen
- zwischen den Linien Räume besetzen
- einen Vorstoß absichern
- einen zweiten Ball attackieren
- einen Gegenspieler verfolgen
- einen Passweg schließen

Die Rolle beschreibt den Aufgabenbereich, nicht einen festen Ort.

## 3.3 Abstände und Mannschaftskompaktheit

Die Abstände zwischen Spielern und Mannschaftsteilen sind taktisch entscheidend.

Zu große Abstände können:

- Passwege öffnen
- das Pressing erschweren
- Unterstützung verhindern
- Umschaltmomente verschlechtern

Zu geringe Abstände können:

- Räume verengen
- Laufwege blockieren
- Ballbesitz erschweren
- eine unnötige Spielertraube erzeugen

Die KI muss daher eine situationsabhängige Balance zwischen Kompaktheit, Breite, Tiefe und gegenseitiger Unterstützung finden.

---

# 4. Raumkontrolle und Raumgewinn

## 4.1 Raum ist eine taktische Ressource

Fußball wird nicht nur über Ballbesitz, sondern auch über Raumkontrolle gespielt.

Entscheidend ist nicht allein, wo ein Spieler steht, sondern wie gut er einen Raum erreichen, verteidigen oder für eine Aktion nutzen kann.

Ein Spieler kann einen Raum kontrollieren, ohne sich bereits darin zu befinden.

Ein anderer Spieler kann räumlich näher sein, aber aufgrund seiner Geschwindigkeit, Körperstellung oder Reaktionszeit trotzdem zu spät kommen.

Die wissenschaftliche Arbeit „Space and Control in Soccer“ beschreibt räumliche Kontrolle als dynamischen Einfluss von Spielern auf Bereiche des Spielfelds. Dabei werden unter anderem Position, Bewegung und Geschwindigkeit berücksichtigt.

**Quelle:** [Space and Control in Soccer, Frontiers in Sports and Active Living, 2021](https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2021.676179/full)

## 4.2 Faktoren der Raumkontrolle

Ein Raumkontrollmodell für Sunday League sollte berücksichtigen:

- Entfernung zum Zielraum
- aktuelle Geschwindigkeit
- Bewegungsrichtung
- Beschleunigungsvermögen
- Reaktionsfähigkeit
- Antizipation
- Körperorientierung
- technische Handlungsmöglichkeiten
- Gegnerdruck
- Zeit bis zur möglichen Ballankunft

Zusätzlich muss die Bedeutung eines Raums aus der jeweiligen Spielsituation abgeleitet werden.

Ein freier Raum im eigenen Strafraum ist anders zu bewerten als ein freier Raum im gegnerischen Halbraum.

## 4.3 Lokale Raumkontrolle statt permanenter Vollfeldberechnung

Für die Simulation ist ein leichtgewichtiges Modell sinnvoll.

Es muss nicht permanent für jeden Punkt des Spielfelds eine komplexe Berechnung durchgeführt werden.

Stattdessen können relevante Bereiche situationsabhängig untersucht werden:

- Passzielräume
- mögliche Laufwege
- Räume hinter der Abwehr
- Räume zwischen den Linien
- zweite-Ball-Zonen
- gefährliche Abschlussräume
- potenzielle Pressingfallen

### Verbindliche Anforderungen

1. Raumkontrolle muss dynamisch sein.
2. Geschwindigkeit und Bewegungsrichtung müssen berücksichtigt werden.
3. Raumkontrolle darf nicht mit Spielerentfernung gleichgesetzt werden.
4. Die Bewertung muss den taktischen Kontext berücksichtigen.
5. Die Berechnung muss deterministisch und performant sein.
6. Das Modell muss messbar und debugbar sein.

---

# 5. Offensivspiel und Bewegungen ohne Ball

## 5.1 Ohne Ball findet ein großer Teil der taktischen Arbeit statt

Ein Spieler muss auch dann intelligent handeln, wenn er den Ball nicht besitzt.

Die Forschung zu Off-the-ball-Verhalten untersucht Bewegungen auf individueller, gruppenbezogener und mannschaftlicher Ebene.

Eine 2026 veröffentlichte Scoping Review von Esposito und Kollegen wertete 32 Studien zu Off-the-ball-Verhalten im Elitefußball aus. Sie zeigt unter anderem, dass Trackingdaten verschiedene räumliche und zeitliche Bewegungsmuster erfassen können, die Forschung aber noch keine vollständig einheitliche Modellierung bietet.

**Quelle:** [Off-the-ball behaviors in elite football using spatiotemporal tracking data, 2026](https://doi.org/10.1080/24733938.2026.2713521)

### Konsequenz

Sunday League darf Off-the-ball-Verhalten nicht auf das einfache Zurücklaufen zur eigenen Positionsmarkierung reduzieren.

## 5.2 Wesentliche Laufbewegungen

Die KI muss unterschiedliche Laufbewegungen erkennen und situationsabhängig einsetzen können.

**Entgegenkommen**

Ein Spieler bewegt sich auf den Ballführenden zu, um eine Anspielstation zu schaffen.

**Tiefenlauf**

Ein Spieler startet hinter die gegnerische Abwehr, um Raum in Richtung Tor zu nutzen.

**Diagonallauf**

Ein Spieler bewegt sich diagonal in einen freien Raum oder zieht einen Verteidiger aus seiner Position.

**Hinterlaufen**

Ein Spieler läuft hinter einem ballführenden Mitspieler in einen freien Außenraum.

**Unterlaufen**

Ein Spieler bewegt sich vor oder unterhalb des Ballführenden in einen inneren Raum.

**Gegenbewegung**

Ein Spieler täuscht zunächst eine Bewegung an und startet anschließend in die entgegengesetzte Richtung.

**Rückraumbewegung**

Ein Spieler positioniert sich außerhalb des unmittelbaren Strafraumbereichs für Rückpässe, zweite Bälle oder Abschlüsse.

**Bindungslauf**

Ein Spieler zieht einen Gegenspieler aus seiner Position, um Raum für einen Mitspieler zu öffnen.

**Dritter-Mann-Lauf**

Ein dritter Spieler nutzt eine Kombination zwischen zwei Mitspielern und startet in den dadurch geöffneten Raum.

## 5.3 Freilaufverhalten

Ein Spieler muss nicht immer direkt zum Ball laufen.

Die KI soll unterscheiden zwischen:

- Ballnähe herstellen
- Passwinkel verbessern
- Raum öffnen
- Gegner binden
- Tiefe anbieten
- Absicherung herstellen
- Anschlussaktion vorbereiten

Ein Laufweg ist nicht automatisch sinnvoll, nur weil dadurch eine kürzere Entfernung zum Ball entsteht.

## 5.4 Überladungen und Überzahlen

Mannschaften versuchen, in bestimmten Räumen numerische oder positionelle Vorteile zu schaffen.

Beispiele:

- Überladung auf dem Flügel
- Überzahl im Zentrum
- Dreiecksbildung
- lokale Überzahl im Pressing
- freie Spieler zwischen den gegnerischen Linien

Die KI muss erkennen, wann ein zusätzlicher Spieler in einem Bereich sinnvoll ist und wann dadurch andere Räume ungeschützt bleiben.

## 5.5 Dritter Mann und Kombinationen

Der dritte Mann ist ein wesentliches taktisches Prinzip.

Beispiel:

1. Spieler A spielt zu Spieler B.
2. Spieler B bindet einen Gegner und legt auf Spieler C ab.
3. Spieler C nutzt den dadurch geöffneten Raum.

Die Kombination ist nicht nur eine Abfolge von Pässen. Sie entsteht durch abgestimmte Positionierung und Bewegung.

Die FIFA behandelt dritte-Spieler-Kombinationen und Seitenverlagerungen als zentrale Prinzipien des modernen Angriffsspiels.

**Quelle:** [FIFA Training Centre – Core Principles of Play](https://www.fifatrainingcentre.com/en/game/game-analysis/landing-page-core-principles.php)

### Weitere Kombinationsformen

- Doppelpass
- Steil-Klatsch-Tief
- Seitenverlagerung
- Flügelüberladung
- Positionswechsel
- diagonale Anschlussbewegung
- Pass in den Fuß mit anschließendem Tiefenlauf
- Ablage auf einen nachrückenden Mittelfeldspieler

**Verbindliche Vorgabe:** Vorhandene Kombinationssysteme wie `combos.js` müssen berücksichtigt und integriert werden. Keine parallele Kombinationslogik entwickeln.

---

# 6. Passspiel und Entscheidungsqualität

## 6.1 Ein Pass ist mehr als eine Distanzberechnung

Eine Passentscheidung muss mehrere Faktoren berücksichtigen:

- Position des Empfängers
- Bewegungsrichtung des Empfängers
- Passweg
- Gegnerpositionen
- Gegnergeschwindigkeit
- Druck auf den Passgeber
- verfügbare Zeit
- Anschlussmöglichkeiten
- taktische Aufgabe
- Risiko und möglicher Ertrag

Ein kurzer Pass ist nicht automatisch sicher.

Ein langer Pass ist nicht automatisch schlecht.

Ein Rückpass kann sinnvoll sein, wenn er die Ballkontrolle sichert oder einen neuen Angriff vorbereitet.

Ein riskanter Pass kann sinnvoll sein, wenn er eine gegnerische Linie überspielt und eine gute Torchance ermöglicht.

## 6.2 Passoptionen bewerten

Die KI sollte mögliche Passoptionen anhand mehrerer Dimensionen bewerten.

Beispielsweise:

- Erreichbarkeit
- Passwegqualität
- Gegnerdruck
- Raumgewinn
- Anschlussaktion
- Risiko eines Ballverlusts
- taktischer Nutzen

Die konkrete Bewertungsfunktion ist eine technische Modellierungsentscheidung.

Es ist nicht erforderlich, eine einzelne universelle Passformel zu behaupten.

## 6.3 Passqualität und Entscheidungsqualität trennen

Diese Trennung ist zwingend.

Ein Spieler kann:

- eine gute Passentscheidung treffen und technisch schlecht ausführen
- eine schlechte Entscheidung treffen und zufällig erfolgreich sein
- eine gute Möglichkeit übersehen
- einen Pass zu spät spielen
- einen Pass zu früh spielen
- einen Mitspieler falsch einschätzen
- unter Druck die Kontrolle verlieren

Die KI muss deshalb zwei Prozesse getrennt abbilden:

**Entscheidung:** War die gewählte Aktion in der Situation sinnvoll?

**Ausführung:** Wie gut konnte der Spieler diese Aktion technisch umsetzen?

Das ist ein wesentliches Fundament für glaubwürdige Spielerverhalten.

---

# 7. Defensivverhalten und Mannschaftsorganisation

## 7.1 Verteidigen ist eine kollektive Aufgabe

Eine Verteidigung besteht nicht aus elf Spielern, die unabhängig voneinander den jeweils nächsten Gegner verfolgen.

Sie muss Räume schützen, Abstände halten, Passwege schließen und gemeinsam auf den Ball reagieren.

Die FIFA beschreibt zonales Verteidigen als dynamisches Verhalten, bei dem sich Spieler primär an Ballposition, Mitspielern und zu schützenden Räumen orientieren.

**Quelle:** [FIFA Training Centre – Zonal Defending, 2026](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/zonal-defending/from-principles-to-practice-using-a-progressive-methodology.php)

## 7.2 Grundprinzipien

**Druck**

Der ballnächste Verteidiger setzt den Ballführenden unter Druck.

**Deckung**

Weitere Spieler sichern den attackierenden Verteidiger ab.

**Balance**

Die übrigen Spieler verhindern, dass durch das Herausrücken gefährliche Räume entstehen.

**Kompaktheit**

Die Mannschaft hält angemessene horizontale und vertikale Abstände.

**Passwegkontrolle**

Spieler positionieren sich so, dass gefährliche Zuspiele erschwert oder verhindert werden.

**Gemeinsames Verschieben**

Die Mannschaft bewegt sich entsprechend der Ballposition und der gegnerischen Angriffsausrichtung.

## 7.3 Rollen innerhalb einer Pressingaktion

Ein Pressing darf nicht bedeuten, dass alle Spieler gleichzeitig auf den Ballführenden zulaufen.

Eine koordinierte Situation kann so aussehen:

1. Ein Spieler attackiert den Ballführenden.
2. Ein zweiter Spieler sichert den direkten Durchbruch ab.
3. Ein dritter Spieler schließt einen wichtigen Passweg.
4. Weitere Spieler verschieben und sichern die entfernten Räume.
5. Die Mannschaft hält ihre Kompaktheit.

Diese Rollen sind situationsabhängig und müssen wechseln können.

## 7.4 Pressingauslöser

Pressing kann durch bestimmte Spielsituationen ausgelöst werden.

Mögliche Trigger:

- Rückpass
- schlechter erster Kontakt
- langsamer oder ungenauer Pass
- Annahme mit dem Rücken zum Spielfeld
- Ballannahme nahe der Seitenlinie
- Gegner ohne passende Anschlussoption
- Zuspiel in einen ungünstigen Fuß
- sichtbare technische Unsicherheit

Die KI muss diese Trigger anhand der tatsächlichen Spielsituation bewerten.

Ein Pressingtrigger bedeutet nicht, dass die Mannschaft immer pressen muss. Die taktische Ausrichtung, eigene Kräfteverhältnisse und Absicherung müssen berücksichtigt werden.

## 7.5 Pressinghöhe und defensive Grundordnung

Mögliche Grundvarianten:

- hohes Pressing
- mittleres Pressing
- tiefes Verteidigen
- situatives Pressing
- Gegenpressing nach Ballverlust

Die Wahl beeinflusst die gesamte Mannschaftsstruktur.

Ein hohes Pressing benötigt beispielsweise eine entsprechend hohe Abwehrlinie und abgestimmte Abstände zwischen den Mannschaftsteilen.

Wird die erste Pressinglinie überspielt, muss die Mannschaft reagieren und darf nicht an einer überholten Positionierung festhalten.

**Quellen:**

- [FIFA – Defending Principles for Individuals and Small Groups](https://www.fifatrainingcentre.com/en/practice/elite-sessions/out-of-possession/johnson-defending-principles.php)
- [FIFA – Compact Defending](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/press-and-regain/8v7-team-game-compact-defending.php)

---

# 8. Umschaltverhalten

Umschaltmomente sind besonders dynamische Spielsituationen.

Sie erfordern eine schnelle Veränderung der taktischen Aufgaben.

## 8.1 Umschalten nach Ballgewinn

Nach einem Ballgewinn muss jeder Spieler seine neue Aufgabe erkennen.

Mögliche Handlungen:

- sofortiger Vorwärtspass
- Konter über den Flügel
- Tiefenlauf
- Ball sichern
- Gegner überspielen
- Spiel verlagern
- Angriff neu organisieren

Die beste Lösung hängt davon ab, ob der Gegner ungeordnet ist, wie viele eigene Spieler nachrücken und welche Räume verfügbar sind.

Die FIFA beschreibt bei offensiven Umschaltmomenten insbesondere schnelles Vorwärtsdenken, Vorwärtsspielen, Vorwärtslaufen und das gezielte Ausnutzen gegnerischer Unordnung.

**Quelle:** [FIFA Training Centre – Transition into Attack](https://www.fifatrainingcentre.com/en/practice/elite-sessions/transition-to-attacking/transition-into-attack.php)

## 8.2 Umschalten nach Ballverlust

Nach Ballverlust muss die Mannschaft zwischen unterschiedlichen Reaktionen unterscheiden:

**Gegenpressing**

Unmittelbarer Druck auf den Ballführenden und mögliche Anschlussoptionen.

**Verzögerung**

Der nächste Verteidiger versucht, den Angriff zu verlangsamen.

**Rückzug**

Spieler kehren in die defensive Grundordnung zurück.

**Absicherung**

Spieler schließen zentrale Räume und verhindern direkte Durchbrüche.

Die Entscheidung hängt von Ballposition, Gegnerkontrolle, eigener Überzahl und taktischer Ausrichtung ab.

## 8.3 Keine starre Umschaltreaktion

Nicht jeder Ballverlust löst automatisch Gegenpressing aus.

Nicht jeder Ballgewinn muss einen direkten Konter auslösen.

Die KI muss zwischen unmittelbarer Chance, Risiko und notwendiger Neuordnung unterscheiden.

---

# 9. Abwehrkette, Tiefensicherung und Abseits

## 9.1 Gemeinsames Verhalten der Abwehrkette

Eine Abwehrkette muss ihre Positionen aufeinander abstimmen.

Wichtige Prinzipien:

- Herausrücken
- Fallenlassen
- seitliches Verschieben
- Übergaben
- gegenseitige Absicherung
- Tiefensicherung
- Abstände zwischen den Verteidigern
- Abstimmung mit dem defensiven Mittelfeld

Ein Verteidiger darf nicht ausschließlich auf seinen direkten Gegenspieler reagieren.

Er muss auch die Position und Bewegung seiner Mitspieler berücksichtigen.

## 9.2 Abseitsfalle

Eine Abseitsfalle ist eine kollektive taktische Entscheidung.

Sie funktioniert nur, wenn die Abwehrkette abgestimmt reagiert.

Die KI muss berücksichtigen:

- Position des Ballführenden
- Zeitpunkt der möglichen Ballabgabe
- Positionen der Angreifer
- Positionen der Verteidiger
- Reaktionsfähigkeit
- individuelle Wahrnehmung
- defensive Abstimmung

Ein einzelner Verteidiger, der zu spät herausrückt, kann die gesamte Abseitsfalle aufheben.

## 9.3 Abseitsregel – verbindliche Grundlage

Die Simulation muss das offizielle IFAB-Regelwerk umsetzen.

Wesentliche Punkte:

1. Eine Abseitsstellung allein ist kein Vergehen.
2. Maßgeblich ist der Zeitpunkt, in dem ein Mitspieler den Ball spielt oder berührt.
3. Bestraft wird nur eine aktive Beteiligung am Spiel.
4. Aktive Beteiligung umfasst das Eingreifen ins Spiel, das Beeinflussen eines Gegners oder das Erlangen eines Vorteils.
5. Ein bewusstes Spielen des Balls durch einen Gegner kann die Abseitsbewertung verändern.
6. Eine Abfälschung ist nicht automatisch ein bewusstes Spielen.
7. Ein absichtlicher Torverhinderungsversuch ist gesondert zu behandeln.
8. Bei Abstoß, Einwurf und Eckstoß gelten die besonderen Ausnahmen.

Die konkrete Unterscheidung zwischen „deliberate play“, Abfälschung und „deliberate save“ muss regelkonform implementiert werden.

**Offizielle Referenz:** [IFAB Law 11 – Offside, 2025/26](https://www.theifab.com/laws/2025-26/offside/)

**Technische Konsequenz:** Die Abseitsentscheidung darf nicht allein anhand einer simplen Positionsprüfung zum Zeitpunkt der Ballannahme erfolgen. Der Zeitpunkt der Ballabgabe und die anschließende aktive Beteiligung sind getrennt zu modellieren.

---

# 10. Einzelspielerintelligenz und individuelle Profile

## 10.1 Gleiche Situation, unterschiedliche Entscheidungen

Zwei Spieler mit identischen Positionen müssen nicht zwangsläufig gleich handeln.

Unterschiede entstehen durch:

- technische Fähigkeiten
- Geschwindigkeit
- Beschleunigung
- Ausdauer
- Spielübersicht
- Antizipation
- taktisches Verständnis
- Risikobereitschaft
- Entscheidungsqualität
- Erfahrung
- Persönlichkeit
- aktuelle Verfassung

## 10.2 Spielertypen

Die Simulation sollte unterschiedliche Spielertypen abbilden können.

Beispiele:

**Spielmacher**

- erkennt freie Räume
- organisiert den Spielaufbau
- sucht vertikale Passoptionen
- steuert das Tempo

**Techniker**

- gute Ballkontrolle
- enge Ballführung
- kreative Lösungen
- bessere Chancen in engen Räumen

**Sprinter**

- starke Tiefenläufe
- nutzt freie Räume
- kann defensive Linien überlaufen

**Pressingspezialist**

- erkennt Pressingauslöser
- attackiert aggressiv
- arbeitet gegen den Ball intensiv

**Abräumer**

- sichert Räume
- gewinnt Zweikämpfe
- unterbindet gegnerische Angriffe

**Mannschaftsspieler**

- hält taktische Positionen
- unterstützt Mitspieler
- orientiert sich stark an der Mannschaftsstruktur

**Solist**

- sucht häufiger individuelle Lösungen
- nimmt mehr Dribblings
- kann taktische Abläufe gelegentlich verlassen

**Kreativer Spieler**

- erkennt ungewöhnliche Pass- und Bewegungsmöglichkeiten
- nimmt situativ höhere Risiken

**Unerfahrener Spieler**

- erkennt bestimmte Muster später
- reagiert weniger konstant
- kann taktische Aufgaben unzureichend interpretieren

Diese Profile dürfen nicht zu starren Verhaltensskripten werden.

Ein kreativer Spieler soll nicht permanent dribbeln. Ein defensiver Spieler soll nicht grundsätzlich auf jeden Vorwärtslauf verzichten.

Die Profile beeinflussen Wahrscheinlichkeiten, Prioritäten und Entscheidungsqualität.

## 10.3 Fähigkeiten und Verhalten trennen

Die technischen und taktischen Attribute müssen unterschiedliche Funktionen besitzen.

Beispiel:

Ein Spieler kann eine hohe Passfähigkeit besitzen, aber eine schlechte Entscheidung treffen.

Ein anderer Spieler kann eine gute Passentscheidung erkennen, aber technisch nicht in der Lage sein, den Pass präzise auszuführen.

Die Simulation muss diese Unterschiede sichtbar machen.

---

# 11. Technische Fehler, Zufall und menschliche Unvollkommenheit

Eine realistische Fußballsimulation darf keine perfekte KI besitzen.

Fehler gehören zum Fußball.

Mögliche Fehler:

- schlechter erster Kontakt
- ungenauer Pass
- falsche Laufentscheidung
- verspätete Reaktion
- überhasteter Abschluss
- verlorener Zweikampf
- falsche Einschätzung einer Spielsituation
- verpasste Antizipation
- unzureichende Abstimmung
- technische Probleme unter Gegnerdruck

## 11.1 Fehler müssen kausal entstehen

Fehler dürfen nicht einfach als beliebiger Zufallswert eingebaut werden.

Sie sollten aus nachvollziehbaren Einflussfaktoren entstehen:

- technische Fähigkeit
- Gegnerdruck
- Zeitdruck
- körperliche Verfassung
- mentale Verfassung
- Körperstellung
- Ballgeschwindigkeit
- Bewegungssituation
- individuelle Entscheidungsqualität

## 11.2 Fehler und Zufall unterscheiden

Nicht jeder Fehler ist ein technischer Fehler.

Nicht jeder erfolgreiche Pass war eine gute Entscheidung.

Die Simulation muss unterscheiden zwischen:

- sinnvoller Entscheidung und guter Ausführung
- sinnvoller Entscheidung und schlechter Ausführung
- schlechter Entscheidung und erfolgreicher Ausführung
- schlechter Entscheidung und misslungener Ausführung

Der Zufall darf Ergebnisse beeinflussen, aber nicht die grundlegende Kausalität des Spiels ersetzen.

**Verboten sind künstliche Comeback-Mechanismen, versteckte Ergebnisboni oder situationsunabhängige Zufallswahrscheinlichkeiten, die eine Mannschaft bevorzugen.**

---

# 12. Ermüdung und psychologische Einflüsse

## 12.1 Körperliche Ermüdung

Ermüdung beeinflusst nicht nur die Laufgeschwindigkeit.

Sie kann auch Auswirkungen haben auf:

- Beschleunigung
- Wiederholungsfähigkeit
- Zweikampfverhalten
- Konzentration
- technische Ausführung
- Reaktionsgeschwindigkeit
- taktische Disziplin

Die Ermüdung sollte aus tatsächlicher Belastung entstehen.

Beispiele:

- häufige Sprints
- intensive Richtungswechsel
- lange Laufwege
- intensive Pressingaktionen
- wiederholte Zweikämpfe

## 12.2 Mentale Ermüdung

Eine systematische Übersichtsarbeit von 2026 beschreibt negative Zusammenhänge zwischen mentaler Ermüdung und mehreren Fußballleistungsbereichen, darunter Entscheidungsfindung, technische Ausführung, taktisches Verhalten und Aufmerksamkeit. Die Autoren weisen gleichzeitig auf methodische Unterschiede und Grenzen der bisherigen Forschung hin.

**Quelle:** [Assessing mental fatigue in football – Systematic Review, 2026](https://pubmed.ncbi.nlm.nih.gov/42344755/)

### Konsequenz

Mentale Ermüdung kann als zusätzlicher Modellfaktor berücksichtigt werden.

Sie darf jedoch nicht pauschal oder übertrieben wirken.

## 12.3 Psychologische Faktoren

Mögliche Einflussfaktoren:

- Selbstvertrauen
- Nervosität
- Drucksituationen
- Spielstand
- Spielzeit
- individuelle Persönlichkeit
- vorherige Fehler
- Erfolgserlebnisse
- Erfahrung

Diese Faktoren sollen das Verhalten subtil beeinflussen.

Ein Spieler darf nach einem Fehler beispielsweise vorsichtiger agieren. Ein anderer bleibt risikofreudig.

Solche Unterschiede müssen aus individuellen Profilen und Spielsituationen entstehen.

---

# 13. Torwartintelligenz

Der Torwart ist ein eigenständiger Spieler mit besonderen Wahrnehmungs-, Entscheidungs- und Bewegungsanforderungen.

Seine KI muss unter anderem berücksichtigen:

- Position relativ zum Ball
- Position relativ zum Tor
- Winkel zum Ballführenden
- Schussdistanz
- mögliche Schussrichtung
- gegnerische und eigene Spieler
- Sichtbehinderungen
- mögliche Flanken
- Rückpässe
- Raum hinter der Abwehr
- Verhalten bei Standards

## 13.1 Torwartpositionierung

Der Torwart muss seine Position dynamisch anpassen.

Er darf nicht dauerhaft auf der Torlinie stehen.

Er muss zwischen Absicherung des Tors, Raumverteidigung und möglichem Herauslaufen abwägen.

## 13.2 Torwartentscheidungen

Mögliche Handlungen:

- Schuss abwehren
- Ball festhalten
- Ball ablenken
- Herauslaufen
- Flanke abfangen
- Ball wegfausten
- Rückpass verarbeiten
- Spiel schnell eröffnen
- Ball sichern und Tempo herausnehmen

Auch hier gilt: Entscheidung und technische Ausführung müssen getrennt werden.

Ein Torwart kann die richtige Entscheidung treffen und den Ball trotzdem nicht festhalten.

---

# 14. Simulation, Zeitsteuerung und Architektur

Die fachlichen Prinzipien müssen in eine nachvollziehbare technische Architektur übersetzt werden.

## 14.1 Getrennte Verantwortlichkeiten

Die bestehenden Projektbereiche müssen erhalten bleiben.

Insbesondere:

- `src/sim/` enthält die Spielsimulation und KI.
- `src/render/` stellt die Simulation visuell dar.
- Die Darstellung darf keine eigene taktische Entscheidungslogik entwickeln.

Die 3D-Ansicht visualisiert den Zustand der Simulation. Sie ist nicht die Quelle der Spielintelligenz.

## 14.2 Entscheidungsebenen und Update-Zyklen

Nicht jede Entscheidung muss bei jedem Simulationsschritt neu getroffen werden.

Sinnvolle konzeptionelle Ebenen:

**Strategische Ebene**

- Spielphilosophie
- Formation
- grundsätzliche Taktik
- Spielstandabhängigkeit

**Taktische Ebene**

- Rollen und Aufgaben
- Pressingverhalten
- Positionierung
- kollektive Verschiebung
- Angriffskombinationen

**Situative Ebene**

- Passentscheidung
- Zweikampf
- Dribbling
- Laufweg
- unmittelbare Reaktion

**Motorische Ebene**

- Beschleunigung
- Bewegung
- Richtungswechsel
- Ballkontakt
- technische Ausführung

Die Zeitintervalle müssen anhand der bestehenden 60-Hz-Simulation, der Performance und der Ereignislogik entwickelt und getestet werden.

Die Ebenen dürfen nicht unabhängig voneinander arbeiten.

Ein Ereignis wie ein Ballverlust kann beispielsweise eine unmittelbare situative Reaktion auslösen und gleichzeitig eine taktische Neuorganisation der Mannschaft erforderlich machen.

## 14.3 Ereignisorientierte Aktualisierung

Mögliche wichtige Ereignisse:

- Ballgewinn
- Ballverlust
- Pass
- Ballannahme
- Ballabpraller
- Schuss
- Zweikampf
- Durchbruch
- überspielte Pressinglinie
- Positionswechsel
- Verletzung
- Auswechslung

Ereignisse können gezielte Neubewertungen auslösen.

Das verhindert unnötige Berechnungen und ermöglicht gleichzeitig schnelle Reaktionen.

## 14.4 Determinismus

Die Simulation muss reproduzierbar bleiben.

Gleiche Ausgangsbedingungen und gleiche Zufalls-Seeds müssen bei identischer Simulationsversion dieselben Ergebnisse liefern.

Zufallsentscheidungen müssen über die vorhandene deterministische RNG-Architektur gesteuert werden.

Keine unkontrollierten Zufallsquellen.

Keine Abhängigkeit von Render-FPS.

Keine versteckten Zufallseinflüsse aus der Darstellung.

---

# 15. Analytics und fachliche Qualitätskontrolle

Ein KI-System ist nicht deshalb gut, weil seine Funktionen komplex klingen.

Es muss anhand von Spielsituationen und Messwerten überprüft werden.

## 15.1 Messgrößen im Angriff

- Pässe pro Ballbesitzphase
- Passquote
- Passquote unter Gegnerdruck
- vertikale Pässe
- überspielte Gegnerlinien
- erfolgreiche Kombinationen
- Doppelpasshäufigkeit
- dritte-Mann-Aktionen
- Tiefenläufe
- Flügelüberladungen
- Seitenverlagerungen
- Ballverluste
- Abschlüsse und Chancenqualität

## 15.2 Messgrößen in der Verteidigung

- Pressingaktionen
- Pressingauslöser
- erfolgreiche Ballgewinne
- überspielte Pressinglinien
- defensive Kompaktheit
- Abstände zwischen Mannschaftsteilen
- zugelassene Passoptionen
- gewonnene Zweikämpfe
- defensive Fehler
- erfolgreiche Raumverteidigung

## 15.3 Messgrößen im Umschalten

- Reaktionszeit nach Ballverlust
- Reaktionszeit nach Ballgewinn
- Gegenpressingversuche
- erfolgreiche Gegenpressingaktionen
- direkte Konter
- Rückzugsverhalten
- Ballverluste unmittelbar nach Ballgewinn

## 15.4 Individuelle Messgrößen

- Entscheidungsqualität
- technische Ausführungsqualität
- Wahrnehmungsfehler
- Antizipation
- Laufwege
- Positionsdisziplin
- Zweikampfverhalten
- individuelle Fehler
- Ermüdungsverlauf

## 15.5 Datenklassifikation

Alle Messgrößen müssen einer Kategorie zugeordnet werden:

**MEASURED**

Direkt aus der Simulation erfasste Werte.

**DERIVED**

Aus gemessenen Werten berechnete Kennzahlen.

**MODELED**

Werte, die auf einem Modell oder einer Schätzung beruhen.

Beispiel:

Die tatsächliche Position eines Spielers ist gemessen.

Die Distanz zwischen zwei Spielern ist abgeleitet.

Die Kontrolle eines Raumes ist modelliert.

Diese Unterscheidung ist wichtig, damit vermeintlich objektive Kennzahlen nicht mit modellierten Einschätzungen verwechselt werden.

---

# 16. Fachliche Grundsätze für die Implementierung

Claude muss die folgenden Grundsätze bei jeder Arbeit am Football Intelligence System einhalten.

1. **Keine Allwissenheit:** Spieler dürfen nicht automatisch sämtliche Informationen der Match-Engine nutzen.
2. **Keine perfekten Entscheidungen:** Spieler müssen unterschiedliche Entscheidungsqualitäten besitzen.
3. **Keine starren Laufskripte:** Bewegungen müssen aus Situation, Rolle und Wahrnehmung entstehen.
4. **Keine statischen Formationen:** Formationen sind dynamische Grundordnungen.
5. **Keine Balltrauben:** Spieler müssen Räume, Abstände und Laufwege berücksichtigen.
6. **Keine isolierte Team-KI:** Mannschaftsverhalten muss durch die Aktionen einzelner Spieler entstehen.
7. **Keine isolierte Player-KI:** Individuelle Aktionen müssen die Mannschaftsstruktur berücksichtigen.
8. **Keine reine Distanzlogik:** Raumkontrolle und Passentscheidungen müssen dynamisch bewertet werden.
9. **Keine pauschalen Fehler:** Fehler müssen aus nachvollziehbaren Einflussfaktoren entstehen.
10. **Keine künstlichen Ergebnisse:** Keine versteckten Boni für bestimmte Spielstände oder Mannschaften.
11. **Keine doppelten Systeme:** Bestehende Mechaniken müssen vor jeder Neuentwicklung untersucht werden.
12. **Keine Render-KI:** Die Darstellung darf keine eigenständige Spielintelligenz besitzen.
13. **Keine unbegründete Komplexität:** Jede neue Berechnung muss einen erkennbaren spielerischen Nutzen haben.
14. **Keine unbelegten Behauptungen:** Wissenschaftliche Erkenntnisse, taktische Prinzipien und eigene Modellannahmen sind getrennt zu kennzeichnen.
15. **Keine abgeschwächten Tests:** Die Validierung muss tatsächliche Schwächen sichtbar machen.

---

# 17. Übersetzung der Fachgrundlagen in konkrete Systemanforderungen

Die folgenden Zuordnungen bilden die fachliche Kontrollliste für die Entwicklung.

| Fachlicher Bereich | Erwartetes Systemverhalten |
|---|---|
| Wahrnehmung | Spieler besitzen individuell begrenzte Informationen |
| Antizipation | Spieler können wahrscheinliche Entwicklungen erkennen |
| Player AI | Spieler treffen eigene situationsabhängige Entscheidungen |
| Team AI | Mannschaften verfolgen kollektive taktische Ziele |
| Tactical Coordination | Gruppenaktionen werden abgestimmt |
| Dynamische Formation | Grundordnungen verändern sich abhängig von der Spielsituation |
| Raumkontrolle | Räume werden anhand dynamischer Einflussfaktoren bewertet |
| Freilaufen | Spieler schaffen und nutzen Pass- und Laufoptionen |
| Kombinationsspiel | Spieler erkennen abgestimmte Anschlussaktionen |
| Passspiel | Passentscheidungen berücksichtigen Raum, Risiko und Gegnerdruck |
| Pressing | Spieler attackieren, sichern und schließen Passwege |
| Abwehrkette | Verteidiger verschieben und sichern gemeinsam |
| Umschalten | Mannschaften reagieren auf Ballgewinn und Ballverlust |
| Individuelle Profile | Spielertypen verhalten sich erkennbar unterschiedlich |
| Technische Ausführung | Fähigkeiten beeinflussen die Qualität einer Aktion |
| Ermüdung | Belastung beeinflusst Bewegung und Handlungsausführung |
| Torwart | Torhüter besitzen eigene Entscheidungs- und Bewegungslogik |
| Analytics | Verhalten und Qualität sind messbar |
| Determinismus | Simulationen sind reproduzierbar |

---

# 18. Empfohlene Validierungsszenarien

Claude muss die Systeme nicht nur anhand einzelner Unit-Tests, sondern auch anhand vollständiger Spielsituationen prüfen.

## Szenario A – Kurzpassspiel gegen hohes Pressing

Prüfen:

- Finden Spieler freie Passoptionen?
- Unterstützen Mitspieler den Ballführenden?
- Werden Passwege geschlossen?
- Kann die Mannschaft das Pressing überspielen?
- Werden sinnvolle Rück- und Querpässe gespielt?

## Szenario B – Umschalten nach Ballgewinn

Prüfen:

- Erkennen Spieler offene Räume?
- Starten Mitspieler in die Tiefe?
- Gibt es passende Anschlussoptionen?
- Wird bei fehlender Konterchance der Ball gesichert?

## Szenario C – Gegenpressing nach Ballverlust

Prüfen:

- Reagiert der ballnächste Spieler?
- Sichern weitere Spieler ab?
- Werden Passwege geschlossen?
- Bleibt die Mannschaft kompakt?
- Erkennt die KI, wann Gegenpressing nicht mehr sinnvoll ist?

## Szenario D – Angriff gegen tiefen Block

Prüfen:

- Wird Breite hergestellt?
- Werden Halbräume besetzt?
- Entstehen Überladungen?
- Gibt es Tiefenläufe?
- Werden Seitenverlagerungen genutzt?
- Entstehen sinnvolle Kombinationen?

## Szenario E – Abwehrkette gegen Tiefenläufe

Prüfen:

- Verschieben Verteidiger gemeinsam?
- Wird rechtzeitig herausgerückt oder fallen gelassen?
- Werden Räume hinter der Abwehr abgesichert?
- Funktioniert die Abseitsbewertung nach IFAB?

## Szenario F – Unterschiedliche Spielertypen

Prüfen:

- Verhalten sich technisch starke und schwache Spieler unterschiedlich?
- Erkennt ein erfahrener Spielmacher mehr Situationen?
- Geht ein risikofreudiger Spieler häufiger ins Dribbling?
- Arbeitet ein taktisch disziplinierter Spieler zuverlässiger für die Mannschaft?
- Bleiben die Unterschiede situationsabhängig statt starr?

## Szenario G – Ermüdung

Prüfen:

- Verändert sich das Bewegungsverhalten?
- Nehmen technische Fehler nachvollziehbar zu?
- Werden intensive Laufwege seltener?
- Bleibt das Verhalten innerhalb plausibler Grenzen?

## Szenario H – Unterschiedliche Mannschaftstaktiken

Prüfen:

- Verhält sich eine Mannschaft mit hohem Pressing anders als eine mit tiefem Block?
- Unterscheidet sich direktes Spiel von kontrolliertem Kurzpassspiel?
- Werden taktische Unterschiede in Laufwegen, Passmustern und Raumkontrolle sichtbar?

---

# 19. Forschungs- und Referenzquellen

Die folgenden Quellen bilden die fachliche Referenzbasis dieses Kompendiums.

## Wissenschaftliche Forschung

**1. Ashford, Abraham & Poolton (2021)**

Understanding a Player’s Decision-Making Process in Team Sports: A Systematic Review of Empirical Evidence.

Systematische Übersichtsarbeit zu Entscheidungsfindung, Informationsverarbeitung, Mustererkennung und ökologischer Dynamik.

https://pmc.ncbi.nlm.nih.gov/articles/PMC8156213/

**2. Esposito et al. (2026)**

Off-the-ball behaviors in elite football using spatiotemporal tracking data: a scoping review.

Forschung zu Bewegungsverhalten ohne Ball auf individueller, Gruppen- und Mannschaftsebene.

https://doi.org/10.1080/24733938.2026.2713521

**3. Space and Control in Soccer (2021)**

Wissenschaftliche Grundlage zur dynamischen räumlichen Kontrolle im Fußball.

https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2021.676179/full

**4. Assessing mental fatigue in football (2026)**

Systematische Übersichtsarbeit zu mentaler Ermüdung und Auswirkungen auf Entscheidungsfindung, Technik und taktisches Verhalten.

https://pubmed.ncbi.nlm.nih.gov/42344755/

## FIFA Training Centre

**5. Core Principles of Play**

Dritte-Mann-Kombinationen, Seitenverlagerung, Gegenpressing und kollektive Organisation.

https://www.fifatrainingcentre.com/en/game/game-analysis/landing-page-core-principles.php

**6. Zonal Defending (2026)**

Kompaktheit, Raumverteidigung, kollektives Verschieben und defensive Abstimmung.

https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/zonal-defending/from-principles-to-practice-using-a-progressive-methodology.php

**7. Transition into Attack**

Umschalten, Vorwärtsorientierung, Pressing und kollektive Unterstützung.

https://www.fifatrainingcentre.com/en/practice/elite-sessions/transition-to-attacking/transition-into-attack.php

**8. Defending Principles for Individuals and Small Groups**

Pressing, Deckung, Kompaktheit, Kommunikation und defensive Organisation.

https://www.fifatrainingcentre.com/en/practice/elite-sessions/out-of-possession/johnson-defending-principles.php

## Offizielles Regelwerk

**9. IFAB – Law 11: Offside**

Verbindliche Regelgrundlage für die Abseitsentscheidung.

https://www.theifab.com/laws/2025-26/offside/

---

# 20. Verbindlicher Arbeitsauftrag an Claude

Du bist für die fachlich korrekte und technisch saubere Umsetzung des Football Intelligence Systems von Sunday League verantwortlich.

Dieses Kompendium ist deine fachliche Referenz.

Du musst es bei allen Architekturentscheidungen und Implementierungen berücksichtigen.

Dabei gelten folgende verbindliche Arbeitsregeln:

### A. Erst verstehen, dann implementieren

Untersuche zunächst die bestehende Codebasis.

Identifiziere vorhandene Systeme und ordne sie den fachlichen Bereichen dieses Kompendiums zu.

Erfinde keine neuen Systeme, wenn vorhandene Mechaniken erweitert werden können.

### B. Fachliche Anforderungen in technische Konzepte übersetzen

Für jede größere Funktion musst du erklären:

- Welches reale Fußballverhalten soll abgebildet werden?
- Welche Informationen benötigt das System?
- Welche Entscheidungen werden getroffen?
- Welche vorhandenen Module sind betroffen?
- Welche neuen Datenstrukturen sind erforderlich?
- Wie wird das Verhalten getestet?
- Wie wird die Qualität gemessen?

### C. Fachliche und technische Annahmen offenlegen

Unterscheide klar zwischen:

- wissenschaftlich belegten Erkenntnissen
- etablierten taktischen Prinzipien
- eigenen Modellierungsentscheidungen
- technischen Vereinfachungen
- noch nicht validierten Hypothesen

Behaupte nicht, dass eine selbst entwickelte Formel wissenschaftlich bewiesen ist.

### D. Qualität vor Funktionsumfang

Ein kleineres, gut funktionierendes und nachvollziehbares System ist besser als eine große Sammlung komplexer, schlecht abgestimmter Mechaniken.

### E. Keine künstliche Intelligenz ohne Fußballverständnis

Jede neue KI-Funktion muss einen nachvollziehbaren Beitrag zum tatsächlichen Fußballverhalten leisten.

Ein Spieler soll nicht einfach „intelligenter“ wirken, weil er schneller oder häufiger auf den Ball reagiert.

Intelligenz zeigt sich in der Qualität seiner Wahrnehmung, Entscheidungen, Bewegungen und Zusammenarbeit.

### F. Ergebnis jeder Entwicklungsphase

Jede Phase muss mit folgenden Informationen abgeschlossen werden:

1. Was wurde untersucht?
2. Was wurde verändert?
3. Welche bestehenden Systeme wurden erweitert?
4. Welche neuen Systeme wurden tatsächlich benötigt?
5. Welche Tests wurden durchgeführt?
6. Welche Ergebnisse wurden gemessen?
7. Welche Probleme bestehen weiterhin?
8. Welche nächsten Schritte sind fachlich sinnvoll?

---

## Abschließende Leitidee

Sunday League soll keine Simulation sein, in der Spieler lediglich auf den Ball reagieren und vorgegebene Positionen anlaufen.

Es soll eine Simulation sein, in der eine Mannschaft Räume erkennt, sich organisiert, taktische Ziele verfolgt und auf Veränderungen reagiert.

Ein einzelner Spieler soll seine Umgebung wahrnehmen, Situationen einschätzen, eigene Entscheidungen treffen und diese entsprechend seiner Fähigkeiten umsetzen.

Die Mannschaft soll aus dem Zusammenspiel ihrer Spieler entstehen – und die Spieler sollen durch ihre Mannschaft geprägt werden.

**Nicht elf Spieler, die dem Ball hinterherlaufen. Sondern eine Mannschaft, die Fußball spielt.**
