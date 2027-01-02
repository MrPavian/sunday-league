# 02 – Bewertung der Einzelideen

Stand: 2027-01-01, Spielstand `c3d3fca`. Alle 155 Ideen aus dem Auftrag, jede mit acht Noten und **einer** Empfehlung.
Bestandsaufnahme: [01](01_CURRENT_STATE_AUDIT.md), Ausarbeitung: [03](03_GAMEPLAY_SYSTEMS.md), Reihenfolge: [09](09_IMPLEMENTATION_ROADMAP.md).

## Wie bewertet wurde

| Kürzel | Kriterium | Gewicht | 10 bedeutet |
|---|---|---:|---|
| G | Gameplay | 25 % | führt zu spannenden Entscheidungen |
| L | Langzeit | 25 % | wirkt nach vielen Saisons noch |
| I | Immersion | 15 % | fühlt sich nach Amateurfußball an |
| O | Originalität | 10 % | hat man so noch nicht gesehen |
| M | Machbarkeit | 10 % | passt ohne Umbau in den Code |
| A | Aufwand | 5 % | sehr viel Arbeit, zählt **umgekehrt** (11 − A) |
| S | Abhängigkeit | 5 % | braucht viele andere Teile, zählt **umgekehrt** (11 − S) |
| W | Wartbarkeit | 5 % | leicht zu pflegen |

- Die Noten sind **Einschätzungen**, keine Messwerte. Sie stützen sich auf die Funde in 01 und die Läufe in [07](07_LONG_TERM_SIMULATION.md).
- G, L, I und O bewerten die fertige Idee in diesem Spiel. M, A, S und W bewerten den **Rest**, der noch zu tun wäre.
- Eine hohe Note bei KEEP heißt: gut, und es ist nichts zu tun. Die Reihenfolge der Arbeit steht in 09.
- Stand: *vollständig*, *teilweise*, *nur Ereignis* (kommt als Text oder Einzelereignis vor), *fehlt*. Was zu einem Stand gehört, belegt 01.
- **PM-01 bis PM-20** sind die Arbeitspakete aus 03, 04 und 09.

## Ergebnis auf einen Blick

| Empfehlung | Anzahl | Bedeutung |
|---|---:|---|
| KEEP | 80 | ist gut, so lassen |
| EXPAND | 35 | ausbauen |
| REWORK | 9 | da, aber falsch gebaut |
| MERGE | 15 | geht in einem anderen Paket auf |
| LATER | 8 | erst, wenn die Grundlage steht |
| OPTIONAL | 2 | hübsch, aber nicht wichtig |
| DROP | 6 | nicht bauen |

Stand heute: 86 vollständig, 32 teilweise, 14 nur als Ereignis, 23 fehlen. **Über die Hälfte der Ideen ist also schon im Spiel.**
Der Modus braucht nicht mehr Systeme, sondern Folgen, die länger halten.

### Die 15 wichtigsten Arbeiten nach Note

| Rang | Idee | Gruppe | Note | Empfehlung |
|---:|---|---|---:|---|
| 1 | Generationenwechsel | K | 8,60 | REWORK |
| 2 | Langfristige Auswirkungen früherer Entscheidungen | K | 8,45 | EXPAND |
| 3 | Jugendspieler als spätere Funktionäre | E | 8,25 | EXPAND |
| 4 | Präsidentenvermächtnis | K | 8,25 | EXPAND |
| 5 | Ehemalige Spieler als Funktionäre | K | 8,25 | EXPAND |
| 6 | Nachfolgersystem | K | 8,25 | REWORK |
| 7 | Öffentliche Reputation | H | 7,85 | EXPAND |
| 8 | Gegenkandidaten | A | 7,80 | EXPAND |
| 9 | Familiengenerationen | E | 7,80 | EXPAND |
| 10 | Familiendynastien | K | 7,80 | EXPAND |
| 11 | Vorstandswahlen | A | 7,70 | REWORK |
| 12 | Vereins-DNA | F | 7,65 | EXPAND |
| 13 | Vereinschronik | F | 7,65 | REWORK |
| 14 | Präsidentenwechsel | K | 7,65 | REWORK |
| 15 | Individuelle Persönlichkeiten | A | 7,60 | EXPAND |

Doppelte Nennungen (Vereinschronik, Vereinsmuseum und Vereinsheim stehen im Auftrag in zwei Gruppen) sind in der Rangliste nur einmal gezählt.

## A – Vorstand

Ein Vorstand lohnt sich, wenn er aus drei Köpfen besteht, die etwas wollen. Mehr Ämter bringen mehr Klicks, aber keine besseren Entscheidungen. Finanzen, Marketing und Sport gehören deshalb als Themen zu diesen drei Köpfen, nicht als eigene Posten.

