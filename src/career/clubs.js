// Die Freizeitliga Kanalbezirk – fünf Gegner mit typischen Hobbyliga-Namen.
// tiers verschiebt die Kaderstärke (stärkere Vereine haben mehr "Gute").
import { tr } from '../core/i18n.js';
import { OBERLIGA } from './bundespokal.js';
export const LEAGUE_NAME = tr('Freizeitliga Kanalbezirk', 'Canal District Sunday League');

export const AI_CLUBS = [
  {
    id: 'kiosk',
    name: tr('FC Kiosk 04', "Corner Shop FC"),
    short: tr('K04', 'CSF'),
    venue: 'parkplatz',
    kit: { shirt: 0xe0b020, shorts: 0x1c1c1c, socks: 0xe0b020, pattern: 'streifen', second: 0x1c1c1c },
    keeperKit: { shirt: 0x7a3fa0, shorts: 0x1c1c1c, socks: 0x7a3fa0 },
    tiers: { ok: 0.5, gut: 0.35, stark: 0.13, dorfstar: 0.02 },
  },
  {
    id: 'doener',
    name: tr('Dynamo Döner', "Dynamo Kebab"),
    short: tr('DYN', 'DYN'),
    venue: 'hinterhof',
    kit: { shirt: 0xc8352f, shorts: 0xf2efe6, socks: 0xc8352f, pattern: 'brustring', second: 0xf2efe6 },
    keeperKit: { shirt: 0x2e8b57, shorts: 0x1c1c1c, socks: 0x2e8b57 },
    tiers: { ok: 0.6, gut: 0.3, stark: 0.09, dorfstar: 0.01 },
  },
  {
    id: 'lindenhof',
    name: tr('Alte Herren Lindenhof', "Lindenhof Old Boys"),
    short: tr('AHL', 'LOB'),
    venue: 'ascheplatz',
    kit: { shirt: 0x2e6b3a, shorts: 0x1d2b20, socks: 0x2e6b3a, pattern: 'ringel', second: 0xf2efe6 },
    keeperKit: { shirt: 0xd8d0c0, shorts: 0x1c1c1c, socks: 0xd8d0c0 },
    tiers: { ok: 0.45, gut: 0.35, stark: 0.15, dorfstar: 0.05 },
  },
  {
    id: 'kanal',
    name: tr('Kicker vom Kanal', "Canal Street Kickers"),
    short: tr('KVK', 'CSK'),
    venue: 'park',
    kit: { shirt: 0x2f6fb5, shorts: 0x1d2b44, socks: 0xf2efe6, pattern: 'haelften', second: 0xf2efe6 },
    keeperKit: { shirt: 0xe0b020, shorts: 0x1c1c1c, socks: 0xe0b020 },
    tiers: { ok: 0.55, gut: 0.33, stark: 0.1, dorfstar: 0.02 },
  },
  {
    id: 'laterne',
    name: tr('Rote Laterne 1998', "Red Lantern 1998"),
    short: tr('RL98', 'RL98'),
    venue: 'ascheplatz',
    kit: { shirt: 0x8c2f2f, shorts: 0x2a2a2a, socks: 0x2a2a2a, pattern: 'nadel', second: 0xd8d0c0 },
    keeperKit: { shirt: 0x4fa3e0, shorts: 0x1c1c1c, socks: 0x4fa3e0 },
    tiers: { ok: 0.68, gut: 0.27, stark: 0.05 },
  },
];

export const HUMAN_CLUB_DEFAULT = {
  id: 'du',
  name: tr('SV Sonntagsschuss', "Sunday Shots FC"),
  short: tr('SVS', 'SSF'),
  venue: 'hinterhof',
  kit: { shirt: 0xf2efe6, shorts: 0x1d2b44, socks: 0xf2efe6 },
  keeperKit: { shirt: 0xe8742a, shorts: 0x1c1c1c, socks: 0xe8742a },
  tiers: { ok: 0.6, gut: 0.32, stark: 0.08 },
};

// Kreisklasse C: 7 gegen 7, mit Schiri, auf Rasen und Asche.
export const KC_CLUBS = [
  {
    id: 'bwk',
    name: tr('SV Blau-Weiß Kanalbezirk', "Canal District Blues"),
    short: tr('BWK', 'CDB'),
    venue: 'rasenplatz',
    kit: { shirt: 0x2f6fb5, shorts: 0xf2efe6, socks: 0x2f6fb5, pattern: 'schaerpe', second: 0xf2efe6 },
    keeperKit: { shirt: 0xe0b020, shorts: 0x1c1c1c, socks: 0xe0b020 },
    tiers: { ok: 0.35, gut: 0.4, stark: 0.2, dorfstar: 0.05 },
  },
  {
    id: 'eichenkamp',
    name: tr('TuS Eichenkamp 1908', "Oakfield Athletic 1908"),
    short: tr('TUS', 'OAK'),
    venue: 'ascheplatz',
    kit: { shirt: 0x2e6b3a, shorts: 0xf2efe6, socks: 0x2e6b3a, pattern: 'karo', second: 0xf2efe6 },
    keeperKit: { shirt: 0x1c1c1c, shorts: 0x1c1c1c, socks: 0x1c1c1c },
    tiers: { ok: 0.3, gut: 0.4, stark: 0.22, dorfstar: 0.07, superstar: 0.01 },
  },
  {
    id: 'hafenau',
    name: tr('FC Germania Hafenau II', "Harbourside United Reserves"),
    short: tr('GHA', 'HUR'),
    venue: 'rasenplatz',
    kit: { shirt: 0xc8352f, shorts: 0x1c1c1c, socks: 0x1c1c1c, pattern: 'chevron', second: 0x1c1c1c },
    keeperKit: { shirt: 0x4fa3e0, shorts: 0x1c1c1c, socks: 0x4fa3e0 },
    tiers: { ok: 0.4, gut: 0.38, stark: 0.18, dorfstar: 0.04 },
  },
  {
    id: 'muehlental',
    name: tr('SpVgg Mühlental', "Millvale Rovers"),
    short: tr('SPV', 'MIL'),
    venue: 'ascheplatz',
    kit: { shirt: 0xe8742a, shorts: 0x1c1c1c, socks: 0xe8742a, pattern: 'seiten', second: 0x1c1c1c },
    keeperKit: { shirt: 0x7a3fa0, shorts: 0x1c1c1c, socks: 0x7a3fa0 },
    tiers: { ok: 0.38, gut: 0.4, stark: 0.17, dorfstar: 0.05 },
  },
  {
    id: 'djk',
    name: tr('DJK Sankt Martin', "St Martin's Celtic"),
    short: tr('DJK', 'STM'),
    venue: 'ascheplatz',
    kit: { shirt: 0xd8d0c0, shorts: 0x2c4f8a, socks: 0x2c4f8a, pattern: 'schulter', second: 0x2c4f8a },
    keeperKit: { shirt: 0x2e8b57, shorts: 0x1c1c1c, socks: 0x2e8b57 },
    tiers: { ok: 0.45, gut: 0.38, stark: 0.14, dorfstar: 0.03 },
  },
];

