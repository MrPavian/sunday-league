# Notizen Master-Test (Rohfassung)
- Teil 1: determinism.mjs zweimal auf 174: gleich. longrun 10 Saisons Seed 77 --bot: 0 Fehler, Kasse 310 → 2988, nie unter 79.
- Prüfen: Bot-Verein (Seed 77) bleibt 10 Saisons in Liga 1 (Platz 3–6), Kader fällt auf 9.
- Hauptzweig 5dffd99: 29/29 grün. longrun Seed 4242 --bot: 0 Fehler, keine doppelte Nachricht.
- Teil 2 (Zwischenstand, Parkplatz/Hinterhof/Park/Halle/Asche ss, je 120 Spiele): Fouls gegen 173 rund −20 %, in 8 von 13 Zellen gesichert (> 3 SE). Verdacht: Körperkontakt (CONTACT, alle Plätze). Mit CONTACT aus nachmessen.
- Teil 2: Tore auf den kleinen Plätzen zusammen −5 % (40,65 → 38,69 Summe über 13 Zellen), 2,4 SE, nicht gesichert. Mit neuen Startwerten nachmessen.
- Schlüssel-Änderung 4654cb0: 9/9 grün auf punkt-65, geht mit der nächsten Änderung auf main.
- Aufstieg: Seed 4242 --bot steigt auf (Liga 1–3, zwei Abstiege), Seed 77 mit Transfermarkt bis Liga 4. Seed 77 ohne Transfermarkt/als Trainer/als Präsident bleibt 10 Jahre in Liga 1, Kader fällt auf 9, Kasse bis 4116 ungenutzt. Kein Fehler des Spiels, der Bot kauft ohne --transfers nicht ein. Offen: Bekommt der Mensch einen Hinweis, wenn der Kader so klein wird?
- Teil 2 Asche/Rasen fertig: Fouls auch dort −20 bis −24 % (Rasen gesichert). Karten Rasen 1,07 → 0,81. Pässe +2 bis 3 %.

- Karriere: 9 Läufe über je 10 Saisons (174: Seeds 77, 4242, 5 mit Bot; Markt, Trainer, Präsident, passiv; 173: 77, 4242), zusammen 90 Saisons: 0 Fehler, 0 Abbrüche.
- Doppelte „Grüppchen“-Nachricht geklärt: Fehler von scripts/longrun.mjs (spielt currentFixtures auch in der Pausenwoche, danach noch einmal), nicht des Spiels. Vorschlag: longrun überspringt Spiele bei week.breakWeek.
- MANGEL (gering), belegt mit regie/pause.mjs: Meldungen vom letzten Spiel vor der Winterpause (pendingNews) kommen erst in der Woche nach der Pause; winterBreakWeek ruft deliverNews nicht auf. War in 173 genauso.- Teil 3 gestartet: stile.mjs/stile.sh (7 Spielweisen, jede gegen jede, beide Seiten, 24 Kaderpaare je Platz = 1008 Spiele je Platz, Startwerte 910000 ff.).
- Teil 2 Großfeld (je 120 Spiele × 3 Paarungen, 173 → 174): Tore 2,81 → 2,35; Schüsse 17,3 → 12,9; Paraden 6,8 → 3,3; Pässe 172 → 207; aufs Tor 60 → 45 %; Freistöße 9,6 → 4,7; Elfmeter 0,18 → 0,36.
- PRÜFEN (mittel?): Abseits Großfeld 4,87 → 0,68 je Spiel. Task 13 hatte 4–5 als Ziel. Ursache suchen (Schalter einzeln, Teil 4), echter Wert mit Quelle nachschlagen.
- Sportplatz: Tore 4,12 → 4,06, Fouls 5,0 → 4,5, sonst unverändert.
