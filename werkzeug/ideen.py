# Jede Zeile: Idee | Stand | G L I O M A S W | Empfehlung | Begründung
# Stand: V = vollständig, T = vorhanden, aber nicht voll nutzbar, E = nur als Ereignis/Text, D = nur dokumentiert, N = nicht vorhanden
# A (Aufwand) und S (Systemabhängigkeit): 10 = sehr hoch; sie gehen umgekehrt in die Wertung ein.
GRUPPEN = [
("A", "Vorstand", "Ein Vorstand lohnt sich, wenn er aus drei Köpfen besteht, die etwas wollen. Mehr Ämter bringen mehr Klicks, aber keine besseren Entscheidungen. Finanzen, Marketing und Sport gehören deshalb als Themen zu diesen drei Köpfen, nicht als eigene Posten.", """
Vizepräsident|T|7 8 8 5 8 4 4 8|EXPAND|Amt `vize` gibt es in `assembly.js`, heute ohne Meinung und Treue. Er wird der natürliche Nachfolger oder Gegenkandidat (PM-07).
Sportdirektor|N|6 6 5 3 6 5 6 6|LATER|Passt erst ab der 3. Liga. Transfers macht heute der Spieler selbst; ein Sportdirektor würde ihm in unteren Ligen die schönste Arbeit nehmen.
Finanzvorstand|E|6 7 6 4 7 4 4 7|MERGE|Als Kassenwart im dreiköpfigen Präsidium (PM-07). Er bekommt die Mehrjahresbilanz in den Mund gelegt (PM-12).
Jugendleiter|T|7 8 8 5 8 4 4 8|EXPAND|Amt `jugend` gibt es. Mit Namen, Meinung und Herkunft wird es das erste Amt für frühere Spieler (PM-07, PM-15).
Marketingverantwortlicher|N|3 3 3 2 7 4 5 6|DROP|Sponsorengespräche (`sponsormeet.js`) und die Runde mit den Sponsoren decken das Thema ab. Eine weitere Figur brächte nur einen Klick mehr.
Zeugwart|V|3 4 6 4 9 2 2 9|KEEP|Steht im Ehrenamt (`staff.js`) und lebt von seinen Texten. Mehr Mechanik würde ihn nicht besser machen.
Mannschaftsbetreuer|V|3 4 6 3 9 2 2 9|KEEP|Wirt, Platzwart, Masseur und Zeugwart füllen das Ehrenamt (`staff.js`), die Betreuer stehen in 3D an der Bank. Genügt.
Individuelle Persönlichkeiten|T|8 8 9 6 7 5 5 7|EXPAND|Die Ämter haben je zwei Arten (`kind`). Nötig sind Wunsch, Vorliebe und eine Grenze, ab der jemand widerspricht (PM-07).
Unterschiedliche Interessen|T|8 8 8 6 7 5 5 7|EXPAND|Erst Interessen machen aus einem Amt einen Mitspieler. Jede Abstimmung zeigt vorher, wer warum dagegen ist (PM-07).
Loyalität und Vertrauen|T|8 8 8 5 7 4 5 7|EXPAND|Vertrauen gibt es für die festen Runden (`councils.js`), nicht für die Personen im Amt. Gleiche Rechnung, andere Empfänger (PM-07).
Interne Machtkämpfe|N|8 8 8 7 6 6 6 6|EXPAND|Der Rivale im eigenen Verein (ROADMAP 89 c). Er entsteht aus Entscheidungen gegen ihn, nicht aus einem Würfelwurf (PM-06).
Rücktritte|E|6 6 7 5 8 3 4 8|MERGE|Folge von verlorenem Vertrauen im Präsidium (PM-07), kein eigenes System.
Vorstandswahlen|T|8 9 8 6 7 5 5 7|REWORK|Die Versammlung stimmt ab, aber das Ergebnis bindet nicht: Unter 50 % bleibt man im Amt (`assembly.js:88`). Das wird eine echte Wahl (PM-06).
Gegenkandidaten|N|8 9 8 7 7 5 5 7|EXPAND|Kandidat aus dem bekannten Personenkreis: Vize, Ehemaliger, Sponsor (PM-06).
Präsidentenabwahl|T|7 8 7 6 7 4 5 7|REWORK|Misstrauensantrag gibt es (`pressure.js`), danach wartet immer sofort ein neuer Verein. Ohne Ruf bleibt die Abwahl folgenlos (PM-08).
Mehrere Amtszeiten|N|7 9 7 6 8 3 4 8|EXPAND|Drei Saisons je Amtszeit geben dem langen Spiel einen Takt (PM-06).
"""),
("B", "Infrastruktur", "42 Ausbauten sind mehr als genug. Es fehlt nicht ein weiteres Gebäude, sondern die Zeit danach: Gebäude altern nie, und wer alles gebaut hat, hat nichts mehr zu entscheiden. Spielerisch nützlich sind Platz, Tribüne, Training, Jugend und Medizin. Museum und Vorplatz sind vor allem Kulisse und dürfen es bleiben.", """
Vereinsheim|V|6 6 8 4 9 2 2 9|KEEP|Grill, Kabine, Duschen, Biergarten, Kneipe: gut gelöst.
Umkleidekabinen|V|5 5 6 3 9 2 2 9|KEEP|`kabine` und `duschen` in `facilities.js`.
Trainingsplätze|V|6 6 5 3 9 2 2 9|KEEP|`trainingsplatz`, `trainingshalle`, `trainingszentrum`.
Kunstrasen|V|6 6 6 3 9 2 2 9|KEEP|Mit echtem Preis, Zuschuss und Wirkung auf Spielabsagen.
Fitnessraum|V|5 5 4 2 9 2 2 9|KEEP|`kraftraum` und `athletik`.
Physiotherapieraum|V|5 5 5 2 9 2 2 9|KEEP|`behandlungsraum`, `physio`, `medabteilung`.
Jugendzentrum|V|6 7 6 3 9 2 2 9|KEEP|`jugendhaus`, `internat`, `nlz`.
Tribünen|V|6 7 8 4 9 2 2 9|KEEP|Sieben Stufen von den Stehstufen bis zur Großarena, in 3D sichtbar.
Geschäftsstelle|V|4 5 4 2 9 2 2 9|KEEP|`vereinsbuero` und `geschaeftsstelle`.
Vereinsmuseum|V|4 7 8 6 8 3 4 8|EXPAND|`museum.js` zeigt Pokale, Legenden und gesperrte Nummern. Es wird der Ort, an dem Amtszeiten sichtbar werden (PM-16).
Renovierungen|N|7 9 7 5 7 5 4 7|EXPAND|Der fehlende Teil: Gebäude verlieren Zustand und müssen saniert werden (PM-11). Wirkt zugleich gegen endlos wachsende Kassen.
Bauprojekte|V|7 7 7 4 9 2 3 8|KEEP|Bauzeit, Reihenfolge, Zuschuss und Genehmigungsgebühr sind da.
Genehmigungen|V|4 5 5 4 8 3 4 8|KEEP|Steckt in Gebühr und Wartezeit auf gepachtetem Grund. Ein Behördenspiel wäre Papierkram ohne Entscheidung.
Kommunale Zuschüsse|V|6 7 6 5 9 2 3 8|KEEP|Zuschuss zum Ausbau und Vertrauen der Stadt (`councils.js`).
Reparaturen|E|6 7 6 4 7 4 4 7|MERGE|Einzelne Schäden gibt es als Ereignis. Sie werden zur Folge schlechten Zustands statt Zufall (PM-11).
Platzsperrungen|V|6 5 7 4 9 2 3 8|KEEP|`platz.js` sperrt bei Nässe und schlechtem Zustand.
"""),
("C", "Wirtschaft", "Die Wirtschaft ist in unteren Ligen stimmig und lebt von echten Größen. Zwei Löcher sind gemessen: Wer alles gebaut hat, dessen Kasse wächst ohne Ende, und wer pleite ist, den rettet auf „normal“ immer wieder der Vorstand. Beides lässt sich ohne neues Geldsystem beheben: mit Sanierung (PM-11) und einer Grenze für die Rettung (PM-12).", """
Mitgliedsbeiträge|V|6 7 6 4 9 2 3 9|KEEP|Zahl der Mitglieder je Liga (`etat.js`), Beitrag von der Versammlung beschlossen.
Eintrittsgelder|V|6 6 5 3 9 2 3 9|KEEP|Preisregler und Dauerkarten (`tickets.js`), Fans reagieren.
Sponsoren|V|8 7 7 6 9 2 3 8|KEEP|Eigene Ansprechpartner, Vorlieben, Termine: einer der besten Teile des Modus.
Sponsorenverträge|V|7 7 5 4 9 2 3 8|KEEP|Laufzeit, Verlängerung, Erfolgsprämie.
Trikotverkäufe|V|3 4 5 3 8 3 3 7|KEEP|Im Fanshop enthalten (`fanshop`, `MARKETING` ab der 3. Liga). Mehr braucht es nicht.
Merchandise|V|2 3 3 2 6 5 4 5|DROP|Einzelne Artikel, Preise und Lager wären Kleinkram ohne Fußball. Der Fanshop genügt.
Vereinsheim|V|6 6 7 4 9 2 2 9|KEEP|Getränke sind in den Messungen eine der drei größten Einnahmen.
Veranstaltungen|V|6 5 7 5 8 3 3 8|KEEP|Vereinsfest, Flohmarkt, Weihnachtsfeier, Turniere.
Fördergelder|V|5 6 5 4 9 2 3 8|KEEP|Zuschüsse von Gemeinde und Sportbund sind gebucht.
Spenden|V|4 5 6 4 9 2 2 9|KEEP|Jährliche Spenden, Nachlässe, Gönner.
Transfererlöse|V|6 6 5 3 9 2 3 8|KEEP|Ablösen, Leihen, Ausbildungsentschädigung, Abstellung.
Kredite|N|5 6 4 3 7 4 5 6|LATER|Erst sinnvoll, wenn es mit der Sanierung echte große Ausgaben gibt. Dann als ein einziger Kredit mit fester Rate, nicht als Bankmenü.
Schulden|V|6 7 5 5 8 3 4 8|KEEP|Drei Regeln je Schwierigkeitsgrad (`debt.js`).
Finanzkrisen|T|7 7 7 5 7 4 5 7|REWORK|Gemessen: Auf „normal“ gab der Vorstand in einem Lauf vier Saisons lang je rund 266.000 bis 292.000 €. Das nimmt der Krise die Spannung (PM-12, PM-19).
Steuerprüfungen|V|5 4 6 6 9 2 2 8|KEEP|Eigene Geschichte am Schreibtisch.
Unerwartete Ausgaben|V|5 5 6 4 9 2 2 8|KEEP|Kommen aus vielen Wochenereignissen. Mit PM-11 bekommen sie öfter einen Grund.
"""),
("D", "Transfers", "Transfers sind der reifste Teil außerhalb des Büros. Es fehlt keine weitere Verhandlung, sondern Erinnerung: wer schon einmal hier war, wer wessen Bruder ist und wer im Streit ging.", """
Spielerberater|E|5 4 4 3 7 4 4 6|DROP|Kommt als Anliegen vor. Als eigenes System würde er jede Verhandlung verlängern, ohne sie interessanter zu machen.
Wechselwünsche|V|7 6 7 5 9 2 3 8|KEEP|`unrest.js`, `poaching.js` samt Wechselstreik.
Transfergerüchte|V|6 5 7 5 9 2 3 8|KEEP|Gerüchteküche mit echten Werten.
Transferkonkurrenz|T|6 5 5 4 7 4 5 7|LATER|Andere Vereine bieten auf die eigenen Spieler (`transfers.js`), um fremde Spieler bewirbt man sich allein. Mit Charakter der Vereine (PM-14) wird daraus mehr, vorher nicht.
Ablösefreie Spieler|V|6 5 5 3 9 2 2 9|KEEP|`transfers.js`.
Rückkehrer|V|6 8 8 6 8 3 4 8|EXPAND|`memory.js` kennt Ehemalige als Gegner, `profi_rueckkehr` als Ereignis. Mit dem Vereinsgedächtnis kommen sie gezielt zurück (PM-02, PM-15).
Spielerempfehlungen|V|5 5 6 4 8 3 3 8|KEEP|Scouting, Ehemalige, Sponsoren mit Beziehungen.
Familiäre Verbindungen|T|6 8 8 7 7 4 4 7|EXPAND|Söhne von Ehemaligen gibt es, Brüder und Töchter nicht (PM-18).
Vertragsverhandlungen|V|6 5 4 3 9 2 3 8|KEEP|Erst ab der Regionalliga, passend.
Prämien|V|5 4 4 3 9 2 3 8|KEEP|Siegprämie im Haushaltsplan, Aufstiegsprämie.
Gehaltsforderungen|V|5 5 4 3 9 2 3 8|KEEP|Gehälter steigen mit Stärke und Liga.
Spielerhistorien|T|6 8 8 6 8 3 3 8|EXPAND|Einsätze und Tore sind da, Stationen und Anlässe nicht. Kommt aus dem Vereinsgedächtnis (PM-02).
Langfristige Karriereverläufe|T|7 9 8 7 7 5 5 7|EXPAND|Spieler altern, hören auf, werden Alte Herren oder Legende. Der Schritt ins Amt fehlt (PM-15).
"""),
("E", "Jugend", "Jugendspieler werden heute schon Spieler, Söhne treten in Fußstapfen. Über viele Saisons wichtig werden sie erst, wenn derselbe Mensch nach der Karriere wiederkommt: als Jugendtrainer, im Präsidium oder als Trainer. Das Vereinsgedächtnis (PM-02) liefert die Person, das Amt (PM-07) die Rolle.", """
Jugendakademie|V|6 7 6 4 9 2 3 8|KEEP|`academy.js`, `nlz.js`.
Jugendtrainer|V|6 7 7 4 8 3 3 8|EXPAND|Als Ehrenamt da. Frühere Spieler sollten zuerst gefragt werden (PM-15).
Talentscouting|V|6 6 5 4 9 2 3 8|KEEP|`scouting.js` mit vier Wissensstufen.
Jugendmannschaften|V|6 7 7 5 9 2 3 8|KEEP|E- bis B-Jugend, U19 in den Profiligen.
Schulkooperationen|V|4 6 6 4 9 2 2 9|KEEP|Ausbau `schulkoop`, Fußball-AG als Ereignis.
Jugendturniere|E|4 4 6 4 8 3 3 8|KEEP|Als Anliegen vorhanden. Eigene Turniere zu spielen brächte viel Aufwand für wenig Präsident.
Talententwicklung|V|7 8 6 5 9 2 3 8|KEEP|Training, Spielzeit, Spaß, Altersverlauf.
Persönlichkeit|V|6 7 8 6 8 3 3 8|KEEP|`teenlife.js` mit Schule, erster Liebe, Führerschein.
Nachwuchsförderung|V|6 8 6 4 9 2 3 8|KEEP|Haushaltsposten, Jugendleiter, Zukunftsplan.
Übergang in die erste Mannschaft|V|7 8 8 5 9 2 3 8|KEEP|Aufstieg aus der A-Jugend mit Chronikeintrag.
Jugendspieler als spätere Funktionäre|N|8 10 9 8 7 5 6 7|EXPAND|Der stärkste Faden des ganzen Modus: Ein Kind aus Saison 2 sitzt in Saison 20 im Präsidium (PM-15).
Familiengenerationen|T|7 9 9 7 7 4 4 7|EXPAND|`generations.js`: höchstens ein Sohn im Jahr, nur Söhne, nur von Spielern mit 20 Einsätzen (PM-18).
"""),
("F", "Vereinsidentität", "Mechanisch gehören Vereins-DNA, Nachwuchs als Tradition und Nähe zum Ort. Farben, Rituale, Lied und Maskottchen sind Stimmung und brauchen keine Zahlen. Die DNA darf man nicht auswählen: Sie ergibt sich aus dem, was man getan hat.", """
Vereins-DNA|N|7 9 8 8 7 5 5 7|EXPAND|Aus Taten gemessen: Jugendverein, Dorfverein, Aufsteiger, Sparfuchs (PM-20). Erst nach dem Vereinsgedächtnis.
Spielphilosophie|T|6 7 6 5 7 4 5 7|LATER|Trainer und Spielideen tragen sie heute. Als Wunsch des Präsidiums bei der Trainersuche denkbar, gehört zu ROADMAP 91.
Nachwuchsförderung als Tradition|T|7 9 7 6 8 3 4 8|MERGE|Wird eine der DNA-Eigenschaften (PM-20).
Lokale Verbundenheit|T|7 8 8 6 8 3 4 8|MERGE|Nachbarn, Stadt und Ehrenamt sind da, sie werden eine DNA-Eigenschaft (PM-20).
Vereinsfarben und Trikots|V|4 6 8 5 9 2 2 9|KEEP|`kit` im Menü, Trikots der Jahre auf den Saisonfotos.
Maskottchen|E|2 3 5 3 7 4 2 7|OPTIONAL|Reine Kulisse. Nur, wenn beim 3D-Ausbau Zeit übrig ist.
Vereinslieder|E|2 3 6 4 7 3 2 8|OPTIONAL|Kommt in Texten vor. Ein Lied zum Hören wäre hübsch, aber nicht wichtig.
Rituale|E|4 6 7 6 8 3 3 8|MERGE|Entstehen aus dem Gedächtnis: Was dreimal war, ist Tradition. Ein Textbaustein von PM-02, kein System.
Jubiläen|V|5 7 8 6 8 3 3 8|EXPAND|Alle fünf Jahre ein Fest. Mit Gästen aus der eigenen Geschichte wird es ein Höhepunkt (PM-17).
Vereinschronik|T|6 9 9 6 8 4 3 8|REWORK|422 Zeilen nach 30 Saisons, aber nur Text ohne Person, Art und Gewicht; Wichtiges geht unter (PM-02).
Vereinsmuseum|V|4 7 8 6 8 3 4 8|EXPAND|Siehe Gruppe B, zusammen mit PM-16.
Historische Mannschaftsfotos|V|3 7 8 6 9 2 2 9|KEEP|Zu jeder Saison gespeichert und gezeichnet.
Legendenspiel|N|6 7 8 7 8 3 4 8|EXPAND|Testspiel-Technik und Alte Herren sind da. Ehemalige gegen die Erste (PM-17).
Ehemaligentreffen|E|4 6 7 5 8 3 3 8|MERGE|Teil von Jubiläum und Legendenspiel (PM-17).
"""),
("G", "Beziehungen", "Das Spiel hat hier sehr viel, aber fast alles auf der Seite der Mannschaft. Zwischen Kabine und Präsidium gibt es nur Trainergespräch und Spielerrat. Neue Konflikte sollen aus Entscheidungen entstehen. Gewürfelten Streit gibt es genug.", """
Spielerstreitigkeiten|V|6 5 7 5 9 2 3 8|KEEP|`social.js`, `relations.js`, `unrest.js`.
Trainerkonflikte|V|7 6 7 5 8 3 4 8|EXPAND|Trainergespräch und Zufriedenheit sind da. Mit Laufbahn und Gedächtnis wird der Streit persönlich (PM-13).
Kabinenhierarchie|V|5 5 6 5 9 2 3 8|KEEP|Kapitän, Spielerrat, Führungsspieler.
Mannschaftszusammenhalt|V|6 5 6 4 9 2 3 8|KEEP|Stimmung und Beziehungen wirken im Spiel.
Spielerzufriedenheit|V|6 6 6 4 9 2 3 8|KEEP|Vorhanden und wirksam.
Vorstandskonflikte|N|8 8 8 6 7 5 5 7|EXPAND|Siehe Gruppe A (PM-07).
Persönliche Beziehungen|V|6 7 8 6 8 3 4 7|KEEP|Familie, Partner, Kinder, Freunde (`personal.js`, `privat.js`).
Loyalität|T|7 8 7 5 7 4 5 7|MERGE|Für das Präsidium neu (PM-07), für Spieler vorhanden.
Vertrauen|V|7 7 6 5 9 2 3 8|KEEP|Rückhalt der Mitglieder und Vertrauen der Runden. Die Rechnung ist gut, sie braucht mehr Folgen.
Disziplin|V|5 4 5 4 9 2 3 8|KEEP|Sperren, Strafen, Klartext mit dem Trainer.
Private Probleme|V|5 6 8 6 8 3 3 8|KEEP|Lebenswege in den Grenzen von ROADMAP 79. Nicht ausweiten.
Konflikte zwischen Mannschaft und Vereinsführung|T|7 7 7 6 7 4 5 7|EXPAND|Der Spielerrat kann zum Präsidenten kommen; als Folge von Sparen, Trainerwechsel oder gebrochenem Wort (PM-09).
"""),
("H", "Fans und Medien", "Zeitung, Interviews, Presserunden und Moderatorentisch sind seit Kurzem da und gut. Hier ist der Modus reich genug. Es fehlt nur, dass Presse und Fans sich an mehr als die laufende Saison erinnern.", """
Fanbasis|V|6 6 6 4 9 2 3 8|KEEP|`attendance.js`, `supporters` in `clubLife`.
Fangruppen|E|5 6 7 5 7 4 4 7|LATER|Fanclub und Altherren-Block sind Ereignisse. Zwei Gruppen mit eigener Meinung wären denkbar, wenn Wahlen stehen: Sie stimmen mit ab.
Vereinsstimmung|V|6 6 7 4 9 2 3 8|KEEP|Stimmung wirkt auf Spiel, Zusagen und Zuschauer.
Fanproteste|V|6 5 7 5 9 2 3 8|KEEP|Preise und Profi-Ereignisse lösen sie aus.
Medienberichte|V|5 6 8 6 9 2 3 8|KEEP|Kreisblatt, Montagsausgabe, Ticker.
Pressekonferenzen|V|7 6 8 6 8 3 3 7|KEEP|Presserunde mit Versprechen, die nachgeprüft werden. Gerade erst gebaut.
Social Media|N|3 2 3 2 6 5 4 4|DROP|Passt nicht zum Ton des Spiels und altert schlecht. Mannschaftschat und Zeitung leisten dasselbe mit mehr Charme.
Lokale Zeitungen|V|5 6 8 6 9 2 3 8|KEEP|Je Liga eigene, erfundene Blätter.
Gerüchte|V|5 5 7 5 9 2 3 8|KEEP|Gerüchteküche.
Öffentliche Reputation|N|8 9 7 6 8 3 4 8|EXPAND|Der Ruf des Präsidenten fehlt ganz. Er entscheidet künftig über Angebote, Zusagen und Wahlen (PM-08).
Erwartungshaltungen|V|7 7 6 4 9 2 3 8|KEEP|Saisonziel, Rückhalt, Zukunftsplan.
Sponsorenreaktionen|V|6 6 6 4 9 2 3 8|KEEP|Zufriedenheit, Wünsche, Kündigung.
"""),
("I", "Wettbewerbe und Feste", "Es gibt genug Wettbewerbe. Neue Turniere verlängern die Saison, nicht die Geschichte. Die Ausnahme sind Spiele mit einem Anlass aus dem eigenen Verein.", """
Hallenturniere|V|6 5 7 5 9 2 3 8|KEEP|`tournament.js`, auch in 3D.
Gemeindepokal|N|3 3 5 3 7 4 4 7|DROP|Steht zwischen Stadtmeisterschaft und Kreispokal, ohne etwas Eigenes zu bieten.
Stadtmeisterschaft|V|6 5 7 5 9 2 3 8|KEEP|Im Sommer vorhanden.
Kreispokal|V|6 6 6 4 9 2 3 8|KEEP|Mit Landes- und Bundespokal verbunden.
Sommerturniere|V|5 4 6 4 9 2 3 8|KEEP|Stadtmeisterschaft und Vereinsfest.
Benefizspiele|N|6 6 8 7 8 3 3 8|EXPAND|Ein Anlass, ein Gegner, ein guter Zweck. Nutzt die Testspiele (PM-17).
Jubiläumsturniere|E|4 5 7 5 8 3 3 8|MERGE|Teil des Jubiläums (PM-17).
Freundschaftsspiele|V|5 4 5 4 9 2 3 8|KEEP|`friendlies.js`.
Ehemaligenspiele|N|6 7 8 7 8 3 4 8|MERGE|Dasselbe wie das Legendenspiel (PM-17).
Vereinsfeste|V|6 5 8 6 9 2 3 8|KEEP|`festival.js`, Ehrenamt und Sponsoren wirken mit.
"""),
("J", "Krisen", "Einzelne Krisen gibt es viele, doch nur der Misstrauensantrag läuft über mehrere Wochen. Das beste Muster ist da: die Geschichten am Schreibtisch. Drei Krisen in dieser Form genügen, jede mit Vorwarnung, mehreren Auswegen und Nachwirkung.", """
Trainerkündigung|V|7 6 7 4 9 2 3 8|KEEP|Unbezahlt, unglücklich oder abgeworben. Mit Laufbahn bekommt sie Gewicht (PM-13).
Sponsorverlust|V|6 6 5 4 9 2 3 8|KEEP|Sponsoren kündigen bei schlechtem Verhältnis, danach kann ein Rivale werben.
Finanzkrise|T|8 8 7 6 7 5 5 7|REWORK|Die Regel ist da, die Geschichte dazu fehlt. Erste der drei Krisen (PM-19).
Platzsperrung|V|6 5 7 4 9 2 3 8|KEEP|Mit Ausweichen auf fremde Plätze.
Vereinsheimschaden|E|6 6 8 6 7 4 4 7|MERGE|Zweite Krise: Sanierungsstau wird zum Schaden (PM-11, PM-19).
Spielerstreik|V|6 5 7 6 8 3 3 8|KEEP|Wechselstreik einzelner, Unruhe der Mannschaft.
Vorstandskonflikt|N|8 8 8 6 7 5 5 7|MERGE|Dritte Krise: das Präsidium zerbricht (PM-06, PM-07, PM-19).
Mitgliederschwund|N|7 8 7 6 7 4 5 7|EXPAND|Die Mitgliederzahl hängt nur an der Liga (`etat.js:12`). Sie soll auf Jugend, Beitrag und Stimmung reagieren (PM-12).
Nachwuchsprobleme|E|6 7 6 5 8 3 4 8|MERGE|Folge schwacher Jugendarbeit über Jahre, als Kette (PM-09).
Vereinsauflösung|N|3 2 5 5 5 7 7 5|DROP|Ein Ende der Karriere durch Pleite nimmt dem Spieler die Geschichte weg. Abwahl und Abstieg sind hart genug.
Übernahmeangebote|E|7 7 7 6 7 4 5 7|LATER|Als Geschichte mit Investor vorhanden. Groß wird das Thema erst, wenn Vereine selbst Besitzer haben (PM-14).
"""),
("K", "Vermächtnis", "Hier liegt der größte Abstand zwischen Anspruch und Stand. Legenden, Söhne, Museum und Lebenswege sind da. Aber der Präsident selbst hinterlässt fast nichts, und mit seinem Abschied endet der Modus: Der Nachfolger wird immer Trainer. Ins Präsidium kommt er nur über einen Umweg (eine Saison an der Linie, dann zurücktreten und einen Trainer holen).", """
Präsidentenvermächtnis|N|8 10 9 8 7 5 6 7|EXPAND|Heute eine Zeile je Ära. Künftig eine Bilanz aus Bauten, Jugend, Geld, Titeln und gehaltenen Versprechen (PM-16).
Vereinschronik|T|6 9 9 6 8 4 3 8|REWORK|Siehe Gruppe F (PM-02).
Vereinslegenden|V|6 8 8 6 9 2 3 8|KEEP|`legends.js`, 7 bis 22 Legenden nach 30 Saisons bei ordentlicher Führung.
Generationenwechsel|T|8 10 9 7 9 3 4 8|REWORK|Der wichtigste Einzelpunkt: Der Nachfolger muss Präsident sein dürfen (PM-01). Kleiner Aufwand, größte Wirkung.
Familiendynastien|T|7 9 9 7 7 4 4 7|EXPAND|Kinder des Präsidenten übernehmen heute immer das Traineramt, nie direkt das Präsidium (PM-01, PM-18).
Spielerfamilien|T|6 8 9 7 7 4 4 7|EXPAND|Siehe Gruppe E (PM-18).
Trainerkarrieren|T|7 9 8 7 7 5 5 7|EXPAND|Eingestellte Trainer verschwinden nach dem Abschied; nur der Trainer-Rivale hat eine Laufbahn (PM-13).
Ehemalige Spieler als Funktionäre|T|8 10 9 8 7 5 6 7|EXPAND|Im Ehrenamt möglich, im Präsidium nicht (PM-15).
Historische Rivalitäten|V|7 8 8 6 8 3 4 8|EXPAND|0 bis 10 Punkte, im Sommer kühlt die Rivalität ab. Mit Anlässen aus dem Gedächtnis wird sie erzählbar (PM-02).
Nachfolgersystem|T|8 10 8 7 8 4 5 8|REWORK|Nachfolger aufbauen statt nur auswählen: Vize, Kind oder Ehemaliger (PM-01, PM-07).
Präsidentenwechsel|T|7 9 8 6 8 4 5 8|REWORK|Beim Amtswechsel, nach Abwahl und bei anderen Vereinen (PM-01, PM-06, PM-14).
Langfristige Auswirkungen früherer Entscheidungen|T|9 10 9 8 7 6 6 7|EXPAND|Geschichten enden nach Wochen. Ketten über Saisons sind der Kern des Leitgedankens (PM-09).
"""),
("L", "Lebendige Fußballwelt", "Auf- und Abstieg, Torjäger, Auszeichnungen, Zu- und Abgänge laufen überall mit. Was fehlt, sind Gründe: Kein anderer Verein hat Geld, Präsident oder Plan. Eine volle Wirtschaft für rund 200 Vereine wäre zu teuer und unsichtbar. Ein Zustand mit wenigen Werten genügt.", """
Eigene Trainerentscheidungen|V|6 5 6 5 9 2 3 8|KEEP|Aufstellung, Taktik, Wechsel im Spiel.
Transfers|V|5 6 6 4 8 3 4 7|KEEP|`aiTurnover` und Nachbarvereine.
Nachwuchsentwicklung|T|4 6 5 4 6 5 5 6|LATER|Neue Spieler kommen nach (`renewal.js`). Eine Jugend je fremdem Verein sieht niemand.
Finanzentwicklung|N|5 7 6 5 6 6 6 6|MERGE|Als eine Stufe im Zustand des Vereins (PM-14), nicht als Buchhaltung.
Infrastruktur|T|4 6 6 4 7 4 4 7|MERGE|Spielort je Verein ist da. Ein Aufsteiger darf später einen besseren Platz bekommen (PM-14).
Auf- und Abstiege|V|7 8 7 4 9 2 3 8|KEEP|Echte Pyramide mit zwölf Ligen.
Vereinsauflösungen|N|4 6 7 6 6 5 6 6|LATER|Ein Nachbar, der nach Jahren aufgibt und dessen Spieler man aufnimmt, ist reizvoll. Erst nach PM-14.
Rivalitäten|V|7 8 8 6 8 3 4 8|KEEP|Derby, Angstgegner, Trainer-Rivale.
Trainerwechsel|N|6 8 7 6 7 4 5 7|EXPAND|`coachOf` berechnet den Gegner-Trainer fest aus dem Vereinsnamen; er wechselt nie (PM-13).
Vereinsübernahmen|T|5 6 6 5 7 4 5 7|KEEP|Ein Investorverein in der eigenen Liga (`investor.js`) genügt.
Spielerkarrieren|V|6 8 7 5 8 3 4 7|KEEP|Alterung, Ende, Nachfolger laufen für alle Vereine.
"""),
]
W = [.25,.25,.15,.10,.10,.05,.05,.05]
STAND = {'V':'vollständig','T':'teilweise','E':'nur Ereignis','D':'nur Konzept','N':'fehlt'}
def lesen():
    out=[]
    for g,name,fazit,txt in GRUPPEN:
        for z in txt.strip().split('\n'):
            idee,st,p,emp,gr=z.split('|'); n=[int(x) for x in p.split()]; assert len(n)==8,z
            m=n[:]; m[5]=11-n[5]; m[6]=11-n[6]
            out.append(dict(g=g,idee=idee,st=st,p=n,wert=sum(a*b for a,b in zip(W,m)),emp=emp,grund=gr))
    return out
if __name__=='__main__':
    import collections
    r=lesen(); print(len(r),collections.Counter(x['emp'] for x in r),collections.Counter(x['st'] for x in r))
    for x in sorted((x for x in r if x['emp'] in('EXPAND','REWORK','MERGE')),key=lambda x:-x['wert'])[:30]: print(round(x['wert'],2),x['g'],x['idee'],x['emp'])
