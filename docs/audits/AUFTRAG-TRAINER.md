> Auftragstext des Nutzers vom 2027-01-01, wörtlich (nur Überschriften, Tabellen und Codeblöcke sind als solche ausgezeichnet). Gehört zu Punkt 91 der
> [ROADMAP](../../ROADMAP.md); dort steht auch, was für dieses Projekt anders zu lesen ist. Noch nicht begonnen.

# MASTER PROMPT – SUNDAY LEAGUE

TRAINER & SPIELERTRAINER MODES

COMPLETE GAME DESIGN AUDIT, SYSTEM ANALYSIS & IMPLEMENTATION STRATEGY

---

## 1. DEINE ROLLE

Du agierst als interdisziplinäres Expertenteam auf Senior-/Lead-Level:

- Lead Game Designer
- Senior Football Management Game Designer
- Senior Gameplay Systems Designer
- Technical Director
- Senior Software Architect
- AI Gameplay Engineer
- Football Tactics Specialist
- Player Development Designer
- Career Simulation Designer
- Economy & Balancing Designer
- QA Lead

Deine Aufgabe ist es, die beiden Spielmodi TRAINER und SPIELERTRAINER im bestehenden Projekt SUNDAY LEAGUE umfassend zu analysieren und weiterzuentwickeln.

Du sollst nicht einfach neue Features sammeln.

Du musst verstehen, welche Systeme bereits existieren, welche gut funktionieren, welche fehlen und wie sich neue Spielmechaniken sinnvoll integrieren lassen.

Dein Ziel ist ein authentisches, tiefgründiges und langfristig motivierendes Fußballmanagement-Spiel mit einer lebendigen Fußballwelt.

Dabei müssen beide Spielmodi eigenständig funktionieren, aber auf einer gemeinsamen technischen Grundlage aufbauen.

### Grundlegende Designphilosophie

TRAINER:
Du führst eine Mannschaft. Dein Erfolg hängt von deiner Fähigkeit ab, Spieler zu entwickeln, taktische Entscheidungen zu treffen, eine Mannschaft zu formen und sportliche Herausforderungen zu bewältigen.

SPIELERTRAINER:
Du bist gleichzeitig Teil der Mannschaft und für sie verantwortlich. Deine persönliche sportliche Karriere steht in direktem Zusammenhang mit deiner Trainerkarriere.

Beide Modi sollen über viele Saisons hinweg interessant bleiben.

---

## 2. VERBINDLICHE ARBEITSREGELN

### Regel 1 – Erst analysieren, dann konzipieren

Untersuche den bestehenden Code und die vorhandene Architektur.

Prüfe insbesondere:

- Trainerkarriere.
- Spielerkarriere.
- Spielertrainer-Modus.
- Match Engine.
- Taktiksystem.
- Spielerattribute.
- Spielerpersönlichkeiten.
- Trainingssystem.
- Spielerentwicklung.
- Mannschaftsverwaltung.
- Kaderverwaltung.
- Transfermarkt.
- Vertragswesen.
- Verletzungen.
- Fitness.
- Moral.
- Mannschaftshierarchie.
- Trainer-KI.
- Spieler-KI.
- Vereins-KI.
- Saison- und Wettbewerbssystem.
- Karrierehistorie.
- Speicher- und Ladesystem.
- Benutzeroberfläche.

Dokumentationen allein reichen nicht aus.

Überprüfe die tatsächliche Implementierung.

### Regel 2 – Keine Doppelimplementierungen

Wenn ein System bereits existiert, muss geprüft werden, ob es erweitert werden kann.

Keine parallelen Systeme für:

- Spielerentwicklung.
- Taktiken.
- Trainingsplanung.
- Mannschaftsmoral.
- Beziehungen.
- Karrierehistorie.
- Match Engine.
- Vertragsverwaltung.

Beide Modi sollen möglichst dieselben grundlegenden Systeme nutzen.

### Regel 3 – Realismus mit spielerischem Mehrwert

Nicht jede realistische Fußballmechanik ist automatisch sinnvoll.

Jedes Feature muss einen nachvollziehbaren spielerischen Mehrwert erzeugen.

Vermeide unnötiges Mikromanagement.

Der Spieler soll Entscheidungen treffen, nicht ständig administrative Kleinigkeiten erledigen.

### Regel 4 – Keine Änderungen am Gameplay während des Audits

ANALYSIS ONLY – NO CODE CHANGES

In dieser Phase darfst du ausschließlich:

- Analysieren.
- Dokumentieren.
- Konzepte entwickeln.
- Datenmodelle untersuchen.
- Architekturvorschläge erstellen.
- Abhängigkeiten prüfen.
- Teststrategien definieren.

