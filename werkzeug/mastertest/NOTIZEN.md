# Notizen Master-Test (Rohfassung)
- Teil 1: determinism.mjs zweimal auf 174: gleich. longrun 10 Saisons Seed 77 --bot: 0 Fehler, Kasse 310 → 2988, nie unter 79.
- Prüfen: doppelte Nachricht in derselben Woche („Das Grüppchen um … wurde getrennt“, 2 in 10 Saisons). Vermutung: career/friends.js afterMatchFriends schreibt nach jedem Spiel in pendingNews, zwei Spiele in einer Woche → zweimal. Noch nachzustellen. Schwere: gering.
- Prüfen: Bot-Verein (Seed 77) bleibt 10 Saisons in Liga 1 (Platz 3–6), Kader fällt auf 9.
