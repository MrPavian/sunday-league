// Echte Ligagrößen (Nutzerwunsch 2026-12-28: „erhöhe die Teamanzahl, halte dich an die echte Ligenstruktur so gut es geht“).
// career.leagueSize = REAL_LEAGUE heißt „wie in echt“: jede Liga hat ihre eigene Vereinszahl, der eigene Verein belegt einen dieser
// Plätze, und die Ligen sind alle voll besetzt. 6 und 8 (kurze Saison) bleiben wählbar und laufen wie bisher (clubs.js, pyramid.js).
//
// Quellen (abgerufen 2026-12-28):
//  - 1. und 2. Liga je 18: zwei direkte Absteiger, der 16. spielt Relegation gegen den Dritten der Liga darunter
//    (https://www.bundesliga.com/de/bundesliga/news/bundesliga-alle-infos-zur-relegation-termin-modus-abstieg-aufstieg-3008).
//  - 3. Liga 20: „Die ersten beiden Mannschaften steigen direkt auf“, der Dritte spielt Relegation, „die vier letztplatzierten Vereine
//    steigen in die viertklassige Regionalliga ab“ (https://de.wikipedia.org/wiki/3._Fußball-Liga).
//  - Regionalliga 18 je Staffel (docs/KONZEPT-PROFILIGEN.md); drei Absteiger wie im Grundsatz der Regionalliga Nord
//    (https://www.diefalsche9.de/?p=55004) – in echt schwankt die Zahl mit den Absteigern aus der 3. Liga. Nur der Meister steigt auf.
//  - Oberliga 18, Landes-, Bezirks- und Kreisliga je 16: überall drei Absteiger, unter der Oberliga steigt der Meister auf (Hamburger
//    Fußball-Verband, Auf- und Abstiegsmodus Herren 2025/26,
//    https://www.hfv.de/wp-content/uploads/2025/09/25-08-15-Auf-und-Abstiegsmodus-2025-2026-Herren-und-Ue-Bereich3.pdf). Ebenso
//    Bezirksliga und Kreisliga A im Bezirk Stuttgart/Böblingen (16 Mannschaften, drei Absteiger,
//    https://www.wuerttfv.de/app/uploads/2024/06/20250727_SBB_Abstiegsregelung-Herren-25-26.pdf); Kreisliga B: 48 Mannschaften in drei
//    Staffeln (https://fvn.de/media/2025_26_auf-_u._abstiegsplan.pdf). Für die unterste Kreisklasse HERGELEITET: ebenfalls 16.
//  - Freizeitliga 10: Spielwert (erfundene Liga ohne Vorbild).
//  - Relegation Zweiter gegen den Platz über den Abstiegsrängen: unterhalb der Regionalliga wie bisher im Spiel (relegation.js).
import { tr } from '../core/i18n.js';
import { FIELD_AMATEURS, FIELD_PROS, PROFIS } from './bundespokal.js';
import { EXTRA_CLUBS, LEAGUES } from './clubs.js';

export const REAL_LEAGUE = 20;
export const LEAGUE_SIZES = [6, 8, REAL_LEAGUE]; // Auswahl in den Einstellungen
export const isReal = (c) => (c?.leagueSize ?? 6) >= REAL_LEAGUE;

// Je Stufe: Vereine (mit dem eigenen), direkte Aufsteiger, Relegationsplatz nach oben, direkte Absteiger, Relegationsplatz nach unten.
export const REAL_RULES = {
  1: { size: 10, up: 1, playUp: 2, down: 0, playDown: null },
  2: { size: 16, up: 1, playUp: 2, down: 3, playDown: 13 },
  3: { size: 16, up: 1, playUp: 2, down: 3, playDown: 13 },
  4: { size: 16, up: 1, playUp: 2, down: 3, playDown: 13 },
  5: { size: 16, up: 1, playUp: 2, down: 3, playDown: 13 },
  6: { size: 16, up: 1, playUp: 2, down: 3, playDown: 13 },
  7: { size: 16, up: 1, playUp: 2, down: 3, playDown: 13 },
  8: { size: 18, up: 1, playUp: null, down: 3, playDown: 15 },
  9: { size: 18, up: 1, playUp: null, down: 3, playDown: null },
  10: { size: 20, up: 2, playUp: 3, down: 4, playDown: null },
  11: { size: 18, up: 2, playUp: 3, down: 2, playDown: 16 },
  12: { size: 18, up: 0, playUp: null, down: 2, playDown: 16 },
};

