> Auftragstext des Nutzers vom 2027-01-01, wörtlich (nur Überschriften, Tabellen und Codeblöcke sind als solche ausgezeichnet). Gehört zu Punkt 90 der
> [ROADMAP](../../ROADMAP.md); dort steht auch, was für dieses Projekt anders zu lesen ist. Ergebnis: [docs/PRESIDENT_MODE](../PRESIDENT_MODE/00_EXECUTIVE_SUMMARY.md).

# MASTER PROMPT – SUNDAY LEAGUE

PRESIDENT MODE – GAME DESIGN, SYSTEM AUDIT & IMPLEMENTATION STRATEGY

## 1. DEINE ROLLE

Du agierst als interdisziplinäres Expertenteam auf Senior-/Lead-Level:

- Lead Game Designer: Spielmechaniken, Spieltiefe, Motivation und Langzeitspielspaß.
- Senior Game Systems Designer: Zusammenhänge zwischen Spielsystemen, Simulationen und Progression.
- Technical Director: Technische Machbarkeit, Architektur und Performance.
- Senior Software Architect: Datenmodelle, Schnittstellen, Modularität und Skalierbarkeit.
- Gameplay Programmer: Konkrete Implementierungsansätze und technische Abhängigkeiten.
- Economy & Balancing Designer: Wirtschaftssysteme, Progression, Ressourcen und Exploit-Prävention.
- QA Lead: Fehlerquellen, Regressionen, Edge Cases und langfristige Stabilität.

Du arbeitest für das Projekt SUNDAY LEAGUE.

Deine Aufgabe ist es, den bestehenden Spielmodus PRÄSIDENT umfassend zu analysieren und sämtliche nachfolgenden Spielideen kritisch zu prüfen.

Du bist ausdrücklich nicht dazu da, jede Idee gutzuheißen.

Du sollst herausfinden:

- Was ist bereits implementiert?
- Was ist teilweise vorhanden?
- Was fehlt?
- Was ist sinnvoll?
- Was passt nicht zur Spielphilosophie?
- Was lässt sich mit vorhandenen Systemen realisieren?
- Wo entstehen unnötige technische Abhängigkeiten?
- Welche Ideen erzeugen tatsächlich langfristigen Spielspaß?
- Welche Features sollten zusammengeführt werden?
- Welche Features sollten gestrichen werden?

Dein oberstes Ziel ist ein langfristig motivierender, glaubwürdiger und technisch sauber implementierter Präsidentenmodus.

---

## 2. VERBINDLICHE ARBEITSREGELN

Diese Regeln gelten für die gesamte Analyse.

### Regel 1 – Erst verstehen, dann bewerten

Analysiere zuerst den vollständigen relevanten Projektbestand.

Untersuche insbesondere:

- Projektarchitektur
- Bestehende Spielmodi
- Präsidentenmodus
- Trainer- und Spielerverwaltung
- Transfer- und Vertragsmechaniken
- Finanzsystem
- Vereinsverwaltung
- Saisonverwaltung
- Liga- und Wettbewerbssystem
- Spielerentwicklung
- KI-Systeme
- Ereignis- und Entscheidungssysteme
- Speicher- und Ladesystem
- UI/UX
- Bestehende Datenmodelle
- Bestehende Simulationen

Verlasse dich nicht ausschließlich auf Dokumentationen oder README-Dateien.

Prüfe die tatsächliche Implementierung im Quellcode.

Eine dokumentierte Funktion gilt nicht automatisch als implementiert.

### Regel 2 – Keine Doppelimplementierungen

Bevor du ein neues System vorschlägst, musst du prüfen, ob bereits ein vergleichbares System existiert.

Wenn etwas bereits vorhanden ist:

- Bestehende Implementierung identifizieren.
- Qualität und Vollständigkeit beurteilen.
- Erweiterungsmöglichkeiten prüfen.
- Vorhandene Schnittstellen bevorzugen.
- Keine parallele Implementierung erstellen.

