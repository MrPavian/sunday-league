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
};
// Betrag für die Liga: der Eintrag mit dem höchsten Schlüssel, der nicht über der Liga liegt (darunter der erste).
export function euros(key, level) {
  const steps = Object.entries(PRICES[key]);
  return (steps.filter(([from]) => +from <= level).at(-1) ?? steps[0])[1];
}
