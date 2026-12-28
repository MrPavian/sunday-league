# Trägt die Lieferung 2026-12-28-1 (Version 175) in die drei Änderungsprotokolle ein. Aufruf: python3 v175.py <Repo>
import sys, json, re, pathlib
R = pathlib.Path(sys.argv[1]); ID = '2026-12-28-1'
DE_T = 'Als Präsident starten, neue Berufe und eine Spielerwelt, die älter wird'
EN_T = 'Start as president, new jobs and a player world that grows older'
DE = ['Neuer Start: Du kannst eine Karriere jetzt auch als Präsident beginnen. Du kümmerst dich um Geld, Ausbau und Sponsoren und stellst den Trainer ein, der aufstellt. Dazu gibt es 35 neue Berufe, vom Ergotherapeuten bis zum Architekten, und der Beruf deiner Figur hilft dem Verein.',
 'Die Spielerwelt erneuert sich: Auch bei den anderen Vereinen hören Spieler jetzt irgendwann auf, und Jüngere rücken nach. Alte Spielstände machen ab dem nächsten Sommer mit.',
 'Schnee und Regen: Im Schnee kostet Laufen mehr Kraft, und Pässe geraten öfter zu kurz. Ab der 2. Liga hält die Rasenheizung den Platz grün, bei dir, sobald du sie gebaut hast. Auf nassem Großfeld spielen die Mannschaften jetzt so mutig wie auf trockenem, und Pfützen gibt es nur noch auf den einfachen Plätzen.',
 'Mannschaft und Markt: Die Gerüchteküche nennt die echte Stärke der Spieler. Profis sagen nur noch selten ab, und aus anderen Gründen als in der Kreisliga. Und der Trainerbefehl „Zentrum zumachen“ schadet auf kleinen Plätzen der eigenen Abwehr nicht mehr.',
 'Aufgeräumt: Namen auf den Kaderkarten stehen ganz da, die Zeitung läuft im Hochformat nicht mehr über, die Taktiktafel hat eine Legende, und Knöpfe und Listen lassen sich leichter bedienen.']
EN = ['A new start: you can now begin a career as president, too. You look after money, building work and sponsors and hire the manager who picks the team. There are also 35 new jobs, from occupational therapist to architect, and the job of your character helps the club.',
 'The player world renews itself: at the other clubs, too, players now retire at some point and younger ones step up. Old saves join in from the next summer.',
 'Snow and rain: in the snow running takes more out of the players, and passes fall short more often. From the Second Division undersoil heating keeps the pitch green – at your club as soon as you have built it. On a wet full-size pitch teams now play as boldly as on a dry one, and puddles only form on the simpler pitches.',
 'Team and market: the rumour mill gives the players’ true strength. Professionals rarely cry off any more, and for other reasons than in the Kreisliga. And on small pitches the order “Close the middle” no longer hurts your own defence.',
 'Tidied up: names on the squad cards are shown in full, the newspaper no longer overflows in portrait, the tactics board has a legend, and buttons and lists are easier to use.']
