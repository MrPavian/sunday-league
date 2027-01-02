// Echte Preise für den Ausbau, Zuschüsse und der Haushalt des ganzen Vereins (ROADMAP 87, Nutzerwunsch 2026-12-30). Ohne eigene Importe,
// damit auch Texte beim Laden darauf zugreifen können. Schalter aus = Kasse und Preise wie vorher.
export const ETAT = { on: true };
// Betrag vorher (alt) und wirklichkeitsnah (neu).
export const real = (alt, neu) => (ETAT.on ? neu : alt);

// --- Der ganze Verein (Kreisklasse bis Oberliga) ----------------------------------------------------------------------
// Bisher zahlte nur der Kader der ersten Mannschaft Beitrag. Jetzt zahlen alle Mitglieder, dafür stehen auch die Kosten der übrigen
// Mannschaften in den Büchern. Mitglieder je Liga: Der Schnitt aller deutschen Fußballvereine ist 335 (8.005.050 Mitglieder in 23.868
// Vereinen, DFB-Statistik 2025, https://assets.dfb.de/uploads/000/322/167/original_DFB-Statistik_2025.pdf) und steht bei der
// Bezirksliga; die Werte darüber und darunter sind SPIELWERTE.
const MEMBERS = { 2: 150, 3: 220, 4: 280, 5: 335, 6: 400, 7: 480, 8: 600 };
const usual = (c) => (ETAT.on ? MEMBERS[c.level ?? 1] ?? 0 : 0); // 0: Freizeitliga und Profiligen
// Die Mitgliederzahl schwankt um den Wert der Liga (PM-12, ROADMAP 90 b): c.pull = Anteil daran, neu gerechnet in jedem Sommer (members.js).
// Fehlt der Wert (alte Stände, neuer Verein), gilt 1, also die Zahl wie bisher.
export const SWING = { on: false, most: 0.3 }; // most: höchstens so viel mehr oder weniger (Spielwert)
export const members = (c) => Math.round(usual(c) * (SWING.on ? c.pull ?? 1 : 1));
// Euro je Mitglied und Jahr, HERGELEITET aus dem Sportentwicklungsbericht 2023–2025 (Durchschnitt aller Sportvereine,
// https://www.drweb.de/etat-amateurverein-einnahmen-ausgaben/) ÷ 335 Mitglieder: Zuschüsse von Gemeinde, Kreis und Sportbünden
// (2.676 + 2.213 €), Spenden (4.257 €) und Kosten für Übungsleiter, Geräte und Kleidung und die eigenen Anlagen (9.156 + 3.165 + 5.712 €).
// Verband, Versicherung und Platzwart fehlen hier, die bucht das Spiel schon einzeln (OPS_COST, Betreuer).
export const PER_MEMBER = { grant: 14.6, gift: 12.7, cost: 53.8 };
// Beitrag im Monat: im ganzen Verein im Schnitt 5 € (20.650 € ÷ 335 ÷ 12, ebenda), in der Freizeitmannschaft 10 € (die Hälfte der Vereine
// nimmt von Erwachsenen höchstens 10 €, ebenda). Ein Beschluss der Jahreshauptversammlung hebt oder senkt ihn um ein Fünftel.
export const monthlyFee = (c) => ((c.level ?? 1) === 1 ? 10 + 2 * (c.clubLife?.fee ?? 0) : 5 + (c.clubLife?.fee ?? 0));

// --- Ausbauten --------------------------------------------------------------------------------------------------------
// [Gesamtkosten, Anteil des Vereins]. QUELLE = belegt, HERGELEITET = daraus gerechnet, sonst SPIELWERT. Ab der Regionalliga bleiben die
// Preise in facilities.js.
const BUILD = {
  bratwurststand: [450, 1],
  ballmaschine: [1500, 0.7],
  duschen: [6000, 0.25],
  grill: [3500, 1],
  // QUELLE: Sanierung der Betriebsräume beim TSV Emmering 18.034 €, davon 7.000 € Zuschuss des Landes (Bayerischer Landtag, Drucksache 19/10792)
  kabine: [18000, 0.25],
  stehstufen: [12000, 0.25],
  // QUELLE: Flutlichtanlage 44.500 € (Landessportbund Rheinland-Pfalz)
  flutlicht: [44500, 0.25],
  // QUELLE: gebrauchte Neunsitzer 9.900 bis 28.990 € (Angebote bei autoscout24.de)
  vereinsbus: [15000, 1],
  jugendhaus: [90000, 0.25],
  trainingsplatz: [180000, 0.2],
  // QUELLE: Kunstrasen ab rund 650.000 € (DFB 2021); Vereine zahlen meist 10 bis 40 % (schwaebische.de)
  kunstrasen: [650000, 0.1],
  tribuene: [60000, 0.25],
  sitzplaetze: [40000, 0.25],
  tribdach: [70000, 0.25],
  biergarten: [12000, 1],
  athletik: [2500, 0.7],
  behandlungsraum: [1500, 1],
  kraftraum: [8000, 0.7],
  vereinsbuero: [2500, 1],
  parkplatz: [40000, 0.25],
  schulkoop: [2500, 1],
  fanshop: [8000, 1],
  // QUELLE: Ausbau für die Regionalliga in Neustrelitz rund 1,5 Mio. €, bezahlt von Land und Stadt (nordkurier.de)
  stadion: [1500000, 0.03],
  trainingshalle: [450000, 0.1],
  regeneration: [15000, 1],
  physio: [20000, 1],
  geschaeftsstelle: [30000, 1],
  videoraum: [12000, 1],
  internat: [800000, 0.1],
};
// Landessportbund: 30 % der Kosten, höchstens 100.000 € (Rheinland-Pfalz bis 40 %, Niedersachsen bis 30 %, je höchstens 100.000 €; Übersicht
// der Landessportbünde, https://www.lsb-rlp.de/media/896/download). Den Rest trägt die Gemeinde; gute Nachbarschaft hilft im Rat, schlechte
// schadet (±5 % des eigenen Anteils je Stufe, SPIELWERT). Für Theke, Büro, Laden und Bus gibt es nichts.
export const GRANT = { lsb: 0.3, max: 100000, town: 0.05 };
// Aufteilung der Baukosten oder null (Schalter aus, Profi-Ausbauten): { total, lsb, town, club }.
export function buildParts(c, id) {
  if (!ETAT.on || !BUILD[id]) return null;
  const [total, share] = BUILD[id];
  const rest = 1 - share;
  const viaTown = rest > GRANT.lsb;
  const club = Math.round(total * share * (viaTown ? 1 - GRANT.town * (c.clubLife?.neighbors ?? 0) : 1));
  const lsb = Math.min(total - club, Math.round(total * GRANT.lsb), GRANT.max);
  return { total, lsb: share < 1 ? lsb : 0, town: viaTown ? total - club - lsb : 0, club };
}
// Eigenleistung: höchstens so viel spart ein Arbeitseinsatz. HERGELEITET: rund 600 Stunden beim Umbau des Sportheims in Nusplingen
// (schwaebische.de) zu 25 €.
export const OWN_WORK = 15000;
// Was man kauft oder vereinbart, kann niemand selbst bauen: nur ein Knopf, kein Arbeitseinsatz. [de, en] oder null.
const BOUGHT = { vereinsbus: ['Kaufen', 'Buy'], ballmaschine: ['Kaufen', 'Buy'], schulkoop: ['Vereinbaren', 'Set up'] };
export const bought = (id) => (ETAT.on ? BOUGHT[id] ?? null : null);