| Idee | Stand | G | L | I | O | M | A | S | W | Note | Empfehlung | Begründung |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|---|---|
| Vizepräsident | teilweise | 7 | 8 | 8 | 5 | 8 | 4 | 4 | 8 | **7,35** | EXPAND | Amt `vize` gibt es in `assembly.js`, heute ohne Meinung und Treue. Er wird der natürliche Nachfolger oder Gegenkandidat (PM-07). |
| Sportdirektor | fehlt | 6 | 6 | 5 | 3 | 6 | 5 | 6 | 6 | **5,50** | LATER | Passt erst ab der 3. Liga. Transfers macht heute der Spieler selbst; ein Sportdirektor würde ihm in unteren Ligen die schönste Arbeit nehmen. |
| Finanzvorstand | nur Ereignis | 6 | 7 | 6 | 4 | 7 | 4 | 4 | 7 | **6,30** | MERGE | Als Kassenwart im dreiköpfigen Präsidium (PM-07). Er bekommt die Mehrjahresbilanz in den Mund gelegt (PM-12). |
| Jugendleiter | teilweise | 7 | 8 | 8 | 5 | 8 | 4 | 4 | 8 | **7,35** | EXPAND | Amt `jugend` gibt es. Mit Namen, Meinung und Herkunft wird es das erste Amt für frühere Spieler (PM-07, PM-15). |
| Marketingverantwortlicher | fehlt | 3 | 3 | 3 | 2 | 7 | 4 | 5 | 6 | **3,80** | DROP | Sponsorengespräche (`sponsormeet.js`) und die Runde mit den Sponsoren decken das Thema ab. Eine weitere Figur brächte nur einen Klick mehr. |
| Zeugwart | vollständig | 3 | 4 | 6 | 4 | 9 | 2 | 2 | 9 | **5,30** | KEEP | Steht im Ehrenamt (`staff.js`) und lebt von seinen Texten. Mehr Mechanik würde ihn nicht besser machen. |
| Mannschaftsbetreuer | vollständig | 3 | 4 | 6 | 3 | 9 | 2 | 2 | 9 | **5,20** | KEEP | Wirt, Platzwart, Masseur und Zeugwart füllen das Ehrenamt (`staff.js`), die Betreuer stehen in 3D an der Bank. Genügt. |
| Individuelle Persönlichkeiten | teilweise | 8 | 8 | 9 | 6 | 7 | 5 | 5 | 7 | **7,60** | EXPAND | Die Ämter haben je zwei Arten (`kind`). Nötig sind Wunsch, Vorliebe und eine Grenze, ab der jemand widerspricht (PM-07). |
| Unterschiedliche Interessen | teilweise | 8 | 8 | 8 | 6 | 7 | 5 | 5 | 7 | **7,45** | EXPAND | Erst Interessen machen aus einem Amt einen Mitspieler. Jede Abstimmung zeigt vorher, wer warum dagegen ist (PM-07). |
| Loyalität und Vertrauen | teilweise | 8 | 8 | 8 | 5 | 7 | 4 | 5 | 7 | **7,40** | EXPAND | Vertrauen gibt es für die festen Runden (`councils.js`), nicht für die Personen im Amt. Gleiche Rechnung, andere Empfänger (PM-07). |
| Interne Machtkämpfe | fehlt | 8 | 8 | 8 | 7 | 6 | 6 | 6 | 6 | **7,30** | EXPAND | Der Rivale im eigenen Verein (ROADMAP 89 c). Er entsteht aus Entscheidungen gegen ihn, nicht aus einem Würfelwurf (PM-06). |
| Rücktritte | nur Ereignis | 6 | 6 | 7 | 5 | 8 | 3 | 4 | 8 | **6,50** | MERGE | Folge von verlorenem Vertrauen im Präsidium (PM-07), kein eigenes System. |
| Vorstandswahlen | teilweise | 8 | 9 | 8 | 6 | 7 | 5 | 5 | 7 | **7,70** | REWORK | Die Versammlung stimmt ab, aber das Ergebnis bindet nicht: Unter 50 % bleibt man im Amt (`assembly.js:88`). Das wird eine echte Wahl (PM-06). |
| Gegenkandidaten | fehlt | 8 | 9 | 8 | 7 | 7 | 5 | 5 | 7 | **7,80** | EXPAND | Kandidat aus dem bekannten Personenkreis: Vize, Ehemaliger, Sponsor (PM-06). |
| Präsidentenabwahl | teilweise | 7 | 8 | 7 | 6 | 7 | 4 | 5 | 7 | **7,10** | REWORK | Misstrauensantrag gibt es (`pressure.js`), danach wartet immer sofort ein neuer Verein. Ohne Ruf bleibt die Abwahl folgenlos (PM-08). |
| Mehrere Amtszeiten | fehlt | 7 | 9 | 7 | 6 | 8 | 3 | 4 | 8 | **7,60** | EXPAND | Drei Saisons je Amtszeit geben dem langen Spiel einen Takt (PM-06). |

## B – Infrastruktur

42 Ausbauten sind mehr als genug. Es fehlt nicht ein weiteres Gebäude, sondern die Zeit danach: Gebäude altern nie, und wer alles gebaut hat, hat nichts mehr zu entscheiden. Spielerisch nützlich sind Platz, Tribüne, Training, Jugend und Medizin. Museum und Vorplatz sind vor allem Kulisse und dürfen es bleiben.

| Idee | Stand | G | L | I | O | M | A | S | W | Note | Empfehlung | Begründung |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|---|---|
| Vereinsheim | vollständig | 6 | 6 | 8 | 4 | 9 | 2 | 2 | 9 | **6,85** | KEEP | Grill, Kabine, Duschen, Biergarten, Kneipe: gut gelöst. |
| Umkleidekabinen | vollständig | 5 | 5 | 6 | 3 | 9 | 2 | 2 | 9 | **5,95** | KEEP | `kabine` und `duschen` in `facilities.js`. |
| Trainingsplätze | vollständig | 6 | 6 | 5 | 3 | 9 | 2 | 2 | 9 | **6,30** | KEEP | `trainingsplatz`, `trainingshalle`, `trainingszentrum`. |
| Kunstrasen | vollständig | 6 | 6 | 6 | 3 | 9 | 2 | 2 | 9 | **6,45** | KEEP | Mit echtem Preis, Zuschuss und Wirkung auf Spielabsagen. |
| Fitnessraum | vollständig | 5 | 5 | 4 | 2 | 9 | 2 | 2 | 9 | **5,55** | KEEP | `kraftraum` und `athletik`. |
| Physiotherapieraum | vollständig | 5 | 5 | 5 | 2 | 9 | 2 | 2 | 9 | **5,70** | KEEP | `behandlungsraum`, `physio`, `medabteilung`. |
| Jugendzentrum | vollständig | 6 | 7 | 6 | 3 | 9 | 2 | 2 | 9 | **6,70** | KEEP | `jugendhaus`, `internat`, `nlz`. |
| Tribünen | vollständig | 6 | 7 | 8 | 4 | 9 | 2 | 2 | 9 | **7,10** | KEEP | Sieben Stufen von den Stehstufen bis zur Großarena, in 3D sichtbar. |
| Geschäftsstelle | vollständig | 4 | 5 | 4 | 2 | 9 | 2 | 2 | 9 | **5,30** | KEEP | `vereinsbuero` und `geschaeftsstelle`. |
| Vereinsmuseum | vollständig | 4 | 7 | 8 | 6 | 8 | 3 | 4 | 8 | **6,50** | EXPAND | `museum.js` zeigt Pokale, Legenden und gesperrte Nummern. Es wird der Ort, an dem Amtszeiten sichtbar werden (PM-16). |
| Renovierungen | fehlt | 7 | 9 | 7 | 5 | 7 | 5 | 4 | 7 | **7,25** | EXPAND | Der fehlende Teil: Gebäude verlieren Zustand und müssen saniert werden (PM-11). Wirkt zugleich gegen endlos wachsende Kassen. |
| Bauprojekte | vollständig | 7 | 7 | 7 | 4 | 9 | 2 | 3 | 8 | **7,10** | KEEP | Bauzeit, Reihenfolge, Zuschuss und Genehmigungsgebühr sind da. |
| Genehmigungen | vollständig | 4 | 5 | 5 | 4 | 8 | 3 | 4 | 8 | **5,35** | KEEP | Steckt in Gebühr und Wartezeit auf gepachtetem Grund. Ein Behördenspiel wäre Papierkram ohne Entscheidung. |
| Kommunale Zuschüsse | vollständig | 6 | 7 | 6 | 5 | 9 | 2 | 3 | 8 | **6,80** | KEEP | Zuschuss zum Ausbau und Vertrauen der Stadt (`councils.js`). |
| Reparaturen | nur Ereignis | 6 | 7 | 6 | 4 | 7 | 4 | 4 | 7 | **6,30** | MERGE | Einzelne Schäden gibt es als Ereignis. Sie werden zur Folge schlechten Zustands statt Zufall (PM-11). |
| Platzsperrungen | vollständig | 6 | 5 | 7 | 4 | 9 | 2 | 3 | 8 | **6,35** | KEEP | `platz.js` sperrt bei Nässe und schlechtem Zustand. |