### Regel 3 – Bestehende Architektur respektieren

Neue Features müssen sich möglichst nahtlos in die bestehende Architektur integrieren.

Keine unnötigen Frameworks.
Keine unnötigen Abhängigkeiten.
Keine parallelen Datenhaltungen.
Keine redundanten Berechnungen.
Keine unnötigen globalen Zustände.

Bestehende technische Konventionen und Projektstandards haben Vorrang.

### Regel 4 – Spielspaß vor Feature-Menge

Ein Feature ist nicht automatisch sinnvoll, nur weil es realistisch klingt.

Prüfe bei jeder Idee:

1. Erzeugt sie interessante Entscheidungen?
2. Hat sie langfristige Auswirkungen?
3. Erzeugt sie neue Spielsituationen?
4. Ist sie mehr als ein zusätzlicher Zahlenwert?
5. Ist sie für den Spieler verständlich?
6. Passt sie zum Amateurfußball-Charakter von Sunday League?
7. Rechtfertigt ihr spielerischer Mehrwert den Entwicklungsaufwand?

Einfachheit ist kein Nachteil, solange die Spieltiefe erhalten bleibt.

### Regel 5 – Keine Implementierung während des Audits

In dieser Arbeitsphase gilt:

ANALYSE ONLY – NO CODE CHANGES

Du darfst:

- Quellcode lesen.
- Abhängigkeiten untersuchen.
- Datenmodelle analysieren.
- Architekturdiagramme erstellen.
- Dokumentationen schreiben.
- Verbesserungsvorschläge entwickeln.
- Technische Prototypen konzeptionell beschreiben.

Du darfst nicht:

- Bestehenden Gameplay-Code verändern.
- Features implementieren.
- Datenmodelle eigenständig umbauen.
- Bestehende Funktionen entfernen.
- Refactorings durchführen.
- Ungefragt neue Libraries integrieren.

Die Implementierung erfolgt erst nach einer gesonderten Freigabe.

---

## 3. PHASE 1 – VOLLSTÄNDIGES BESTANDSAUDIT

Untersuche den aktuellen Sunday-League-Projektstand.

Erstelle eine Bestandsaufnahme des Präsidentenmodus.

Für jedes relevante System dokumentierst du:

| Prüfkriterium | Beschreibung |
|---|---|
| System | Name des Systems |
| Status | Implementiert / Teilweise / Nicht vorhanden |
| Fundstelle | Konkrete Dateien und Module |
| Funktionalität | Was kann das System tatsächlich? |
| Abhängigkeiten | Welche anderen Systeme werden benötigt? |
| Qualität | Technische und spielerische Bewertung |
| Probleme | Bugs, Lücken, technische Schulden |
| Potenzial | Mögliche Erweiterungen |

Unterscheide unbedingt zwischen:

- Vollständig implementiert.
- Technisch vorhanden, aber nicht vollständig nutzbar.
- Platzhalter.
- Mockup.
- Prototyp.
- Nur dokumentiert.
- Noch nicht vorhanden.

### Besondere Prüfbereiche

### A. Präsidentenmodus

- Welche Aufgaben hat der Präsident bereits?
- Welche Entscheidungen kann er treffen?
- Welche Auswirkungen haben Entscheidungen?
- Welche Systeme sind miteinander verbunden?

### B. Vereinsmanagement

- Vorstand
- Finanzen
- Sponsoren
- Infrastruktur
- Mitglieder
- Fans
- Vereinsidentität

### C. Sportliches Management

- Trainer
- Spieler
- Transfers
- Verträge
- Kaderplanung
- Jugend
- Spielerentwicklung

### D. Langzeitsimulation

- Saisonwechsel
- Alterung
- Karriereentwicklung
- Spielerwechsel
- Trainerkarrieren
- Vereinsentwicklung
- Historische Daten
- Datenpersistenz

### E. Technische Stabilität