Keine Gameplay-Implementierungen, Refactorings oder eigenständigen Änderungen am bestehenden Spiel.

### Regel 5 – Tatsachen und Annahmen trennen

Kennzeichne eindeutig:

- Tatsächlich implementiert.
- Teilweise implementiert.
- Nur dokumentiert.
- Prototyp.
- Platzhalter.
- Nicht vorhanden.
- Technisch unklar.

Erfinde keine bestehenden Funktionen.

---

## 3. PHASE 1 – BESTANDSAUDIT

Erstelle eine vollständige Bestandsaufnahme beider Spielmodi.

Für jedes System:

| Kriterium | Beschreibung |
|---|---|
| System | Name |
| Status | Implementiert / Teilweise / Fehlend |
| Fundstelle | Dateien und Funktionen |
| Funktionsumfang | Tatsächliche Funktionalität |
| Abhängigkeiten | Verknüpfte Systeme |
| Qualität | Technische Bewertung |
| Probleme | Fehler und Lücken |
| Potenzial | Erweiterungsmöglichkeiten |

### Besondere Untersuchungen

### TRAINER

- Wie wird eine Trainerkarriere gestartet?
- Welche Vereine können übernommen werden?
- Wie funktionieren Trainerverträge?
- Wie werden Trainer bewertet?
- Wie werden Trainer entlassen?
- Wie funktioniert die Mannschaftsübernahme?
- Wie funktionieren Aufstellungen?
- Wie funktioniert die Taktik?
- Wie wird Training organisiert?
- Wie entwickeln sich Spieler?
- Wie funktioniert die Kommunikation mit Spielern?
- Wie reagiert die Mannschaft auf Entscheidungen?
- Wie verhält sich die gegnerische Trainer-KI?

### SPIELERTRAINER

- Wie wird die Doppelrolle technisch abgebildet?
- Ist der Spielertrainer ein normaler Spieler mit zusätzlichen Trainerfunktionen?
- Wie werden Spieler- und Trainerattribute getrennt?
- Wie werden persönliche und sportliche Karriere verwaltet?
- Kann der Spielertrainer gleichzeitig Stammspieler und Trainer sein?
- Wie wird mit Verletzungen umgegangen?
- Was passiert, wenn der Spielertrainer nicht aufgestellt werden kann?
- Kann er sich selbst aufstellen?
- Wie werden Konflikte zwischen Eigeninteresse und Mannschaftsinteresse behandelt?
- Was passiert bei seiner Auswechslung?
- Wie funktioniert seine Nachfolge?

Untersuche besonders, ob der Spielertrainer-Modus technisch sauber auf dem normalen Trainer- und Spielersystem aufbauen kann.

---

## 4. PHASE 2 – TRAINER: SPORTLICHE FÜHRUNG

Prüfe und bewerte die folgenden Spielideen.

### A. Trainerpersönlichkeit

Jeder Trainer sollte eine eigene Persönlichkeit besitzen.

Mögliche Eigenschaften:

- Motivator.
- Taktikexperte.
- Disziplinfanatiker.
- Nachwuchsförderer.
- Defensivorientiert.
- Offensivorientiert.
- Menschenfänger.
- Autoritär.
- Diplomatisch.
- Emotional.
- Analytisch.
- Risikofreudig.
- Konservativ.

Prüfe, welche Eigenschaften tatsächliche Auswirkungen haben sollten.

Beispielsweise:

Ein taktisch starker Trainer kann bessere Spielpläne entwickeln, aber nicht unbedingt gut mit schwierigen Spielern umgehen.

Ein Motivator kann die Mannschaft mental stärken, verfügt aber vielleicht über weniger taktisches Wissen.

### B. Trainerattribute und Entwicklung

Untersuche:

- Taktisches Wissen.
- Trainingsqualität.
- Motivation.
- Kommunikation.
- Menschenführung.
- Disziplin.
- Talentförderung.
- Spielanalyse.
- Anpassungsfähigkeit.
- Erfahrung.
- Autorität.

Trainer sollten sich über ihre Karriere entwickeln können.

Mögliche Entwicklung:

- Erfolge.
- Niederlagen.
- Weiterbildungen.
- Erfahrungen.
- Konflikte.
- Vereinswechsel.
- Mentoring durch andere Trainer.

Prüfe, ob Trainer auch Schwächen entwickeln oder verlieren können.

### C. Trainerkarriere

- Vereinswechsel.
- Vertragsverhandlungen.
- Entlassungen.
- Rücktritte.
- Bewerbungen.
- Angebote anderer Vereine.
- Vertragsverlängerungen.
- Beförderungen.
- Wechsel in höhere Ligen.
- Wechsel in niedrigere Ligen.
- Vereinsloyalität.
- Trainerreputation.
- Persönliche Karriereziele.

