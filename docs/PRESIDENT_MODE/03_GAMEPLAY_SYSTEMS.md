# 03 – Spielsysteme

Was der Spieler erlebt. Wie es gebaut wird, steht in [04](04_SYSTEM_ARCHITECTURE.md), das Vermächtnis ausführlich in
[05](05_LEGACY_AND_GENERATIONS.md), die Ereignisse in [06](06_EVENT_SYSTEM.md).
Alle Zahlen hier sind **vorgeschlagene Spielwerte**. Sie müssen vor dem Einschalten gemessen werden.

## Der Leitgedanke als Regel

> Nicht einen Verein verwalten, sondern seine Geschichte schreiben.

Daraus folgen vier Regeln, an denen jedes Paket gemessen wird:

1. **Jede große Entscheidung bekommt ein Gesicht.** Nicht „Jugend −5“, sondern „Annika tritt als Jugendleiterin zurück“.
2. **Jede große Entscheidung kommt wieder.** Nach Wochen, nach Jahren oder beim Abschied.
3. **Kein neuer Pflichtklick.** Neue Teile ersetzen alte Anliegen oder hängen sich an vorhandene Termine. Zwei Abende je Woche bleiben zwei.
4. **Der Präsident spielt nicht mit.** Er entscheidet, wer entscheidet. Aufstellung und Taktik gehören dem Trainer.

## Der Takt des Modus

Heute gibt es einen Wochentakt (Schreibtisch) und einen Saisontakt (Versammlung, Ziel). Was fehlt, sind die beiden langen Takte.

| Takt | Heute | Neu |
|---|---|---|
| Woche | Schreibtisch, Runden, Presse, Trainergespräch | nichts dazu, aber weniger Wiederholung (PM-10) |
| Saison | Versammlung, Haushaltsplan, Ausbau | Jahresrechnung (PM-12), Zustand der Gebäude (PM-11) |
| **Amtszeit, 3 Saisons** | – | Wahl mit Gegenkandidat (PM-06), Präsidium (PM-07) |
| **Generation, 10 bis 20 Saisons** | bricht mit dem Nachfolger ab | Nachfolge im Amt (PM-01), Vermächtnis (PM-16), Jugend wird Amt (PM-15) |

## Übersicht der Pakete

| Nr. | Paket | Kern in einem Satz | Stufe |
|---|---|---|---|
| PM-01 | Nachfolge im Präsidium | Wer aufhört, übergibt das **Amt**, und der Modus geht weiter | P0 |
| PM-02 | Vereinsgedächtnis | Der Verein merkt sich Ereignisse mit Personen statt nur Sätze | P0 |
| PM-03 | Schlanke Spielstände | Alte Listen werden zusammengefasst | P0 |
| PM-04 | Fehler aus 01 | sieben gefundene Fehler | P0 |
| PM-05 | Lage auf einen Blick | oben im Büro steht, was jetzt wichtig ist | P1 |
| PM-06 | Wahl und Amtszeit | alle drei Saisons eine echte Wahl, mit Rivalen im eigenen Verein | P1 |
| PM-07 | Präsidium mit Gesichtern | drei Köpfe, die etwas wollen | P1 |
| PM-08 | Ruf des Präsidenten | der Name eilt voraus | P1 |
| PM-09 | Ketten über Jahre | Entscheidungen kommen nach Saisons zurück | P1 |
| PM-10 | Frischer Schreibtisch | Anliegen ruhen länger und erinnern sich | P1 |
| PM-11 | Erhalt und Sanierung | Gebäude altern | P2 |
| PM-12 | Jahresrechnung und Mitglieder | Geld über Jahre sehen, Mitglieder reagieren | P2 |
| PM-13 | Trainerlaufbahnen | entlassene Trainer tauchen wieder auf | P2 |
| PM-14 | Lebendige Vereine | andere Vereine haben Zustand und Präsident | P2 |
| PM-15 | Vom Kind ins Amt | Jugendspieler werden Jugendleiter | P2 |
| PM-16 | Vermächtnis | Bilanz je Präsident, sichtbar im Museum | P2 |
| PM-17 | Spiele mit Anlass | Benefiz, Jubiläum, Legendenspiel | P3 |
| PM-18 | Familien | Geschwister, Töchter, Enkel | P3 |
| PM-19 | Drei große Krisen | Kasse, Platz, Präsidium | P3 |
| PM-20 | Vereins-DNA | der Ruf des Vereins aus Taten | P3 |

## PM-01 Nachfolge im Präsidium

**Heute:** Der Präsident hört auf, der Nachfolger steht an der Linie. Der eingestellte Trainer wird dabei verabschiedet.