## C – Wirtschaft

Die Wirtschaft ist in unteren Ligen stimmig und lebt von echten Größen. Zwei Löcher sind gemessen: Wer alles gebaut hat, dessen Kasse wächst ohne Ende, und wer pleite ist, den rettet auf „normal“ immer wieder der Vorstand. Beides lässt sich ohne neues Geldsystem beheben: mit Sanierung (PM-11) und einer Grenze für die Rettung (PM-12).

| Idee | Stand | G | L | I | O | M | A | S | W | Note | Empfehlung | Begründung |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|---|---|
| Mitgliedsbeiträge | vollständig | 6 | 7 | 6 | 4 | 9 | 2 | 3 | 9 | **6,75** | KEEP | Zahl der Mitglieder je Liga (`etat.js`), Beitrag von der Versammlung beschlossen. |
| Eintrittsgelder | vollständig | 6 | 6 | 5 | 3 | 9 | 2 | 3 | 9 | **6,25** | KEEP | Preisregler und Dauerkarten (`tickets.js`), Fans reagieren. |
| Sponsoren | vollständig | 8 | 7 | 7 | 6 | 9 | 2 | 3 | 8 | **7,55** | KEEP | Eigene Ansprechpartner, Vorlieben, Termine: einer der besten Teile des Modus. |
| Sponsorenverträge | vollständig | 7 | 7 | 5 | 4 | 9 | 2 | 3 | 8 | **6,80** | KEEP | Laufzeit, Verlängerung, Erfolgsprämie. |
| Trikotverkäufe | vollständig | 3 | 4 | 5 | 3 | 8 | 3 | 3 | 7 | **4,75** | KEEP | Im Fanshop enthalten (`fanshop`, `MARKETING` ab der 3. Liga). Mehr braucht es nicht. |
| Merchandise | vollständig | 2 | 3 | 3 | 2 | 6 | 5 | 4 | 5 | **3,40** | DROP | Einzelne Artikel, Preise und Lager wären Kleinkram ohne Fußball. Der Fanshop genügt. |
| Vereinsheim | vollständig | 6 | 6 | 7 | 4 | 9 | 2 | 2 | 9 | **6,70** | KEEP | Getränke sind in den Messungen eine der drei größten Einnahmen. |
| Veranstaltungen | vollständig | 6 | 5 | 7 | 5 | 8 | 3 | 3 | 8 | **6,30** | KEEP | Vereinsfest, Flohmarkt, Weihnachtsfeier, Turniere. |
| Fördergelder | vollständig | 5 | 6 | 5 | 4 | 9 | 2 | 3 | 8 | **6,05** | KEEP | Zuschüsse von Gemeinde und Sportbund sind gebucht. |
| Spenden | vollständig | 4 | 5 | 6 | 4 | 9 | 2 | 2 | 9 | **5,80** | KEEP | Jährliche Spenden, Nachlässe, Gönner. |
| Transfererlöse | vollständig | 6 | 6 | 5 | 3 | 9 | 2 | 3 | 8 | **6,20** | KEEP | Ablösen, Leihen, Ausbildungsentschädigung, Abstellung. |
| Kredite | fehlt | 5 | 6 | 4 | 3 | 7 | 4 | 5 | 6 | **5,30** | LATER | Erst sinnvoll, wenn es mit der Sanierung echte große Ausgaben gibt. Dann als ein einziger Kredit mit fester Rate, nicht als Bankmenü. |
| Schulden | vollständig | 6 | 7 | 5 | 5 | 8 | 3 | 4 | 8 | **6,45** | KEEP | Drei Regeln je Schwierigkeitsgrad (`debt.js`). |
| Finanzkrisen | teilweise | 7 | 7 | 7 | 5 | 7 | 4 | 5 | 7 | **6,75** | REWORK | Gemessen: Auf „normal“ gab der Vorstand in einem Lauf vier Saisons lang je rund 266.000 bis 292.000 €. Das nimmt der Krise die Spannung (PM-12, PM-19). |
| Steuerprüfungen | vollständig | 5 | 4 | 6 | 6 | 9 | 2 | 2 | 8 | **5,95** | KEEP | Eigene Geschichte am Schreibtisch. |
| Unerwartete Ausgaben | vollständig | 5 | 5 | 6 | 4 | 9 | 2 | 2 | 8 | **6,00** | KEEP | Kommen aus vielen Wochenereignissen. Mit PM-11 bekommen sie öfter einen Grund. |

## D – Transfers

Transfers sind der reifste Teil außerhalb des Büros. Es fehlt keine weitere Verhandlung, sondern Erinnerung: wer schon einmal hier war, wer wessen Bruder ist und wer im Streit ging.