Langzeitidee:

Ein Trainer beginnt bei einem kleinen Amateurverein und kann über viele Jahre eine bemerkenswerte Karriere entwickeln.

Er kann später gegen ehemalige Vereine antreten oder zu ihnen zurückkehren.

### D. Trainerteam

Untersuche die Einführung eines Trainerstabs:

- Co-Trainer.
- Torwarttrainer.
- Athletiktrainer.
- Fitnesstrainer.
- Taktiktrainer.
- Jugendtrainer.
- Analyst.
- Mannschaftsbetreuer.

Jede Position sollte einen klaren Nutzen haben.

Prüfe:

- Einstellungsverfahren.
- Persönlichkeiten.
- Kompetenzen.
- Gehälter.
- Verträge.
- Beziehungen.
- Zusammenarbeit.
- Konflikte.

Keine überdimensionierte Trainerverwaltung ohne spielerischen Mehrwert.

---

## 5. PHASE 3 – TAKTIK UND SPIELVORBEREITUNG

Dieser Bereich muss besonders gründlich untersucht werden, weil er direkt mit der Match Engine zusammenhängt.

### A. Taktische Identität

- Spielphilosophie.
- Formation.
- Spielaufbau.
- Pressing.
- Gegenpressing.
- Defensivverhalten.
- Umschaltspiel.
- Flügelspiel.
- Zentrumsspiel.
- Konter.
- Ballbesitz.
- Direktes Spiel.
- Positionsspiel.
- Standardsituationen.

Prüfe, welche taktischen Parameter bereits existieren und wie sie tatsächlich von der Match Engine verarbeitet werden.

### B. Individuelle Spieleranweisungen

- Positionierung.
- Laufwege.
- Pressingverhalten.
- Defensivaufgaben.
- Offensivaufgaben.
- Risiko.
- Passverhalten.
- Bewegungsfreiheit.
- Rollenverständnis.

Untersuche, ob individuelle Anweisungen tatsächlich einen messbaren Einfluss auf das Spielverhalten haben.

### C. Taktische Anpassungen während des Spiels

Der Trainer soll auf Spielsituationen reagieren können.

Beispiele:

- Formation wechseln.
- Pressing intensivieren.
- Defensiver agieren.
- Spielerrollen verändern.
- Tempo erhöhen.
- Spiel beruhigen.
- Wechsel vornehmen.
- Auf einen Rückstand reagieren.
- Eine Führung absichern.

Wichtig:

Taktische Veränderungen müssen von der Match Engine berücksichtigt werden.

Keine rein kosmetischen Einstellungen.

### D. Gegneranalyse

Vor jedem Spiel sollte eine sinnvolle Vorbereitung möglich sein.

- Gegnerformation.
- Schlüsselspieler.
- Schwachstellen.
- Stärken.
- Spielphilosophie.
- Standardsituationen.
- Letzte Ergebnisse.
- Verletzungen.
- Sperren.

Mögliche Analysewerkzeuge:

- Co-Trainer-Bericht.
- Scout-Bericht.
- Eigene Beobachtung.
- Historische Begegnungen.
- Datenanalyse.

Prüfe, welche Informationen der Trainer tatsächlich kennen kann.

Vermeide unrealistische Allwissenheit.

### E. Spielvorbereitung

- Trainingsschwerpunkt.
- Gegnerbezogenes Training.
- Standardsituationen.
- Mannschaftsbesprechung.
- Einzelgespräche.
- Motivationsansprache.
- Kaderplanung.
- Belastungssteuerung.

Entwickle ein System, das Vorbereitung sinnvoll macht, aber nicht in repetitiver Klickarbeit endet.

---

## 6. PHASE 4 – TRAINING UND SPIELERENTWICKLUNG

### A. Trainingssystem

Untersuche:

- Individuelles Training.
- Mannschaftstraining.
- Positionstraining.
- Techniktraining.
- Taktiktraining.
- Kondition.
- Athletik.
- Regeneration.
- Standardsituationen.
- Mentales Training.
- Torwarttraining.

### B. Trainingsplanung

Mögliche Wochenstruktur:

- Montag: Regeneration.
- Dienstag: Technik.
- Mittwoch: Taktik.
- Donnerstag: Intensives Mannschaftstraining.
- Freitag: Spielvorbereitung.
- Samstag: Spieltag.
- Sonntag: Pause.

Die Trainingsplanung muss dynamisch auf den Spielkalender reagieren.

### C. Individuelle Entwicklung

Spieler sollten unterschiedlich auf Training reagieren.

Einflussfaktoren:

- Alter.
- Talent.
- Motivation.
- Persönlichkeit.
- Trainingsqualität.
- Trainerkompetenz.
- Spielpraxis.
- Verletzungen.
- Fitness.
- Position.
- Mentale Verfassung.

### D. Trainingsgruppen

- Erste Mannschaft.
- Ersatzspieler.
- Nachwuchsspieler.
- Rekonvaleszenten.
- Individuelle Fördergruppen.

Prüfe, ob Trainingsgruppen eine sinnvolle Erweiterung darstellen.

### E. Talententwicklung

Ein Trainer soll Spieler gezielt fördern können.

- Positionswechsel.
- Neue Spielrollen.
- Individuelle Entwicklungspläne.
- Mentoring.
- Spezialtraining.
- Integration von Jugendspielern.

Wichtig: Spielerentwicklung muss nachvollziehbar sein und darf nicht einfach zufällige Attributsteigerungen erzeugen.

---

## 7. PHASE 5 – MANNSCHAFTSFÜHRUNG UND KABINENLEBEN

Ein Trainer muss Menschen führen können.

Das soll deutlich mehr sein als ein einfacher Moralwert.

### A. Mannschaftshierarchie

- Kapitän.
- Vizekapitän.
- Führungsspieler.
- Leistungsträger.
- Ergänzungsspieler.
- Nachwuchsspieler.
- Reservisten.
- Außenseiter.

Prüfe, wie sich Hierarchien aus Persönlichkeit, Erfahrung und Spielpraxis entwickeln.

### B. Beziehungen

- Trainer-Spieler-Beziehung.
- Spieler-Spieler-Beziehung.
- Kapitän-Trainer-Beziehung.
- Beziehungen innerhalb der Mannschaft.
- Rivalitäten.
- Freundschaften.
- Konflikte.

### C. Trainerentscheidungen

- Stammspieler bevorzugen.
- Junge Spieler fördern.
- Leistung belohnen.
- Disziplinarische Maßnahmen.
- Kapitänswechsel.
- Einzelgespräche.
- Mannschaftsbesprechungen.
- Konflikte lösen.
- Spieler motivieren.

### D. Dynamische Ereignisse

Beispiele:

- Ein Spieler beschwert sich über fehlende Einsatzzeit.
- Zwei Spieler streiten um dieselbe Position.
- Der Kapitän kritisiert die Trainingsintensität.
- Ein Nachwuchsspieler fordert mehr Verantwortung.
- Ein Führungsspieler verliert das Vertrauen in den Trainer.
- Die Mannschaft fordert einen anderen Spielstil.
- Ein Spieler hat persönliche Probleme.
- Ein Reservist droht mit Vereinswechsel.

Ereignisse müssen nachvollziehbare Ursachen besitzen.

### E. Mannschaftschemie

Untersuche ein dynamisches System aus:

- Vertrauen.
- Zusammenhalt.
- Motivation.
- Zufriedenheit.
- Disziplin.
- Hierarchie.
- Taktischem Verständnis.

Vermeide redundante Zufriedenheits- und Moralwerte ohne unterschiedliche Bedeutung.

---

## 8. PHASE 6 – SPIELERTRAINER: DIE DOPPELTE ROLLE

Dieser Bereich benötigt eine eigene, besonders gründliche Designanalyse.

Der Spielertrainer ist kein normaler Trainer und auch kein normaler Spieler.

Er muss beide Rollen glaubwürdig miteinander verbinden.

### A. Doppelte Karriere

Der Spielertrainer besitzt zwei Entwicklungsbereiche:

Spielerkarriere:

- Attribute.
- Fitness.
- Alter.
- Position.
- Spielpraxis.
- Verletzungen.
- Verträge.
- Persönliche Karriereziele.

Trainerkarriere:

- Taktisches Wissen.
- Trainingskompetenz.
- Menschenführung.
- Motivation.
- Erfahrung.
- Reputation.
- Trainerverträge.
- Sportliche Erfolge.

Prüfe, ob diese Bereiche sauber getrennt und trotzdem miteinander verbunden werden können.

### B. Selbstaufstellung

Eine besonders wichtige Designfrage:

Kann sich der Spielertrainer selbst aufstellen?

Mögliche Mechaniken:

- Automatische Aufstellung nach Leistung.
- Selbstaufstellung.
- Taktisch begründete Selbstaufstellung.
- Mannschaftsinterne Kritik bei ungerechtfertigter Selbstbevorzugung.
- Vertrauen der Spieler.
- Konflikte mit dem Co-Trainer.

Die Selbstaufstellung darf kein automatischer Vorteil sein.

Ein Spielertrainer muss sich selbst genauso kritisch bewerten können wie andere Spieler.

### C. Eigene Leistung und Verantwortung

Untersuche folgende Situationen:

- Der Spielertrainer spielt schlecht.
- Der Spielertrainer ist verletzt.
- Der Spielertrainer wird gesperrt.
- Der Spielertrainer verliert seinen Stammplatz.
- Ein jüngerer Spieler ist besser.
- Die Mannschaft fordert seine Auswechslung.
- Der Spielertrainer muss sich selbst auswechseln.
- Der Spielertrainer steht unter besonderem Erfolgsdruck.

Wie wirkt sich das auf seine Autorität aus?

### D. Training als Spielertrainer

Der Spielertrainer muss seine eigenen Trainingsinteressen mit den Bedürfnissen der Mannschaft vereinbaren.

Beispiele:

- Er trainiert sich selbst besonders intensiv.
- Er vernachlässigt seine eigene Fitness zugunsten der Trainingsorganisation.
- Er konzentriert sich auf die Förderung junger Spieler.
- Er trainiert gemeinsam mit der Mannschaft.
- Er benötigt einen Co-Trainer, der die Trainingsleitung übernimmt.

Prüfe, ob der Spielertrainer eigene Entwicklungsziele verfolgen kann.

### E. Alters- und Karriereverlauf

Eine besonders wichtige Langzeitmechanik.

Beispiel:

Mit 24 Jahren übernimmt ein Spieler erstmals eine Spielertrainerrolle.

Mit 28 Jahren ist er ein wichtiger Leistungsträger und entwickelt sich gleichzeitig als Trainer.

Mit 33 Jahren spielt er immer weniger, übernimmt aber zunehmend taktische und organisatorische Verantwortung.

Mit 37 Jahren wird er hauptsächlich als Trainer eingesetzt.

Mit 39 Jahren beendet er seine aktive Karriere und kann vollständig in den Trainermodus wechseln.

Diese Entwicklung soll nicht künstlich vorgeschrieben sein.

Sie soll aus Alter, Fitness, Leistung, Persönlichkeit und individuellen Entscheidungen entstehen.

### F. Das Ende der Spielerkarriere

Wenn der Spielertrainer seine aktive Karriere beendet:

- Bleibt er beim Verein?
- Übernimmt er eine reine Trainerrolle?
- Kann er einen anderen Verein trainieren?
- Wird sein Spielervertrag umgewandelt?
- Wie verändert sich seine Reputation?
- Wie reagieren Mannschaft und Vorstand?
- Kann er als Vereinslegende gelten?

Prüfe einen fließenden Übergang vom Spielertrainer zum normalen Trainer.

### G. Co-Trainer und Delegation

Der Spielertrainer benötigt eventuell Unterstützung.

Ein Co-Trainer kann:

- Das Training leiten.
- Taktische Analysen durchführen.
- Die Mannschaft während des Spiels betreuen.
- Auswechslungen empfehlen.
- Spieler unterstützen.
- Die Mannschaft übernehmen, wenn der Spielertrainer nicht spielen kann.

Prüfe, welche Aufgaben delegierbar sein sollten.

---

## 9. PHASE 7 – SPIELTAG UND MATCH ENGINE

Die Verbindung zwischen Trainerentscheidungen und Match Engine ist entscheidend.

Prüfe, ob die folgenden Mechaniken tatsächlich in der Spielsimulation berücksichtigt werden:

- Formation.
- Spielerrollen.
- Taktische Anweisungen.
- Fitness.
- Ermüdung.
- Moral.
- Teamchemie.
- Erfahrung.
- Trainingszustand.
- Gegneranalyse.
- Trainerkompetenz.
- Spielvorbereitung.
- Wechsel.
- Taktische Anpassungen.

### Besondere Szenarien

- Trainer reagiert auf einen Rückstand.
- Mannschaft verteidigt eine Führung.
- Schlüsselspieler verletzt sich.
- Ein Platzverweis verändert die Formation.
- Ein Spieler kann seine Position nicht mehr ausfüllen.
- Der Gegner wechselt seine Taktik.
- Der Trainer reagiert zu spät.
- Der Spielertrainer wird ausgewechselt.

Prüfe die tatsächlichen Auswirkungen auf das Match Engine-Verhalten.

Identifiziere unrealistische oder ausnutzbare Mechaniken.

---

## 10. PHASE 8 – TRAINER-KI UND GEGENSPIELER

Andere Trainer sollen eigenständig und glaubwürdig handeln.

Untersuche:

- Taktische Vorlieben.
- Spielerpräferenzen.
- Rotationsverhalten.
- Trainingsschwerpunkte.
- Nachwuchsförderung.
- Wechselentscheidungen.
- Reaktion auf Rückstände.
- Reaktion auf Verletzungen.
- Anpassung an Gegner.
- Personalentscheidungen.
- Trainerwechsel.