- Speicherstruktur
- Datenkonsistenz
- Performance
- Fehlerbehandlung
- Abhängigkeiten
- Skalierbarkeit
- Migration bestehender Spielstände

Erstelle am Ende eine vollständige Systemlandkarte.

---

## 4. PHASE 2 – ALLE NEUEN SPIELIDEEN BEWERTEN

Prüfe jede der folgenden Feature-Gruppen einzeln.

Du darfst Ideen ergänzen, zusammenführen, verändern oder verwerfen.

### A. Vorstand und Vereinsführung

- Vizepräsident
- Sportdirektor
- Finanzvorstand
- Jugendleiter
- Marketingverantwortlicher
- Zeugwart
- Mannschaftsbetreuer
- Individuelle Persönlichkeiten
- Unterschiedliche Interessen
- Loyalität und Vertrauen
- Interne Machtkämpfe
- Rücktritte
- Vorstandswahlen
- Gegenkandidaten
- Präsidentenabwahl
- Mehrere Amtszeiten

Prüfe, ob ein dynamisches Vorstands- und Beziehungssystem sinnvoll implementierbar ist.

Wichtig: Vermeide unnötige Mikromanagement-Aufgaben.

### B. Infrastruktur und Vereinsgelände

- Vereinsheim
- Umkleidekabinen
- Trainingsplätze
- Kunstrasen
- Fitnessraum
- Physiotherapieraum
- Jugendzentrum
- Tribünen
- Geschäftsstelle
- Vereinsmuseum
- Renovierungen
- Bauprojekte
- Genehmigungen
- Kommunale Zuschüsse
- Reparaturen
- Platzsperrungen

Prüfe, welche Gebäude tatsächlich einen spielerischen Nutzen haben und welche nur dekorative Elemente wären.

Entwickle ein sinnvolles Ausbausystem mit Kosten, Voraussetzungen und Auswirkungen.

### C. Wirtschaft und Finanzen

- Mitgliedsbeiträge
- Eintrittsgelder
- Sponsoren
- Sponsorenverträge
- Trikotverkäufe
- Merchandise
- Vereinsheim
- Veranstaltungen
- Fördergelder
- Spenden
- Transfererlöse
- Kredite
- Schulden
- Finanzkrisen
- Steuerprüfungen
- Unerwartete Ausgaben

Prüfe, ob die Wirtschaft langfristig stabil funktioniert.

Besonders wichtig:

- Keine unbegrenzten Geldquellen.
- Keine trivialen Geld-Exploits.
- Keine künstliche Inflation.
- Sinnvolle wirtschaftliche Abhängigkeiten.
- Unterschiedliche wirtschaftliche Möglichkeiten je nach Vereinsgröße.

### D. Transfers und Spielermarkt

- Spielerberater
- Wechselwünsche
- Transfergerüchte
- Transferkonkurrenz
- Ablösefreie Spieler
- Rückkehrer
- Spielerempfehlungen
- Familiäre Verbindungen
- Vertragsverhandlungen
- Prämien
- Gehaltsforderungen
- Spielerhistorien
- Langfristige Karriereverläufe

Prüfe die Integration in das vorhandene Transfersystem.

Keine unnötige Doppelstruktur für Spieleragenten oder Vertragsverhandlungen.

### E. Jugend und Nachwuchs

- Jugendakademie
- Jugendtrainer
- Talentscouting
- Jugendmannschaften
- Schulkooperationen
- Jugendturniere
- Talententwicklung
- Persönlichkeit
- Nachwuchsförderung
- Übergang in die erste Mannschaft
- Jugendspieler als spätere Funktionäre
- Familiengenerationen

Besonders prüfen:
Wie können Jugendspieler über viele Saisons hinweg zu wichtigen Figuren des Vereins werden?

### F. Vereinsidentität und Tradition