**Neu:** Beim Abschied kommt zuerst die Frage, **wie** es weitergeht:

| Wahl | Folge |
|---|---|
| „Jemand übernimmt das Präsidium“ | Nachfolger wird Präsident, der Trainer bleibt im Amt |
| „Jemand übernimmt die Mannschaft“ | wie heute |

Für das Präsidium kommen Kind ab 23, Vize, Jugendleiter, Kapitän oder eine Legende infrage. Jeder bringt etwas mit:

| Nachfolger | Startet mit | Nachteil |
|---|---|---|
| Kind | Name und Vertrauen der Alten | „Der ist nur da, weil …“: erste Wahl schwerer |
| Vize | alle Zusagen laufen weiter | übernimmt auch deine Gegner |
| Legende | Fans, Sponsoren | keine Ahnung von Zahlen: ein Anliegen mehr je Monat |
| Jemand von außen | unbelastet | Präsidium misstrauisch |

Der alte Präsident bleibt sichtbar: als Ehrenpräsident, der einmal im Jahr einen Rat gibt oder sich einmischt.

## PM-05 Lage auf einen Blick

Oben im Büro ein Block mit höchstens fünf Zeilen: **was drängt, was läuft, was droht, was wirkt noch nach.** Ausarbeitung in
[08](08_UI_UX_CONCEPT.md).

**Gebaut und eingeschaltet 2027-01-02** (`src/career/situation.js`, Schalter `DESK.situation`), dazu die drei Unterseiten aus [08](08_UI_UX_CONCEPT.md) (`DESK.pages`).

## PM-06 Wahl und Amtszeit

**Heute:** Jedes Jahr Zustimmung in Prozent. Bei 20 % heißt es: „Im Amt bleibst du, denn niemand sonst wollte.“

**Neu:** Alle drei Saisons ist Wahl. In den Jahren dazwischen bleibt die Versammlung, wie sie ist.

| Schritt | Was passiert |
|---|---|
| Halbes Jahr vorher | Jemand deutet an, dass er antreten will. Nur, wenn es einen Grund gibt |
| Vor der Wahl | zwei Abende Wahlkampf: Versprechen, Verbündete, Aussprache |
| Wahl | Stimmen je Lager: Eltern, Alte Herren, Fans, Mannschaft, Geldgeber |
| Danach | gewonnen: der Gegner geht, bleibt schmollend oder kommt ins Präsidium. Verloren: Ruf und neuer Verein, oder „normales Mitglied“ für ein Jahr |

**Woher der Gegner kommt** (das ist ROADMAP 89 c, der Rivale im eigenen Verein):

- Er ist immer jemand, den man kennt: Vize, Sponsor, Vater eines Jugendspielers, früherer Kapitän.
- Er hat einen Grund aus dem Vereinsgedächtnis: das gebrochene Versprechen, der entlassene Trainer, der verkaufte Publikumsliebling.
- Ohne Grund **kein** Gegner. Wer gut arbeitet, wird per Handzeichen wiedergewählt. Das ist eine Belohnung, kein Leerlauf.

In der Freizeitliga gibt es keine Wahl, nur Handzeichen: Dort passt der Druck heute schon nicht (`pressure.js`, Gewicht 0).

> **Gebaut 2027-01-02** (`src/career/election.js`, Schalter `DESK.election`, an). Abweichungen und Messung: [09](09_IMPLEMENTATION_ROADMAP.md), „Schritt 5“.

## PM-07 Präsidium mit Gesichtern

Drei Ämter: **Vize, Kasse, Jugend.** Mehr nicht, sonst wird es Verwaltung.

Jeder hat drei Eigenschaften, die man kennenlernt:

| Eigenschaft | Beispiel |
|---|---|
| Was ihm wichtig ist | Jugend, Geld, Erfolg, Gemeinschaft, Tradition |
| Wie er auftritt | still, direkt, beleidigt, diplomatisch |
| Wie treu er ist | 0 bis 100, steigt und fällt mit deinen Entscheidungen |

**Wirkung im Alltag:**

- Bei Anliegen, die ihn betreffen, steht vorher da: „Rainer (Kasse) ist dagegen: zu teuer.“
- Man darf ihn überstimmen. Das kostet Treue, nicht Geld.
- Unter 25 Treue: Rücktritt, oder er wird zum Gegenkandidaten.
- Über 75 Treue: Er nimmt dir einmal im Monat ein Anliegen ab, **und zwar so, wie er es richtig findet.**

Der letzte Punkt macht den Modus mit der Zeit leichter statt voller, und er macht die Auswahl der Leute wichtig.