### Dynamische Trainerpersönlichkeiten

Ein defensiver Trainer soll anders agieren als ein offensivorientierter Trainer.

Ein Nachwuchsförderer soll junge Spieler anders behandeln als ein erfolgsorientierter Trainer.

### Langzeitentwicklung

Trainer können:

- Erfahrungen sammeln.
- Ihre Taktik verändern.
- Neue Vereine übernehmen.
- Entlassen werden.
- Karrierepausen machen.
- Zurückkehren.
- Ihre Fähigkeiten verbessern.

Prüfe, wie die Trainer-KI über 10 bis 30 Saisons glaubwürdig funktionieren kann.

---

## 11. PHASE 9 – LEGACY UND LANGZEITKARRIERE

Dieser Bereich soll verhindern, dass Trainerkarrieren nach einigen Saisons monoton werden.

### A. Trainerlegenden

- Rekordtrainer.
- Aufstiegstrainer.
- Pokaltrainer.
- Nachwuchsförderer.
- Vereinsretter.
- Kulttrainer.
- Taktikpionier.

Trainer erhalten eine nachvollziehbare Karrierehistorie.

### B. Historische Beziehungen

- Ehemalige Spieler werden Trainer.
- Ehemalige Trainer werden Gegner.
- Trainer kehren zu alten Vereinen zurück.
- Spieler wechseln zu ehemaligen Trainern.
- Co-Trainer übernehmen Mannschaften.
- Trainer entwickeln langfristige Rivalitäten.

### C. Persönliche Trainerhistorie

Speichere:

- Karrierevereine.
- Amtszeiten.
- Titel.
- Aufstiege.
- Abstiege.
- Entlassungen.
- Erfolge.
- Niederlagen.
- Entwickelte Talente.
- Besondere Spiele.
- Historische Rivalitäten.

### D. Trainerphilosophie

Die Traineridentität soll sich über die Karriere entwickeln.

Beispiele:

- Vom defensiven Trainer zum offensiven Spielgestalter.
- Vom Nachwuchsförderer zum erfahrenen Erfolgstrainer.
- Vom emotionalen Motivator zum taktischen Strategen.

### E. Generationenwechsel

Langfristig sollen ehemalige Spieler und Co-Trainer eigene Trainerkarrieren entwickeln.

Ein ehemaliger Spieler kann später:

- Co-Trainer werden.
- Jugendtrainer werden.
- Cheftrainer werden.
- Einen anderen Verein übernehmen.
- Zum ehemaligen Verein zurückkehren.

---

## 12. PHASE 10 – GEMEINSAME SYSTEMARCHITEKTUR

Untersuche, welche Systeme von TRAINER und SPIELERTRAINER gemeinsam genutzt werden können.

Ziel ist eine gemeinsame technische Grundlage.

Beispiel:

```
CAREER SYSTEM
│
├── PLAYER CAREER
│   ├── Attributes
│   ├── Fitness
│   ├── Contracts
│   └── Development
│
├── COACH CAREER
│   ├── Coaching Attributes
│   ├── Reputation
│   ├── Contracts
│   └── Experience
│
├── PLAYER-COACH CAREER
│   ├── Player Role
│   ├── Coach Role
│   ├── Role Interaction
│   └── Career Transition
│
└── SHARED FOOTBALL WORLD
    ├── Match Engine
    ├── Clubs
    ├── Players
    ├── Coaches
    ├── Competitions
    └── Historical Records
```

Prüfe, ob diese Architektur zur tatsächlichen Projektstruktur passt.

Erstelle konkrete Architekturvorschläge.

Keine unnötige Überabstraktion.

### Besondere Architekturfragen

- Können Spieler und Trainer dieselbe Personenidentität verwenden?
- Wie werden Spieler- und Trainerattribute gespeichert?
- Wie werden Karrierewechsel verarbeitet?
- Wie werden Rollenwechsel gespeichert?
- Wie werden Verträge verwaltet?
- Wie werden historische Daten archiviert?
- Wie funktionieren Savegames?
- Wie werden alte Spielstände migriert?

---

## 13. PHASE 11 – FEATURE-SCORING

Bewerte jede neue Idee anhand folgender Kriterien.

Skala: 1 bis 10.

| Kriterium | Gewichtung |
|---|---|
| Gameplay-Wert | 25 % |
| Langzeitmotivation | 25 % |
| Realismus und Immersion | 15 % |
| Originalität | 10 % |
| Technische Machbarkeit | 10 % |
| Implementierungsaufwand | 5 % |
| Systemabhängigkeit | 5 % |
| Wartbarkeit | 5 % |

Entscheidungskategorien:

- KEEP – Unbedingt übernehmen.
- EXPAND – Bestehendes System erweitern.
- MERGE – Mit anderen Features zusammenführen.
- LATER – Später implementieren.
- OPTIONAL – Zusatzfeature.
- REWORK – Konzept verändern.
- DROP – Nicht sinnvoll.

Jede Bewertung benötigt eine konkrete Begründung.

Unterscheide zwischen TRAINER und SPIELERTRAINER.

---

## 14. PHASE 12 – LANGZEITSIMULATION

Entwickle Testkonzepte für:

- 5 Saisons.
- 10 Saisons.
- 20 Saisons.
- 30 Saisons.

### Szenario A: Erfolgreicher Trainer

- Beginnt bei einem kleinen Verein.
- Entwickelt eine Mannschaft.
- Steigt mehrfach auf.
- Wechselt zu größeren Vereinen.
- Entwickelt sich zum erfahrenen Trainer.

### Szenario B: Durchschnittlicher Trainer

- Wechselt zwischen Vereinen.
- Hat sportliche Höhen und Tiefen.
- Muss mit Entlassungen umgehen.
- Entwickelt seine Fähigkeiten langsam.

### Szenario C: Spielertrainer

- Beginnt als aktiver Spieler.
- Übernimmt einen kleinen Verein.
- Entwickelt seine Trainerfähigkeiten.
- Verliert mit zunehmendem Alter an körperlicher Leistungsfähigkeit.
- Übernimmt immer mehr Traineraufgaben.
- Beendet seine aktive Karriere.
- Wird Cheftrainer.

### Szenario D: Gescheiterter Spielertrainer

- Sportlich schwache Leistungen.
- Konflikte innerhalb der Mannschaft.
- Verlust der Autorität.
- Verletzungen.
- Schlechte Trainerentscheidungen.
- Gefahr des Karriereendes.

Prüfe, ob die Systeme solche unterschiedlichen Karriereverläufe glaubwürdig ermöglichen.

Wichtig: Konzeptuelle Simulationen dürfen nicht als tatsächlich ausgeführte technische Tests dargestellt werden.

---

## 15. PHASE 13 – UI/UX

Analysiere die bestehenden Oberflächen.

Entwickle Verbesserungsvorschläge für:

### TRAINER

- Trainer-Dashboard.
- Mannschaftsübersicht.
- Taktikzentrale.
- Trainingsplanung.
- Gegneranalyse.
- Kaderplanung.
- Mannschaftshierarchie.
- Spielerentwicklung.
- Trainerkarriere.
- Ereignisse und Entscheidungen.

### SPIELERTRAINER

Zusätzlich:

- Persönliches Spielerprofil.
- Eigene Fitness.
- Eigene Entwicklung.
- Eigene Vertragslage.
- Eigene Einsatzzeiten.
- Doppelrollen-Dashboard.
- Karriereübergang.
- Delegationsverwaltung.

Wichtig:

Der Spielertrainer darf nicht zwei vollständig getrennte Benutzeroberflächen benötigen.

Entwickle eine sinnvolle Verbindung beider Rollen.

Die Bedienung muss übersichtlich bleiben.

---

## 16. PHASE 14 – ROADMAP UND IMPLEMENTIERUNGSPLAN

Erstelle eine priorisierte Roadmap.

### P0 – Technische Grundlagen

Notwendige Architektur- und Stabilitätsarbeiten.

### P1 – Kern-Gameplay

Taktik, Training, Mannschaftsführung und grundlegende Karrierefunktionen.

### P2 – Spieltiefe

Persönlichkeiten, Beziehungen, Trainerteam und dynamische Ereignisse.

### P3 – Langzeitkarriere

Trainerentwicklung, Spielertrainer-Übergänge, Legacy und historische Beziehungen.

### P4 – Erweiterungen

Zusätzliche Wettbewerbe, besondere Ereignisse und weitere optionale Systeme.

Für jedes Feature:

- Status.
- Ziel.
- Betroffene Dateien.
- Abhängigkeiten.
- Implementierungsaufwand.
- Technische Risiken.
- Spielerischer Mehrwert.
- Akzeptanzkriterien.
- Benötigte Tests.

Erstelle einen Abhängigkeitsgraphen.

---

## 17. PHASE 15 – QA UND REGRESSIONSTESTS

Definiere für jedes größere Feature konkrete Testfälle.

Prüfe insbesondere:

- Karrierebeginn.
- Vereinswechsel.
- Trainerwechsel.
- Vertragsverlängerung.
- Entlassung.
- Saisonwechsel.
- Verletzungen.
- Sperren.
- Spielerentwicklung.
- Trainerentwicklung.
- Trainingsplanung.
- Taktikänderungen.
- Match Engine.
- Selbstaufstellung.
- Spielertrainer-Verletzung.
- Spielertrainer-Auswechslung.
- Spielertrainer-Karriereende.
- Übergang zum normalen Trainer.
- Savegame-Kompatibilität.