// Kreisklasse B: 7 gegen 7, stärkere Gegner, mehr Zuschauer – hier wird's ernst.
export const KB_CLUBS = [
  {
    id: 'viktoria',
    name: tr('SC Viktoria Oststadt', "Eastgate Victoria"),
    short: tr('VIK', 'EGV'),
    venue: 'rasenplatz',
    kit: { shirt: 0x6a2c8c, shorts: 0xf2efe6, socks: 0x6a2c8c, pattern: 'streifen', second: 0xf2efe6 },
    keeperKit: { shirt: 0xe0b020, shorts: 0x1c1c1c, socks: 0xe0b020 },
    tiers: { ok: 0.25, gut: 0.4, stark: 0.26, dorfstar: 0.08, superstar: 0.01 },
  },
  {
    id: 'eintracht',
    name: tr('Eintracht Weserau', "Riverside Albion"),
    short: tr('EWE', 'RSA'),
    venue: 'rasenplatz',
    kit: { shirt: 0xc8352f, shorts: 0xf2efe6, socks: 0xc8352f, pattern: 'schaerpe', second: 0x1c1c1c },
    keeperKit: { shirt: 0x2e8b57, shorts: 0x1c1c1c, socks: 0x2e8b57 },
    tiers: { ok: 0.28, gut: 0.4, stark: 0.24, dorfstar: 0.07, superstar: 0.01 },
  },
  {
    id: 'grunwald',
    name: tr('TuS Grünwald 1911', "Greenwood Town 1911"),
    short: tr('TGW', 'GWT'),
    venue: 'ascheplatz',
    kit: { shirt: 0x2e8b57, shorts: 0x1c1c1c, socks: 0x2e8b57, pattern: 'ringel', second: 0x1c1c1c },
    keeperKit: { shirt: 0xe8742a, shorts: 0x1c1c1c, socks: 0xe8742a },
    tiers: { ok: 0.3, gut: 0.42, stark: 0.21, dorfstar: 0.07 },
  },
  {
    id: 'hansa',
    name: tr('SV Hansa Möwenkap', "Gull Point Wanderers"),
    short: tr('HMK', 'GPW'),
    venue: 'rasenplatz',
    kit: { shirt: 0x1d3b6e, shorts: 0x1d3b6e, socks: 0xf2efe6, pattern: 'brustring', second: 0xe0b020 },
    keeperKit: { shirt: 0xd8d0c0, shorts: 0x1c1c1c, socks: 0xd8d0c0 },
    tiers: { ok: 0.32, gut: 0.4, stark: 0.21, dorfstar: 0.06, superstar: 0.01 },
  },
  {
    id: 'reserve',
    name: tr('Borussia Nordhafen III', "North Docks Thirds"),
    short: tr('BN3', 'ND3'),
    venue: 'rasenplatz',
    kit: { shirt: 0xe0c020, shorts: 0x1c1c1c, socks: 0xe0c020, pattern: 'nadel', second: 0x1c1c1c },
    keeperKit: { shirt: 0x4fa3e0, shorts: 0x1c1c1c, socks: 0x4fa3e0 },
    tiers: { ok: 0.35, gut: 0.4, stark: 0.2, dorfstar: 0.05 },
  },
];