**Gebaut und eingeschaltet 2027-01-02** (Schalter `DESK.cabinet`). Abweichungen und Messung in [09](09_IMPLEMENTATION_ROADMAP.md).

## PM-08 Ruf des Präsidenten

Eine Zahl von 0 bis 100, die man mitnimmt, und bis zu drei Merkmale, die man sich verdient.

| Merkmal | Verdient durch | Wirkung |
|---|---|---|
| Hält Wort | acht gehaltene Versprechen in Folge | Versprechen wirken stärker, Trainer kommen für weniger Geld |
| Trainerfresser | vier Entlassungen in drei Saisons | gute Trainer sagen ab |
| Sparfuchs | drei Jahre Plus ohne Hilfe | Stadt gibt höheren Zuschuss |
| Baumeister | fünf große Ausbauten | Sponsoren zahlen mit |
| Gescheitert | zweimal abgewählt | nur noch Angebote aus tieferen Ligen |

**Nach einer Abwahl** richtet sich die Zahl der Angebote nach dem Ruf: von vier wie heute bis zu **einem** aus der Liga darunter.
Es bleibt immer mindestens ein Angebot. Die Karriere endet nie.

**Gebaut und eingeschaltet 2027-01-02** (Schalter `DESK.standing`). Abweichungen und Messung in [09](09_IMPLEMENTATION_ROADMAP.md).

## PM-09 Ketten über Jahre

Einige Anliegen bekommen eine zweite Folge, die erst nach Saisons kommt. Muster und Technik in [06](06_EVENT_SYSTEM.md).

| Saison | Entscheidung | Jahre später |
|---|---|---|
| 1 | Talent ziehen lassen | 6: steht als Gegner auf dem Platz. 9: will zurück. 14: fragt nach dem Jugendtraineramt |
| 2 | Platz der Gemeinde überlassen | 5: dort stehen Reihenhäuser, und die Nachbarn klagen über Lärm |
| 3 | Trainer nach sechs Wochen entlassen | 7: sitzt beim Derby auf der anderen Bank |
| 4 | Sponsor vor den Kopf gestoßen | 8: unterstützt den Gegenkandidaten |

**Regel:** Jede späte Folge nennt ihre Ursache beim Namen. „Weißt du noch, Saison 3? Der Spielplatz.“

**Gebaut und eingeschaltet 2027-01-02** (`DESK.chains`, braucht das Vereinsgedächtnis): zehn Ketten mit 59 Stationen in `deskchains.js`, Mechanik in `due.js`. Abweichungen vom Entwurf:

- Die zwei bestehenden Listen für spätere Folgen bleiben, wie sie sind. Nur die langen Ketten bekommen eine neue (`c.due`). So geht in alten Ständen nichts verloren, und ausgeschaltet ändert sich nichts.
- Der gekündigte Sponsor ist keine eigene Kette: Er tritt schon bei den Wahlen an (PM-06).
- Die Unterschriftenliste und der zu früh Entlassene beginnen nur mit Ursache (Beitrag, Eintrittspreise oder Entlassung), die übrigen acht von selbst.

## PM-10 Frischer Schreibtisch

**Gemessen:** In sieben Karrieren kamen 1.053 bis 1.742 Anliegen, davon nur 51 bis 75 **verschiedene**. Das häufigste kam in einer Amtszeit
108-mal, manche bis zu sechsmal in derselben Saison. Ab der elften Saison bringt fast nur noch ein Ligawechsel etwas Neues.

| Maßnahme | Wirkung |
|---|---|
| Ein Anliegen ruht mindestens eine ganze Saison, nicht nur Wochen | Wiederholung wird spürbar seltener |
| Lieber eine leere Woche als das gleiche Anliegen | der Schreibtisch bleibt etwas Besonderes |
| Zweite Fassung: „Schon wieder der Getränkelieferant. Letztes Mal hast du …“ | aus Wiederholung wird Erinnerung |
| Je Ligastufe mindestens 25 eigene Anliegen | ein Aufstieg bringt neue Themen |

Das ist Textarbeit und kein Programmierproblem. Der Ertrag ist sofort spürbar.

**Gebaut und eingeschaltet 2027-01-02** (Schalter `DESK.fresh`, zwanzig neue Anliegen in `src/career/deskmore.js`). Messung in [09](09_IMPLEMENTATION_ROADMAP.md).

## PM-11 Erhalt und Sanierung

**Gebaut 2027-01-02, noch ausgeschaltet** (`src/career/wear.js`, Schalter `WEAR.on`). Werte und Messung in [09](09_IMPLEMENTATION_ROADMAP.md), „Schritt 7“.

