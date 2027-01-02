// Was die Dinge am Schreibtisch des Präsidenten wirklich kosten (Nutzerwunsch 2026-12-30: „ein Aufsitzmäher kostet mehr als 30 Euro“).
// Beträge in Euro. Der Schlüssel ist die Liga, ab der ein Betrag gilt: { 1: 150, 4: 200 } heißt 150 € in Liga 1 bis 3, 200 € ab Liga 4.
// QUELLE = belegt, HERGELEITET = aus belegten Zahlen gerechnet, alles andere ist ein SPIELWERT.
export const PRICES = {
  // QUELLE: Husqvarna TC 112 neu 2.569 €, MTD Power 1750 (Baujahr 2016) gebraucht 1.300 € (Angebote bei ebay.de und landwirt.com, Dezember 2026)
  maeherNeu: { 1: 2500 },
  maeherAlt: { 1: 1300 },
  maeherTeile: { 1: 60 },
  // HERGELEITET: Weidezaungerät 45–100 €, 400 m Litze 40–100 €, dazu Pfähle und Isolatoren (Angebote bei ebay.de und kaufland.de)
  zaun: { 1: 200 },
  jaeger: { 1: 30 },
  // HERGELEITET: Rasenplatz je Stunde 11,00 € in Rostock und 10,30 € in Nürnberg für Sportvereine (Entgeltordnungen); zehn Donnerstage zu
  // zwei Stunden
  platzzeit: { 1: 210 },
  // HERGELEITET: 80 € Stundensatz und 35 € Anfahrt (ADAC, hausjournal.net), zweieinhalb Stunden und ein Ersatzteil
  installateur: { 2: 300 },
  // HERGELEITET: 9,60 € je Stunde für bezahlte Trainer (Befragung 2023, drweb.de), drei Stunden je Woche bis zur Winterpause
  jugendtrainer: { 1: 350, 9: 900, 10: 2000, 11: 6000 },
  // Was nach Essen und Trikots übrig bleibt. Zum Vergleich: Der Bayerische Fußball-Verband nimmt 149 € je Kind für drei Tage (Konzept 2024).
  camp: { 1: 400, 6: 700, 9: 2000, 10: 5000, 11: 10000 },
  campRegen: { 1: 120, 6: 200, 9: 600, 10: 1500, 11: 3000 },
  // HERGELEITET: 13,55 € je Kinder-Garnitur im Satz (dealdoktor.de), 15 Garnituren mit Nummern
  trikots: { 1: 250 },
  tombola: { 1: 90 },
  kuchen: { 1: 10 },
  // HERGELEITET: 212 € Jahrespacht je Hektar Grünland (2023, topagrar.com), 0,75 Hektar, bei großen Vereinen bis 20 Hektar
  wiese: { 1: 160, 6: 320, 9: 800, 10: 1600, 11: 4200 },
  // QUELLE: Abschleppen kostet 200 bis 300 € (ADAC bei zdfheute.de); der Verein zahlt die Hälfte
  abschleppen: { 1: 125 },
  // QUELLE: 30 Liter Pils 92,90 bis 99,90 € (Preisliste eines Getränkehandels, Februar 2026)
  fass: { 1: 95 },
  // QUELLE: Ausgleichsabgabe je fehlendem Schiedsrichter (Fußballverband Niederrhein); „Oberliga/Landesliga“ 350 €, „3. Liga aufwärts“ 800 €
  schirisoll: { 1: 150, 4: 200, 5: 250, 6: 350, 9: 500, 10: 800 },
  mahnung: { 1: 25 },
  // Lehrgang 20 € (Thüringer Fußball-Verband, 2013), dazu Trikot, Pfeife und Karten
  lehrgang: { 1: 90 },
  sportbund: { 1: 120, 5: 200, 6: 400, 9: 1000, 10: 2000, 11: 5000 },
  sportbundHalb: { 1: 60, 5: 100, 6: 200, 9: 500, 10: 1000, 11: 2500 },
  saeumnis: { 1: 25, 6: 50, 9: 200, 10: 500, 11: 2000 },
  fahrgeld: { 1: 15 },
  gefehlt: { 1: 50 },
  // HERGELEITET: zehn Trainingsbälle zu 18 bis 25 € (ebay.de), dazu Hürden und Hütchen; Profis brauchen mehr und Besseres (Spielwert)
  material: { 1: 320, 6: 500, 9: 2500, 10: 6000, 11: 15000, 12: 25000 },
  materialAlt: { 1: 70, 6: 120, 9: 600, 10: 1500, 11: 4000 },
  leibchen: { 1: 200, 6: 350, 9: 1800, 10: 4500, 11: 12000, 12: 20000 },
  // Zwölf Leute zu gut 20 €, bei den Profis 25 Leute zu 200 € bis 5.000 €
  praemie: { 1: 250, 5: 600, 6: 900, 9: 5000, 10: 15000, 11: 60000, 12: 125000 },
  schnitzel: { 1: 170, 5: 300, 9: 900, 10: 1500, 11: 3000, 12: 5000 },
  // QUELLE: Choreografie der Kaiserslauterer Fans in der 3. Liga 9.600 €, in der 1. Liga üblich rund 20.000 € (ran.de)
  choreo: { 9: 3000, 10: 9600, 11: 15000, 12: 20000 },
  agentur: { 9: 2500, 10: 5000, 11: 12000, 12: 20000 },
  // HERGELEITET: Tariflohn 15,55 bis 16,80 € (Tarifregister Berlin 2026) mit Nebenkosten und Aufschlag gut 28 € je Stunde und Kopf;
  // wie viele zusätzlich kommen, ist ein Spielwert (4, 8, 20, 40, 80, 120)
  ordner: { 5: 560, 6: 1100, 9: 3400, 10: 6700, 11: 13400, 12: 20200 },
  // QUELLE: Reisebus mit Fahrer 800 bis 1.300 € am Tag (wandernundmehr.at); 1, 3, 6 und 10 Busse
  busse: { 5: 1000, 9: 3000, 10: 6000, 11: 10000 },
  // QUELLE: je abgebranntem Gegenstand 350 € (3. Liga), 600 € (2. Liga), 1.000 € (1. Liga), Richtlinie des DFB-Kontrollausschusses;
  // zehn Stück gerechnet. Darunter Spielwerte.
  pyro: { 5: 250, 6: 500, 9: 2000, 10: 3500, 11: 6000, 12: 10000 },
  keinKonzept: { 9: 2500, 10: 4500, 11: 8000, 12: 12000 },
  // HERGELEITET: 2,50 € je Getränk (finances.js) für alle, höchstens hundert Leute; ab der Regionalliga 4 €
  runde: { 1: 25, 2: 75, 3: 110, 4: 170, 5: 250, 9: 400 },
  rathaus: { 1: 150, 5: 250, 6: 400 },
  // Feste Runden, Zukunftsplan und Beraterteam (councils.js, futureplan.js, experts.js)
  kinder: { 1: 90, 6: 200, 9: 1000, 10: 2500, 11: 6000 },
  buffet: { 1: 120, 6: 350, 9: 1500, 10: 3000, 11: 8000, 12: 15000 },
  spenden: { 1: 150, 5: 300, 6: 600, 9: 3000, 10: 8000, 11: 30000, 12: 60000 },
  stadtRuhe: { 1: 120, 5: 250, 6: 400 },
  stadtPlatz: { 1: 250, 5: 500, 6: 900 },
  suche: { 1: 60, 5: 150, 6: 300, 9: 1500, 10: 5000, 11: 15000, 12: 30000 },
  honorar: { 7: 20, 9: 100, 10: 300, 11: 1000, 12: 2000 }, // je Woche und Kopf
  sportstaette: { 1: 500, 5: 1000, 6: 2000, 9: 10000, 10: 25000, 11: 100000 },
  // --- Eigene Anliegen je Ligastufe (deskleagues.js) ---
  eis: { 1: 25 },
  ballnetz: { 1: 180 },
  // QUELLE: Vereinsregister 75 €, Notar ab 20 € (amtsdeutschland.de)
  eintrag: { 1: 100 },
  waescherei: { 1: 30 },
  // HERGELEITET: 500 € Platzmiete für einen Zirkus auf dem städtischen Festplatz (Gerichtsentscheidung, ra-kotz.de)
  zirkus: { 1: 500 },
  zirkusHalb: { 1: 200 },
  altpapier: { 1: 150 },
  altpapierHalb: { 1: 75 },
  stand: { 1: 90 },
  kirmes: { 1: 260 },
  // QUELLE: Nichtantreten einer Mannschaft 100 € (Kreis), 200 € (Bezirksliga), 250 € (Landesliga), 300 € (Verbands- und Oberliga), 400 €
  // (Regionalliga), Verwaltungsanordnung des Fußballverbands Niederrhein
  nichtantritt: { 1: 100, 5: 200, 6: 250, 7: 300, 9: 400 },
  // HERGELEITET: 0,30 € je Kilometer; drei Autos, 40 km hin und zurück, neun Auswärtsspiele
  spritgeld: { 1: 320 },
  roboter: { 5: 350, 8: 600 },
  hallenturnier: { 5: 600, 8: 900 },
  hallenErloes: { 5: 1100, 8: 1600 },
  wahlspende: { 5: 300, 6: 500, 8: 800, 9: 1500 },
  // QUELLE: Kamera mit Übertragung 69,95 € netto im Monat (telekom.com), zehn Monate mit Steuer
  kamera: { 5: 830 },
  // HERGELEITET: 0,30 € je Kilometer; drei Leute, 40 km hin und zurück, zweimal je Woche, zehn Wochen
  kilometer: { 5: 720 },
  ausweich: { 8: 800, 9: 3000 },
  draenage: { 8: 2500, 9: 5000 },
  ausweichStrafe: { 8: 400, 9: 1500 },
  busTuev: { 8: 750 },
  broetchen: { 8: 200, 9: 350 },
  buero: { 8: 600, 9: 1200 },
  blumen: { 8: 40 },
  ausfall: { 8: 1000, 9: 3500 },
  lampen: { 10: 20000, 11: 120000, 12: 250000 },
  saat: { 10: 6000, 11: 12000 },
  zertifikat: { 10: 15000, 11: 60000, 12: 100000 },
  ausschank: { 10: 2500, 11: 20000, 12: 30000 },
  tvanteil: { 10: 10000, 11: 300000, 12: 1000000 },
  koch: { 10: 4000, 11: 12000, 12: 20000 },
  // --- Mehr Vorrat für den frischen Schreibtisch (deskmore.js) ---
  hundewiese: { 1: 120, 5: 250 },
  // QUELLE: Zaunblende, 2 m hoch, etwa 2 € je Meter (Angebote bei hornbach.de und kaufland.de, Januar 2027); 400 m, in Profiligen höher
  sichtschutz: { 5: 800, 9: 1500, 10: 4000, 11: 10000 },
  konzert: { 9: 8000, 10: 50000, 11: 250000, 12: 500000 },
  konzertKlein: { 9: 4000, 10: 25000, 11: 120000, 12: 250000 },
  maschinen: { 9: 9000, 10: 35000, 11: 80000 },
  einlauf: { 6: 60, 9: 300, 10: 1000, 11: 4000, 12: 8000 },
  zwerge: { 9: 270 },
  schulung: { 1: 150, 5: 300, 9: 900, 10: 2500 },
  montag: { 9: 3000, 10: 25000, 11: 150000, 12: 400000 },
  // HERGELEITET: 4 € je Becher ab der Regionalliga (wie runde), 750 bis 15.000 Becher
  freibier: { 9: 3000, 10: 10000, 11: 40000, 12: 60000 },
  // QUELLE: Metallschrank mit vier Abteilen 190–490 € (Angebote bei moebel.de und kaufland.de, Januar 2027); sechs Stück, darüber Spielwert
  spinde: { 2: 1500, 5: 2500, 9: 6000, 10: 12000, 11: 40000 },
  // QUELLE: 10.000 Postkarten im Format A6 für 1.704 € (moo.com, Januar 2027)
  druck: { 9: 1700 },
  // --- Presserunden (data/pressquestions.js) ---
  spendenaufruf: { 1: 120, 5: 400, 8: 900, 10: 6000, 11: 25000, 12: 50000 },
  schelte: { 1: 50, 5: 150, 8: 500, 10: 5000, 11: 12000, 12: 20000 },
  wurstpreis: { 1: 30, 5: 90, 8: 200 },
  suppe: { 10: 1500, 11: 6000, 12: 10000 },
  // --- Geschichten über mehrere Wochen (deskstories.js) ---
  // QUELLE: Ein Drittligist zahlt 1.250 € und 100 € je Spieljahr für einen C- oder älteren D-Junior (dfb.de); vier Spieljahre gerechnet
  ausbildung: { 1: 1650 },
  ausbildungHalb: { 1: 825 },
  // HERGELEITET: 0,30 € je Kilometer; 60 km hin und zurück, zweimal je Woche, fünf Wochen
  fahrdienst: { 1: 360 },
  talenttag: { 1: 150, 6: 300 },
  // HERGELEITET: 43 Getränke zu 2,50 € (finances.js)
  theke: { 1: 110 },
  geldkassette: { 1: 40 },
  sportgericht: { 1: 150, 5: 300, 6: 500, 9: 1500 },
  // QUELLE: 50 € je Registrierung (Aufrufe der DKMS 2026); 5, 10, 50 und 200 Registrierungen
  registrierung: { 1: 250, 5: 500, 9: 2500, 11: 10000 },
  goenner: { 4: 300, 5: 500, 6: 900, 7: 1200, 8: 1600, 9: 6000 },
  goennerVoll: { 4: 600, 5: 1000, 6: 1800, 7: 2400, 8: 3200, 9: 12000 },
  investor: { 10: 30000, 11: 1500000, 12: 5000000 },
  show: { 10: 5000, 11: 150000, 12: 500000 },
  uebersee: { 10: 10000, 11: 750000, 12: 2500000 },
  steuerberater: { 4: 500, 6: 900, 8: 1500, 9: 2500 },
  steuerKlein: { 4: 200, 6: 400, 8: 800, 9: 2000 },
  steuerNach: { 4: 900, 6: 1500, 8: 3000, 9: 8000 },
  kassenprogramm: { 4: 200, 6: 300, 9: 800 },
  denkmal: { 1: 200 },
  vitrine: { 1: 150 },
  fuehrung: { 1: 120 },
  // QUELLE ab der Bezirksliga: B-Lizenz Teil 1 kostet 625 € (Fußballverband Rheinland 2026); darunter Spielwert für die C-Lizenz
  trainerschein: { 1: 400, 5: 625 },
  trainerscheinHalb: { 1: 200, 5: 310 },
  fanartikel: { 8: 600, 9: 2000, 10: 8000, 11: 150000, 12: 500000 },
  naturschutz: { 3: 200, 6: 500, 9: 2000, 10: 5000 },
  nachhilfe: { 8: 500, 11: 1000 },
  lernzimmer: { 8: 1200, 9: 2500, 10: 6000, 11: 15000 },
  // --- Ketten über Jahre (deskchains.js), alles Spielwerte in der Größe der übrigen Beträge ---
  bachwiese: { 2: 2500, 4: 3500, 6: 6000, 8: 9000, 9: 15000 },
  bachwieseKlausel: { 2: 2000, 4: 2800, 6: 4800, 8: 7200, 9: 12000 },
  laermschutz: { 1: 500, 5: 900, 8: 1500, 9: 4000 },
  jugendplatz: { 1: 1500, 5: 2500, 8: 4000, 9: 6000 },
  minitore: { 1: 200, 5: 300 },
  stifter: { 2: 600, 4: 1000, 6: 2000, 8: 3500, 9: 9000 },
  stifterHalb: { 2: 300, 4: 500, 6: 1000, 8: 1750, 9: 4500 },
  rueckzahlung: { 1: 180, 5: 400, 8: 900, 9: 2500, 10: 6000, 11: 20000 },
  kueche: { 1: 400, 5: 700, 8: 1200, 9: 2500 },
  pachtnachlass: { 1: 150, 5: 300, 8: 600, 9: 1500 },
};
// Betrag für die Liga: der Eintrag mit dem höchsten Schlüssel, der nicht über der Liga liegt (darunter der erste).
export function euros(key, level) {
  const steps = Object.entries(PRICES[key]);
  return (steps.filter(([from]) => +from <= level).at(-1) ?? steps[0])[1];
}