// Auf- und Abstiegsplätze der Liga, in der ein Verein spielt – für alle Ligagrößen (kurze Saison: einer rauf, einer runter, dazwischen
// der Zweite und der Vorletzte in der Relegation, wie seit jeher). n: Vereine in der Liga, top: oberste Liga der Karriere.
export function zones(career, level = career.level ?? 1, n = career.clubs.length, top = career.pro ? 12 : 8) {
  if (isReal(career)) return { ...REAL_RULES[level], ...(level >= top ? { up: 0, playUp: null } : {}) };
  return { size: n, up: level < top ? 1 : 0, playUp: level < top ? 2 : null, down: level > 1 ? 1 : 0, playDown: level > 1 ? n - 1 : null };
}
// 'up' | 'playUp' | 'playDown' | 'down' | null für einen Tabellenplatz (1 = Erster).
export function zoneOf(z, pos) {
  if (pos <= z.up) return 'up';
  if (pos === z.playUp) return 'playUp';
  if (pos > z.size - z.down) return 'down';
  return pos === z.playDown ? 'playDown' : null;
}
// Ab wann es oben oder unten um etwas geht: letzter Aufstiegs- und erster Abstiegsplatz (jeweils mit Relegation). Ligen ohne solche
// Plätze: die ersten zwei und die letzten zwei.
export const edges = (z) => ({ top: Math.max(2, z.playUp ?? z.up), low: Math.min(z.size - 1, z.playDown ?? z.size - z.down + 1) });