Jedes Gebäude hat einen Zustand: neu, gut, abgenutzt, marode. Er sinkt langsam über 8 bis 15 Saisons.

| Zustand | Folge |
|---|---|
| neu, gut | volle Wirkung |
| abgenutzt | volle Wirkung, aber ein Hinweis auf der Lage |
| marode | halbe Wirkung, und irgendwann ein Schaden mit Sperrung |

Sanieren kostet etwa ein Viertel des Baupreises, und es gibt wie beim Bau Zuschüsse. Wer spart, hat heute mehr Geld und in fünf
Jahren ein Problem, oft erst der Nachfolger. **Keine Einzelverwaltung:** höchstens ein Sanierungsthema je Saison.

Nebenwirkung, und die ist gewollt: Von der Verbandsliga bis zur Oberliga bleibt heute im Mittel gut die Hälfte der Einnahmen übrig
([07](07_LONG_TERM_SIMULATION.md)). Die Sanierung gibt diesem Geld eine Aufgabe.

## PM-12 Jahresrechnung und Mitglieder

**Gebaut 2027-01-02, noch ausgeschaltet** (`src/career/books.js`, Schalter `BOOKS.on`; `src/career/members.js`, Schalter `SWING.on`).

- Nach jeder Saison eine Zeile: Einnahmen, Ausgaben, Ergebnis, größter Posten. Die letzten zehn Jahre als Balken.
- Die Mitgliederzahl schwankt um den Wert der Liga: gute Jugend, günstiger Beitrag und Aufstiege ziehen an, Streit und hoher Beitrag
  vertreiben. Spanne ±30 %.
- Der Ausgleich durch den Vorstand gilt nur **zweimal je Saison** und nie für mehr als einen festen Teil der Jahreseinnahmen. Danach
  muss verkauft, gespart oder gebeten werden (führt in die Kassenkrise, PM-19).

## PM-13 Trainerlaufbahnen

- Ein eingestellter Trainer entwickelt sich: Erfolg hebt Ruf und Lohnwunsch, Jahre heben die Güte leicht, am Ende sinkt die Lust.
- Wer geht, verschwindet nicht. Er übernimmt nach ein bis zwei Saisons einen Verein in einer passenden Liga, mit Name und Art.
- Beim Wiedersehen weiß er noch, wie es geendet hat. Dafür gibt es schon das Muster des Trainer-Rivalen (`coachrival.js`).
- Auch frühere Spieler können Trainer werden und sich bewerben.

## PM-14 Lebendige Vereine

Jeder Verein bekommt **vier** Werte statt einer Buchhaltung: Geld (klamm, normal, reich), Stimmung, Zug (steigt, stagniert, fällt)
und einen Präsidenten mit Name und Art. Einmal je Sommer wird gerechnet.

| Was der Spieler davon merkt | Beispiel |
|---|---|
| Nachrichten mit Grund | „Hafenstern kann die Gehälter nicht zahlen und gibt sechs Spieler ab“ |
| Nachbarschaft | ein Präsident, mit dem man sich über Anstoßzeiten einigt oder seit Jahren zankt |
| Transfers | ein klammer Verein verkauft eher, ein reicher bietet mehr |
| Aufstieg und Fall | ein Rivale verschwindet für Jahre nach unten und kehrt zurück |

Ausführlich gerechnet wird nur die eigene und die beiden Nachbarligen. Bei den übrigen genügt „Zug“.

## PM-15 Vom Kind ins Amt

**Gebaut 2027-01-02, noch ausgeschaltet** (`src/career/known.js`, Schalter `KNOWN.on`). Messung in [09](09_IMPLEMENTATION_ROADMAP.md), „Schritt 8“.

Der stärkste lange Faden: **Kind in der Jugend → Spieler → Kapitän oder Legende → Jugendtrainer → Präsidium → Präsident.**
Jede Stufe gibt es schon einzeln, nur die Übergänge fehlen. Ausführlich in [05](05_LEGACY_AND_GENERATIONS.md).

## PM-16 Vermächtnis

**Gebaut 2027-01-02, noch ausgeschaltet** (`src/career/balance.js`, Schalter `BALANCE.on`). Messung in [09](09_IMPLEMENTATION_ROADMAP.md), „Schritt 8“.

Beim Abschied eine ehrliche Bilanz in fünf Bereichen: Sport, Bauten, Jugend, Geld, Wort gehalten. Dazu ein Beiname aus Taten, ein Bild im
Museum und eine Sache, die nach einem benannt wird. Der Nachfolger spürt es: Schulden, Gebäude, Freunde, Gegner. Ausführlich in 05.