MD_DE = f'''## {ID} – {DE_T}

### Neu
- **Als Präsident starten:** dritte Rolle beim Anlegen der Karriere neben Spielertrainer und Trainer; der erste Trainer kostet kein Handgeld.
- **35 neue Berufe** (data/names.js, data/jobs.js), 27 davon mit Vorteil auf dem Platz; Spieler neuer Karrieren können sie haben (Namensauflage 11/12), alte Spielstände bleiben gleich. Der Beruf der eigenen Figur hilft dem Verein, in jeder Rolle: Verletzte schneller zurück, bessere Stimmung, 3 % mehr von den Sponsoren, Ausbauten 5 % günstiger oder eine schnellere A-Jugend.
- **Spielerwelt erneuert sich** (career/renewal.js): Wer das Höchstalter seiner Klasse überschreitet, hört auf, ein Jüngerer rückt nach. Wer zum eigenen Verein gehört oder gehörte, bleibt derselbe Mensch; alte Spielstände wechseln im nächsten Sommer.
- **Rasenheizung** wirkt im Spiel (career/weather.js, career/platz.js): kein Schnee und kein Frost auf dem Spielfeld – im eigenen Verein, wenn gebaut, bei Gegnern ab der 2. Liga.

### Geändert
- **Schnee** (career/weather.js `SNOW_DRAIN`, `SNOW_PASS`): Laufen kostet 15 % mehr Kraft, Pässe geraten öfter zu kurz.
- @@REGEN_DE@@
- **Pfützen** nur noch auf Parkplatz, Hinterhof, Park, Asche und Rasenplatz.
- **Profis** ab der 3. Liga sagen rund 1 % der Wochen ab statt 14–22 % und aus anderen Gründen als in der Kreisliga.
- **Trainerbefehle** auf kleinen Plätzen: „Zentrum zumachen“ sanfter, „Nach außen lenken“ erst im 11 gegen 11.

### Behoben
- Die **Gerüchteküche** nannte zu niedrige Stärken; **Rohdiamanten** kamen in höheren Ligen viel zu oft.
- Der **Saisonwechsel** konnte abbrechen, wenn ein Spieler des Relegationsgegners in der eigenen A-Jugend stand; Meldungen vor der Winterpause gingen verloren.
- **Anzeige:** abgeschnittene Namen auf Kaderkarten, „undefined“ im Liveticker, überlaufende Zeitung im Hochformat, verdeckte Beschriftung auf der Taktiktafel; Bedienhilfen verbessert (Kontrast, Knopfgröße, Tastatur).
- Alles aus dem Master-Test: docs/MASTERTEST-02-ERGEBNIS.md.

'''
MD_EN = f'''## {ID} – {EN_T}

### New
- **Start as president:** a third role when creating a career, next to player-manager and manager; the first manager costs no signing-on fee.
- **35 new jobs** (data/names.js, data/jobs.js), 27 of them with a perk on the pitch; players in new careers can have them (name editions 11/12), old saves stay the same. The job of your own character helps the club in every role: the injured come back sooner, a better mood, 3% more from sponsors, building work 5% cheaper or U19s that develop faster.
- **The player world renews itself** (career/renewal.js): whoever passes the maximum age of their level retires and a younger player steps up. Anyone who belongs or belonged to your own club stays the same person; old saves switch over next summer.
- **Undersoil heating** works in matches (career/weather.js, career/platz.js): no snow or frost on the pitch – at your own club once built, at opponents from the Second Division.

### Changed
- **Snow** (career/weather.js `SNOW_DRAIN`, `SNOW_PASS`): running takes 15% more energy, passes fall short more often.
- @@REGEN_EN@@
- **Puddles** only on the car park, backyard, park, cinder and small grass pitches.
- **Professionals** from the Third Division miss around 1% of weeks instead of 14–22%, and for other reasons than in the Kreisliga.
- **Coaching orders** on small pitches: “Close the middle” is gentler, “Show them wide” only comes in at 11-a-side.

### Fixed
- The **rumour mill** gave strengths that were too low; **rough diamonds** turned up far too often in higher leagues.
- The **change of season** could break off when a player of the play-off opponent was in your own under-19s; messages from before the winter break were lost.
- **Display:** cut-off names on squad cards, “undefined” in the live ticker, overflowing newspaper in portrait, covered labels on the tactics board; better accessibility (contrast, button size, keyboard).
- Everything from the master test: docs/MASTERTEST-02-ERGEBNIS.md.

'''
RDE, REN = sys.argv[2], sys.argv[3]
q = lambda s: "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"
p = R/'src/data/changelog.js'; t = p.read_text(); assert ID not in t
line = lambda l, T, I: f"    {l}: {{ title: {q(T)}, items: [{', '.join(map(q, I))}] }},\n"
e = "  {\n    id: '" + ID + "',\n" + line('de', DE_T, DE) + line('en', EN_T, EN) + "  },\n"
t = t.replace('export const CHANGELOG = [\n', 'export const CHANGELOG = [\n' + e, 1); p.write_text(t)
for f, md, r, k in (('CHANGELOG.md', MD_DE, RDE, '@@REGEN_DE@@'), ('CHANGELOG.en.md', MD_EN, REN, '@@REGEN_EN@@')):
    p = R/f; t = p.read_text(); i = t.index('\n## 2026-') + 1; p.write_text(t[:i] + md.replace(k, r) + t[i:])
