// Untergründe bestimmen Ballphysik und Zweikampfverhalten. Auf harten Böden
// grätscht niemand freiwillig – wer es trotzdem tut, holt sich was.
import { tr } from '../core/i18n.js';
// Rollen (ball.js): Bremsung = rollDecel + ROLL_DRAG · v². Geeicht auf die kleinen Plätze, nicht auf echte Strecken:
// 15 m/s rollen auf Rasen rund 30 m (Asche 26, Parkwiese 22 – bremsen stärker; Kunstrasen 34, Asphalt/Beton 37/41, Halle 48).
// Langsame Bälle (3,7 m/s) bleiben in der Halle im FIFA-Rollbereich 4-10 m.
export const SURFACES = {
  asphalt: {
    id: 'asphalt',
    name: tr('Asphalt', 'tarmac'),
    hard: true,
    rollDecel: 1.9, // Rollwiderstand m/s² (plus Luftwiderstand ∝ v², ball.js ROLL_DRAG)
    // Rückprallzahl e (Höhe aus 2 m ≈ e² · 2 m). Vorher 0,55 (gemessen 0,57 m); Beton liegt real bei e ≈ 0,825 / 1,35 m
    // (FIFA-Test, Colino et al. 2020, Sensors 20(6):1688, https://pmc.ncbi.nlm.nih.gov/articles/PMC7146741). Asphalt ist etwas
    // weicher als Beton – ohne eigene Quelle bewusst darunter gesetzt (0,72 → rund 1,0 m aus 2 m, Mess­wert mech-audit phys).
    bounce: 0.72,
    bumpiness: 0.04, // Chance pro Ballkontakt, dass der Ball verspringt
    slideDamp: 7, // Grätsche kommt kaum ins Rutschen
    scrapeChance: 0.7,
    scrapeLabel: tr('Schürfwunde', 'graze'),
  },
  concrete: {
    id: 'concrete',
    name: tr('Betonplatten', 'paving slabs'),
    hard: true,
    rollDecel: 1.6, // Rollwiderstand m/s² (plus Luftwiderstand ∝ v², ball.js ROLL_DRAG)
    // Vorher 0,6 (gemessen 0,68 m aus 2 m). Real: Beton e ≈ 0,825 / 1,35 m (Colino et al. 2020, a. a. O.); 0,78 bleibt bewusst
    // darunter, weil der Ball im Spiel auch Fugen und Schmutz trifft (rund 1,15 m aus 2 m).
    bounce: 0.78,
    bumpiness: 0.06, // Fugen
    slideDamp: 7.5,
    scrapeChance: 0.75,
    scrapeLabel: tr('Schürfwunde', 'graze'),
  },
  ash: {
    id: 'ash',
    name: tr('Asche', 'cinders'),
    hard: true,
    rollDecel: 3.1, // Rollwiderstand m/s² (plus Luftwiderstand ∝ v², ball.js ROLL_DRAG)
    bounce: 0.45,
    bumpiness: 0.1,
    slideDamp: 4.5,
    scrapeChance: 0.55,
    scrapeLabel: tr('Asche im Knie', 'cinders in the knee'),
  },
  grass: {
    id: 'grass',
    name: tr('Rasen', 'grass'),
    hard: false,
    rollDecel: 2.55, // Rollwiderstand m/s² (plus Luftwiderstand ∝ v², ball.js ROLL_DRAG)
    // Vorher 0,5 (rund 0,5 m aus 2 m). FIFA-Prüfung für Fußballrasen: Ball aus 2 m springt 0,60–1,00 m hoch (FIFA Quality;
    // Quality Pro 0,60–0,85 m) – FIFA Quality Programme for Football Turf, Handbook of Test Methods. Amateurrasen ist eher weich,
    // darum die untere Grenze: e ≈ √(0,6 / 2) ≈ 0,55 (hergeleitet).
    bounce: 0.55,
    bumpiness: 0.07,
    slideDamp: 2.5,
    scrapeChance: 0,
    scrapeLabel: null,
  },
  parkGrass: {
    id: 'parkGrass',
    name: tr('Parkwiese', 'park lawn'),
    hard: false,
    rollDecel: 3.9, // Rollwiderstand m/s² (plus Luftwiderstand ∝ v², ball.js ROLL_DRAG)
    bounce: 0.45,
    bumpiness: 0.14, // Maulwurfshügel & Buckel
    slideDamp: 2.8,
    scrapeChance: 0,
    scrapeLabel: null,
  },
  hall: {
    id: 'hall',
    name: tr('Hallenboden', 'hall floor'),
    hard: true,
    rollDecel: 1.17, // Rollwiderstand m/s² (plus Luftwiderstand ∝ v², ball.js ROLL_DRAG)
    // Futsal-Ball: erster Aufprall aus 2 m zwischen 50 und 65 cm (IFAB/FA Futsal-Regel 2,
    // https://www.thefa.com/football-rules-governance/lawsandrules/laws/futsal/law-2---the-ball). Vorher 0,68 (gemessen 0,87 m);
    // 0,55 trifft die Mitte der Spanne (mech-audit phys: rund 0,57 m).
    bounce: 0.55,
    bumpiness: 0.005,
    slideDamp: 3.2, // man rutscht weit – und verbrennt sich
    scrapeChance: 0.45,
    scrapeLabel: tr('Hallenbrand', 'floor burn'),
  },
  artificial: {
    id: 'artificial',
    name: tr('Kunstrasen', 'artificial turf'),
    hard: false,
    // Etwas weiter als auf Rasen, nicht doppelt so weit: Die FIFA erwartet auf gutem Naturrasen dieselben 4–10 m wie auf geprüftem Kunstrasen
    // (https://digitalhub.fifa.com/m/58aa765dd3e85f26/original/FIFA-natural-pitch-rating-system_EN.pdf). Spielwert, gemessen an 408 Spielpaaren:
    // 2,1 = 0,00 ± 0,11 Tore gegenüber Rasen; das frühere 1,27 kostete 0,57 ± 0,14 Tore (ROADMAP 73).
    rollDecel: 2.1,
    bounce: 0.6,
    bumpiness: 0.01,
    slideDamp: 2.2,
    scrapeChance: 0.15,
    scrapeLabel: tr('Kunstrasen-Verbrennung', 'turf burn'),
  },
};