| Idee | Stand | G | L | I | O | M | A | S | W | Note | Empfehlung | Begründung |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|---|---|
| Spielerberater | nur Ereignis | 5 | 4 | 4 | 3 | 7 | 4 | 4 | 6 | **4,85** | DROP | Kommt als Anliegen vor. Als eigenes System würde er jede Verhandlung verlängern, ohne sie interessanter zu machen. |
| Wechselwünsche | vollständig | 7 | 6 | 7 | 5 | 9 | 2 | 3 | 8 | **6,95** | KEEP | `unrest.js`, `poaching.js` samt Wechselstreik. |
| Transfergerüchte | vollständig | 6 | 5 | 7 | 5 | 9 | 2 | 3 | 8 | **6,45** | KEEP | Gerüchteküche mit echten Werten. |
| Transferkonkurrenz | teilweise | 6 | 5 | 5 | 4 | 7 | 4 | 5 | 7 | **5,60** | LATER | Andere Vereine bieten auf die eigenen Spieler (`transfers.js`), um fremde Spieler bewirbt man sich allein. Mit Charakter der Vereine (PM-14) wird daraus mehr, vorher nicht. |
| Ablösefreie Spieler | vollständig | 6 | 5 | 5 | 3 | 9 | 2 | 2 | 9 | **6,05** | KEEP | `transfers.js`. |
| Rückkehrer | vollständig | 6 | 8 | 8 | 6 | 8 | 3 | 4 | 8 | **7,25** | EXPAND | `memory.js` kennt Ehemalige als Gegner, `profi_rueckkehr` als Ereignis. Mit dem Vereinsgedächtnis kommen sie gezielt zurück (PM-02, PM-15). |
| Spielerempfehlungen | vollständig | 5 | 5 | 6 | 4 | 8 | 3 | 3 | 8 | **5,80** | KEEP | Scouting, Ehemalige, Sponsoren mit Beziehungen. |
| Familiäre Verbindungen | teilweise | 6 | 8 | 8 | 7 | 7 | 4 | 4 | 7 | **7,15** | EXPAND | Söhne von Ehemaligen gibt es, Brüder und Töchter nicht (PM-18). |
| Vertragsverhandlungen | vollständig | 6 | 5 | 4 | 3 | 9 | 2 | 3 | 8 | **5,80** | KEEP | Erst ab der Regionalliga, passend. |
| Prämien | vollständig | 5 | 4 | 4 | 3 | 9 | 2 | 3 | 8 | **5,30** | KEEP | Siegprämie im Haushaltsplan, Aufstiegsprämie. |
| Gehaltsforderungen | vollständig | 5 | 5 | 4 | 3 | 9 | 2 | 3 | 8 | **5,55** | KEEP | Gehälter steigen mit Stärke und Liga. |
| Spielerhistorien | teilweise | 6 | 8 | 8 | 6 | 8 | 3 | 3 | 8 | **7,30** | EXPAND | Einsätze und Tore sind da, Stationen und Anlässe nicht. Kommt aus dem Vereinsgedächtnis (PM-02). |
| Langfristige Karriereverläufe | teilweise | 7 | 9 | 8 | 7 | 7 | 5 | 5 | 7 | **7,55** | EXPAND | Spieler altern, hören auf, werden Alte Herren oder Legende. Der Schritt ins Amt fehlt (PM-15). |

## E – Jugend

Jugendspieler werden heute schon Spieler, Söhne treten in Fußstapfen. Über viele Saisons wichtig werden sie erst, wenn derselbe Mensch nach der Karriere wiederkommt: als Jugendtrainer, im Präsidium oder als Trainer. Das Vereinsgedächtnis (PM-02) liefert die Person, das Amt (PM-07) die Rolle.

| Idee | Stand | G | L | I | O | M | A | S | W | Note | Empfehlung | Begründung |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|---|---|
| Jugendakademie | vollständig | 6 | 7 | 6 | 4 | 9 | 2 | 3 | 8 | **6,70** | KEEP | `academy.js`, `nlz.js`. |
| Jugendtrainer | vollständig | 6 | 7 | 7 | 4 | 8 | 3 | 3 | 8 | **6,70** | EXPAND | Als Ehrenamt da. Frühere Spieler sollten zuerst gefragt werden (PM-15). |
| Talentscouting | vollständig | 6 | 6 | 5 | 4 | 9 | 2 | 3 | 8 | **6,30** | KEEP | `scouting.js` mit vier Wissensstufen. |
| Jugendmannschaften | vollständig | 6 | 7 | 7 | 5 | 9 | 2 | 3 | 8 | **6,95** | KEEP | E- bis B-Jugend, U19 in den Profiligen. |
| Schulkooperationen | vollständig | 4 | 6 | 6 | 4 | 9 | 2 | 2 | 9 | **6,05** | KEEP | Ausbau `schulkoop`, Fußball-AG als Ereignis. |
| Jugendturniere | nur Ereignis | 4 | 4 | 6 | 4 | 8 | 3 | 3 | 8 | **5,30** | KEEP | Als Anliegen vorhanden. Eigene Turniere zu spielen brächte viel Aufwand für wenig Präsident. |
| Talententwicklung | vollständig | 7 | 8 | 6 | 5 | 9 | 2 | 3 | 8 | **7,30** | KEEP | Training, Spielzeit, Spaß, Altersverlauf. |
| Persönlichkeit | vollständig | 6 | 7 | 8 | 6 | 8 | 3 | 3 | 8 | **7,05** | KEEP | `teenlife.js` mit Schule, erster Liebe, Führerschein. |
| Nachwuchsförderung | vollständig | 6 | 8 | 6 | 4 | 9 | 2 | 3 | 8 | **6,95** | KEEP | Haushaltsposten, Jugendleiter, Zukunftsplan. |
| Übergang in die erste Mannschaft | vollständig | 7 | 8 | 8 | 5 | 9 | 2 | 3 | 8 | **7,60** | KEEP | Aufstieg aus der A-Jugend mit Chronikeintrag. |
| Jugendspieler als spätere Funktionäre | fehlt | 8 | 10 | 9 | 8 | 7 | 5 | 6 | 7 | **8,25** | EXPAND | Der stärkste Faden des ganzen Modus: Ein Kind aus Saison 2 sitzt in Saison 20 im Präsidium (PM-15). |
| Familiengenerationen | teilweise | 7 | 9 | 9 | 7 | 7 | 4 | 4 | 7 | **7,80** | EXPAND | `generations.js`: höchstens ein Sohn im Jahr, nur Söhne, nur von Spielern mit 20 Einsätzen (PM-18). |