// Kreisliga A: 9 gegen 9 auf dem halben Großfeld, alle auf Rasen – die Liga, in der man sich kennt.
export const KA_CLUBS = [
  {
    id: 'wacker',
    name: tr('SV Wacker Kanalbezirk', "Canal District Rangers"),
    short: tr('WKB', 'CDR'),
    venue: 'sportplatz',
    kit: { shirt: 0x1d3b6e, shorts: 0x1d3b6e, socks: 0xf2efe6, pattern: 'streifen', second: 0xf2efe6 },
    keeperKit: { shirt: 0xe0b020, shorts: 0x1c1c1c, socks: 0xe0b020 },
    tiers: { ok: 0.12, gut: 0.36, stark: 0.36, dorfstar: 0.13, superstar: 0.03 },
  },
  {
    id: 'schleuse',
    name: tr('SG Eintracht Schleusenhof', "Lockside United"),
    short: tr('SGE', 'LSU'),
    venue: 'sportplatz',
    kit: { shirt: 0xc8352f, shorts: 0xf2efe6, socks: 0xc8352f, pattern: 'haelften', second: 0x1c1c1c },
    keeperKit: { shirt: 0x2e8b57, shorts: 0x1c1c1c, socks: 0x2e8b57 },
    tiers: { ok: 0.15, gut: 0.38, stark: 0.33, dorfstar: 0.11, superstar: 0.03 },
  },
  {
    id: 'germania',
    name: tr('FC Germania Hafenviertel', "Harbour Quarter FC"),
    short: tr('FCG', 'HQF'),
    venue: 'sportplatz',
    kit: { shirt: 0xf2efe6, shorts: 0x1c1c1c, socks: 0x1c1c1c, pattern: 'brustring', second: 0x1c1c1c },
    keeperKit: { shirt: 0xe8742a, shorts: 0x1c1c1c, socks: 0xe8742a },
    tiers: { ok: 0.18, gut: 0.4, stark: 0.3, dorfstar: 0.1, superstar: 0.02 },
  },
  {
    id: 'brueckendorf',
    name: tr('SpVgg Rot-Weiß Brückendorf', "Bridgend Reds"),
    short: tr('RWB', 'BRR'),
    venue: 'sportplatz',
    kit: { shirt: 0xb02a2a, shorts: 0xb02a2a, socks: 0xf2efe6, pattern: 'chevron', second: 0xf2efe6 },
    keeperKit: { shirt: 0x2f6fb5, shorts: 0x1c1c1c, socks: 0x2f6fb5 },
    tiers: { ok: 0.18, gut: 0.4, stark: 0.3, dorfstar: 0.1, superstar: 0.02 },
  },
  {
    id: 'uferstadt',
    name: tr('TSV 1898 Uferstadt', "Bankside 1898"),
    short: tr('TSV', 'B98'),
    venue: 'sportplatz',
    kit: { shirt: 0x2e8b57, shorts: 0xf2efe6, socks: 0x2e8b57, pattern: 'ringel', second: 0xf2efe6 },
    keeperKit: { shirt: 0x6a2c8c, shorts: 0x1c1c1c, socks: 0x6a2c8c },
    tiers: { ok: 0.15, gut: 0.38, stark: 0.33, dorfstar: 0.11, superstar: 0.03 },
  },
];

// Bezirksliga: 11 gegen 11 auf dem Großfeld, mit Abseits – hier wird Geld bezahlt.
export const BZ_CLUBS = [
  {
    id: 'hafen',
    name: tr('FC Hafen 1905', "Harbour FC 1905"),
    short: tr('FCH', 'HFC'),
    venue: 'grossfeld',
    kit: { shirt: 0x1d3b6e, shorts: 0xf2efe6, socks: 0x1d3b6e, pattern: 'streifen', second: 0xf2efe6 },
    keeperKit: { shirt: 0xe0b020, shorts: 0x1c1c1c, socks: 0xe0b020 },
    tiers: { ok: 0.04, gut: 0.24, stark: 0.4, dorfstar: 0.23, superstar: 0.08, legende: 0.01 },
  },
  {
    id: 'borussia',
    name: tr('Borussia Kanalstadt', "Canaltown Borough"),
    short: tr('BKS', 'CTB'),
    venue: 'grossfeld',
    kit: { shirt: 0xe0c020, shorts: 0x1c1c1c, socks: 0xe0c020, pattern: 'brustring', second: 0x1c1c1c },
    keeperKit: { shirt: 0x2e8b57, shorts: 0x1c1c1c, socks: 0x2e8b57 },
    tiers: { ok: 0.05, gut: 0.27, stark: 0.4, dorfstar: 0.21, superstar: 0.07 },
  },
  {
    id: 'sportfreunde',
    name: tr('Sportfreunde Werftstraße', "Shipyard Lane Social"),
    short: tr('SFW', 'SLS'),
    venue: 'grossfeld',
    kit: { shirt: 0x2e8b57, shorts: 0x2e8b57, socks: 0xf2efe6, pattern: 'schulter', second: 0xf2efe6 },
    keeperKit: { shirt: 0xc8352f, shorts: 0x1c1c1c, socks: 0xc8352f },
    tiers: { ok: 0.07, gut: 0.3, stark: 0.38, dorfstar: 0.19, superstar: 0.06 },
  },
  {
    id: 'olympia',
    name: tr('SC Olympia Neustadt', "Newtown Olympic"),
    short: tr('SCO', 'NTO'),
    venue: 'grossfeld',
    kit: { shirt: 0xf2efe6, shorts: 0x1d3b6e, socks: 0xf2efe6, pattern: 'schaerpe', second: 0x1d3b6e },
    keeperKit: { shirt: 0xe8742a, shorts: 0x1c1c1c, socks: 0xe8742a },
    tiers: { ok: 0.07, gut: 0.3, stark: 0.38, dorfstar: 0.19, superstar: 0.06 },
  },
  {
    id: 'alemannia',
    name: tr('SV Alemannia Deichtor', "Dykegate Alliance"),
    short: tr('SVA', 'DGA'),
    venue: 'grossfeld',
    kit: { shirt: 0xb02a2a, shorts: 0xf2efe6, socks: 0xb02a2a, pattern: 'karo', second: 0xf2efe6 },
    keeperKit: { shirt: 0x2f6fb5, shorts: 0x1c1c1c, socks: 0x2f6fb5 },
    tiers: { ok: 0.05, gut: 0.27, stark: 0.4, dorfstar: 0.21, superstar: 0.07 },
  },
];