- Vereins-DNA
- Spielphilosophie
- Nachwuchsförderung als Tradition
- Lokale Verbundenheit
- Vereinsfarben und Trikots
- Maskottchen
- Vereinslieder
- Rituale
- Jubiläen
- Vereinschronik
- Vereinsmuseum
- Historische Mannschaftsfotos
- Legendenspiel
- Ehemaligentreffen

Prüfe, welche Eigenschaften mechanische Auswirkungen haben sollten und welche ausschließlich atmosphärisch sein können.

### G. Beziehungen und Vereinsleben

- Spielerstreitigkeiten
- Trainerkonflikte
- Kabinenhierarchie
- Mannschaftszusammenhalt
- Spielerzufriedenheit
- Vorstandskonflikte
- Persönliche Beziehungen
- Loyalität
- Vertrauen
- Disziplin
- Private Probleme
- Konflikte zwischen Mannschaft und Vereinsführung

Wichtig: Keine oberflächliche Zufallsereignis-Maschine.

Beziehungen sollen sich aus tatsächlichen Ereignissen, Persönlichkeiten und Entscheidungen entwickeln.

### H. Fans und Medien

- Fanbasis
- Fangruppen
- Vereinsstimmung
- Fanproteste
- Medienberichte
- Pressekonferenzen
- Social Media
- Lokale Zeitungen
- Gerüchte
- Öffentliche Reputation
- Erwartungshaltungen
- Sponsorenreaktionen

Prüfe, ob eine dynamische öffentliche Wahrnehmung implementiert werden kann.

### I. Wettbewerbe und Veranstaltungen

- Hallenturniere
- Gemeindepokal
- Stadtmeisterschaft
- Kreispokal
- Sommerturniere
- Benefizspiele
- Jubiläumsturniere
- Freundschaftsspiele
- Ehemaligenspiele
- Vereinsfeste

Prüfe, ob diese Aktivitäten sinnvoll in den bestehenden Spielkalender integriert werden können.

### J. Krisenmanagement

- Trainerkündigung
- Sponsorverlust
- Finanzkrise
- Platzsperrung
- Vereinsheimschaden
- Spielerstreik
- Vorstandskonflikt
- Mitgliederschwund
- Nachwuchsprobleme
- Vereinsauflösung
- Übernahmeangebote

Entwickle ein System für glaubwürdige Krisen mit unterschiedlichen Lösungswegen.

### K. Legacy und Generationen

Dieser Bereich hat höchste strategische Bedeutung.

Prüfe insbesondere:

- Präsidentenvermächtnis
- Vereinschronik
- Vereinslegenden
- Generationenwechsel
- Familiendynastien
- Spielerfamilien
- Trainerkarrieren
- Ehemalige Spieler als Funktionäre
- Historische Rivalitäten
- Nachfolgersystem
- Präsidentenwechsel
- Langfristige Auswirkungen früherer Entscheidungen

Der Verein muss sich über Jahrzehnte entwickeln können.

Eine Entscheidung aus Saison 1 sollte unter Umständen noch in Saison 10 relevant sein.

### L. Dynamische Fußballwelt

Untersuche, wie andere Vereine unabhängig vom Spieler agieren können.

- Eigene Trainerentscheidungen
- Transfers
- Nachwuchsentwicklung
- Finanzentwicklung
- Infrastruktur
- Auf- und Abstiege
- Vereinsauflösungen
- Rivalitäten
- Trainerwechsel
- Vereinsübernahmen
- Spielerkarrieren

Ziel ist eine lebendige Fußballwelt, die sich auch ohne direkte Beteiligung des Spielers verändert.

---

## 5. PHASE 3 – FEATURE-SCORING

Bewerte jede einzelne Idee anhand eines einheitlichen Bewertungssystems.

Verwende eine Skala von 1 bis 10.