// --- Vereine ------------------------------------------------------------------------------------------------------------
// Neue Vereine je Stufe: 'Kennung|Name|English name'. Alles erfunden (Kanal, Hafen, Schifffahrt), Kürzel und Trikots abgeleitet.
const MORE = {
  1: ['feierabend|Lokomotive Feierabend|Locomotive Quitting Time', 'sperrmuell|SG Sperrmüll 99|Bulky Waste 99'],
  2: ['schilfgraben|SV Schilfgraben|Reedditch SV', 'kleinschleuse|TSV Kleinschleuse|Little Lock TSV', 'faehrhaus|FC Fährhaus II|Ferry House II', 'treidelberg|SuS Treidelberg|Towhill Sports', 'nebelwiese|DJK Nebelwiese|Mist Meadow Guild', 'pumpenhaus|SG Pumpenhaus|Pump House SG', 'kahnfeld|VfB Kahnfeld|Bargefield VfB', 'rangierhof|ESV Rangierhof|Shunting Yard Railway', 'brachland|Fortuna Brachland|Fallow Fortune'],
  3: ['hechtsprung|TuS Hechtsprung|Pikeleap TuS', 'uferrand|SV Uferrand|Bankside SV', 'schleusentor|FC Schleusentor|Lockgate FC', 'weidenbrink|TSV Weidenbrink|Willowbrink TSV', 'kiesgrube|SpVgg Kiesgrube|Gravel Pit Athletic', 'libellenau|SC Libellenau|Dragonfly Meadow SC', 'torfstich|Germania Torfstich|Peat Cut Germania', 'aalreuse|SG Aalreuse|Eel Trap SG', 'spundwand|VfL Spundwand|Sheet Pile VfL'],
  4: ['wasserturm|TSV Wasserturm|Water Tower TSV', 'drehbruecke|SV Drehbrücke|Swing Bridge SV', 'graureiher|FC Graureiher|Grey Heron FC', 'kanalwinkel|SuS Kanalwinkel|Canal Corner Sports', 'hebewerk|TuS Hebewerk|Boat Lift TuS', 'kohlenhafen|SC Kohlenhafen|Coal Harbour SC', 'flussaue|Concordia Flussaue|Riverside Concordia', 'eisvogel|SV Eisvogel 1919|Kingfisher 1919', 'ladekai|VfR Ladekai|Loading Quay Rovers'],
  5: ['stauwehr|FC Stauwehr|Weir FC', 'mastbaum|SV Mastbaum|Mastpole SV', 'kanalkreuz|TSV Kanalkreuz|Canal Cross TSV', 'speicher|SC Getreidespeicher 09|Granary 09', 'flussmitte|SpVgg Flussmitte|Midstream Athletic', 'zollhafen|Blau-Gelb Zollhafen|Customs Harbour Blues', 'rammbock|TuS Rammbock|Battering Ram TuS', 'reiherhorst|FV Reiherhorst|Heronry FV', 'lastkahn|VfB Lastkahn|Cargo Barge VfB'],
  6: ['hochwasser|SV Hochwasser 1908|High Water 1908', 'trockendock|FC Trockendock|Dry Dock FC', 'kanalufer|TSV Kanalufer|Canalside TSV', 'schiffswinde|SC Schiffswinde|Windlass SC', 'kettenhafen|Fortuna Kettenhafen|Chain Harbour Fortune', 'ziegelkahn|SpVgg Ziegelkahn|Brick Barge Athletic', 'strandgut|TuS Strandgut|Driftwood TuS', 'deichkrone|VfL Deichkrone|Dyke Crown VfL', 'backbord|SG Backbord|Port Side SG'],
  7: ['steuerbord|Borussia Steuerbord|Starboard Borussia', 'peilturm|FC Peilturm|Bearing Tower FC', 'takelage|SV Takelage|Rigging SV', 'flutgraben|TSV Flutgraben|Flood Ditch TSV', 'ankerkette|SC Ankerkette|Anchor Chain SC', 'hafenlicht|VfR Hafenlicht|Harbour Light Rovers', 'werfthalle|TuS Werfthalle|Shipyard Hall TuS', 'kielwasser|FSV Kielwasser|Wakewater FSV', 'gezeitenhof|SpVgg Gezeitenhof|Tidal Yard Athletic'],
  8: ['sturmwarnung|SV Sturmwarnung|Gale Warning SV', 'kompassrose|FC Kompassrose|Compass Rose FC', 'brandungshoehe|TSV Brandungshöhe|Surf Heights TSV', 'nordkai|SC Nordkai 1904|North Quay 1904', 'schiffsglocke|VfB Schiffsglocke|Ship Bell VfB', 'wellental|Viktoria Wellental|Wave Valley Victoria', 'tiefgang|SpVgg Tiefgang|Deep Draught Athletic', 'kapitaenshoehe|FSV Kapitänshöhe|Captain Heights FSV', 'heringshafen|TuS Heringshafen|Herring Harbour TuS', 'flaggenberg|Eintracht Flaggenberg|Flaghill United', 'eisbrecher|SV Eisbrecher|Icebreaker SV'],
  9: ['hochsee|FC Hochsee 1901|High Seas 1901', 'passatwind|SV Passatwind|Trade Wind SV', 'leuchtbake|SC Leuchtbake|Light Beacon SC', 'schoner|VfL Schoner 1913|Schooner 1913', 'fahrwasser|Eintracht Fahrwasser|Fairway United', 'kranbruecke|TSV Kranbrücke|Crane Bridge TSV', 'klueverbaum|SpVgg Klüverbaum|Jib Boom Athletic', 'steinmole|FC Steinmole|Stone Pier FC', 'frachthof|Borussia Frachthof|Freight Yard Borussia', 'schlickhafen|TuS Schlickhafen|Silt Harbour TuS'],
};
// Vereine der Nachbarstaffeln (gleiche Stufe, andere Gegend): Nur einer der Absteiger landet in unserer Staffel, und neben unserem
// Meister steigen die Meister der Nachbarstaffeln auf. Stufen 7–9: die Amateure des überregionalen Pokals (bundespokal.js).
const OUTSIDE = {
  1: ['rasenlatscher|Rasenlatscher 97|Turf Shufflers 97', 'graetsche|FC Grätsche|Slide Tackle FC', 'thekenkicker|Thekenkicker Südkanal|South Canal Bar Kickers'],
  2: ['brennnessel|SV Brennnessel|Stinging Nettle SV', 'maulwurf|TSV Maulwurfshügel|Molehill TSV', 'stoppelfeld|FC Stoppelfeld|Stubblefield FC'],
  3: ['rapsfeld|SG Rapsfeld|Rapeseed SG', 'froschteich|TuS Froschteich|Frogpond TuS', 'apfelkahn|SV Apfelkahn|Apple Barge SV'],
  4: ['hagebutte|SC Hagebutte|Rosehip SC', 'kiefernmoor|VfB Kiefernmoor|Pinemoor VfB', 'regenfass|SV Regenfass|Rain Barrel SV'],
  5: ['nachtigall|FC Nachtigallental|Nightingale Vale FC', 'fuchsbrueck|TSV Fuchsbrück|Foxbridge TSV', 'sumpfdotter|SpVgg Sumpfdotter|Marsh Marigold Athletic'],
  6: ['schwarzerle|SV Schwarzerle|Black Alder SV', 'haselkoppel|TuS Haselkoppel|Hazel Paddock TuS', 'rohrkolben|FC Rohrkolben|Bulrush FC'],
};