// Stufen 6–8 (Ligenpyramide nach oben, vom Nutzer gewünscht 2026-10-29): 7. Liga (Landesliga), 6. Liga (Verbandsliga) und
// Oberliga (5. Liga). Die Kadermischungen sind HERGELEITET, nicht gemessen (Nutzerentscheid 2026-10-29): gleichmäßig
// zwischen der Bezirksliga (BZ_CLUBS, Stärke der besten 11 ≈ 68,9) und der Oberliga des Landespokals (OBERLIGA ≈ 74,0)
// verteilt – Stufe 6 bei einem Drittel, Stufe 7 bei zwei Dritteln des Abstands (geprüft in tests/pyramid.test.js).
const club = (id, de, en, short, kit, keeper, tiers) => ({ id, name: tr(de, en), short: tr(short[0], short[1]), venue: 'grossfeld', kit, keeperKit: { shirt: keeper, shorts: 0x1c1c1c, socks: keeper }, tiers });
const L6 = { ok: 0.03, gut: 0.22, stark: 0.4, dorfstar: 0.25, superstar: 0.1 };
const L7 = { ok: 0.02, gut: 0.17, stark: 0.4, dorfstar: 0.28, superstar: 0.12, legende: 0.01 };
const vary = (t, d) => Object.fromEntries(Object.entries(t).map(([k, w]) => [k, +(w + (k === 'stark' ? -d : k === 'gut' ? d : 0)).toFixed(2)])); // etwas Streuung je Verein

// Landesliga (Stufe 6): die drei Landesligisten des Bezirkspokals (bisher in pokal.js) und neue Vereine.
export const LL_CLUBS = [
  club('ll-westfalia', 'SC Westfalia Kanalstadt', 'Canal Town Westfield', ['SCW', 'CTW'], { shirt: 0xf2efe6, shorts: 0x1c1c1c, socks: 0xf2efe6, pattern: 'uni', second: 0x1c1c1c }, 0x3fa05a, L6),
  club('ll-viktoria', 'Viktoria Hafenstadt 1911', 'Harbour City Victoria 1911', ['VHS', 'HCV'], { shirt: 0x6b2a8a, shorts: 0xf2efe6, socks: 0x6b2a8a, pattern: 'uni', second: 0xf2efe6 }, 0xe0b020, vary(L6, 0.03)),
  club('ll-rotweiss', 'Rot-Weiß Oberkanal', 'Upper Canal Red & White', ['RWO', 'UCR'], { shirt: 0xc0392b, shorts: 0xf2efe6, socks: 0xc0392b, pattern: 'uni', second: 0xf2efe6 }, 0x1f3a6b, vary(L6, 0.05)),
  club('ll-schleusenau', 'SV Schleusenau 1926', 'Lockford 1926', ['SSA', 'LKF'], { shirt: 0x2a6f97, shorts: 0x2a6f97, socks: 0xf2efe6, pattern: 'chevron', second: 0xf2efe6 }, 0xe8742a, vary(L6, -0.02)),
  club('ll-pegelturm', 'FC Pegelturm', 'Gauge Tower FC', ['PGT', 'GTF'], { shirt: 0x8a5a2b, shorts: 0xf2efe6, socks: 0x8a5a2b, pattern: 'streifen', second: 0xf2efe6 }, 0x2e8b57, vary(L6, 0.02)),
];
// Verbandsliga (Stufe 7).
export const VL_CLUBS = [
  club('vl-dueker', 'SC Düker 07', 'Culvert SC 07', ['SCD', 'CSC'], { shirt: 0x3b4a8f, shorts: 0xf2efe6, socks: 0x3b4a8f, pattern: 'schulter', second: 0xf2efe6 }, 0xe0b020, L7),
  club('vl-ankerplatz', 'FSV Ankerplatz', 'Anchor Square FSV', ['FSA', 'ASF'], { shirt: 0xd9822b, shorts: 0x1f2a44, socks: 0xd9822b, pattern: 'uni', second: 0x1f2a44 }, 0x6a2c8c, vary(L7, 0.02)),
  club('vl-fischmarkt', 'SpVgg Fischmarkt', 'Fish Market Athletic', ['SFM', 'FMA'], { shirt: 0x4f9da6, shorts: 0x4f9da6, socks: 0xf2efe6, pattern: 'ringel', second: 0xf2efe6 }, 0xc8352f, vary(L7, 0.04)),
  club('vl-wehrdamm', 'TuS Wehrdamm 1897', 'Weir Dam 1897', ['TWD', 'WDA'], { shirt: 0x7a1f3d, shorts: 0xf2efe6, socks: 0x7a1f3d, pattern: 'brustring', second: 0xf2efe6 }, 0x3fa05a, vary(L7, -0.02)),
  club('vl-leuchtfeuer', 'FC Leuchtfeuer Kanalstadt', 'Beacon Canal Town', ['FLK', 'BCT'], { shirt: 0xe3c35a, shorts: 0x2a3b66, socks: 0xe3c35a, pattern: 'schaerpe', second: 0x2a3b66 }, 0x2f6fb5, vary(L7, 0.01)),
];
// Oberliga (Stufe 8): die vier Oberligisten des Landespokals (bundespokal.js) und ein neuer Verein.
export const OL_CLUBS = [
  ...OBERLIGA.map((d) => ({ ...d, venue: 'grossfeld', kit: { ...d.kit, second: d.kit.shorts } })),
  club('ol-hafenkrone', 'SV Hafenkrone 1912', 'Harbour Crown 1912', ['SHK', 'HCR'], { shirt: 0x1f5f5b, shorts: 0xe3c35a, socks: 0x1f5f5b, pattern: 'nadel', second: 0xe3c35a }, 0xc0392b, OBERLIGA[0].tiers),
];