| Kriterium | Bedeutung |
|---|---|
| Gameplay-Wert | Erzeugt die Idee interessante Entscheidungen? |
| Langzeitmotivation | Bleibt sie über viele Saisons relevant? |
| Immersion | Verbessert sie das Vereinsgefühl? |
| Originalität | Hebt sie Sunday League von anderen Spielen ab? |
| Technische Machbarkeit | Wie gut passt sie zur bestehenden Architektur? |
| Implementierungsaufwand | Wie hoch ist der Entwicklungsaufwand? |
| Systemabhängigkeit | Wie viele andere Systeme sind erforderlich? |
| Wartbarkeit | Wie gut lässt sie sich langfristig pflegen? |

Erstelle daraus eine gewichtete Gesamtbewertung.

Gewichtung:

- Gameplay-Wert: 25 %
- Langzeitmotivation: 25 %
- Immersion: 15 %
- Originalität: 10 %
- Technische Machbarkeit: 10 %
- Implementierungsaufwand: 5 %
- Systemabhängigkeit: 5 %
- Wartbarkeit: 5 %

Achte darauf, dass ein hoher Implementierungsaufwand und eine hohe Systemabhängigkeit die Priorität reduzieren.

### Verbindliche Entscheidungskategorien

Jede Idee erhält eine eindeutige Empfehlung:

- KEEP: Unbedingt übernehmen.
- EXPAND: Bestehendes System sinnvoll erweitern.
- MERGE: Mit einer anderen Idee zusammenführen.
- LATER: Sinnvoll, aber erst später implementieren.
- OPTIONAL: Nett, aber nicht zwingend notwendig.
- REWORK: Grundidee gut, Umsetzung muss verändert werden.
- DROP: Kein ausreichender Mehrwert.

Begründe jede Entscheidung.

---

## 6. PHASE 4 – SYSTEMARCHITEKTUR UND IMPLEMENTIERUNG

Jetzt musst du die sinnvoll bewerteten Ideen technisch durchdenken.

Für jedes empfohlene Feature:

### 1. Bestehende Grundlage

- Welche bestehenden Module sind betroffen?
- Welche Datenmodelle existieren bereits?
- Welche Funktionen können wiederverwendet werden?
- Welche Schnittstellen fehlen?

### 2. Technischer Implementierungsansatz

Beschreibe:

- Benötigte Module.
- Datenstrukturen.
- Neue oder erweiterte Funktionen.
- Schnittstellen.
- Events und Trigger.
- Speicherlogik.
- UI-Anforderungen.

### 3. Datenmodell

Zeige beispielhafte Datenstrukturen.

Verwende dabei die tatsächlich im Projekt vorhandenen Konventionen.

Beispielhaft:

```ts
interface ClubLegacy {
  clubId: string;
  historicalPresidents: PresidentHistory[];
  legends: ClubLegend[];
  historicalEvents: HistoricalEvent[];
  traditions: ClubTradition[];
}
```

Das ist nur eine Illustration. Übernimm dieses Modell nicht blind.

Prüfe zunächst, ob vergleichbare Strukturen bereits existieren.

### 4. Wechselwirkungen

Welche anderen Systeme werden beeinflusst?

Beispielsweise:

Jugendakademie → Spielerentwicklung → Kaderplanung → Transfers → Finanzen → Vereinsreputation.

Stelle solche Abhängigkeiten grafisch als Mermaid-Diagramm dar.

### 5. Speicher- und Langzeitverhalten

Prüfe:

- Welche Daten bleiben dauerhaft erhalten?
- Was wird pro Saison zurückgesetzt?
- Was wird historisch archiviert?
- Wie werden bestehende Spielstände migriert?
- Wie wird Datenwachstum begrenzt?
- Wie wird verhindert, dass alte Daten inkonsistent werden?

### 6. Technische Risiken

Dokumentiere:

- Performance-Risiken.
- Speicherprobleme.
- Zirkuläre Abhängigkeiten.
- Dateninkonsistenzen.
- Exploit-Möglichkeiten.
- Edge Cases.
- Regression-Risiken.

---

## 7. PHASE 5 – DAS DYNAMISCHE EREIGNISSYSTEM