// Kürzel: Vereinsform und Ort (SV Schilfgraben → SSC); in einer Liga eindeutig (tests/realleagues.test.js).
function shortOf(name) {
  const words = name.replace(/\s\d+$|\sII$/, '').split(/[\s-]+/);
  return (words.length > 2 ? words.slice(0, 3).map((w) => w[0]).join('') : words[1] ? words[0][0] + words[1].slice(0, 2) : words[0].slice(0, 3)).toUpperCase();
}
// Trikots: gedeckte Farben und Muster aus der Liste der übrigen Vereine, fest je Eintrag.
const SHIRTS = [0x2f6f73, 0xc8352f, 0x1f3a6b, 0xe0b020, 0x3a7d44, 0x6a2c8c, 0xe8742a, 0xf2efe6, 0x7a1f3d, 0x2a6f97, 0x5a6e2f, 0x8a5a2b, 0x9bb7d4, 0x1f8a8a, 0x3b4a8f, 0xd8c690];
const SECONDS = [0xf2efe6, 0x1c1c1c, 0xe3c35a, 0xf2efe6, 0x1f2a44];
const PATTERNS = ['uni', 'streifen', 'schulter', 'karo', 'brustring', 'haelften', 'schaerpe', 'uni', 'nadel', 'ringel', 'chevron'];
const KEEPERS = [0xe0b020, 0x3fa05a, 0x6b2a8a, 0xd9822b, 0x2f6fb5];
function autoKit(i) {
  const shirt = SHIRTS[(i * 7) % SHIRTS.length];
  const light = shirt === 0xf2efe6 || shirt === 0xd8c690 || shirt === 0xe0b020 || shirt === 0x9bb7d4;
  const second = light ? [0x1c1c1c, 0x1f2a44, 0x7a1f3d][i % 3] : SECONDS[i % SECONDS.length];
  const keeper = KEEPERS.filter((k) => k !== shirt)[i % 4];
  return { kit: { shirt, shorts: i % 3 === 0 ? shirt : second, socks: i % 2 ? second : shirt, pattern: PATTERNS[i % PATTERNS.length], second }, keeperKit: { shirt: keeper, shorts: 0x1c1c1c, socks: keeper } };
}