// Profiligen (Konzept Profiligen, Nutzerentscheid 2026-11-05, nur neue Karrieren): Regionalliga (Stufe 9, 4. Liga) und 3. Liga
// (Stufe 10). Erfundene Vereine. Die Kadermischung bestimmt im Stärkemodell 3 nur die Rangfolge in der Liga (career.js clubNiveaus).
const P9 = { ok: 0.02, gut: 0.15, stark: 0.38, dorfstar: 0.3, superstar: 0.14, legende: 0.01 };
const P10 = { ok: 0.01, gut: 0.12, stark: 0.36, dorfstar: 0.32, superstar: 0.17, legende: 0.02 };
export const RL_CLUBS = [
  club('rl-hafenstern', 'SV Hafenstern 1909', 'Harbour Star 1909', ['SHS', 'HST'], { shirt: 0x1f3a6b, shorts: 0xf2efe6, socks: 0x1f3a6b, pattern: 'brustring', second: 0xf2efe6 }, 0xe0b020, P9),
  club('rl-kranwerk', 'Eintracht Kranwerk', 'Craneworks United', ['EKW', 'CWU'], { shirt: 0xc8352f, shorts: 0x1c1c1c, socks: 0xc8352f, pattern: 'streifen', second: 0x1c1c1c }, 0x2e8b57, vary(P9, 0.03)),
  club('rl-lotsenhaus', 'FC Lotsenhaus', 'Pilot House FC', ['FCL', 'PHF'], { shirt: 0x2a6f97, shorts: 0x2a6f97, socks: 0xf2efe6, pattern: 'uni', second: 0xf2efe6 }, 0xd9822b, vary(P9, -0.02)),
  club('rl-dockland', 'SpVgg Dockland 1921', 'Dockland 1921', ['SDL', 'DKL'], { shirt: 0x5a6e2f, shorts: 0xe3c35a, socks: 0x5a6e2f, pattern: 'schaerpe', second: 0xe3c35a }, 0x6b2a8a, vary(P9, 0.05)),
  club('rl-sturmflut', 'VfL Sturmflut', 'Storm Tide VfL', ['VSF', 'STV'], { shirt: 0x3b4a8f, shorts: 0xf2efe6, socks: 0x3b4a8f, pattern: 'karo', second: 0xf2efe6 }, 0xc0392b, vary(P9, 0.01)),
];
export const DL_CLUBS = [
  club('dl-kanalstadt', '1. FC Kanalstadt', 'Canal Town 1st FC', ['FKS', 'CT1'], { shirt: 0xb02a2a, shorts: 0xf2efe6, socks: 0xb02a2a, pattern: 'uni', second: 0xf2efe6 }, 0x1c1c1c, P10),
  club('dl-nordmole', 'Borussia Nordmole', 'North Pier Borussia', ['BNM', 'NPB'], { shirt: 0xe3c35a, shorts: 0x1c1c1c, socks: 0xe3c35a, pattern: 'uni', second: 0x1c1c1c }, 0x2f6fb5, vary(P10, 0.03)),
  club('dl-werfthafen', 'SC Werfthafen 05', 'Shipyard Harbour 05', ['SWH', 'SH5'], { shirt: 0x1f5f5b, shorts: 0xf2efe6, socks: 0x1f5f5b, pattern: 'schulter', second: 0xf2efe6 }, 0xe8742a, vary(P10, -0.02)),
  club('dl-schleuse', 'Fortuna Schleusenstadt', 'Lock Town Fortune', ['FSS', 'LTF'], { shirt: 0xf2efe6, shorts: 0x6a2c8c, socks: 0x6a2c8c, pattern: 'haelften', second: 0x6a2c8c }, 0x3fa05a, vary(P10, 0.05)),
  club('dl-deichtor', 'TSV 1862 Deichtor', 'Dyke Gate 1862', ['TDT', 'DG2'], { shirt: 0x4fa3e0, shorts: 0xf2efe6, socks: 0x4fa3e0, pattern: 'ringel', second: 0xf2efe6 }, 0xc8352f, vary(P10, 0.01)),
];

// 2. Liga (Stufe 11) und 1. Liga (Stufe 12), Nutzerentscheid 2026-11-05 („direkt 1. und 2. Liga erstellen“). Erfundene Vereine.
const P11 = { ok: 0.01, gut: 0.1, stark: 0.34, dorfstar: 0.33, superstar: 0.2, legende: 0.02 };
const P12 = { ok: 0, gut: 0.08, stark: 0.32, dorfstar: 0.34, superstar: 0.23, legende: 0.03 };
export const ZL_CLUBS = [
  club('zl-sturmhafen', 'FC Sturmhafen 1902', 'Storm Harbour 1902', ['FSH', 'SH2'], { shirt: 0x1f3a6b, shorts: 0x1f3a6b, socks: 0xf2efe6, pattern: 'vbrust', second: 0xf2efe6 }, 0xc8352f, P11),
  club('zl-kaiserkai', 'SV Kaiserkai', 'Emperor Quay SV', ['SKK', 'EQS'], { shirt: 0xf2efe6, shorts: 0x1c1c1c, socks: 0xf2efe6, pattern: 'mittelstreifen', second: 0x1c1c1c }, 0x2f6fb5, vary(P11, 0.03)),
  club('zl-moorbrueck', 'VfB Moorbrück', 'Moorbridge VfB', ['VMB', 'MBV'], { shirt: 0x3a7d44, shorts: 0xf2efe6, socks: 0x3a7d44, pattern: 'streifen', second: 0xf2efe6 }, 0xd9822b, vary(P11, -0.02)),
  club('zl-salzwerk', 'Eintracht Salzwerk', 'Saltworks United', ['ESW', 'SWU'], { shirt: 0x8a1c2b, shorts: 0xf2efe6, socks: 0x8a1c2b, pattern: 'schulter', second: 0xf2efe6 }, 0x3fa05a, vary(P11, 0.05)),
  club('zl-fischmarkt', 'SC Fischmarkt 07', 'Fish Market 07', ['SFM', 'FM7'], { shirt: 0x2a6f97, shorts: 0xe3c35a, socks: 0x2a6f97, pattern: 'ringel', second: 0xe3c35a }, 0x6b2a8a, vary(P11, 0.01)),
];
export const BL_CLUBS = [
  club('bl-nordstern', 'FC Nordstern 1888', 'North Star 1888', ['FNS', 'NS8'], { shirt: 0xc0392b, shorts: 0xf2efe6, socks: 0xc0392b, pattern: 'uni', second: 0xf2efe6 }, 0x1f3a6b, P12),
  club('bl-kogge', 'SV Kogge 1910', 'Cog 1910', ['SVK', 'C10'], { shirt: 0x1c1c1c, shorts: 0x1c1c1c, socks: 0xe3c35a, pattern: 'streifen', second: 0xe3c35a }, 0xc8352f, vary(P12, 0.03)),
  club('bl-brueckenstadt', 'Rot-Weiß Brückenstadt', 'Bridge Town Red & White', ['RWB', 'BTR'], { shirt: 0xf2efe6, shorts: 0xc0392b, socks: 0xc0392b, pattern: 'diagonal', second: 0xc0392b }, 0x2e8b57, vary(P12, -0.02)),
  club('bl-ankerplatz', 'Ankerplatz 04', 'Anchor Square 04', ['AP4', 'AS4'], { shirt: 0x2b4fa8, shorts: 0xf2efe6, socks: 0x2b4fa8, pattern: 'brustring', second: 0xf2efe6 }, 0xe8742a, vary(P12, 0.05)),
  club('bl-wellenbrecher', 'VfL Wellenbrecher', 'Breakwater VfL', ['VWB', 'BWV'], { shirt: 0x4fa3e0, shorts: 0x1f2a44, socks: 0x4fa3e0, pattern: 'haelften', second: 0x1f2a44 }, 0xe0b020, vary(P12, 0.01)),
];