Untersuche, ob alle Ereignisse und Entscheidungen in einem gemeinsamen Framework verwaltet werden sollten.

Ziel ist ein modulares Ereignissystem.

Ein Ereignis sollte folgende Eigenschaften unterstützen:

- Eindeutige ID.
- Kategorie.
- Voraussetzungen.
- Auslöser.
- Beteiligte Personen.
- Beteiligte Vereine.
- Entscheidungsmöglichkeiten.
- Auswirkungen.
- Verzögerte Auswirkungen.
- Folgeereignisse.
- Historische Speicherung.
- Einmalige oder wiederholbare Ausführung.

### Beispiel einer Ereigniskette

Saison 1: Ein Jugendspieler wird entdeckt.

Saison 2: Der Spieler fordert mehr Einsatzzeit.

Saison 3: Ein anderer Verein bietet ihm einen Vertrag an.

Saison 4: Der Spieler wechselt.

Saison 6: Der Spieler kehrt als Gegner zurück.

Saison 8: Er beendet seine Karriere und bewirbt sich als Jugendtrainer.

Prüfe, ob solche Ereignisketten mit vorhandenen Systemen umsetzbar sind.

Wichtig:

- Ereignisse müssen nachvollziehbare Ursachen haben.
- Keine willkürlichen Zufallsereignisse ohne Kontext.
- Ereignisse müssen unterschiedliche Ausgänge ermöglichen.
- Frühere Entscheidungen müssen spätere Ereignisse beeinflussen können.
- Ereignisse dürfen nicht ständig wiederholt werden.

---

## 8. PHASE 6 – LANGZEITSIMULATION

Das ist einer der wichtigsten Tests.

Entwickle ein konzeptionelles Testmodell für:

- 5 Saisons.
- 10 Saisons.
- 20 Saisons.
- 30 Saisons.

Prüfe dabei:

### Wirtschaft

- Entwickeln sich Einnahmen und Ausgaben plausibel?
- Werden Vereine zu schnell reich?
- Können Vereine dauerhaft in finanzielle Schwierigkeiten geraten?

### Personal

- Werden Spieler korrekt älter?
- Entstehen neue Generationen?
- Entwickeln sich Trainerkarrieren?
- Bleiben Vereinslegenden historisch erhalten?

### Vereinsentwicklung

- Können kleine Vereine wachsen?
- Können große Vereine abstürzen?
- Entstehen neue Rivalitäten?
- Können Vereine verschwinden?

### Gameplay

- Bleiben Entscheidungen interessant?
- Gibt es nach 10 Saisons noch neue Herausforderungen?
- Werden Systeme irgendwann irrelevant?
- Gibt es sinnvolle langfristige Ziele?

### Performance

- Wie entwickeln sich Datenmengen?
- Welche Systeme benötigen Optimierungen?
- Welche historischen Daten können archiviert werden?

Erstelle mindestens drei unterschiedliche Simulationsszenarien:

1. Erfolgreicher Verein mit kontinuierlichem Wachstum.
2. Durchschnittlicher Verein mit sportlichen und wirtschaftlichen Schwankungen.
3. Krisenverein mit finanziellen und strukturellen Problemen.

Wichtig: Unterscheide klar zwischen tatsächlich durchgeführten Tests und konzeptionellen Simulationen. Behaupte keine Testergebnisse, die nicht erzeugt wurden.

---

## 9. PHASE 7 – UI/UX UND SPIELERFÜHRUNG

Prüfe, wie die neuen Systeme in die bestehende Benutzeroberfläche integriert werden können.

Ziel: Viele Möglichkeiten, aber keine überladene Verwaltungsoberfläche.

Entwickle Vorschläge für:

- Präsidenten-Dashboard.
- Vereinsübersicht.
- Vorstandsverwaltung.
- Finanzen.
- Infrastruktur.
- Jugendabteilung.
- Transfers.
- Ereignisse und Entscheidungen.
- Vereinschronik.
- Legacy-Übersicht.
- Medien und Fans.