## F – Vereinsidentität

Mechanisch gehören Vereins-DNA, Nachwuchs als Tradition und Nähe zum Ort. Farben, Rituale, Lied und Maskottchen sind Stimmung und brauchen keine Zahlen. Die DNA darf man nicht auswählen: Sie ergibt sich aus dem, was man getan hat.

| Idee | Stand | G | L | I | O | M | A | S | W | Note | Empfehlung | Begründung |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|---|---|
| Vereins-DNA | fehlt | 7 | 9 | 8 | 8 | 7 | 5 | 5 | 7 | **7,65** | EXPAND | Aus Taten gemessen: Jugendverein, Dorfverein, Aufsteiger, Sparfuchs (PM-20). Erst nach dem Vereinsgedächtnis. |
| Spielphilosophie | teilweise | 6 | 7 | 6 | 5 | 7 | 4 | 5 | 7 | **6,35** | LATER | Trainer und Spielideen tragen sie heute. Als Wunsch des Präsidiums bei der Trainersuche denkbar, gehört zu ROADMAP 91. |
| Nachwuchsförderung als Tradition | teilweise | 7 | 9 | 7 | 6 | 8 | 3 | 4 | 8 | **7,60** | MERGE | Wird eine der DNA-Eigenschaften (PM-20). |
| Lokale Verbundenheit | teilweise | 7 | 8 | 8 | 6 | 8 | 3 | 4 | 8 | **7,50** | MERGE | Nachbarn, Stadt und Ehrenamt sind da, sie werden eine DNA-Eigenschaft (PM-20). |
| Vereinsfarben und Trikots | vollständig | 4 | 6 | 8 | 5 | 9 | 2 | 2 | 9 | **6,45** | KEEP | `kit` im Menü, Trikots der Jahre auf den Saisonfotos. |
| Maskottchen | nur Ereignis | 2 | 3 | 5 | 3 | 7 | 4 | 2 | 7 | **4,15** | OPTIONAL | Reine Kulisse. Nur, wenn beim 3D-Ausbau Zeit übrig ist. |
| Vereinslieder | nur Ereignis | 2 | 3 | 6 | 4 | 7 | 3 | 2 | 8 | **4,50** | OPTIONAL | Kommt in Texten vor. Ein Lied zum Hören wäre hübsch, aber nicht wichtig. |
| Rituale | nur Ereignis | 4 | 6 | 7 | 6 | 8 | 3 | 3 | 8 | **6,15** | MERGE | Entstehen aus dem Gedächtnis: Was dreimal war, ist Tradition. Ein Textbaustein von PM-02, kein System. |
| Jubiläen | vollständig | 5 | 7 | 8 | 6 | 8 | 3 | 3 | 8 | **6,80** | EXPAND | Alle fünf Jahre ein Fest. Mit Gästen aus der eigenen Geschichte wird es ein Höhepunkt (PM-17). |
| Vereinschronik | teilweise | 6 | 9 | 9 | 6 | 8 | 4 | 3 | 8 | **7,65** | REWORK | 422 Zeilen nach 30 Saisons, aber nur Text ohne Person, Art und Gewicht; Wichtiges geht unter (PM-02). |
| Vereinsmuseum | vollständig | 4 | 7 | 8 | 6 | 8 | 3 | 4 | 8 | **6,50** | EXPAND | Siehe Gruppe B, zusammen mit PM-16. |
| Historische Mannschaftsfotos | vollständig | 3 | 7 | 8 | 6 | 9 | 2 | 2 | 9 | **6,55** | KEEP | Zu jeder Saison gespeichert und gezeichnet. |
| Legendenspiel | fehlt | 6 | 7 | 8 | 7 | 8 | 3 | 4 | 8 | **7,10** | EXPAND | Testspiel-Technik und Alte Herren sind da. Ehemalige gegen die Erste (PM-17). |
| Ehemaligentreffen | nur Ereignis | 4 | 6 | 7 | 5 | 8 | 3 | 3 | 8 | **6,05** | MERGE | Teil von Jubiläum und Legendenspiel (PM-17). |

## G – Beziehungen

Das Spiel hat hier sehr viel, aber fast alles auf der Seite der Mannschaft. Zwischen Kabine und Präsidium gibt es nur Trainergespräch und Spielerrat. Neue Konflikte sollen aus Entscheidungen entstehen. Gewürfelten Streit gibt es genug.

| Idee | Stand | G | L | I | O | M | A | S | W | Note | Empfehlung | Begründung |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|---|---|
| Spielerstreitigkeiten | vollständig | 6 | 5 | 7 | 5 | 9 | 2 | 3 | 8 | **6,45** | KEEP | `social.js`, `relations.js`, `unrest.js`. |
| Trainerkonflikte | vollständig | 7 | 6 | 7 | 5 | 8 | 3 | 4 | 8 | **6,75** | EXPAND | Trainergespräch und Zufriedenheit sind da. Mit Laufbahn und Gedächtnis wird der Streit persönlich (PM-13). |
| Kabinenhierarchie | vollständig | 5 | 5 | 6 | 5 | 9 | 2 | 3 | 8 | **6,05** | KEEP | Kapitän, Spielerrat, Führungsspieler. |
| Mannschaftszusammenhalt | vollständig | 6 | 5 | 6 | 4 | 9 | 2 | 3 | 8 | **6,20** | KEEP | Stimmung und Beziehungen wirken im Spiel. |
| Spielerzufriedenheit | vollständig | 6 | 6 | 6 | 4 | 9 | 2 | 3 | 8 | **6,45** | KEEP | Vorhanden und wirksam. |
| Vorstandskonflikte | fehlt | 8 | 8 | 8 | 6 | 7 | 5 | 5 | 7 | **7,45** | EXPAND | Siehe Gruppe A (PM-07). |
| Persönliche Beziehungen | vollständig | 6 | 7 | 8 | 6 | 8 | 3 | 4 | 7 | **6,95** | KEEP | Familie, Partner, Kinder, Freunde (`personal.js`, `privat.js`). |
| Loyalität | teilweise | 7 | 8 | 7 | 5 | 7 | 4 | 5 | 7 | **7,00** | MERGE | Für das Präsidium neu (PM-07), für Spieler vorhanden. |
| Vertrauen | vollständig | 7 | 7 | 6 | 5 | 9 | 2 | 3 | 8 | **7,05** | KEEP | Rückhalt der Mitglieder und Vertrauen der Runden. Die Rechnung ist gut, sie braucht mehr Folgen. |
| Disziplin | vollständig | 5 | 4 | 5 | 4 | 9 | 2 | 3 | 8 | **5,55** | KEEP | Sperren, Strafen, Klartext mit dem Trainer. |
| Private Probleme | vollständig | 5 | 6 | 8 | 6 | 8 | 3 | 3 | 8 | **6,55** | KEEP | Lebenswege in den Grenzen von ROADMAP 79. Nicht ausweiten. |
| Konflikte zwischen Mannschaft und Vereinsführung | teilweise | 7 | 7 | 7 | 6 | 7 | 4 | 5 | 7 | **6,85** | EXPAND | Der Spielerrat kann zum Präsidenten kommen; als Folge von Sparen, Trainerwechsel oder gebrochenem Wort (PM-09). |