// Zwei weitere Vereine je Liga für die große Staffel (8 Teams, 14 Spieltage).
export const EXTRA_CLUBS = {
  1: [
    {
      id: 'grillchill',
      name: tr('Grill & Chill 09', "Grill & Chill 09"),
      short: tr('G09', 'G09'),
      venue: 'hinterhof',
      kit: { shirt: 0x1c1c1c, shorts: 0x1c1c1c, socks: 0xe8742a, pattern: 'brustring', second: 0xe8742a },
      keeperKit: { shirt: 0x4fa3e0, shorts: 0x1c1c1c, socks: 0x4fa3e0 },
      tiers: { ok: 0.62, gut: 0.3, stark: 0.07, dorfstar: 0.01 },
    },
    {
      id: 'intermailand',
      name: tr('SV Mühlenstraße 04', "Millbrook Road Athletic"),
      short: tr('SMS', 'MRA'),
      venue: 'parkplatz',
      kit: { shirt: 0x1d3b6e, shorts: 0x1c1c1c, socks: 0x1d3b6e, pattern: 'streifen', second: 0x1c1c1c },
      keeperKit: { shirt: 0xe0b020, shorts: 0x1c1c1c, socks: 0xe0b020 },
      tiers: { ok: 0.5, gut: 0.36, stark: 0.12, dorfstar: 0.02 },
    },
  ],
  2: [
    {
      id: 'brueckenfeld',
      name: tr('SC Rot-Weiß Brückenfeld', "Bridgefield Red Star"),
      short: tr('RWB', 'BRS'),
      venue: 'rasenplatz',
      kit: { shirt: 0xc8352f, shorts: 0xf2efe6, socks: 0xf2efe6, pattern: 'haelften', second: 0xf2efe6 },
      keeperKit: { shirt: 0x1c1c1c, shorts: 0x1c1c1c, socks: 0x1c1c1c },
      tiers: { ok: 0.4, gut: 0.38, stark: 0.18, dorfstar: 0.04 },
    },
    {
      id: 'kanalhafen',
      name: tr('FV Kanalhafen 1920', "Canal Basin 1920"),
      short: tr('FVK', 'CB20'),
      venue: 'ascheplatz',
      kit: { shirt: 0x4fa3e0, shorts: 0x1d2b44, socks: 0x4fa3e0, pattern: 'ringel', second: 0xf2efe6 },
      keeperKit: { shirt: 0xe8742a, shorts: 0x1c1c1c, socks: 0xe8742a },
      tiers: { ok: 0.42, gut: 0.38, stark: 0.16, dorfstar: 0.04 },
    },
  ],
  3: [
    {
      id: 'deichwacht',
      name: tr('VfL Deichwacht', "Seawall Sporting"),
      short: tr('VFL', 'SWS'),
      venue: 'rasenplatz',
      kit: { shirt: 0x2e8b57, shorts: 0xf2efe6, socks: 0x2e8b57, pattern: 'schaerpe', second: 0xf2efe6 },
      keeperKit: { shirt: 0x6a2c8c, shorts: 0x1c1c1c, socks: 0x6a2c8c },
      tiers: { ok: 0.3, gut: 0.4, stark: 0.23, dorfstar: 0.06, superstar: 0.01 },
    },
    {
      id: 'postsv',
      name: tr('Post SV Oststadt', "Eastgate Royal Mail"),
      short: tr('PSV', 'ERM'),
      venue: 'ascheplatz',
      kit: { shirt: 0xe0c020, shorts: 0x1d3b6e, socks: 0x1d3b6e, pattern: 'schulter', second: 0x1d3b6e },
      keeperKit: { shirt: 0x2e8b57, shorts: 0x1c1c1c, socks: 0x2e8b57 },
      tiers: { ok: 0.33, gut: 0.41, stark: 0.2, dorfstar: 0.06 },
    },
  ],
  4: [
    {
      id: 'pumpwerk',
      name: tr('DJK Grün-Weiß Pumpwerk', "Pumphouse Greens"),
      short: tr('DJK', 'PHG'),
      venue: 'sportplatz',
      kit: { shirt: 0x2e8b57, shorts: 0x1c1c1c, socks: 0xf2efe6, pattern: 'seiten', second: 0xf2efe6 },
      keeperKit: { shirt: 0xc8352f, shorts: 0x1c1c1c, socks: 0xc8352f },
      tiers: { ok: 0.18, gut: 0.4, stark: 0.3, dorfstar: 0.1, superstar: 0.02 },
    },
    {
      id: 'treidelpfad',
      name: tr('VfL Treidelpfad 08', "Towpath Wanderers 08"),
      short: tr('V08', 'TW08'),
      venue: 'sportplatz',
      kit: { shirt: 0xe0c020, shorts: 0x1c1c1c, socks: 0xe0c020, pattern: 'schulter', second: 0x1c1c1c },
      keeperKit: { shirt: 0x2f6fb5, shorts: 0x1c1c1c, socks: 0x2f6fb5 },
      tiers: { ok: 0.15, gut: 0.38, stark: 0.33, dorfstar: 0.11, superstar: 0.03 },
    },
  ],
  5: [
    {
      id: 'lotsen',
      name: tr('TuS Lotsenhaus', "Pilot House Rovers"),
      short: tr('TUL', 'PHR'),
      venue: 'grossfeld',
      kit: { shirt: 0x6a2c8c, shorts: 0xf2efe6, socks: 0x6a2c8c, pattern: 'nadel', second: 0xf2efe6 },
      keeperKit: { shirt: 0xe0b020, shorts: 0x1c1c1c, socks: 0xe0b020 },
      tiers: { ok: 0.07, gut: 0.3, stark: 0.38, dorfstar: 0.19, superstar: 0.06 },
    },
    {
      id: 'fortunadeich',
      name: tr('Fortuna Deichhausen', "Dykehouse Fortune"),
      short: tr('FOR', 'DHF'),
      venue: 'grossfeld',
      kit: { shirt: 0xc8352f, shorts: 0x1c1c1c, socks: 0xc8352f, pattern: 'haelften', second: 0x1c1c1c },
      keeperKit: { shirt: 0x2e8b57, shorts: 0x1c1c1c, socks: 0x2e8b57 },
      tiers: { ok: 0.05, gut: 0.27, stark: 0.4, dorfstar: 0.21, superstar: 0.07 },
    },
  ],
  6: [
    club('ll-kranhof', 'TSV Kranhof', 'Cranehall TSV', ['TKH', 'CHT'], { shirt: 0x5a6e2f, shorts: 0xf2efe6, socks: 0x5a6e2f, pattern: 'haelften', second: 0xf2efe6 }, 0xe0b020, vary(L6, 0.04)),
    club('ll-bojenwerder', 'VfB Bojenwerder', 'Buoy Island VfB', ['VBW', 'BIV'], { shirt: 0xf2efe6, shorts: 0x7a1f3d, socks: 0x7a1f3d, pattern: 'karo', second: 0x7a1f3d }, 0x2f6fb5, vary(L6, -0.01)),
  ],
  7: [
    club('vl-kaimauer', 'SV Kaimauer', 'Quay Wall SV', ['SKM', 'QWS'], { shirt: 0x2b2b5e, shorts: 0xd9822b, socks: 0x2b2b5e, pattern: 'streifen', second: 0xd9822b }, 0x3fa05a, vary(L7, 0.03)),
    club('vl-moewenberg', 'VfR Möwenberg', 'Gullhill Rovers', ['VMB', 'GHR'], { shirt: 0x9bb7d4, shorts: 0x1c1c1c, socks: 0x9bb7d4, pattern: 'uni', second: 0x1c1c1c }, 0xc8352f, vary(L7, -0.01)),
  ],
  8: [
    club('ol-werftring', 'FC Werftring', 'Dockring FC', ['FWR', 'DRF'], { shirt: 0x6e2f5a, shorts: 0xf2efe6, socks: 0x6e2f5a, pattern: 'schulter', second: 0xf2efe6 }, 0xe8742a, OBERLIGA[1].tiers),
    club('ol-deichgraf', 'TSV Deichgraf', 'Dyke Reeve TSV', ['TDG', 'DRT'], { shirt: 0x3a7d44, shorts: 0x3a7d44, socks: 0xf2efe6, pattern: 'ringel', second: 0xf2efe6 }, 0x6b2a8a, OBERLIGA[2].tiers),
  ],
  9: [
    club('rl-ankerwerk', 'SV Ankerwerk', 'Anchorworks SV', ['SAW', 'AWS'], { shirt: 0x7a1f3d, shorts: 0xf2efe6, socks: 0x7a1f3d, pattern: 'chevron', second: 0xf2efe6 }, 0xe0b020, vary(P9, 0.02)),
    club('rl-moewenkai', 'FSV Möwenkai', 'Gull Quay FSV', ['FMK', 'GQF'], { shirt: 0x9bb7d4, shorts: 0x1f2a44, socks: 0x9bb7d4, pattern: 'uni', second: 0x1f2a44 }, 0xc8352f, vary(P9, -0.01)),
  ],
  10: [
    club('dl-bojenhof', 'Rot-Weiß Bojenhof', 'Buoy Yard Red & White', ['RWH', 'BYR'], { shirt: 0xc0392b, shorts: 0xf2efe6, socks: 0xf2efe6, pattern: 'brustring', second: 0xf2efe6 }, 0x1f3a6b, vary(P10, 0.02)),
    club('dl-seewarte', 'SpVgg Seewarte', 'Sea Watch Athletic', ['SSW', 'SWA'], { shirt: 0x2b2b5e, shorts: 0xd9822b, socks: 0x2b2b5e, pattern: 'streifen', second: 0xd9822b }, 0x3fa05a, vary(P10, -0.01)),
  ],
  11: [
    club('zl-lotsenturm', 'TuS Lotsenturm', 'Pilot Tower TuS', ['TLT', 'PTT'], { shirt: 0xe8742a, shorts: 0x1c1c1c, socks: 0xe8742a, pattern: 'uni', second: 0x1c1c1c }, 0x2f6fb5, vary(P11, 0.02)),
    club('zl-reederei', 'SpVgg Reederei', 'Shipowners Athletic', ['SRD', 'SOA'], { shirt: 0x5a6e2f, shorts: 0xf2efe6, socks: 0x5a6e2f, pattern: 'nadel', second: 0xf2efe6 }, 0xc0392b, vary(P11, -0.01)),
  ],
  12: [
    club('bl-seemoewe', 'TSG Seemöwe', 'Seagull TSG', ['TSM', 'SGT'], { shirt: 0x1f5f5b, shorts: 0xf2efe6, socks: 0x1f5f5b, pattern: 'schaerpe', second: 0xf2efe6 }, 0xd9822b, vary(P12, 0.02)),
    club('bl-dreimast', 'Union Dreimast', 'Three-Master Union', ['UDM', 'TMU'], { shirt: 0x6a2c8c, shorts: 0xf2efe6, socks: 0x6a2c8c, pattern: 'karo', second: 0xf2efe6 }, 0xe0b020, vary(P12, -0.01)),
  ],
};