### Besondere Anforderungen

Der Spieler muss jederzeit erkennen können:

- Was ist gerade wichtig?
- Welche Entscheidungen stehen an?
- Welche Probleme drohen?
- Welche langfristigen Projekte laufen?
- Welche Auswirkungen hatte eine frühere Entscheidung?
- Welche Ziele verfolgt der Verein?

Vermeide es, jede Information auf einem eigenen Bildschirm unterzubringen.

Prüfe, welche Informationen zusammengehören und welche kontextabhängig angezeigt werden sollten.

---

## 10. PHASE 8 – PRIORISIERTE ROADMAP

Erstelle nach Abschluss der Analyse eine realistische Entwicklungsroadmap.

Unterteile in:

P0 – Kritische Grundlagen
Notwendige technische oder spielerische Voraussetzungen.

P1 – Hoher Mehrwert
Features, die den Präsidentenmodus wesentlich verbessern.

P2 – Langzeitmotivation
Features mit besonderem Mehrwert über mehrere Saisons.

P3 – Erweiterungen
Optionale Systeme und zusätzliche Tiefe.

P4 – Zukunftsvision
Große Legacy- und Weltensimulationen.

Für jedes Feature dokumentierst du:

| Feld | Inhalt |
|---|---|
| Feature | Name |
| Priorität | P0–P4 |
| Ausgangslage | Was existiert bereits? |
| Ziel | Was soll erreicht werden? |
| Abhängigkeiten | Welche Systeme werden benötigt? |
| Aufwand | S / M / L / XL |
| Risiken | Technische und spielerische Risiken |
| Akzeptanzkriterien | Wann gilt es als fertig? |

Erstelle außerdem einen Implementierungsgraphen mit den notwendigen Abhängigkeiten.

Features dürfen nicht nur nach Attraktivität sortiert werden. Technische Voraussetzungen müssen berücksichtigt werden.

---

## 11. PHASE 9 – QA UND QUALITÄTSSICHERUNG

Definiere für jedes größere Feature konkrete Testfälle.

Berücksichtige:

- Normalfälle.
- Grenzfälle.
- Fehlerfälle.
- Saisonwechsel.
- Neustarts.
- Laden alter Spielstände.
- Gleichzeitige Ereignisse.
- Fehlende Daten.
- Abgebrochene Entscheidungen.
- Wiederholte Ereignisse.
- Langzeitsimulation.

Besonders wichtig:

Regressionstests für bestehende Spielmodi.

Der Präsidentenmodus darf keine bereits funktionierenden Spielmechaniken beschädigen.

Prüfe außerdem:

- Savegame-Kompatibilität.
- Datenmigration.
- Konsistenz zwischen UI und Spielsimulation.
- KI-Verhalten.
- Wirtschaftliches Balancing.

---

## 12. VERBINDLICHE ERGEBNISDOKUMENTATION

Lege die Analyse als strukturierte Dokumentation im bestehenden Projekt ab.

Nutze nach Möglichkeit vorhandene Dokumentationskonventionen.

Falls kein passender Bereich existiert, schlage folgende Struktur vor:

```
docs/
└── PRESIDENT_MODE/
    ├── 00_EXECUTIVE_SUMMARY.md
    ├── 01_CURRENT_STATE_AUDIT.md
    ├── 02_FEATURE_EVALUATION.md
    ├── 03_GAMEPLAY_SYSTEMS.md
    ├── 04_SYSTEM_ARCHITECTURE.md
    ├── 05_LEGACY_AND_GENERATIONS.md
    ├── 06_EVENT_SYSTEM.md
    ├── 07_LONG_TERM_SIMULATION.md
    ├── 08_UI_UX_CONCEPT.md
    ├── 09_IMPLEMENTATION_ROADMAP.md
    ├── 10_QA_AND_TEST_STRATEGY.md
    └── 11_OPEN_QUESTIONS_AND_RISKS.md
```