const RANK = { ok: 0, gut: 1, stark: 2, dorfstar: 3, superstar: 4, legende: 5 };
const score = (t) => Object.entries(t).reduce((s, [k, w]) => s + RANK[k] * w, 0);
const mix = (a, b) => Object.fromEntries(Object.keys(RANK).map((k) => [k, +(((a[k] ?? 0) + (b[k] ?? 0)) / 2).toFixed(3)]).filter(([, w]) => w > 0));
// Kadermischung: das Mittel zweier benachbarter Stammvereine derselben Liga, reihum vom schwächsten bis zum stärksten – so bleibt die
// Spreizung der Liga dieselbe wie bisher (career.js clubNiveaus ordnet nach dem Rang unter den Stammvereinen ein).
const PAIR = [[2, 2], [1, 2], [2, 3], [0, 1], [3, 4], [1, 1], [3, 3], [0, 0], [4, 4]];
function tiersFor(level, i) {
  const base = LEAGUES[level].clubs.map((c) => c.tiers).sort((a, b) => score(a) - score(b));
  const [a, b] = PAIR[i % PAIR.length];
  return mix(base[a], base[b]);
}
const venueAt = (level, i) => LEAGUES[level].clubs[i % LEAGUES[level].clubs.length].venue;
const build = (level, i, id, name, kit = null, short = shortOf(name)) => ({ id, name, short, venue: venueAt(level, i), ...(kit ?? autoKit(level * 5 + i)), tiers: tiersFor(level, i) });
const parse = (level, line, i) => {
  const [id, de, en] = line.split('|');
  return build(level, i, `e${level}-${id}`, tr(de, en));
};

// Vereine aus dem ganzen Land (Teilnehmer des überregionalen Pokals): keine regionalen Namen (verband.js), und als Absteiger gehen sie
// eher in die Nachbarstaffel (pyramid.js).
export const isNational = (id) => /^(profi|ama)-/.test(id);

// Die 36 Profis des überregionalen Pokals (bundespokal.js) füllen die Ligen, die es nur einmal im Land gibt: elf Erst-, elf
// Zweitligisten, dreizehn Drittligisten und einer in unserer Regionalliga.
function pros(level) {
  const all = FIELD_PROS();
  const erst = all.filter((p) => p.klass === 'erst');
  const zweit = all.filter((p) => p.klass === 'zweit');
  const rest = [...erst.slice(11), ...zweit.slice(11)];
  const list = level === 12 ? erst.slice(0, 11) : level === 11 ? zweit.slice(0, 11) : level === 10 ? rest.slice(0, 13) : level === 9 ? rest.slice(13) : [];
  return list.map((p, i) => {
    const known = PROFIS.find((x) => x.id === p.id);
    return build(level, i, p.id, p.name, known ? { kit: known.kit, keeperKit: known.keeperKit } : null, p.short);
  });
}

const cache = new Map();
// Alle Vereine einer Liga in echter Größe: Stammvereine, die zwei Zusatzvereine, neue Vereine und Pokal-Profis.
export function realClubs(level) {
  if (!cache.has(level)) cache.set(level, [...LEAGUES[level].clubs, ...EXTRA_CLUBS[level], ...pros(level), ...(MORE[level] ?? []).map((line, i) => parse(level, line, i))]);
  return cache.get(level);
}
// Vereine der Nachbarstaffeln je Stufe (1–9).
export function outsideClubs(level) {
  if (level <= 6) return OUTSIDE[level].map((line, i) => parse(level, line, i + 20));
  return FIELD_AMATEURS().filter((_, i) => i % 3 === 9 - level).map((a, i) => build(level, i + 20, a.id, a.name, null, a.short));
}