## H – Fans und Medien

Zeitung, Interviews, Presserunden und Moderatorentisch sind seit Kurzem da und gut. Hier ist der Modus reich genug. Es fehlt nur, dass Presse und Fans sich an mehr als die laufende Saison erinnern.

| Idee | Stand | G | L | I | O | M | A | S | W | Note | Empfehlung | Begründung |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|---|---|
| Fanbasis | vollständig | 6 | 6 | 6 | 4 | 9 | 2 | 3 | 8 | **6,45** | KEEP | `attendance.js`, `supporters` in `clubLife`. |
| Fangruppen | nur Ereignis | 5 | 6 | 7 | 5 | 7 | 4 | 4 | 7 | **6,05** | LATER | Fanclub und Altherren-Block sind Ereignisse. Zwei Gruppen mit eigener Meinung wären denkbar, wenn Wahlen stehen: Sie stimmen mit ab. |
| Vereinsstimmung | vollständig | 6 | 6 | 7 | 4 | 9 | 2 | 3 | 8 | **6,60** | KEEP | Stimmung wirkt auf Spiel, Zusagen und Zuschauer. |
| Fanproteste | vollständig | 6 | 5 | 7 | 5 | 9 | 2 | 3 | 8 | **6,45** | KEEP | Preise und Profi-Ereignisse lösen sie aus. |
| Medienberichte | vollständig | 5 | 6 | 8 | 6 | 9 | 2 | 3 | 8 | **6,70** | KEEP | Kreisblatt, Montagsausgabe, Ticker. |
| Pressekonferenzen | vollständig | 7 | 6 | 8 | 6 | 8 | 3 | 3 | 7 | **7,00** | KEEP | Presserunde mit Versprechen, die nachgeprüft werden. Gerade erst gebaut. |
| Social Media | fehlt | 3 | 2 | 3 | 2 | 6 | 5 | 4 | 4 | **3,35** | DROP | Passt nicht zum Ton des Spiels und altert schlecht. Mannschaftschat und Zeitung leisten dasselbe mit mehr Charme. |
| Lokale Zeitungen | vollständig | 5 | 6 | 8 | 6 | 9 | 2 | 3 | 8 | **6,70** | KEEP | Je Liga eigene, erfundene Blätter. |
| Gerüchte | vollständig | 5 | 5 | 7 | 5 | 9 | 2 | 3 | 8 | **6,20** | KEEP | Gerüchteküche. |
| Öffentliche Reputation | fehlt | 8 | 9 | 7 | 6 | 8 | 3 | 4 | 8 | **7,85** | EXPAND | Der Ruf des Präsidenten fehlt ganz. Er entscheidet künftig über Angebote, Zusagen und Wahlen (PM-08). |
| Erwartungshaltungen | vollständig | 7 | 7 | 6 | 4 | 9 | 2 | 3 | 8 | **6,95** | KEEP | Saisonziel, Rückhalt, Zukunftsplan. |
| Sponsorenreaktionen | vollständig | 6 | 6 | 6 | 4 | 9 | 2 | 3 | 8 | **6,45** | KEEP | Zufriedenheit, Wünsche, Kündigung. |

## I – Wettbewerbe und Feste

Es gibt genug Wettbewerbe. Neue Turniere verlängern die Saison, nicht die Geschichte. Die Ausnahme sind Spiele mit einem Anlass aus dem eigenen Verein.

| Idee | Stand | G | L | I | O | M | A | S | W | Note | Empfehlung | Begründung |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|---|---|
| Hallenturniere | vollständig | 6 | 5 | 7 | 5 | 9 | 2 | 3 | 8 | **6,45** | KEEP | `tournament.js`, auch in 3D. |
| Gemeindepokal | fehlt | 3 | 3 | 5 | 3 | 7 | 4 | 4 | 7 | **4,30** | DROP | Steht zwischen Stadtmeisterschaft und Kreispokal, ohne etwas Eigenes zu bieten. |
| Stadtmeisterschaft | vollständig | 6 | 5 | 7 | 5 | 9 | 2 | 3 | 8 | **6,45** | KEEP | Im Sommer vorhanden. |
| Kreispokal | vollständig | 6 | 6 | 6 | 4 | 9 | 2 | 3 | 8 | **6,45** | KEEP | Mit Landes- und Bundespokal verbunden. |
| Sommerturniere | vollständig | 5 | 4 | 6 | 4 | 9 | 2 | 3 | 8 | **5,70** | KEEP | Stadtmeisterschaft und Vereinsfest. |
| Benefizspiele | fehlt | 6 | 6 | 8 | 7 | 8 | 3 | 3 | 8 | **6,90** | EXPAND | Ein Anlass, ein Gegner, ein guter Zweck. Nutzt die Testspiele (PM-17). |
| Jubiläumsturniere | nur Ereignis | 4 | 5 | 7 | 5 | 8 | 3 | 3 | 8 | **5,80** | MERGE | Teil des Jubiläums (PM-17). |
| Freundschaftsspiele | vollständig | 5 | 4 | 5 | 4 | 9 | 2 | 3 | 8 | **5,55** | KEEP | `friendlies.js`. |
| Ehemaligenspiele | fehlt | 6 | 7 | 8 | 7 | 8 | 3 | 4 | 8 | **7,10** | MERGE | Dasselbe wie das Legendenspiel (PM-17). |
| Vereinsfeste | vollständig | 6 | 5 | 8 | 6 | 9 | 2 | 3 | 8 | **6,70** | KEEP | `festival.js`, Ehrenamt und Sponsoren wirken mit. |

