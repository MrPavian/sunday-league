# Sunday League

**Amateurfußball mit Vollamateuren – vom Hinterhof bis zur Bezirksliga.**

🇩🇪 Deutsch · 🇬🇧 **[English version](README.en.md)**

Ein Fußball- und Vereinsspiel über die schönste Nebensache der Welt, wie sie wirklich gespielt wird:
Sonntag, 10:30 Uhr, Nieselregen, sieben Zuschauer, zwei davon Hunde.

[![CI](https://github.com/MrPavian/sunday-league/actions/workflows/ci.yml/badge.svg)](https://github.com/MrPavian/sunday-league/actions/workflows/ci.yml)
![three.js](https://img.shields.io/badge/three.js-0.186-black)
![Sprache](https://img.shields.io/badge/Sprache-Deutsch%20%7C%20English-yellow)
![Status](https://img.shields.io/badge/Status-spielbarer%20Prototyp-orange)

> *English:* A cosy amateur-football game in 3D pixel art. Manage a Sunday-league club full of
> dentists, bus drivers and apprentices, coach the matches from the touchline, and live through job stress,
> derbies, pub nights and season trips – across generations. Fully playable in English:
> pick the language on first start or any time in the settings (key **O**).
> **[Full English README](README.en.md)** · **[Play in the browser](https://mrpavian.github.io/sunday-league/)** ·
> **[Android APK](https://github.com/MrPavian/sunday-league/releases/latest/download/sunday-league.apk)**

[![Sunday League: Plakat](docs/marketing/sunday-league-hero-16x9.png)](docs/marketing/sunday-league-hero-16x9.png)

## Video

### Feature-Serie – 8 Themen, Deutsch und Englisch

Die vertiefenden Videos zu den drei Karrieremodi und den zentralen Spielsystemen werden als 60-Sekunden-Clips in beiden Sprachen gerendert. Die Dateien liegen anschließend unter [docs/marketing](docs/marketing/).

| Thema | Deutsch | English |
|---|---|---|
| Präsidentenmodus | [MP4](docs/marketing/sunday-league-president-de.mp4) | [MP4](docs/marketing/sunday-league-president-en.mp4) |
| Trainermodus | [MP4](docs/marketing/sunday-league-manager-de.mp4) | [MP4](docs/marketing/sunday-league-manager-en.mp4) |
| Spielertrainermodus | [MP4](docs/marketing/sunday-league-player-manager-de.mp4) | [MP4](docs/marketing/sunday-league-player-manager-en.mp4) |
| Spieler, Jugend & Transfers | [MP4](docs/marketing/sunday-league-players-youth-transfers-de.mp4) | [MP4](docs/marketing/sunday-league-players-youth-transfers-en.mp4) |
| Aufstieg & Ziele | [MP4](docs/marketing/sunday-league-promotion-goals-de.mp4) | [MP4](docs/marketing/sunday-league-promotion-goals-en.mp4) |
| Vereinsausbau | [MP4](docs/marketing/sunday-league-club-development-de.mp4) | [MP4](docs/marketing/sunday-league-club-development-en.mp4) |
| Soziales & neben dem Platz | [MP4](docs/marketing/sunday-league-social-life-de.mp4) | [MP4](docs/marketing/sunday-league-social-life-en.mp4) |
| Legacy | [MP4](docs/marketing/sunday-league-legacy-de.mp4) | [MP4](docs/marketing/sunday-league-legacy-en.mp4) |

**[▶ Feature-Trailer ansehen – Deutsch](docs/marketing/sunday-league-feature-trailer-de.mp4)** · [English feature trailer](docs/marketing/sunday-league-feature-trailer-en.mp4) (je 2 Minuten, Full HD) · [DE-Untertitel](docs/marketing/sunday-league-feature-trailer-de.srt) · [EN subtitles](docs/marketing/sunday-league-feature-trailer-en.srt)

[![Gameplayvideo ansehen](docs/marketing/sunday-league-gameplay-en.png)](docs/marketing/sunday-league-gameplay-en.mp4)

**[▶ Gameplayvideo ansehen](docs/marketing/sunday-league-gameplay-en.mp4)** (54 Sekunden, Englisch, mit Ton) · [herunterladen](docs/marketing/sunday-league-gameplay-en.mp4?raw=true) (27 MB)

**Plakate:** [Querformat](docs/marketing/sunday-league-hero-16x9.png) · [ohne Text](docs/marketing/sunday-league-hero-clean.png) · [quadratisch](docs/marketing/sunday-league-social-square.png)

![Startbild](docs/startbild.png)

![Stadtpark](docs/screenshot-park.png)

---

## Jetzt spielen

**Im Browser:** **<https://mrpavian.github.io/sunday-league/>** – auf dem PC mit Tastatur, auf dem
Handy per Touch. Gespielt wird immer als Trainer an der Seitenlinie. Der Spielstand wird im Browser gespeichert (Export/Import unter Spielstände).

**Auf Android (APK):** **[sunday-league.apk herunterladen](https://github.com/MrPavian/sunday-league/releases/latest/download/sunday-league.apk)**
(immer die neueste Version, siehe [Releases](https://github.com/MrPavian/sunday-league/releases)). Installieren: APK aufs Handy,
öffnen und „Unbekannte Quellen“ für Browser oder Dateimanager erlauben. Es ist eine Debug-Build ohne Play-Store-Signatur;
das Spiel braucht keine Berechtigungen und kein Internet. Updates über die installierte App brauchen den festen Schlüssel
([Anleitung](docs/ANDROID-SCHLUESSEL.md)). Jeder Push auf `main` baut nach grünen Tests eine
neue APK (Actions → CI → Artifacts).
Alternativ die Browser-Version in Chrome öffnen und „Zum Startbildschirm hinzufügen“ – dann läuft sie wie eine App, auch offline.
Ist im Repository ein Upload-Schlüssel hinterlegt, baut der Workflow zusätzlich ein signiertes App-Bundle für Google Play
(Artefakt `sunday-league-aab`). Store-Grafiken liegen in [`docs/store/`](docs/store/).

**Datenschutz:** Das Spiel erhebt keine Daten – **[Datenschutzerklärung](https://mrpavian.github.io/sunday-league/datenschutz.html)**.

**Taktik** (Vereinsheim → Aufstellung): Pro Spielformat ein System – etwa 2-1-1, Raute oder 2-2 im Fünfer,
2-3-1, 3-2-1, 2-2-2 oder 3-1-2 im Siebener, 3-3-2, 3-4-1, 4-3-1 oder 2-4-2 im Neuner und 4-4-2, 4-3-3, 4-2-3-1
oder 3-5-2 auf dem Großfeld – und ein Spielstil: *Ausgewogen*, *Offensiv*, *Auf Konter lauern*,
*Flügelspiel*, *Kurzpassspiel*, *Hohes Pressing* oder *Mauern*. Die Spieler halten ihre Position im System, der Block
verschiebt sich mit dem Ball, verteidigt wird in Zonen. Jeder Gegner hat seine eigene Handschrift, sie steht beim Anpfiff unter der Anzeigetafel.

**Atmosphäre:** Zuschauer, die mit der Menge lauter werden und bei Torgefahr anschwellen, Raunen am Pfosten, Applaus, die Tor-Tröte vom Wirt bei Heimtoren und Hall in der Halle – alles synthetisch erzeugt.

**Spieldauer je Platz:** vom Hinterhof und der Halle (2 × 1:30) bis zum großen Rasenplatz (2 × 2:30) – in den Einstellungen als Voreinstellung (kurz, mittel, lang) oder pro Platz in Viertelminuten frei einstellbar, Turnierspiele wahlweise kürzer oder in voller Länge. Kraft und Torgefahr sind auf die Länge abgestimmt.

**Reines Managerspiel – zwei Arten, ein Spiel zu erleben**, im Vereinsheim vor jedem Anpfiff wählbar (Spieler selbst zu steuern gibt es nicht):
1. **Trainer an der Seitenlinie** – in 3D zuschauen und reinrufen (siehe unten).
2. **Liveticker mit Entscheidungen** – das Spiel als Text; zwischendurch hält der Ticker an: Grundausrichtung
   zum Anpfiff, was du nach einem Gegentor reinrufst, Halbzeitansprache, wen du für den Platten bringst,
   Schlussoffensive oder Bus parken. Dazu freie Zurufe jederzeit. „Zum Ergebnis" nimmt immer die erste Antwort.

Du bist immer **Trainer an der Seitenlinie** (auf dem PC wie auf dem Handy): Deine Mannschaft spielt selbst, du rufst rein –
*Geht drauf!* (Pressing), *Hinten dicht!*, *Rückt auf!*, *Über die Flügel!* –
und wechselst aus. Ob die Jungs hören, hängt davon ab, wie gut sie kicken. Am PC mit den Tasten 1–4.

**Trainermodus 2.0 – Beobachten, entscheiden, Wirkung sehen:** Der Trainer steuert keine Spieler, sondern
die Idee. Befehle in neun Gruppen (Aufbau, Angriffsweg, Seite, Pressinghöhe, Ausrichtung gegen den Ball,
Seite absichern, Formation, Tempo, Risiko) verschieben echte Stellgrößen der Engine – Laufwege, Passwahl,
Dribbelrichtung, Pressing-Auslöser, Pässe in die Tiefe –, nie direkt die Torchance. Wie gut die Jungs sie
umsetzen, hängt an Technik, Kraft, Position und Teamchemie; unter Gegnerdruck streut alles mehr. Eine
Situations-Engine liest das Spiel mit („Gegner kommt über rechts", „Raum hinter der Abwehr", „Pressing läuft
ins Leere", „Stürmer hängt allein"…) und legt ein paar Mal pro Spiel eine Karte mit drei großen Knöpfen hin;
später sagt der Co-Trainer, ob es gewirkt hat. In der Halbzeit steht das Spiel: was funktioniert, was nicht,
was der Gegner macht – dann Taktik ändern oder wechseln. Die Wechseltafel schlägt vor, wer jetzt passt, und
sagt warum. Spielerprofile (Spielmacher, Kämpfer, Sprinter, Ballmagnet, Mannschaftsspieler, Einzelkämpfer,
Nervös, Ruhepol) wirken in der Simulation. Die KI-Trainer drüben sehen dieselben Situationen und stellen mit
denselben Befehlen um – kein Bonus, kein Rubber-Banding. Nach dem Abpfiff: „Dein Spiel" mit Ursachenketten
der Tore, dem entscheidenden Moment und dem, was man daraus lernen kann. Den Spielplan legst du im
Vereinsheim fest (Aufstellung → Spielplan); Einsteiger sehen sechs große Entscheidungen, Fortgeschrittene
jede Stellschraube (Einstellungen → Trainer-Ansicht).

**Auswechseln und Verletzungen im Spiel:** Nach einem Foul bleibt mal einer liegen, ohne Gegner zwickt es
beim Sprint. Eine Prellung spielt man humpelnd weiter, alles Ernstere heißt runter – beim nächsten Stopp
kommt Ersatz für die Position, ohne Ersatz geht es in Unterzahl weiter (fehlt der Torwart, geht ein
Feldspieler ins Tor). Die Diagnose in der Karriere ist genau die Verletzung aus dem Spiel. Wechseln (X,
Back oder Knopf „Wechsel") öffnet die Wechseltafel: Das Spiel steht, du wählst, wer raus- und wer
reinkommt – oder „Automatisch: der Müdeste". Die Regeln hängen von der Liga ab: In der Freizeitliga und
wird fliegend gewechselt (Rückwechsel erlaubt), ab der Kreisklasse zählt der
Schiri mit – vier Wechsel, raus ist raus, in der Bezirksliga fünf. Einstellbar unter Einstellungen → Auswechseln.

**Abseits** gibt es nur auf dem Großfeld (Bezirksliga): Es zählt die Stellung beim Pass, nach Einwurf, Abstoß und
Ecke gibt es keins – und ohne Linienrichter übersieht der Schiri ab und zu eins.

**Lokal:**

```bash
git clone https://github.com/MrPavian/sunday-league.git
cd sunday-league
npm install
npm run dev      # http://localhost:5173
npm run android:apk   # Android-APK bauen (braucht Java 21 und das Android-SDK)
```

Voraussetzung: Node.js 20 oder neuer.

---

## Worum geht es?

Du bist **Spielertrainer** beim SV Sonntagsschuss in der Freizeitliga Kanalbezirk. Deine Mannschaft
besteht aus Paketboten, Zahnärzten, Azubis und Frührentnern. Jede Woche fragt die Chatgruppe
„Wer kann Sonntag?“, und die Antworten hängen vom Leben ab: Schichtdienst, krankes Kind, Montage,
Kater vom Polterabend.

Den Spieltag erlebst du als **Trainer an der Seitenlinie** – du siehst zu, rufst rein, stellst um und wechselst –
oder im Liveticker. Dazwischen führst du den Verein: Kasse, Sponsoren, Transfers, Jugend,
Vereinsheim. Und irgendwann knirschen die Knie, und die nächste Generation übernimmt.

**Der Ton:** warmherzig mit trockenem Humor. Das Spiel macht sich nie über seine Figuren lustig –
die Komik entsteht aus dem Alltag.

---

## Features

### Auf dem Platz
- **Trainer an der Seitenlinie oder Liveticker** – jede Partie, in der Liga wie im Turnier; im Liveticker läuft das
  Spiel als kommentierter Text im Zeitraffer (oder direkt zum Ergebnis)
- **Faire Torhüter-Regeln**: Hält der Keeper den Ball, gibt es eine Schutzzone – niemand lauert beim Abwurf
- **Ballführung mit Gefühl**: Der Ball bleibt am Fuß, wer ihn will, muss stochern oder grätschen
- **Standards**: Freistoß mit Mauer, Ecken kurz, an den ersten oder den langen Pfosten, **Elfmeter** nach Fouls
  im Strafraum und **Elfmeterschießen** im Turnier und in der Relegation – die Spieler schießen, du siehst zu
- **Echtes Passspiel**: Mitspieler laufen dem Ball entgegen, rücken bei Ballbesitz auf und sichern hinten ab
- **Torhüter mit Reaktionszeit**: Platzierte Schüsse sind oft drin, im Eins gegen eins kommt der Keeper raus
  und wirft sich in die Füße – klappt mal, mal nicht
- **Acht Spielorte** mit eigener Physik: Betonplatten, Asphalt, Parkwiese, Asche, Rasen, Hallenparkett – vom 4 gegen 4
  im Hinterhof über 7er- und 9er-Feld bis zum 11 gegen 11 auf dem Großfeld (105 × 68 m) mit Abseits
- **Offensive mit Ideen**: Doppelpass, Ablagen mit dem Rücken zum Tor, Ball halten, Steilpässe, Abschluss aus guter Position;
  der Keeper faustet hohe Bälle weg
- **Amateurfußball, der sich so anfühlt**: Ausdauer, verspringende Bälle, Schürfwunden auf hartem Boden,
  „Ans Auto“-Regel auf dem Parkplatz
- **Vorfälle im Spiel**: Ein Hund klaut den Ball, der Rasensprenger springt an, die Polizei kommt
  wegen Lärm, der Schiri verletzt sich und ein Zuschauer pfeift weiter
- **Wetter mit Folgen**: Hitze zehrt an der Puste, Regen macht Grätschen lang, Wind verweht Flanken,
  Frost macht den Boden hart, im Schnee bleibt der Ball liegen
- **Derbys** mit Derby-Woche, doppelten Zuschauern und härteren Zweikämpfen

### Karriere & Verein
- **Wochenrhythmus**: Chatgruppe, Open Training, Stammkneipe, Ereignis, Spieltag
- **Fünf Ligen mit Relegation**: Freizeitliga, Kreisklasse C und B (7 gegen 7), Kreisliga A (9 gegen 9) und
  Bezirksliga (11 gegen 11) – der Zweite spielt in Hin- und Rückspiel um den Aufstieg. Oben wird es teurer:
  Eintritt, mehr Zuschauer und größere Sponsoren, aber auch Aufwandsentschädigung für gute Spieler
  (höchstens 250 € im Monat, wie beim DFB)
- **Fitness**: 50–100 % je Spieler; wer müde aufläuft, startet mit weniger Puste und verletzt sich eher.
  „Automatisch aufstellen“ achtet auf Stärke auf der Position, Form und Fitness
- **Spielerentwicklung sichtbar**: Formkurve, Stärke-Verlauf über die Saisons, Spieler des Monats im Kreisblatt
- **Eigener Spielertrainer**: Name, Alter, Beruf, Beziehung, Kinder und Spielertyp selbst festlegen
- **Die Gruppe lebt**: Sprüche im Teamchat („Du hast jetzt 3x in Folge abgesagt.", „Geiles Spiel letzte Woche!") –
  die Antworten verändern Teamchemie, Form und Zuverlässigkeit; kocht es hoch, musst du als Trainer ran.
  Jede Entscheidung zeigt danach ihre Folgen (Stimmung, Kasse, Beziehungen, Form …).
- **Der Verein erinnert sich**: Wer im Streit geht, taucht oft bei einem Gegner auf – und trifft dann „ausgerechnet“
  gegen uns. Angstgegner werden gezählt, Gegnertrainer äußern sich im Kreisblatt, nach dem Spiel gibt es Handschlag
  oder Rudelbildung (mit Folgen fürs Rückspiel oder einem Wechselwilligen von drüben).
- **Auf dem Platz sichtbar**: Kumpels spielen sich an, Rivalen übersehen sich („Kalle übersieht Jens – schon wieder“),
  Spieler in Topform haben eine Flamme über dem Kopf. Am Spieltag kann etwas dazwischenkommen: Schiri fehlt, Stau, Platz doppelt belegt.
- **Taktik trifft Wetter**: Mauern auf nasser Asche, Kurzpass auf engem Raum, Pressing bei Hitze lieber nicht – die
  Taktiktafel zeigt, was passt, auch welche Berufe zum Stil passen. Das Kreisblatt lobt den klugen Schachzug.
- **Vereinsmuseum und Saisonziel**: Vitrine, Ehrentafel, Rekorde, Legenden, Trikot- und Wappenarchiv. Der Vorstand
  gibt vor der Saison ein Ziel vor, schreibt ein Zwischenzeugnis und zahlt am Ende eine Prämie – oder es wird getuschelt.
- **Kreisblatt-Sonderheft**: Am Saisonende der Rückblick mit Schlagzeile, Torjäger, Spieler der Saison, höchstem Sieg,
  bitterster Pleite und dem Aufreger des Jahres – archiviert im Museum und als Bild zum Teilen.
- **Einsteiger-Tipps**: Jedes System wird einmal kurz erklärt, genau in der Woche, in der es zum ersten Mal auftaucht.
- **Gründungsversammlung** zum Karrierestart: Vereinsname, Kürzel, Trikot und Wappen selbst festlegen – die Erstausstattung zahlt der Förderverein
- **Ehrenämter selbst besetzen**: Co-Trainer, Wirt, Platzwart und Jugendleiter aus dem eigenen Kader (umsonst, nebenher) oder per Aushang von außen – mit der steuerfreien Übungsleiter- bzw. Ehrenamtspauschale (275 € bzw. 80 € im Monat)
- **Vereinsleben**: Jahreshauptversammlung mit Beitragsbeschluss, Förderverein, Kassenprüfung (ist der Kassenwart
  ehrlich?), Nachbarn und Ordnungsamt, Flohmarkt, Trainingslager und Weihnachtsfeier – mit festen Terminen im
  Vereinskalender und Folgen, die Woche für Woche mitlaufen
- **Kasse & Strafenkatalog**: Luftloch 1 €, Eigentor eine Runde für alle. Ab der Kreisklasse kosten Spielbetrieb,
  Fahrgeld für gute Leute und Auswärtsfahrten – wer oben mitspielen will, muss rechnen
- **Sponsoren mit Eigenarten**: 40 Betriebe aus dem Ort, nachverhandeln, bei Laune halten, verlängern – oder verärgern.
  Der Trikotsponsor steht auf der Brust.
- **Berufe mit Boni**: über 100 Berufe. Der Postbote hat mehr Puste, der Dachdecker gewinnt Kopfbälle, der Mann vom
  Getränkemarkt bringt günstig Bier mit (bessere Teamchemie), Physio oder Sanitäter im Kader lassen Verletzte schneller zurückkommen.
- **Trikots und Wappen**: elf Trikotmuster von Längsstreifen bis Schärpe; ein Wappen-Editor mit zehn Formen,
  elf Teilungen, 15 Symbolen, neun Wappentieren und frei wählbaren Farben. Auf Asche und bei Regen werden die Trikots dreckig.
- **Vereinsheim ausbauen**: warme Duschen, Grill & Theke, Flutlicht, Tribüne – mit Handwerkern oder
  als Arbeitseinsatz mit Überraschungen
- **Werben statt Ein-Klick-Transfer**: Jeder Kandidat hat zwei Beweggründe (spielen, Kumpels, Erfolg, Geselligkeit,
  Trainingszeiten, Geld, Ruhe). Zuschauen und Rumfragen decken sie auf, im Gespräch zählen die richtigen Argumente –
  Gerüchte hängen 2–4 Wochen am Brett, Versprechen müssen gehalten werden
- **Abwerbeversuche**: Andere Vereine – oft der Derby-Rivale – werben um deine Bankdrücker und Stars. Und ganz selten
  unterschreibt einer einen Profivertrag: Dann zahlt der Profiverein Ausbildungsentschädigung
- **Jugend mit Tiefgang** von der E- bis zur A-Jugend: Trainer und Trainingsschwerpunkt je Mannschaft (C-Lizenz-Kurs),
  Früh- und Spätentwickler, Schulstress und Elterntypen, wöchentliche Jugendspiele mit Tabelle, Spielfeste in der
  E-Jugend, Pfingstturnier, DFB-Stützpunkt, Wechsel ins Nachwuchsleistungszentrum mit Ausbildungsentschädigung nach
  DFB-Jugendordnung – und die Brücke zur Ersten: Mittrainieren und Paten
- **Turniere**: Stadtmeisterschaft im Sommer, Hallenturnier in der Winterpause
- **Auf- und Abstieg** über fünf Ligen

### Leben & Geschichten
- **67 Ereignisse mit 3–10 Ausgängen**, vom Happy End bis zum Vereinsaustritt
- **Lebensgeschichten über Wochen**: Jobverlust, Hochzeit, Comeback nach Kreuzbandriss, Bruderduell
- **Beziehungsnetz**: Kumpels, Schwager, Arbeitskollegen, Rivalen – und der Neue, der früher dein Mobber war
- **Beruf, Schicht, Familie**: Überstunden, Elternzeit, Beförderung, Trennung
- **Verletzungen** in sieben Stufen bis zur seltenen Sportinvalidität, danach ein Amt im Verein
- **Stammkneipe „Zum Anstoß“**: Runden, Einzelgespräche, Taktik auf dem Bierdeckel, Dart gegen Opa Heinz
- **Saisonabschlussfahrt** als Minigeschichte: Kegeltour, Harz oder Mallorca

### Über Generationen
- Ab 40 stellt sich die Frage nach den Schuhen, mit 50 bist du nur noch Trainer
- Mit 60 bis 80 übergibst du das Amt – an **dein Kind**, den Co-Trainer, den Kapitän, eine
  Vereinslegende oder einen neuen Trainer
- **Die nächste Generation**: Ein paar Jahre nach dem Abschied meldet sich der Sohn der Vereinslegende in der
  A-Jugend an – und die Alten kommentieren am Zaun jedes Ergebnis
- **Der Spielstand endet nie**: Die Vereinschronik führt Trainer-Ären, Meisterschaften, Rekordspieler und
  die großen Geschichten

---

## Screenshots

| Hinterhof | Parkplatz | Ascheplatz |
|---|---|---|
| ![Hinterhof](docs/screenshot-hinterhof.png) | ![Parkplatz](docs/screenshot-parkplatz.png) | ![Ascheplatz](docs/screenshot-ascheplatz.png) |

| Rasenplatz | Sporthalle | Schnee |
|---|---|---|
| ![Rasenplatz](docs/screenshot-rasenplatz.png) | ![Halle](docs/screenshot-halle.png) | ![Schnee](docs/screenshot-wetter-schnee.png) |

| Regen | Nebel | Kreisliga A (9 gegen 9) |
|---|---|---|
| ![Regen](docs/screenshot-wetter-regen.png) | ![Nebel](docs/screenshot-wetter-nebel.png) | ![Kreisliga A](docs/screenshot-sportplatz.png) |

| Vereinsheim ausbauen | Sponsoren & Kasse |
|---|---|
| ![Vereinsheim-Ausbau](docs/screenshot-vereinsheim-ausbau.png) | ![Sponsoren](docs/screenshot-sponsoren.png) |

| Vereinsheim | Kader |
|---|---|
| ![Vereinsheim](docs/screenshot-vereinsheim.png) | ![Kader](docs/screenshot-kader.png) |

| Saisonabschlussfahrt | Nachfolge |
|---|---|
| <img src="docs/screenshot-fahrt.png" width="280" alt="Saisonabschlussfahrt"> | <img src="docs/screenshot-nachfolge.png" width="280" alt="Nachfolge"> |

---

## Spielorte

| Platz | Format | Boden | Besonderheit |
|---|---|---|---|
| Hinterhof Lindenstraße | 4 gegen 4 | Betonplatten | Garagentor gegen Kreidetor, Hauswände als Bande |
| Parkplatz am Getränkemarkt | 5 gegen 5 | Asphalt | Jackentore, „Ans Auto“-Regel |
| Stadtpark an der Kastanienallee | 5 gegen 5 | Parkwiese | Rucksack-Tore, Einwurf an der gedachten Linie |
| Sportplatz Am Kanal | 5 gegen 5 | Asche | Jugendtore mit Pfosten und Latte, Ecken, Abstöße |
| Sportplatz Waldesruh | 7 gegen 7 | Rasen | Schiri, Banden der lokalen Sponsoren (Kreisklasse C und B) |
| Sportanlage Kanalwiese | 9 gegen 9 | Rasen | 70 × 50 m, Tore 5 × 2 m, Elfmeter aus 8 m (Kreisliga A) |
| Stadion am Kanal | 11 gegen 11 | Rasen | Großfeld 105 × 68 m, Abseits, fünf Wechsel (Bezirksliga) |
| Sporthalle Kanalschule | 5 gegen 5 | Parkett | Bande, Handballtore, Hallenturnier im Winter |

---

## Steuerung

Du steuerst keine Spieler: Die KI spielt für beide Mannschaften, du bist Trainer. Am Handy gibt es dafür die Knöpfe
Taktik, Wechsel, Info und Co-Trainer.

| Aktion | Taste |
|---|---|
| Zurufe: Pressing, hinten dicht, aufrücken, über die Flügel | 1–4 |
| Lagekarte des Co-Trainers beantworten | 1–3 |
| Wechseltafel (Wechsel beim nächsten Stopp) | X (Gamepad: Back) |
| Tempo (ruhig / normal / schnell) | C |
| Hilfe ein/aus | H |
| Ton an/aus | N |
| Grafikeffekte an/aus | G |
| Screenshot (PNG) | F2 |
| Zurück ins Menü (nur bei Test-URLs) | Esc / M |

Im Hauptmenü: **Enter** oder **K** Karriere (fortsetzen oder neu), **L** Spielstände (3 Plätze, Export/Import), **O** Einstellungen (Sprache, Ton, Lautstärke, Effekte, Tempo, Trikots, Grafikqualität).

**Sprache:** Deutsch oder Englisch – Auswahl beim ersten Start und jederzeit in den Einstellungen.

---

## Entwicklung

```bash
npm run dev      # Entwicklungsserver mit Hot Reload
npm test         # 459 Tests (Simulation und Karriere)
npm run e2e      # Browser-Prüfungen mit Playwright (Menüs, Spiel, Karriere, Grafik)
npm run longrun -- 8        # acht Saisons am Stück durchspielen und auf Auffälligkeiten prüfen
npm run longrun -- 10 77 --bot  # dito als aktiver Bot-Manager, mit Kassen-Aufschlüsselung je Liga
node scripts/engine.mjs 30 240  # Match-Engine vermessen: Tore, Schüsse, Ecken, Elfer … je Platz
node scripts/marketing/poster.mjs  # Werbeplakate in docs/marketing neu erzeugen (Quer, ohne Text, Quadrat)
npm run build    # Produktions-Build nach dist/
npm run preview  # Build lokal ansehen
```

**Testschalter in der URL:**

| Parameter | Wirkung |
|---|---|
| `?seed=123` | Reproduzierbar dieselben Teams und derselbe Spielverlauf |
| `?venue=hinterhof\|parkplatz\|park\|ascheplatz\|rasenplatz\|sportplatz\|grossfeld\|halle` | Testspiel im Trainer-Modus auf diesem Platz (nur Entwicklung, nicht über die Oberfläche erreichbar) |
| `?wetter=regen\|schnee\|nebel\|frost\|wind\|hitze\|laub` | Testspiel bei diesem Wetter |
| `?dauer=60` | Kurzspiel mit 60 Sekunden |
| `?surface=grass\|ash\|artificial` | Anderer Untergrund auf dem gewählten Platz |
| `?incident=hund\|gewitter\|autoalarm\|polizei\|zaun` | Löst den Vorfall nach drei Sekunden aus |

### Projektstruktur

```
src/
  core/        Geseedeter Zufall, Mathe-Helfer
  data/        Namen, Berufe, Traits, Vereine, Hintergrundgeschichten
  sim/         Deterministische Match-Simulation (ohne three.js, voll testbar)
  career/      Saison, Verein, Ereignisse, Geschichten, Finanzen, Jugend, Nachfolge …
  render/      Pixel-Renderer mit Nachbearbeitungs-Shader, Kamera, Spielorte, Modelle
  audio/       Synthetischer Sound (Web Audio), Zurufe als Aufnahmen
  input/       Trainer-Tasten (Zurufe, Wechsel, Tempo)
  ui/          Hauptmenü, HUD, Vereinsheim, Trainer-Editor
tests/         Vitest-Tests
docs/          Screenshots und Projektüberblick
```

Wie das alles zusammenhängt, steht im **[Projektüberblick](docs/OVERVIEW.md)**.
Offene Punkte: **[ROADMAP.md](ROADMAP.md)** · Game Design, Ideen und alles Erledigte: **[Archiv](docs/ROADMAP-ARCHIV.md)**.

### Deployment

Jeder Push auf `main` läuft durch die Tests und eine kurze Browserprüfung (`.github/workflows/ci.yml`). Erst wenn beides grün ist,
werden die Webseite (`pages.yml`) und die APK (`android.yml`) gebaut und veröffentlicht. Einmalig im Repository einschalten:
*Settings → Pages → Source: GitHub Actions*.

---

## Stand

Spielbarer Prototyp: Das Match vom 4 gegen 4 bis zum 11 gegen 11, eine vollständige Karriere über fünf Ligen samt
Relegation und die Vereins-, Jugend- und Lebenssysteme sind fertig. Das Spiel ist komplett auf Deutsch und Englisch
spielbar, im Browser und als Android-APK. Offen sind unter anderem ein Desktop-Build und eine signierte
Store-Version. Details im [Projektüberblick](docs/OVERVIEW.md#8-stand-und-grenzen).

## Änderungen

Was sich geändert hat, steht im [Änderungsprotokoll](CHANGELOG.md) (auch im Spiel unter Einstellungen → Was ist neu) · [English changelog](CHANGELOG.en.md).

## Mitmachen

Ideen und Fehlerberichte sind als Issue willkommen. Vor einem Pull Request bitte `npm test` und
`npm run build` laufen lassen. Neue Ereignisse folgen dem Muster in `src/career/outcomes.js`: jede Antwort
mit mehreren gewichteten Ausgängen, die passive Antwort zuletzt.

## Lizenz

© 2026 MrPavian – **alle Rechte vorbehalten** (siehe [LICENSE](LICENSE)). Den Code ansehen und das Spiel
spielen ist erlaubt; kopieren, verändern oder weiterverwenden nur mit Erlaubnis. Verwendete Bibliotheken: [three.js](https://github.com/mrdoob/three.js) (MIT) und
die Schrift [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) (SIL Open Font License 1.1). Die Zurufe der Spieler und der Stadionsprecher sind KI-erzeugte Stimmen, erstellt mit
[tiny-voca-de](https://github.com/marselnenaj/tiny-voca-de) und [tiny-voca](https://github.com/n4ze3m/tiny-voca) (beide Apache-2.0; Datensatz
[tiny-voca dataset](https://huggingface.co/datasets/n4ze3m/tiny-voca), Muhammed Nazeem, CC BY 4.0).
Alle Vereine, Personen und Orte sind frei erfunden.
[Datenschutzerklärung](https://mrpavian.github.io/sunday-league/datenschutz.html)
