# 06 – Ereignissystem

## Was es heute gibt

| Muster | Menge | Fundstelle | Stark | Schwach |
|---|---:|---|---|---|
| Wochenereignis | 242 | `events.js:55` | Abwechslung, viele Auslöser aus dem Zustand | vergisst nach vier Wochen; der Merkzettel `eventLog` fasst 40 Einträge |
| Anliegen am Schreibtisch | 95, davon 46 einzeln | `deskmatters.js:79`, `deskleagues.js` | echte Wahl mit Preis und Folge | Ruhezeit nur fünf Wochen |
| Geschichte (Kette) | 14 mit 49 Teilen | `deskstories.js` | Antwort bestimmt, wie es weitergeht; feste Personen | endet nach 4 bis 30 Wochen und beginnt alle drei Saisons neu |
| Spätere Folge | 2 Wege | `afterwards.js:37`, `deskstories.js:16` | funktioniert über den Sommer hinweg | doppelt, ohne Bezug auf die Ursache |
| Presseversprechen | 11 | `pressroom.js` | wird nachgeprüft | nur wenige Wochen |
| Zusagen in Runden | je Runde | `councils.js` | Vertrauen steigt und fällt | – |

Gemessen ([07](07_LONG_TERM_SIMULATION.md)): In den ersten drei Saisons sind 27 bis 51 verschiedene Anliegen neu, ab der elften fast nur noch nach
einem Ligawechsel. Manche Geschichte läuft in einer langen Karriere zwölfmal, und niemand sagt: „Das hatten wir doch schon.“

## Braucht es ein gemeinsames Framework?

**Nein, kein neues. Ja zu einer gemeinsamen Erweiterung.** Das Muster der Geschichten kann fast alles, was der Auftrag verlangt:

| Verlangt | Heute in `tale` | Nötig |
|---|---|---|
| ID, Kategorie | `id`, `area` | – |
| Voraussetzungen | `when`, `needs`, `from`, `to`, `still` | Abfrage ans Gedächtnis |
| Auslöser | Würfel je Woche | zusätzlich: Datum, Zustand, Erinnerung |
| Beteiligte Personen | `make` erfindet einen Namen | `cast`: erst bekannte Person suchen, dann erfinden |
| Beteiligte Vereine | selten | Kennung im `ctx` |
| Entscheidungen, Auswirkungen | `options`, `run`, `ignore` | – |
| Verzögerte Auswirkung, Folge | `later(c, id, weeks, x)` | Zeit auch in Saisons |
| Historische Speicherung | `chronicle(c, text)` | `annal(c, { … })` mit Art, Person, Gewicht |
| Einmalig oder wiederholbar | `yearly`, `rest` | `once`, Ruhe in Saisons, zweite Textfassung |

Ein Umbau aller 242 Wochenereignisse lohnt sich **nicht**. Sie sind Alltag und dürfen vergessen werden. Nur wer erinnert werden soll, zieht um.

## Die Erweiterung (PM-09)

```js
// Vorschlag: eine lange Kette in derselben Schreibweise wie heute
...tale('Das Kind vom Kleinfeld', { area: 'jugend', cast: { who: 'jugend' } }, {
  talent_zeit: {
    title: '…will mehr spielen',
    options: [
      { label: 'Zeit geben',      run: (c, x) => (after(c, 'talent_held',   { seasons: 3 }, x), annal(c, 'foerder', 2, x), …) },
      { label: 'Geduld verlangen', run: (c, x) => (after(c, 'talent_lockt', { seasons: 1 }, x), …) },
    ],
  },
  talent_gegner: { needs: (c, x) => playsFor(c, x.who, nextOpponent(c)), till: 6, … },
})
```

**So gebaut** (2027-01-02, `src/career/due.js`): `chain(name, { cause, cast, over, mine }, { station: { title, text, turn, options, ignore } })`.

| Baustein | Was er tut |
|---|---|
| `cause` | darf die Kette gerade beginnen? Ursache vor Würfel |
| `cast` | wer vorkommt: Nachwuchs, Spieler, Wirt oder entlassener Trainer, sonst jemand Erfundenes; gilt bis zum Ende |
| `after(c, id, Saisons, x)` | nächste Station, auch nach halben Saisons; die erste Woche und die letzten drei bleiben frei |
| `turn` | passt die Station noch? Sonst eine andere, oder warten (höchstens zwei Saisons), etwa auf das Spiel gegen den alten Trainer |
| `over` | Schlusssatz, wenn sich die Sache von selbst erledigt (Beitrag wieder gesenkt, Spieler gegangen). Stirbt jemand, endet jede Kette mit einem Satz |
| `mine` | geht beim Vereinswechsel mit (nur der entlassene Trainer) |
| `from` | woher die Station kommt: „Weißt du noch? … Vor zwei Saisons hast du dich dafür entschieden: …“ |

Der Entwurf zum Vergleich:

| Baustein | Regel |
|---|---|
| `after(c, id, { weeks \| seasons }, x)` | ersetzt beide heutigen Wege, schreibt in `c.due` |
| `cast` | sucht im Kader, bei Ehemaligen, im Präsidium; erfindet nur, wenn niemand passt |
| `still` | prüft vor jeder Fortsetzung, ob die Person noch lebt, noch da ist, noch passt |
| `till` | verfällt nach so vielen Saisons still |
| `annal` | schreibt die Erinnerung; die Fortsetzung bekommt deren Nummer mit |
| `again` | zweite Textfassung, wenn es schon einmal passierte |

## Die Beispielkette aus dem Auftrag

```mermaid
flowchart TD
  A["S1: Talent entdeckt<br/>fördern oder laufen lassen"] -->|fördern| B["S2: will Einsatzzeit"]
  A -->|laufen lassen| A2["verschwindet, steht S7 beim Nachbarn"]
  B -->|spielen lassen| C["S3: anderer Verein lockt"]
  B -->|Geduld| C2["S3: unzufrieden, Eltern rufen an"]
  C -->|halten, Versprechen| D["S4–S8: Stammspieler"]
  C -->|ziehen lassen| E["S4: geht, Entschädigung"]
  C2 --> E
  E --> F["S6: kommt als Gegner zurück<br/>trifft oder jubelt nicht"]
  F -->|Handschlag| G["S8: hört auf, will Jugendtrainer werden"]
  F -->|Pfiffe geduldet| H["S8: wird Jugendtrainer beim Rivalen"]
  D --> G
  G --> I["S12: seine Jugend gewinnt den Kreispokal"]
  I --> J["S15: kandidiert für das Präsidium"]
  H --> K["S12: wirbt euch Kinder ab"]
```

Sieben Stationen sind heute **einzeln** im Spiel (Talent, Abwerbung, Entschädigung, Wiedersehen als Gegner, Karriereende, Ehrenamt, Meister der
Jugend). Es fehlt, dass es **derselbe Mensch** ist.

## Zehn lange Ketten für den Anfang

Jede verbindet vorhandene Teile. Mehr braucht es zunächst nicht.

| Kette | Saisons | Beginnt mit | Mögliche Enden |
|---|---:|---|---|
| Das Kind vom Kleinfeld | 1–15 | Talent in der Jugend | Präsidium, Rivale, vergessen |
| Der zu früh Entlassene | 2–8 | Entlassung nach wenigen Wochen | gewinnt gegen euch, kommt zurück |
| Das Grundstück am Bach | 3–10 | Angebot für den Nebenplatz | Siedlung mit Lärmklagen, neuer Jugendplatz |
| Der Gönner und sein Name | 2–9 | Spende mit Bitte | Tribüne heißt nach ihm, Skandal, Erbe |
| Der stille Kassenwart | 1–12 | will einen Blick in die Bücher | deckt Fehler auf, geht, wird Gegenkandidat |
| Zwei Brüder | 1–10 | einer spielt, einer nicht | Versöhnung im Spiel, Wechsel |
| Das Versprechen an die Eltern | 1–4 | neuer Jugendplatz „bald“ | Platz oder Austritte |
| Die Spielgemeinschaft | 2–6 | Nachbar hat zu wenig Leute | Fusion, Streit, Freundschaft |
| Der Wirt | 2–15 | neuer Pächter | Institution, Streit, Nachfolge durch die Tochter |
| Die Unterschriftenliste | 1–3 | Preise oder Trainer | Wahl mit Gegenkandidat |

## Regeln gegen Beliebigkeit

1. **Ursache vor Würfel.** Ein Ereignis mit großer Folge braucht einen Grund im Zustand oder im Gedächtnis.
2. **Keine Strafe aus dem Nichts.** Vor jedem großen Nachteil gibt es mindestens ein sichtbares Vorzeichen.
3. **Höchstens zwei laufende Geschichten** wie heute, dazu höchstens eine Krise. Was langsam reift, zählt nicht mit.
4. **Höchstens eine große Folge je Woche**, sonst wird verschoben.
5. **Jede Kette endet** nach spätestens 15 Saisons oder mit dem Tod, Wegzug oder Amtswechsel der Person, immer mit einem Satz.
6. **Wort für Wort dasselbe kommt nie zweimal in fünf Saisons.**
7. **Keine Falle:** Die Folge muss zur Entscheidung passen. Wer großzügig war, wird nicht dafür bestraft.

## Gleichzeitigkeit

| Fall | Regel |
|---|---|
| Zwei fällige Folgen in einer Woche | Gewicht entscheidet, die andere rückt eine Woche weiter |
| Folge fällt in die Sommerpause | erste Woche der neuen Saison |
| Person ist gestorben oder weggezogen | Kette endet mit einem Satz in der Zeitung |
| Vereinswechsel | Ketten des Vereins enden still, Ketten der eigenen Person laufen weiter |
| Amtswechsel | Ketten laufen weiter, der Text nennt den Vorgänger |
| Wahl und Krise zugleich | Die Krise läuft, die Wahl handelt von ihr |

## Was das kostet

Jede Kette braucht im Mittel sieben kurze Texte auf Deutsch und Englisch. Zehn Ketten sind rund 70 Stationen, also etwa die Größe der vorhandenen
14 Geschichten mit 49 Teilen. Die Technik ist der kleinere Teil, die Texte sind der größere.