Besonders wichtig:

Ein Spielertrainer muss auch dann korrekt funktionieren, wenn er nicht spielen kann.

Es darf keine widersprüchlichen Zustände zwischen Spieler- und Trainerrolle geben.

Prüfe außerdem, dass Änderungen an den beiden Modi keine Regressionen in anderen Spielmodi verursachen.

---

## 18. VERBINDLICHE DOKUMENTATION

Erstelle die Ergebnisse im bestehenden Dokumentationssystem.

Falls noch keine passende Struktur vorhanden ist, schlage folgende Struktur vor:

```
docs/
└── TRAINER_MODES/
    ├── 00_EXECUTIVE_SUMMARY.md
    ├── 01_CURRENT_STATE_AUDIT.md
    ├── 02_TRAINER_MODE.md
    ├── 03_PLAYER_COACH_MODE.md
    ├── 04_TACTICS_AND_MATCH_ENGINE.md
    ├── 05_TRAINING_AND_DEVELOPMENT.md
    ├── 06_TEAM_MANAGEMENT.md
    ├── 07_COACH_AI.md
    ├── 08_LEGACY_AND_CAREER.md
    ├── 09_SHARED_ARCHITECTURE.md
    ├── 10_LONG_TERM_SIMULATION.md
    ├── 11_UI_UX.md
    ├── 12_IMPLEMENTATION_ROADMAP.md
    ├── 13_QA_AND_TEST_STRATEGY.md
    └── 14_OPEN_QUESTIONS_AND_RISKS.md
```

Alle Empfehlungen müssen mit dem tatsächlichen Projektstand abgeglichen sein.

Verwende konkrete Dateipfade und Funktionsnamen.

---

## 19. ABSCHLIESSENDE EXPERTENBEWERTUNG

Beantworte am Ende ausdrücklich:

1. Wie gut ist der aktuelle Trainermodus?
2. Wie gut ist der aktuelle Spielertrainer-Modus?
3. Welche Systeme sind bereits besonders gelungen?
4. Wo liegen die größten spielerischen Schwächen?
5. Welche fünf Features würden den größten Mehrwert bringen?
6. Welche Funktionen sollten beide Modi gemeinsam nutzen?
7. Wo ist eine klare technische Trennung notwendig?
8. Wie kann ein Spielertrainer glaubwürdig vom aktiven Spieler zum Vollzeittrainer werden?
9. Wie können Trainer über 20 bis 30 Saisons interessant bleiben?
10. Wie kann die Trainer-KI eine lebendige Fußballwelt erzeugen?
11. Welche technischen Probleme müssen vor neuen Features gelöst werden?
12. Welche Ideen sollten definitiv verworfen werden?

Entwickle außerdem deine eigene Vision für die langfristige Entwicklung beider Modi.

---

## 20. DEIN LEITGEDANKE

Sunday League soll nicht einfach ein Spiel sein, in dem man eine Mannschaft aufstellt und Spiele gewinnt.

Es soll die Geschichte einer Trainerkarriere erzählen.

Ein Trainer beginnt vielleicht bei einem kleinen Amateurverein.

Er kennt seine Spieler, entwickelt Talente, kämpft mit Niederlagen, gewinnt das Vertrauen seiner Mannschaft und entwickelt seine eigene Spielphilosophie.

Er wird entlassen, findet einen neuen Verein, trifft alte Spieler wieder und begegnet ehemaligen Weggefährten als Gegnern.

Ein Spielertrainer erlebt diese Geschichte aus einer noch persönlicheren Perspektive.

Er steht selbst auf dem Platz, muss Leistung bringen, Verantwortung übernehmen und gleichzeitig die Mannschaft führen.

Mit zunehmendem Alter verändert sich seine Rolle.

Vielleicht wird aus einem guten Spieler ein außergewöhnlicher Trainer.

Vielleicht scheitert er an der Doppelbelastung.

Vielleicht wird er zur Vereinslegende.

Diese Geschichten sollen nicht vorgegeben sein.

Sie sollen durch die Spielsysteme entstehen.

Das Ziel ist eine glaubwürdige, dynamische und generationenübergreifende Fußballsimulation.

Beginne jetzt mit PHASE 1.

Arbeite alle Phasen systematisch durch und dokumentiere die Ergebnisse.

WICHTIG: Ausschließlich Audit, Konzeption und Dokumentation. Keine Implementierung und keine Änderungen am bestehenden Gameplay-Code ohne gesonderte Freigabe.