## PM-17 Spiele mit Anlass

Ein Spiel je Saison, höchstens: Benefizspiel nach einem Schicksalsschlag im Ort, Jubiläum, Legendenspiel Ehemalige gegen die Erste.
Der Präsident wählt Anlass, Gegner und Zweck. Gespielt wird mit der vorhandenen Testspiel-Technik, also auch in 3D.

## PM-18 Familien

Brüder in derselben Mannschaft, Töchter im Frauenteam (`women.js`), nach 25 Saisons Enkel. Mehr als ein Kind im Jahr ist möglich, wenn es
mehrere Ehemalige gibt. Kein Bauen von Stammbäumen: Es passiert, und die Chronik zeigt es.

## PM-19 Drei große Krisen

Eine Krise kündigt sich an, dauert vier bis zehn Wochen, hat mindestens drei Auswege und hinterlässt etwas.

| Krise | Vorzeichen | Auswege | Nachwirkung |
|---|---|---|---|
| **Die Kasse ist leer** | zwei Jahre Minus, Mahnung | Spieler verkaufen, Gönner mit Bedingungen, Mitglieder um Sonderbeitrag bitten, Ausbau stilllegen | Gönner will mitreden, oder die Mannschaft verzeiht den Verkauf nicht |
| **Der Platz ist gesperrt** | marodes Gebäude, Gutachten | Sanierung mit Zuschuss, Spielgemeinschaft auf Zeit beim Nachbarn, Eigenleistung an zehn Samstagen | Freundschaft oder Abhängigkeit, Stolz auf das Selbstgebaute |
| **Das Präsidium zerbricht** | zwei Köpfe unter 40 Treue | Aussprache, neue Leute, vorgezogene Wahl | Rivale für die nächste Wahl |

Höchstens **eine** große Krise gleichzeitig und eine in drei Saisons. Keine beendet die Karriere.

## PM-20 Vereins-DNA

Nicht wählbar. Der Verein bekommt einen Ruf aus dem, was über fünf Saisons wirklich geschah:

| Ruf | Gemessen an | Wirkung |
|---|---|---|
| Jugendverein | Einsätze eigener Jugendspieler | mehr Talente, Eltern als Lager bei der Wahl |
| Dorfverein | Nachbarn, Ehrenamt, Feste | mehr Mitglieder, billigere Eigenleistung |
| Kaufverein | Ablösen | Spieler kommen leichter, Fans sind kühler |
| Sparverein | Jahresergebnis | Banken und Stadt vertrauen |
| Aufsteiger | Auf- und Abstiege | Sponsoren wollen dabei sein, der Druck steigt |

Ein Ruf entsteht langsam und vergeht langsam. Er beschreibt den Verein, er ist kein Bonuspaket.

## Was weniger wird

Jedes neue System braucht Platz. Dafür fällt weg oder wird kleiner:

| Weg oder kleiner | Warum |
|---|---|
| Wiederholte Anliegen | PM-10 |
| Jährliche Ämterwahl | nur noch alle drei Saisons (PM-06, PM-07) |
| Acht Karten untereinander im Büro | PM-05, drei Unterseiten |
| Chronikzeilen wie „ist Spieler des Monats“ | Die Chronik zeigt das Wichtige, der Rest bleibt hinter „alles“ (PM-02) |

## So fühlt sich das an: Saison 1 bis 24

| Saison | Was geschieht | Paket |
|---:|---|---|
| 1 | Mika, 12, will aufhören. Du redest mit der Familie. Er bleibt | PM-09 |
| 3 | Wahl per Handzeichen. Rainer wird Vize, er will Erfolg | PM-06, 07 |
| 5 | Du verkaufst den Torjäger für die neue Kabine. Rainer war dagegen | PM-07 |
| 6 | Wahl. Rainer tritt an: „Dieser Verein hat keinen Ehrgeiz.“ 54 zu 46 für dich | PM-06 |
| 8 | Mika, 19, schießt das Tor zum Aufstieg | PM-02 |
| 13 | Das Dach der Tribüne ist marode. Eigenleistung an zehn Samstagen | PM-11, 19 |
| 19 | Mika hört nach 210 Spielen auf und übernimmt die Jugend | PM-15 |
| 22 | Du hörst auf. Mika oder deine Tochter? | PM-01 |
| 23 | Erste Saison als Präsident Mika. An der Tribüne steht dein Name, in der Kasse fehlt Geld | PM-16 |
| 24 | Rainers Sohn meldet sich in der A-Jugend an | PM-18 |

Die meisten Einzelteile dieser Geschichte sind schon im Spiel. Es fehlt der Faden, der sie verbindet.