export const leagueClubs = (league, size = 6) => [...league.clubs, ...(size === 8 ? EXTRA_CLUBS[league.level] ?? [] : [])];

export const MAX_LEVEL = 8; // oberste Stufe alter Spielstände
// Profiligen: Karrieren mit career.pro reichen bis zur 1. Liga (Stufe 12; 2. und 1. Liga seit 2026-11-05).
export const PRO_MAX_LEVEL = 12;
export const maxLevel = (career) => (career?.pro ? PRO_MAX_LEVEL : MAX_LEVEL);

export const LEAGUES = {
  1: { level: 1, name: LEAGUE_NAME, referee: false, format: null, humanVenue: 'hinterhof', clubs: AI_CLUBS, squadShape: 'small', maxSquad: 12, derby: { club: 'kanal', name: tr('Kanal-Derby', 'Canal Derby') } },
  2: { level: 2, name: tr('Kreisklasse C Kanalbezirk', 'Canal District Division Three'), referee: true, format: 7, humanVenue: 'rasenplatz', clubs: KC_CLUBS, squadShape: 'large', maxSquad: 16, derby: { club: 'bwk', name: tr('Bezirks-Derby', 'District Derby') } },
  3: { level: 3, name: tr('Kreisklasse B Kanalbezirk', 'Canal District Division Two'), referee: true, format: 7, humanVenue: 'rasenplatz', clubs: KB_CLUBS, squadShape: 'large', maxSquad: 16, derby: { club: 'viktoria', name: tr('Stadtderby', 'City Derby') } },
  4: { level: 4, name: tr('Kreisliga A Kanalbezirk', 'Canal District Premier Division'), referee: true, format: 9, humanVenue: 'sportplatz', clubs: KA_CLUBS, squadShape: 'xl', maxSquad: 18, derby: { club: 'wacker', name: tr('Kanal-Klassiker', 'Canal Classic') } },
  5: { level: 5, name: tr('Bezirksliga Kanal', 'County Senior League'), referee: true, format: 11, humanVenue: 'grossfeld', clubs: BZ_CLUBS, squadShape: 'xxl', maxSquad: 22, derby: { club: 'hafen', name: tr('Hafen-Derby', 'Harbour Derby') } },
  6: { level: 6, name: tr('Landesliga Staffel Kanal', 'Regional League Canal Group'), referee: true, format: 11, humanVenue: 'grossfeld', clubs: LL_CLUBS, squadShape: 'xxl', maxSquad: 22, derby: { club: 'll-westfalia', name: tr('Kanalstadt-Derby', 'Canal Town Derby') } },
  7: { level: 7, name: tr('Verbandsliga', 'State League'), referee: true, format: 11, humanVenue: 'grossfeld', clubs: VL_CLUBS, squadShape: 'xxl', maxSquad: 22, derby: { club: 'vl-leuchtfeuer', name: tr('Leuchtfeuer-Derby', 'Beacon Derby') } },
  8: { level: 8, name: tr('Oberliga', 'Regional Premier League'), referee: true, format: 11, humanVenue: 'grossfeld', clubs: OL_CLUBS, squadShape: 'xxl', maxSquad: 22, derby: { club: 'ol-oberhafen', name: tr('Oberhafen-Derby', 'Upper Harbour Derby') } },
  9: { level: 9, name: tr('Regionalliga', 'Regional League'), referee: true, format: 11, humanVenue: 'grossfeld', clubs: RL_CLUBS, squadShape: 'xxl', maxSquad: 24, pro: true, derby: { club: 'rl-hafenstern', name: tr('Hafenstern-Derby', 'Harbour Star Derby') } },
  10: { level: 10, name: tr('3. Liga', 'Third Division'), referee: true, format: 11, humanVenue: 'grossfeld', clubs: DL_CLUBS, squadShape: 'xxl', maxSquad: 26, pro: true, derby: { club: 'dl-kanalstadt', name: tr('Kanalstadt-Klassiker', 'Canal Town Classic') } },
  11: { level: 11, name: tr('2. Liga', 'Second Division'), referee: true, format: 11, humanVenue: 'grossfeld', clubs: ZL_CLUBS, squadShape: 'xxl', maxSquad: 28, pro: true, derby: { club: 'zl-sturmhafen', name: tr('Sturmhafen-Derby', 'Storm Harbour Derby') } },
  12: { level: 12, name: tr('1. Liga', 'First Division'), referee: true, format: 11, humanVenue: 'grossfeld', clubs: BL_CLUBS, squadShape: 'xxl', maxSquad: 30, pro: true, derby: { club: 'bl-nordstern', name: tr('Nordstern-Klassiker', 'North Star Classic') } },
};
