<!-- Nutzerauftrag 2026-12-08, unverändert abgelegt: die 8 Folgeaufträge zum Masterprompt (docs/FIS-2.0-MASTERPROMPT.md).
     Reihenfolge laut Nutzer: erst Spielerrollen und Positionen samt Nebensträngen (auch kommender), dann Abgleich am Kompendium
     (docs/FIS-2.0-KOMPENDIUM.md), dann diese Folgeaufträge. Siehe ROADMAP „FIS 2.0“. -->

# FIS 2.0 – Folgeaufträge zum Masterprompt

1.
Entwickle auf Basis des freigegebenen FIS-Audits die technische Architektur für Team AI und Player AI. Definiere die Schnittstellen zwischen Team Intent, Player Intent, Perception Model, Tactical Coordination und Action Evaluation. Prüfe zuerst die vorhandenen Funktionen und integriere sie. Keine Implementierung außerhalb dieses Architekturauftrags. Liefere Datenfluss, Zuständigkeiten, Update-Zyklen, Abhängigkeiten und Testkonzept.

2.
Implementiere den freigegebenen Team-Intelligence-Baustein. Mannschaftsziele, Spielphasen, dynamische Strukturen, kollektive Raumkontrolle und taktische Aufgabenverteilung müssen miteinander funktionieren. Nutze bestehende Taktiken und Spielstile. Spieler erhalten taktische Intentionen, aber keine starren Bewegungsbefehle. Miss die Unterschiede zwischen verschiedenen Spielphilosophien mit identischen Mannschaften und Seeds.

3.
Implementiere die freigegebene Player Intelligence. Entwickle individuelle Wahrnehmung, Antizipation, Entscheidungsqualität und taktische Rolleninterpretation. Fähigkeiten, Persönlichkeit, Erfahrung und Druck müssen sowohl die Auswahl als auch die Ausführung von Aktionen beeinflussen. Keine allwissenden Spieler. Keine bloßen Erfolgsboni. Vergleiche identische Situationen mit unterschiedlichen Spielerfähigkeiten und dokumentiere die messbaren Verhaltensunterschiede.

4.
Verbessere Raumkontrolle, Freilaufen und dynamisches Kombinationsspiel. Unterstütze Tiefenläufe, Gegenbewegungen, Hinterlaufen, Unterlaufen, Dritter-Mann-Aktionen, Halbraumläufe und Rückraumbewegungen. Die Spieler müssen erkennen, welche Räume bereits besetzt sind. Laufwege müssen dynamisch abgebrochen oder verändert werden können. Bestehende combos.js integrieren. Keine starren Spielzugskripte.

5.
Verbessere Pressing, Gegenpressing, Defensivorganisation, Abwehrkette und Abseitsfalle. Entwickle koordinierte Pressingauslöser, Absicherung, Passwegkontrolle und kollektives Verschieben. Individuelle Pressingresistenz und taktische Disziplin müssen sichtbar werden. Die Abseitsregel muss IFAB-konform bleiben. Vergleiche hohes Pressing, Mittelfeldblock und tiefes Verteidigen unter identischen Testbedingungen.

6.
Erweitere individuelle Aktionen, Ballkontrolle, Dribbling, Zweikämpfe, Abschlüsse und technische Fehler. Glück und Pech müssen aus der konkreten Spielsituation entstehen. Gute Spieler sollen durch Auswahl und Qualität ihrer Aktionen auffallen. Schwache Spieler dürfen Fehler machen. Keine künstlichen Ergebnisboni, keine pauschalen Zufallstreffer und keine unkontrollierte Erhöhung der Torchancen.

7.
Verbessere die 3D-Darstellung anhand der tatsächlich vorhandenen Simulationszustände. Körperstellung, Beschleunigung, Ballannahme, Drehung, Dribbling, Zweikämpfe und individuelle Bewegungsqualität müssen zur Simulationsentscheidung passen. Keine eigenständige Render-KI und keine optischen Aktionen ohne Simulationsereignis. Bestehende Renderpipeline und Performancebudget erhalten.

8.
Führe eine umfassende FIS-Validierung durch. Vergleiche die neue Simulation mit der Ausgangsversion über identische Seeds und Mannschaften. Untersuche Teamverhalten, individuelle Unterschiede, Raumkontrolle, Pressing, Laufwege, Passqualität, Chancen und Performance. Prüfe 5er-, 7er-, 9er- und 11er-Fußball. Dokumentiere gemessene Verbesserungen, Regressionen und offene Probleme. Keine erfundenen Erfolge.