## J – Krisen

Einzelne Krisen gibt es viele, doch nur der Misstrauensantrag läuft über mehrere Wochen. Das beste Muster ist da: die Geschichten am Schreibtisch. Drei Krisen in dieser Form genügen, jede mit Vorwarnung, mehreren Auswegen und Nachwirkung.

| Idee | Stand | G | L | I | O | M | A | S | W | Note | Empfehlung | Begründung |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|---|---|
| Trainerkündigung | vollständig | 7 | 6 | 7 | 4 | 9 | 2 | 3 | 8 | **6,85** | KEEP | Unbezahlt, unglücklich oder abgeworben. Mit Laufbahn bekommt sie Gewicht (PM-13). |
| Sponsorverlust | vollständig | 6 | 6 | 5 | 4 | 9 | 2 | 3 | 8 | **6,30** | KEEP | Sponsoren kündigen bei schlechtem Verhältnis, danach kann ein Rivale werben. |
| Finanzkrise | teilweise | 8 | 8 | 7 | 6 | 7 | 5 | 5 | 7 | **7,30** | REWORK | Die Regel ist da, die Geschichte dazu fehlt. Erste der drei Krisen (PM-19). |
| Platzsperrung | vollständig | 6 | 5 | 7 | 4 | 9 | 2 | 3 | 8 | **6,35** | KEEP | Mit Ausweichen auf fremde Plätze. |
| Vereinsheimschaden | nur Ereignis | 6 | 6 | 8 | 6 | 7 | 4 | 4 | 7 | **6,55** | MERGE | Zweite Krise: Sanierungsstau wird zum Schaden (PM-11, PM-19). |
| Spielerstreik | vollständig | 6 | 5 | 7 | 6 | 8 | 3 | 3 | 8 | **6,40** | KEEP | Wechselstreik einzelner, Unruhe der Mannschaft. |
| Vorstandskonflikt | fehlt | 8 | 8 | 8 | 6 | 7 | 5 | 5 | 7 | **7,45** | MERGE | Dritte Krise: das Präsidium zerbricht (PM-06, PM-07, PM-19). |
| Mitgliederschwund | fehlt | 7 | 8 | 7 | 6 | 7 | 4 | 5 | 7 | **7,10** | EXPAND | Die Mitgliederzahl hängt nur an der Liga (`etat.js:12`). Sie soll auf Jugend, Beitrag und Stimmung reagieren (PM-12). |
| Nachwuchsprobleme | nur Ereignis | 6 | 7 | 6 | 5 | 8 | 3 | 4 | 8 | **6,60** | MERGE | Folge schwacher Jugendarbeit über Jahre, als Kette (PM-09). |
| Vereinsauflösung | fehlt | 3 | 2 | 5 | 5 | 5 | 7 | 7 | 5 | **3,65** | DROP | Ein Ende der Karriere durch Pleite nimmt dem Spieler die Geschichte weg. Abwahl und Abstieg sind hart genug. |
| Übernahmeangebote | nur Ereignis | 7 | 7 | 7 | 6 | 7 | 4 | 5 | 7 | **6,85** | LATER | Als Geschichte mit Investor vorhanden. Groß wird das Thema erst, wenn Vereine selbst Besitzer haben (PM-14). |

## K – Vermächtnis

Hier liegt der größte Abstand zwischen Anspruch und Stand. Legenden, Söhne, Museum und Lebenswege sind da. Aber der Präsident selbst hinterlässt fast nichts, und mit seinem Abschied endet der Modus: Der Nachfolger wird immer Trainer. Ins Präsidium kommt er nur über einen Umweg (eine Saison an der Linie, dann zurücktreten und einen Trainer holen).

| Idee | Stand | G | L | I | O | M | A | S | W | Note | Empfehlung | Begründung |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|---|---|
| Präsidentenvermächtnis | fehlt | 8 | 10 | 9 | 8 | 7 | 5 | 6 | 7 | **8,25** | EXPAND | Heute eine Zeile je Ära. Künftig eine Bilanz aus Bauten, Jugend, Geld, Titeln und gehaltenen Versprechen (PM-16). |
| Vereinschronik | teilweise | 6 | 9 | 9 | 6 | 8 | 4 | 3 | 8 | **7,65** | REWORK | Siehe Gruppe F (PM-02). |
| Vereinslegenden | vollständig | 6 | 8 | 8 | 6 | 9 | 2 | 3 | 8 | **7,45** | KEEP | `legends.js`, 7 bis 22 Legenden nach 30 Saisons bei ordentlicher Führung. |
| Generationenwechsel | teilweise | 8 | 10 | 9 | 7 | 9 | 3 | 4 | 8 | **8,60** | REWORK | Der wichtigste Einzelpunkt: Der Nachfolger muss Präsident sein dürfen (PM-01). Kleiner Aufwand, größte Wirkung. |
| Familiendynastien | teilweise | 7 | 9 | 9 | 7 | 7 | 4 | 4 | 7 | **7,80** | EXPAND | Kinder des Präsidenten übernehmen heute immer das Traineramt, nie direkt das Präsidium (PM-01, PM-18). |
| Spielerfamilien | teilweise | 6 | 8 | 9 | 7 | 7 | 4 | 4 | 7 | **7,30** | EXPAND | Siehe Gruppe E (PM-18). |
| Trainerkarrieren | teilweise | 7 | 9 | 8 | 7 | 7 | 5 | 5 | 7 | **7,55** | EXPAND | Eingestellte Trainer verschwinden nach dem Abschied; nur der Trainer-Rivale hat eine Laufbahn (PM-13). |
| Ehemalige Spieler als Funktionäre | teilweise | 8 | 10 | 9 | 8 | 7 | 5 | 6 | 7 | **8,25** | EXPAND | Im Ehrenamt möglich, im Präsidium nicht (PM-15). |
| Historische Rivalitäten | vollständig | 7 | 8 | 8 | 6 | 8 | 3 | 4 | 8 | **7,50** | EXPAND | 0 bis 10 Punkte, im Sommer kühlt die Rivalität ab. Mit Anlässen aus dem Gedächtnis wird sie erzählbar (PM-02). |
| Nachfolgersystem | teilweise | 8 | 10 | 8 | 7 | 8 | 4 | 5 | 8 | **8,25** | REWORK | Nachfolger aufbauen statt nur auswählen: Vize, Kind oder Ehemaliger (PM-01, PM-07). |
| Präsidentenwechsel | teilweise | 7 | 9 | 8 | 6 | 8 | 4 | 5 | 8 | **7,65** | REWORK | Beim Amtswechsel, nach Abwahl und bei anderen Vereinen (PM-01, PM-06, PM-14). |
| Langfristige Auswirkungen früherer Entscheidungen | teilweise | 9 | 10 | 9 | 8 | 7 | 6 | 6 | 7 | **8,45** | EXPAND | Geschichten enden nach Wochen. Ketten über Saisons sind der Kern des Leitgedankens (PM-09). |