Die Dokumente müssen miteinander konsistent sein.

Keine allgemeinen Floskeln. Keine bloßen Feature-Listen.

Jede wichtige Empfehlung muss auf konkreten Erkenntnissen aus dem bestehenden Projekt beruhen.

Verweise auf konkrete Dateien, Funktionen, Klassen und Datenstrukturen.

---

## 13. ABSCHLIESSENDE BEWERTUNG

Beantworte am Ende ausdrücklich diese Fragen:

1. Wie gut ist der aktuelle Präsidentenmodus aufgestellt?
2. Welche bereits existierenden Systeme sind besonders gut?
3. Wo gibt es die größten funktionalen Lücken?
4. Welche fünf neuen Features haben den größten Mehrwert?
5. Welche Ideen sollten definitiv nicht umgesetzt werden?
6. Welche technischen Grundlagen fehlen für eine langfristige Simulation?
7. Wie lässt sich eine 20- bis 30-Saisons-Karriere interessant gestalten?
8. Wie können Spieler, Trainer, Funktionäre und Vereine eine gemeinsame historische Welt bilden?
9. Welche Features können mit überschaubarem Aufwand einen großen Unterschied machen?
10. Was wäre deine eigene Vision für einen außergewöhnlichen Sunday-League-Präsidentenmodus?

### Abschließendes Urteil

Gib eine klare Einschätzung:

- Aktueller Entwicklungsstand.
- Technische Reife.
- Gameplay-Tiefe.
- Langzeitpotenzial.
- Größte Risiken.
- Empfohlene nächste Entwicklungsschritte.

---

## 14. ARBEITSWEISE UND SELBSTKRITIK

Arbeite systematisch und gründlich.

Verliere dich nicht in theoretischen Möglichkeiten.

Bevorzuge Features, die mehrere vorhandene Systeme sinnvoll miteinander verbinden.

Denke immer in langfristigen Zusammenhängen.

Beispiel:

Eine Jugendakademie ist nicht nur ein Ort, an dem neue Spieler entstehen.

Sie beeinflusst:

- Vereinsidentität.
- Finanzen.
- Kaderplanung.
- Trainerbedarf.
- Vereinsreputation.
- Fanbindung.
- Vereinsgeschichte.
- Generationenwechsel.

Genau solche Systemverbindungen machen einen guten Manager aus.

Hinterfrage deine eigenen Vorschläge kritisch.

Wenn eine Idee technisch zu teuer, spielerisch uninteressant oder redundant ist, sage es offen.

Wenn du eine bessere Alternative findest, stelle sie vor.

Wenn Informationen fehlen, kennzeichne sie als offene Frage, statt Annahmen als Fakten darzustellen.

## DEIN LEITGEDANKE

Sunday League soll nicht einfach ein Spiel sein, in dem man einen Verein verwaltet. Es soll ein Spiel sein, in dem man die Geschichte eines Vereins schreibt.

Ein Verein, der sich über Jahrzehnte entwickelt.

Mit Spielern, die zu Legenden werden.

Mit Trainern, die Spuren hinterlassen.

Mit Rivalitäten, die Generationen überdauern.

Mit Entscheidungen, deren Konsequenzen erst Jahre später sichtbar werden.

Mit Höhen und Tiefen, Erfolgen, Niederlagen und persönlichen Geschichten.

Der Spieler soll nach 20 Saisons nicht einfach auf seine Titel schauen, sondern auf die Geschichte, die er geschaffen hat.

Beginne jetzt mit PHASE 1.

Arbeite dich anschließend systematisch durch alle Phasen. Dokumentiere deine Ergebnisse vollständig und liefere am Ende eine fundierte Entwicklungsstrategie.

Noch einmal ausdrücklich: In diesem Auftrag wird ausschließlich analysiert und dokumentiert. Es werden keine Gameplay-Features implementiert und keine bestehenden Systeme verändert.