## L – Lebendige Fußballwelt

Auf- und Abstieg, Torjäger, Auszeichnungen, Zu- und Abgänge laufen überall mit. Was fehlt, sind Gründe: Kein anderer Verein hat Geld, Präsident oder Plan. Eine volle Wirtschaft für rund 200 Vereine wäre zu teuer und unsichtbar. Ein Zustand mit wenigen Werten genügt.

| Idee | Stand | G | L | I | O | M | A | S | W | Note | Empfehlung | Begründung |
|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|---|---|
| Eigene Trainerentscheidungen | vollständig | 6 | 5 | 6 | 5 | 9 | 2 | 3 | 8 | **6,30** | KEEP | Aufstellung, Taktik, Wechsel im Spiel. |
| Transfers | vollständig | 5 | 6 | 6 | 4 | 8 | 3 | 4 | 7 | **5,95** | KEEP | `aiTurnover` und Nachbarvereine. |
| Nachwuchsentwicklung | teilweise | 4 | 6 | 5 | 4 | 6 | 5 | 5 | 6 | **5,15** | LATER | Neue Spieler kommen nach (`renewal.js`). Eine Jugend je fremdem Verein sieht niemand. |
| Finanzentwicklung | fehlt | 5 | 7 | 6 | 5 | 6 | 6 | 6 | 6 | **5,80** | MERGE | Als eine Stufe im Zustand des Vereins (PM-14), nicht als Buchhaltung. |
| Infrastruktur | teilweise | 4 | 6 | 6 | 4 | 7 | 4 | 4 | 7 | **5,55** | MERGE | Spielort je Verein ist da. Ein Aufsteiger darf später einen besseren Platz bekommen (PM-14). |
| Auf- und Abstiege | vollständig | 7 | 8 | 7 | 4 | 9 | 2 | 3 | 8 | **7,35** | KEEP | Echte Pyramide mit zwölf Ligen. |
| Vereinsauflösungen | fehlt | 4 | 6 | 7 | 6 | 6 | 5 | 6 | 6 | **5,60** | LATER | Ein Nachbar, der nach Jahren aufgibt und dessen Spieler man aufnimmt, ist reizvoll. Erst nach PM-14. |
| Rivalitäten | vollständig | 7 | 8 | 8 | 6 | 8 | 3 | 4 | 8 | **7,50** | KEEP | Derby, Angstgegner, Trainer-Rivale. |
| Trainerwechsel | fehlt | 6 | 8 | 7 | 6 | 7 | 4 | 5 | 7 | **6,85** | EXPAND | `coachOf` berechnet den Gegner-Trainer fest aus dem Vereinsnamen; er wechselt nie (PM-13). |
| Vereinsübernahmen | teilweise | 5 | 6 | 6 | 5 | 7 | 4 | 5 | 7 | **5,85** | KEEP | Ein Investorverein in der eigenen Liga (`investor.js`) genügt. |
| Spielerkarrieren | vollständig | 6 | 8 | 7 | 5 | 8 | 3 | 4 | 7 | **6,95** | KEEP | Alterung, Ende, Nachfolger laufen für alle Vereine. |

## Was bewusst nicht gebaut werden sollte

| Idee | Warum nicht | Stattdessen |
|---|---|---|
| Social Media | anderer Ton, altert schnell, gleiche Aufgabe wie Chat und Zeitung | Montagsausgabe und Mannschaftschat |
| Merchandise-Verwaltung | Kleinkram ohne Fußball | Fanshop als Ausbau |
| Spielerberater als System | längere, nicht bessere Verhandlungen | einzelne Anliegen am Schreibtisch |
| Marketingverantwortlicher | ein Klick mehr, keine Entscheidung | Termine mit Sponsoren |
| Gemeindepokal | noch ein Wettbewerb ohne eigene Idee | Benefiz- und Legendenspiel (PM-17) |
| Vereinsauflösung als Karriereende | nimmt dem Spieler die eigene Geschichte | Finanzkrise mit mehreren Auswegen (PM-19) |

## Die sieben Prüffragen (Regel 4) für die fünf stärksten Pakete

| Frage | PM-01 Nachfolge | PM-02 Gedächtnis | PM-06/07 Wahl und Präsidium | PM-09 lange Ketten | PM-15 Jugend → Amt |
|---|---|---|---|---|---|
| Spannende Entscheidung? | wer übernimmt, wann | nein, ist Grundlage | wen hole ich, wen verprelle ich | heute bequem oder morgen richtig | wen bitte ich ins Amt |
| Langfristige Folgen? | ja, 20 weitere Saisons | ja, für alles andere | ja, drei Saisons je Amtszeit | ja, 2 bis 10 Saisons | ja, 15 bis 20 Saisons |
| Neue Situationen? | neuer Charakter im Amt | ja, Rückkehr und Rückblick | Gegner mit Gründen | ja | ja |
| Mehr als eine Zahl? | ja | ja | ja, Personen | ja | ja |
| Verständlich? | sofort | unsichtbar, nur Wirkung sichtbar | ja, jeder kennt Wahlen | braucht „Weißt du noch“-Hinweis | sofort |
| Passt zum Amateurfußball? | sehr | sehr | sehr | sehr | sehr |
| Aufwand gerechtfertigt? | ja, klein | ja, mittel | ja, mittel bis groß | ja, mittel | ja, mittel |
