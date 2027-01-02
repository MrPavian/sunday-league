// Pokale im K.-o.-System, unter der Woche zwischen den Ligaspieltagen.
// Kreispokal: ab der Kreisklasse C (Stufe 2), 16 Vereine aus allen Kreisligen. Bezirkspokal: in der
// Bezirksliga – oder für den Kreispokalsieger der Vorsaison ab Kreisliga A –, 8 Vereine.
// Landespokal: für den Bezirkspokalsieger der Vorsaison (ab Kreisliga A), 8 Vereine mit Landes- und Oberligisten.
// Überregionaler Pokal (BUND_NAME): für den Landespokalsieger der Vorsaison. Sechs Runden (samstags) gegen fiktive
// Zweit- und Erstligisten; jede Niederlage beendet den Wettbewerb (siehe bundRoundEnd).
// Regeln wie in vielen Kreisen (z. B. Durchführungsbestimmungen Kreispokal Pforzheim 2025/26, FVN):
// Heimrecht hat der klassentiefere Verein, sonst der zuerst gezogene; steht es nach der regulären
// Spielzeit unentschieden, folgt standardmäßig direkt Elfmeterschießen (manche Kreise spielen erst
// Verlängerung) – MATCH.pokalExtra schaltet auf Verlängerung (ein Drittel der Spielzeit), dann Elfmeterschießen.
// Gespielt wird im Format des Gastgebers: Wer als Bezirksligist zum Kreisklassen-Verein muss, spielt 7 gegen 7.
import { num, tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { PRO_TARGET, slopeAt, techShare, TOP_NIVEAU } from '../sim/niveau.js';
import { createMatch, EXTRA_SHARE, MATCH, matchDuration, setVenueHome } from '../sim/match.js';
import { BUND_PITCHES, PITCHES } from '../sim/pitch.js';
import { shootoutScore } from '../sim/shootout.js';
import { LEAGUES, MAX_LEVEL } from './clubs.js';
import { getPool, humanClub, playerOf, proMap, resolveKits, seasonOver, squadPicker, SQUAD_SHAPES, takenIndices, teamForMatch } from './career.js';
import { isCoach } from './personal.js';
import { adjustMood } from './events.js';
import { BUND_AWAY, BUND_ERST, LEVEL_PROFI, BUND_NAME, BUND_PRIZE, BUND_PRIZE_UNIT_MAX, BUND_PRIZE_WINNER, BUND_ROUND_NAMES, BUND_SPONSOR, BUND_TEXT, BUND_VENUES, FIELD_AMATEURS, FIELD_PROS, FIELD_STRENGTH, OBERLIGA, PROFI_ATTRS, PROFI_KLASSEN, PROFIS } from './bundespokal.js';
import { adjustFitness, afterMatchFitness, fitnessOf, MATCH_COST } from './fitness.js';
import { applyReferee, recordReferee } from './referees.js';
import { applyCards } from './suspensions.js';
import { bundVenueAutoResolve } from './bundevents.js';
import { book, homeUnit, matchFinances } from './finances.js';
import { chronicle, yearOf } from './sagas.js';
import { adjustRel, shirtSponsor } from './sponsors.js';
import { applyWeather } from './weather.js';
import { defStrength, membersOf, tierPower } from './pyramid.js';
import { CUP_QUAL, EURO_KINDS, EURO_NAMES } from './europadata.js';
import { advanceEuro, euroHumanTie, euroWhen, prepareEuroMatch, recordEuroResult, slotName } from './europa.js';
import { turfOf } from './kunstrasen.js';

// Zufallssalze je Pokal (kreis/bezirk wie vor Einführung der übrigen Pokale, damit alte Auslosungen gleich bleiben):
// [Teilnehmer, Auslosung, Spiel, Rundenabschluss].
const SALT = { kreis: [11, 3, 1, 7], bezirk: [23, 5, 2, 13], land: [37, 17, 3, 19], bund: [41, 19, 4, 23] };
// Bundespokal – Länge: sechs Runden (BUND_ROUND_NAMES) gegen Profis; die Runde nach dem Sieg wird sofort neu gelost.
// Den Heimvorteil gibt das Los (BUND_AWAY), den Spielort bei Heimspielen das Ereignis bund_spielort (bundevents.js).
// Die übrigen Paarungen der Runde rechnet das schnelle Modell (quickTie); der Rundenabschluss steht in bundRoundEnd.
export const POKALE = {
  kreis: { name: tr('Kreispokal', 'District Cup'), size: 16, slots: [0.2, 0.4, 0.62, 0.85] },
  bezirk: { name: tr('Bezirkspokal', 'County Cup'), size: 8, slots: [0.3, 0.55, 0.78] },
  land: { name: tr('Landespokal', 'State Cup'), size: 8, slots: [0.35, 0.58, 0.8] },
  bund: { name: BUND_NAME, size: 64, rounds: 6, slots: [0.08, 0.22, 0.38, 0.54, 0.7, 0.88], saturday: true },
  // Europapokal (europa.js): eigener Ablauf mit Ligaphase und Hin- und Rückspielen, dienstags und donnerstags.
  ...Object.fromEntries(EURO_KINDS.map((k) => [k, { name: EURO_NAMES[k], size: 36, euro: true }])),
  esc: { name: EURO_NAMES.esc, size: 2, euro: true }, // Supercup (europa.js startSuper): ein Spiel am Mittwoch der ersten Woche
};
const isEuroKind = (kind) => !!POKALE[kind]?.euro;
const KINDS = ['kreis', 'bezirk', 'land', 'bund'];
export const POKAL_KINDS = KINDS;
// Wann wird gespielt? Pokale unter der Woche (Flutlicht), der überregionale Pokal am Samstag vor dem Ligaspieltag.
export const pokalWhen = (kind, day = null) => (isEuroKind(kind) ? euroWhen(day) : POKALE[kind].saturday ? tr('Samstag, 15:30 Uhr', 'Saturday, 3:30pm') : tr('Mittwoch, 19:30 Uhr', 'Wednesday, 7:30pm'));

// Prämie des Hauptsponsors (Trikotsponsor) für Pokalerfolge, als Vielfaches seines Saisonziel-Bonus (s.bonus).
// Herleitung: Der Bonus (makeOffer in sponsors.js: 40–80 € × Liga-Maßstab 1…6) ist das, was der Sponsor für ein
// erfülltes Saisonziel zahlt – also für eine ganze erfolgreiche Saison. Ein Pokalsieg ist ein einzelner, seltenerer
// Erfolg: Kreispokal (4 Siege nötig) ≈ ein Saisonziel (×1), Bezirkspokal ×1,5, Landespokal ×2. Der Einzug des
// Amateurs in die zweite Runde des überregionalen Pokals (Sieg über einen Profi, Chance gemessen unter 10 %) ist
// das Seltenste: ×3. So wächst die Prämie mit der Liga wie die übrigen Sponsorenzahlungen und bleibt immer in
// derselben Größenordnung wie das, was der Vertrag sonst hergibt (kein fester Eurobetrag aus der Luft).
export const PRAEMIE = { kreis: 1, bezirk: 1.5, land: 2, bund: 3 };
export function sponsorPraemie(c, kind, mult = PRAEMIE[kind]) {
  const s = shirtSponsor(c) ?? [...(c.sponsors ?? [])].sort((a, b) => b.weekly - a.weekly)[0] ?? null;
  return s ? { sponsor: s, amount: Math.round(s.bonus * mult) } : null;
}

const LEVEL_VENUE = (level) => LEAGUES[Math.min(MAX_LEVEL, Math.max(2, level))].humanVenue;
const fresh = () => ({ apps: 0, goals: 0, assists: 0, gradeSum: 0, graded: 0, injuryWeeks: 0 });

export const pokalOf = (c, kind) => (c.pokale?.[kind]?.season === c.season ? c.pokale[kind] : null);
export const pokalClub = (c, cup, id) => c.clubs.find((x) => x.id === id) ?? cup.guests.find((g) => g.id === id) ?? cup.field?.find((f) => f.id === id);

// Wer darf diese Saison in welchen Pokal?
export function pokalEligible(c, kind) {
  const level = c.level ?? 1;
  // Ab der Landesliga (Stufe 6) spielt der Verein keinen Kreis- und Bezirkspokal mehr, sondern direkt im Landespokal.
  if (kind === 'kreis') return level >= 2 && level <= 5;
  // Landespokal: Landesliga bis 3. Liga. Erst- und Zweitligisten spielen in echt keinen Landespokal (sie stehen direkt im
  // überregionalen Pokal, DFB-Spielordnung § 46 Nr. 2.1: 36 Vereine der Lizenzligen, die übrigen Plätze über die Landesverbände).
  if (kind === 'land') return (level >= 6 && level < LEVEL_PROFI) || (level >= 4 && level < 6 && c.landQual === c.season); // sonst nur der Bezirkspokalsieger der Vorsaison
  if (kind === 'bund') return c.bundQual === c.season; // Landespokalsieger der Vorsaison
  return level === 5 || (level === 4 && c.pokalQual === c.season);
}

// Spieltage, vor denen eine Runde unter der Woche steigt. Nicht in der ersten Woche, nicht in der
// Winterpause (Hallenturnier), nicht zwei Pokale in derselben Woche.
export function pokalRounds(c, kind) {
  const n = c.fixtures.length;
  const winter = Math.floor(n / 2);
  const taken = new Set([winter]);
  // Höchstens ein Pokalspiel je Woche (vom Nutzer gewünscht, 2026-10-28): auch der überregionale Pokal (samstags) meidet
  // die Wochen der anderen (mittwochs), in denen der eigene Verein mitspielt. Nur wenn der Kalender voll ist (kurze Saison,
  // drei oder vier Pokale), teilen sich zwei Pokale eine Woche.
  for (const other of KINDS.slice(0, KINDS.indexOf(kind))) if (pokalEligible(c, other)) for (const r of pokalRounds(c, other)) taken.add(r);
  const own = new Set();
  return POKALE[kind].slots.map((f) => {
    const target = Math.min(n - 1, Math.max(1, Math.round(n * f)));
    let r = target;
    if (kind === 'land' || kind === 'bund') {
      // Landes- und überregionaler Pokal suchen die nächste freie Woche in beide Richtungen (sonst springen sie bei vollem Kalender an den Saisonrand).
      for (let d = 1; taken.has(r) && d < n; d++) r = [target + d, target - d].find((x) => x >= 1 && x <= n - 1 && !taken.has(x)) ?? r;
    } else {
      while (taken.has(r) && r < n - 1) r++;
      while (taken.has(r) && r > 1) r--;
    }
    // Alle Wochen belegt (kurze Saison, mehrere Pokale): zwei Pokale in einer Woche – nächstliegende Woche, die dieser Pokal
    // noch nicht hat, nie die Winterpause.
    if (taken.has(r)) r = [...Array(n - 1).keys()].map((i) => i + 1).filter((x) => x !== winter && !own.has(x)).sort((x, y) => Math.abs(x - target) - Math.abs(y - target) || x - y)[0] ?? target;
    own.add(r);
    taken.add(r);
    return r;
  }).slice(0, roundsFor(kind)).sort((x, y) => x - y);
}
const roundsFor = (kind) => POKALE[kind].rounds ?? Math.log2(POKALE[kind].size);

// Teilnehmer und Auslosung der ersten Runde (zu Saisonbeginn).
export function startPokal(c, kind) {
  if (pokalOf(c, kind) || !pokalEligible(c, kind)) return pokalOf(c, kind);
  const cfg = POKALE[kind];
  const level = c.level ?? 1;
  const rng = createRng((c.seed * 53 + c.season * 389 + SALT[kind][0]) >>> 0);
  const used = takenIndices(c);
  const pick = squadPicker(rng, used);
  // Stärkemodell 3: Gäste ziehen Spieler nach dem Niveau ihrer Liga (Konzept Spielerstärke 12.5), je Liga ein eigener Picker.
  const pickers = {};
  const pickAt = (l) => ((c.strength ?? 1) >= 3 ? (pickers[l] ??= squadPicker(rng, used, Math.min(MAX_LEVEL, l))) : pick);
  if (kind === 'bund') {
    c.pokale ??= {};
    c.pokale.bund = { kind, season: c.season, year: yearOf(c), guests: [], levels: { [humanClub(c).id]: level }, rounds: pokalRounds(c, kind), round: 0, ties: [], out: false, winner: null, log: [], done: false };
    initField(c, c.pokale.bund);
    bundDraw(c, c.pokale.bund);
    return c.pokale.bund;
  }
  const own = c.clubs.map((x) => ({ id: x.id, level }));
  // Auffüllen aus den anderen Ligen des Kreises (Kreispokal) bzw. aus Bezirks- und Landesliga.
  const everyone = kind === 'kreis' || (kind === 'bezirk' && level === 5);
  let pool;
  if (kind === 'kreis') pool = [2, 3, 4, 5].filter((l) => l !== level).flatMap((l) => membersOf(c, l).map((d) => ({ d, level: l })));
  // Bezirkspokal: Bezirks- und Landesliga; Landespokal: Landesliga bis Oberliga (Stufen 6–8, pyramid.js) – ohne die eigene Liga.
  else if (kind === 'bezirk') pool = [5, 6].filter((l) => l !== level).flatMap((l) => membersOf(c, l).map((d) => ({ d, level: l })));
  else if (kind === 'land') pool = [6, 7, 8].filter((l) => l !== level).flatMap((l) => membersOf(c, l).map((d) => ({ d, level: l })));
  else pool = [];
  const want = cfg.size - (everyone ? own.length : 1);
  const shuffled = [...pool].sort(() => rng.next() - 0.5).slice(0, Math.max(0, want));
  const guests = shuffled.map(({ d, level: l }) => {
    const squad = pickAt(l)(d.tiers, SQUAD_SHAPES[LEAGUES[Math.min(MAX_LEVEL, l)].squadShape]);
    for (const idx of squad) c.players[idx] ??= fresh();
    return { ...d, id: `pokal-${kind}-${d.id}`, human: false, venue: LEVEL_VENUE(l), squad, level: l };
  });
  // Bezirkspokal aus der Kreisliga A (und Landes-/überregionaler Pokal): nur der eigene Verein kommt aus der Liga.
  const entrants = [...(everyone ? own : [{ id: humanClub(c).id, level }]), ...guests.map((g) => ({ id: g.id, level: g.level }))];
  c.pokale ??= {};
  c.pokale[kind] = { kind, season: c.season, year: yearOf(c), guests, levels: Object.fromEntries(entrants.map((e) => [e.id, e.level])), rounds: pokalRounds(c, kind), round: 0, ties: [], out: false, winner: null, log: [], done: false };
  draw(c, kind, entrants.map((e) => e.id));
  return c.pokale[kind];
}

// Überregionaler Pokal: pro Runde ein neuer Profi (Zweit- oder Erstligist, siehe BUND_ERST), Runde 1 immer zu Hause beim
// Amateur; später kann das Los das Auswärtsspiel im großen Stadion des Profis bringen (BUND_AWAY).
export function bundDraw(c, cup) {
  const r = cup.round;
  const me = humanClub(c).id;
  const rng = createRng((c.seed * 61 + c.season * 443 + r * 89 + SALT.bund[0]) >>> 0);
  let klass = PROFI_KLASSEN[rng.chance(BUND_ERST[r]) ? 'erst' : 'zweit'];
  let def;
  if (cup.field) {
    // Volles Feld: Gegner ist ein noch dabeiseiender Profi der gezogenen Klasse (sonst der anderen).
    const alive = cup.field.filter((f) => cup.alive.includes(f.id) && f.id !== me);
    const want = klass === PROFI_KLASSEN.erst ? 'erst' : 'zweit';
    const pros = alive.filter((f) => f.klass === 'erst' || f.klass === 'zweit');
    // Bevorzugt die gezogene Klasse, sonst ein anderer Profi; sind keine Profis mehr dabei, ein Amateur (Oberliga-Kader).
    // Ist der eigene Verein selbst Profi (2. oder 1. Liga), kommen in Runde 1 und 2 nur Amateure als Gegner (zwei Lostöpfe).
    const amas = alive.filter((f) => f.klass === 'amateur');
    const pool = (c.level ?? 1) >= LEVEL_PROFI && r <= 1 && amas.length ? amas : pros.some((f) => f.klass === want) ? pros.filter((f) => f.klass === want) : pros.length ? pros : alive;
    const f = rng.pick(pool);
    // Gegner aus der eigenen Liga: der Verein selbst mit seinem Kader, kein Gast.
    const rival = c.clubs.find((x) => x.id === f.id);
    if (rival) {
      cup.levels[f.id] = f.level;
      return bundTie(c, cup, f, rng);
    }
    const known = leagueDef(c, f.id) ?? PROFIS.find((x) => x.id === f.id);
    // Kader wie in ihrer Liga: 3. Liga und Regionalliga, und Profis gegen einen Profi. Gegen einen Amateur schonen Profis Spieler
    // (PROFI_KLASSEN und BUND_ROTATION, so eingemessen); Oberligisten wie bisher.
    const league = c.pro && f.level > OBERLIGA_LEVEL && (f.klass === 'amateur' || (c.level ?? 1) >= LEVEL_PROFI);
    klass = league ? { level: f.level, league, tiers: known?.tiers ?? LEAGUES[f.level].clubs[2].tiers } : PROFI_KLASSEN[f.klass] ?? { level: OBERLIGA_LEVEL, boost: 0, tiers: OBERLIGA[0].tiers };
    def = { ...(known ?? { kit: fieldKit(f.id), keeperKit: { shirt: 0xe0b020, shorts: 0x1c1c1c, socks: 0xe0b020 } }), id: f.id, name: f.name, short: f.short, tiers: klass.tiers, fieldId: f.id };
  } else {
    const free = PROFIS.filter((p) => !cup.guests.some((g) => g.id === `pokal-bund-${p.id}`));
    def = { ...rng.pick(free), tiers: klass.tiers };
  }
  const m3 = (c.strength ?? 1) >= 3;
  const own = strength(c, humanClub(c), 11);
  const squad = squadPicker(rng, takenIndices(c), klass.league ? klass.level : m3 ? OBERLIGA_LEVEL : null, klass.league ? proMap(c) : null)(def.tiers, SQUAD_SHAPES.xxl);
  for (const idx of squad) c.players[idx] = { ...fresh(), ...(klass.league ? {} : { delta: m3 ? profiDelta(klass, playerOf(c, idx).position, c.strength, own) : Object.fromEntries(PROFI_ATTRS.map((k) => [k, klass.boost])) }) };
  const guest = { ...def, id: `pokal-bund-${def.id}`, human: false, venue: 'grossfeld', squad, level: klass.level, klass: klassOf(klass.level) };
  cup.guests.push(guest);
  cup.levels[guest.id] = guest.level;
  bundTie(c, cup, guest, rng);
}
// Paarung des eigenen Vereins mit Heimrecht und Ort.
function bundTie(c, cup, guest, rng) {
  const r = cup.round;
  const me = humanClub(c).id;
  // Heimrecht nach DFB-Spielordnung § 46 Nr. 2.1.1 (Stand 28.11.2025): Runde 1 und 2 losen Amateure gegen Profis, der zuerst
  // gezogene Amateur hat Heimrecht; ab dem Achtelfinale hat der zuerst Gezogene Heimrecht, gegen einen Profi aber immer der
  // Amateur. Amateur ist im Pokal auch die 3. Liga (Stufe ≤ 10). Das Endspiel findet an einem festen Ort statt (hier: neutral
  // im Stadion). Unter Gleichen entscheidet das Los (BUND_AWAY = halbe Chance).
  const final = r === cup.rounds.length - 1;
  const meAmateur = (c.level ?? 1) < LEVEL_PROFI;
  const guestAmateur = guest.klass === 'amateur';
  const away = final ? false : meAmateur === guestAmateur ? rng.chance(BUND_AWAY) : !meAmateur;
  cup.ties.push({ kind: 'bund', round: r, home: away ? guest.id : me, away: away ? me : guest.id, result: null, pens: null, venue: (away && !guestAmateur) || final ? 'stadium' : null, ...(final ? { neutral: true } : {}) });
}

// Auslosung: Paare in gezogener Reihenfolge; Heimrecht beim klassentieferen, sonst beim zuerst gezogenen.
function draw(c, kind, ids) {
  const cup = c.pokale[kind];
  const rng = createRng((c.seed * 71 + c.season * 997 + cup.round * 131 + SALT[kind][1]) >>> 0);
  const order = [...ids].sort(() => rng.next() - 0.5);
  for (let i = 0; i + 1 < order.length; i += 2) {
    const [a, b] = [order[i], order[i + 1]];
    const lower = cup.levels[b] < cup.levels[a];
    cup.ties.push({ kind, round: cup.round, home: lower ? b : a, away: lower ? a : b, result: null, pens: null });
  }
}

export const roundName = (cup, r = cup.round) => {
  if (cup.euro) return slotName(cup.slots[r]);
  if (cup.kind === 'bund') return BUND_ROUND_NAMES()[r];
  const left = POKALE[cup.kind].size / 2 ** r;
  return left === 2 ? tr('Finale', 'Final') : left === 4 ? tr('Halbfinale', 'Semi-final') : left === 8 ? tr('Viertelfinale', 'Quarter-final') : tr(`${r + 1}. Runde`, `Round ${r + 1}`);
};
export const roundTies = (cup, r = cup.round) => cup.ties.filter((t) => t.round === r);
export const tieOnPens = (t) => (t.pens ? ` (${t.pens.home}:${t.pens.away} ${tr('i. E.', 'on pens')})` : '');
export const tieWinner = (t) => (t.result.home + (t.pens?.home ?? 0) * 0.01 > t.result.away + (t.pens?.away ?? 0) * 0.01 ? t.home : t.away);

// Das eigene Pokalspiel dieser Woche (vor dem Ligaspiel), sonst null.
export function humanTie(c, kind) {
  if (isEuroKind(kind)) return euroHumanTie(c, kind);
  const cup = pokalOf(c, kind);
  if (!cup || cup.done || cup.out || seasonOver(c) || cup.rounds[cup.round] !== c.round) return null;
  const me = humanClub(c).id;
  return roundTies(cup).find((t) => !t.result && (t.home === me || t.away === me)) ?? null;
}
// Pokal, den der eigene Verein in dieser Woche gerade gewonnen hat (Finale gespielt, Woche noch nicht vorbei).
export const pokalWonNow = (c) => KINDS.find((k) => { const cup = pokalOf(c, k); return cup?.done && cup.winner === humanClub(c).id && cup.wonRound === c.round; }) ?? null;
// Reihenfolge der Woche: Dienstag (Europapokal), Mittwoch (Kreis-, Bezirks-, Landespokal), Donnerstag (Europapokal), Samstag (überregional).
export function pokalDue(c) {
  const eu = [...EURO_KINDS, 'esc'].find((k) => euroHumanTie(c, k));
  const euTie = eu ? euroHumanTie(c, eu) : null;
  if (euTie && euTie.day === 'tue') return eu;
  const wed = ['kreis', 'bezirk', 'land'].find((k) => humanTie(c, k));
  if (wed) return wed;
  if (euTie) return eu;
  return humanTie(c, 'bund') ? 'bund' : null;
}

const CUP_REF = 40; // Pokal: anderer Schiri als am Sonntag (Versatz in referees.js slot)
export function preparePokalMatch(c, kind, tie, { human = false, duration } = {}) {
  if (isEuroKind(kind)) return prepareEuroMatch(c, kind, tie, { human, duration });
  const cup = pokalOf(c, kind);
  if (kind === 'bund') bundVenueAutoResolve(c, cup.ties.indexOf(tie)); // offene Spielortfrage: vor dem Anpfiff gilt „eigener Platz"
  const home = pokalClub(c, cup, tie.home);
  const away = pokalClub(c, cup, tie.away);
  const homeLevel = cup.levels[tie.home];
  const rng = createRng((c.seed * 433 + c.season * 59 + cup.ties.indexOf(tie) * 7919 + SALT[kind][2]) >>> 0);
  // Gegen den Profi: Großfeld, 11 gegen 11 – der Verband nimmt nichts anderes ab, auch wenn die Liga kleiner spielt.
  // Spielort der Heimspiele (Entscheidung per Ereignis, Standard eigener Platz); beim Profi immer das große Stadion.
  const bundVenue = kind === 'bund' ? (home.human ? tie.venue ?? 'own' : cup.levels[home.id] < LEVEL_PROFI ? 'own' : 'stadium') : null; // beim Amateur auf dessen Platz
  const base = kind === 'bund' ? (bundVenue === 'own' ? PITCHES.grossfeld : BUND_PITCHES[BUND_VENUES[bundVenue].pitch]) : PITCHES[home.human ? home.venue : LEVEL_VENUE(homeLevel)] ?? PITCHES.rasenplatz;
  const format = kind === 'bund' ? 11 : LEAGUES[Math.min(MAX_LEVEL, Math.max(2, homeLevel))].format ?? base.format;
  const pitch = applyWeather({ ...(bundVenue && bundVenue !== 'own' ? base : turfOf(c, home, base, homeLevel)), format, referee: true }, c.week?.weather);
  const avail = (club) => (club.human ? c.week?.availability ?? Object.fromEntries(club.squad.map((i) => [i, 'yes'])) : Object.fromEntries(club.squad.map((i) => [i, (c.players[i]?.injuryWeeks ?? 0) > 0 || rng.chance(0.12) ? 'no' : 'yes'])));
  const kits = resolveKits(home, away);
  const teamHome = teamForMatch(c, kits.home, format, avail(home), rng);
  const teamAway = teamForMatch(c, kits.away, format, avail(away), rng);
  const humanIsAway = human && away.human;
  const teams = humanIsAway ? [teamAway, teamHome] : [teamHome, teamAway];
  const match = createMatch({ seed: rng.int(1, 1e9), pitch, teams, human, duration: duration ?? matchDuration(pitch), incidents: true });
  if (kind !== 'bund' && (home.human || away.human)) applyReferee(c, match, c.round + CUP_REF);
  match.knockout = true; // unentschieden → (Verlängerung und) Elfmeterschießen
  match.extraTime = MATCH.pokalExtra; // Einstellung: erst Verlängerung (ein Drittel der Spielzeit)?
  match.midweek = !POKALE[kind].saturday; // Mittwochabend: Flutlicht (main.js); der überregionale Pokal läuft samstags
  match.crowd = Math.round(30 + 25 * crowdStep(Math.max(cup.levels[tie.home], cup.levels[tie.away])) + rng.int(0, 30)); // Pokal zieht: der Große kommt
  if (kind === 'bund') {
    const bv = BUND_VENUES[bundVenue];
    match.crowd = Math.min(bv.cap, match.crowd * bv.mul);
  }
  // Gastgeber für Sprecher und Kurve – vorher nur im Bundespokal gesetzt (Fehler: auswärts im Kreispokal galt der eigene Verein als Gastgeber).
  match.homeTeam = humanIsAway ? 1 : 0;
  setVenueHome(match, tie.neutral ? null : match.homeTeam);
  return { match, humanIsAway, pitch, home, away, tie, kind, bund: kind === 'bund' ? { venue: bundVenue } : null };
}

// Elfmeterschießen ohne Live-Szene: fünf pro Team, dann Sudden Death.
function penalties(teams, rng) {
  const shooters = (tm) => tm.players.filter((p) => p.position !== 'gk').sort((a, b) => b.attrs.shooting - a.attrs.shooting);
  const keeper = (tm) => tm.players.find((p) => p.position === 'gk') ?? tm.players[0];
  const score = [0, 0];
  const take = (ti, n) => {
    const list = shooters(teams[ti]);
    const k = keeper(teams[1 - ti]);
    if (rng.chance(Math.max(0.45, Math.min(0.92, 0.72 + (list[n % list.length].attrs.shooting - k.attrs.keeping) * 0.4)))) score[ti]++;
  };
  for (let n = 0; n < 5; n++) [0, 1].forEach((ti) => take(ti, n));
  for (let n = 5; score[0] === score[1] && n < 30; n++) [0, 1].forEach((ti) => take(ti, n));
  if (score[0] === score[1]) score[rng.chance(0.5) ? 0 : 1]++;
  return score;
}

// Ergebnis des selbst gespielten (oder Liveticker-)Pokalspiels eintragen.
export function recordPokalResult(c, prepared) {
  if (isEuroKind(prepared.kind)) return recordEuroResult(c, prepared);
  const { tie, kind, match: m } = prepared;
  const cup = pokalOf(c, kind);
  const cost = {}; // Fitness, die das Pokalspiel gekostet hat – bis zum nächsten Spiel kommt ein Teil zurück (finishMidweek)
  for (const p of [...m.players, ...m.bench.flat(), ...(m.sentOff ?? [])]) {
    const st = m.stats.players[p.id];
    if (p.poolIndex == null || !(st?.seconds > 0)) continue;
    const before = fitnessOf(c, p.poolIndex);
    afterMatchFitness(c, p.poolIndex, Math.min(1 + EXTRA_SHARE, st.seconds / (m.duration || st.seconds)), 1, 1 + EXTRA_SHARE); // Anteil an der Spielzeit: mit Verlängerung bis 4/3, wer die Verlängerung ganz spielt, zahlt ein Drittel mehr
    if (before > fitnessOf(c, p.poolIndex)) cost[p.poolIndex] = before - fitnessOf(c, p.poolIndex);
  }
  const [s0, s1] = m.score;
  tie.result = prepared.humanIsAway ? { home: s1, away: s0 } : { home: s0, away: s1 };
  const { home: hg, away: ag } = tie.result;
  recordReferee(c, prepared, ...(prepared.away?.human ? [ag, hg] : [hg, ag]));
  if (m.extra) tie.et = true; // nach Verlängerung (die Tore der Verlängerung stehen im Ergebnis)
  if (tie.result.home === tie.result.away) {
    const so = m.shootout;
    const pens = so?.done ? shootoutScore(so) : penalties(m.teams, createRng((c.seed * 7 + cup.ties.indexOf(tie) * 131 + 9) >>> 0));
    tie.pens = prepared.humanIsAway ? { home: pens[1], away: pens[0] } : { home: pens[0], away: pens[1] };
  }
  applyCards(c, prepared, { league: false, beforeLeague: true }); // Rot wirkt auch im Pokal; Gelbe zählen nur im Ligabetrieb
  matchFinances(c, tie, prepared, kind === 'bund' ? c.level ?? 1 : cup.levels[tie.home]); // Heimspiel: Theke, Schiri, Platzmiete; auswärts: Sprit
  logTie(c, cup, tie);
  afterHumanTie(c, kind);
  // Englische Woche: Das Vereinsheim zeigt erst das Pokalergebnis und „Weiter zum …“, dann das nächste Spiel.
  if (c.week) c.week.midweek = { kind, result: prepared.humanIsAway ? [s1, s0] : [s0, s1], pens: tie.pens ? (prepared.humanIsAway ? [tie.pens.away, tie.pens.home] : [tie.pens.home, tie.pens.away]) : null, et: !!tie.et, opp: pokalClub(c, cup, prepared.humanIsAway ? tie.home : tie.away).name, cost };
}

// Erholung zwischen zwei Spielen einer Woche: Je nach Messgröße dauert sie 24–72 Stunden (Nédélec u. a. 2012, „Recovery
// in Soccer Part I“, Sports Medicine 42, https://hal-insep.archives-ouvertes.fr/hal-01660950). Anstoßzeiten ab Montag 0 Uhr
// in Stunden: Mittwoch 19:30, Samstag 15:30, Sonntag 10:30; ein Spiel dauert mit allem etwa 2 Stunden.
// Europapokal: Dienstag und Donnerstag 21:00.
const KICKOFF_H = { tue: 45, wed: 67.5, thu: 93, sat: 135.5, sun: 154.5 };
const FULL_RECOVERY_H = 72;
const dayOfKind = (kind, day) => (day ?? (POKALE[kind].saturday ? 'sat' : 'wed'));
export const midweekGap = (fromKind, toKind, fromDay = null, toDay = null) => KICKOFF_H[toKind ? dayOfKind(toKind, toDay) : 'sun'] - KICKOFF_H[dayOfKind(fromKind, fromDay)] - 2;

// „Weiter zum …“ nach dem Pokalspiel: ein Teil der Fitness kommt zurück (höchstens ein normales Spiel; die Verlängerung
// wirkt länger nach), eine Zeile im Chat, dann das nächste Spiel der Woche.
export function finishMidweek(c) {
  const mw = c.week?.midweek;
  if (!mw) return;
  const next = pokalDue(c);
  const nextDay = next && isEuroKind(next) ? humanTie(c, next)?.day : null;
  const share = Math.max(0, Math.min(1, midweekGap(mw.kind, next, mw.day ?? null, nextDay) / FULL_RECOVERY_H));
  for (const [idx, drop] of Object.entries(mw.cost ?? {})) adjustFitness(c, Number(idx), Math.min(drop, MATCH_COST) * share);
  const [a, b] = mw.result;
  const score = `${a}:${b}${mw.et ? ` ${tr('n. V.', 'a.e.t.')}` : ''}${mw.pens ? ` (${tr('i. E.', 'pens')} ${mw.pens[0]}:${mw.pens[1]})` : ''}`;
  const won = a + (mw.pens?.[0] ?? 0) * 0.01 > b + (mw.pens?.[1] ?? 0) * 0.01;
  const verdict = mw.note ?? (won ? tr('Weiter geht\'s!', 'Through!') : tr('Ausgeschieden.', 'Knocked out.'));
  const time = { tue: tr('Di 23:10', 'Tue 23:10'), thu: tr('Do 23:10', 'Thu 23:10') }[mw.day] ?? (POKALE[mw.kind].saturday ? 'Sa 18:10' : 'Mi 22:10');
  c.week.chat.push({ from: null, text: tr(`${POKALE[mw.kind].name}: ${score} gegen ${mw.opp}. ${verdict} ${next ? `Nächstes Spiel: ${POKALE[next].name}.` : 'Jetzt zählt der Sonntag.'}`, `${POKALE[mw.kind].name}: ${score} against ${mw.opp}. ${verdict} ${next ? `Next up: ${POKALE[next].name}.` : 'Now Sunday is what counts.'}`), time, me: true });
  delete c.week.midweek;
}

function logTie(c, cup, tie) {
  const name = (id) => pokalClub(c, cup, id).short;
  cup.log.push(`${roundName(cup, tie.round)}: ${name(tie.home)} ${tie.result.home}:${tie.result.away}${tie.et ? ` ${tr('n. V.', 'a.e.t.')}` : ''}${tieOnPens(tie)} ${name(tie.away)}`);
}

// --- Schnelles Ergebnis für Spiele ohne den eigenen Verein ---------------------------------------
// Eine volle Simulation kostet 2–3 s je Spiel (gemessen), eine Pokalrunde mit 7 Fremdspielen wäre auf
// dem Handy zu langsam. Deshalb: Tore als Poisson-Zufall, Erwartung aus der Stärke der besten Spieler.
// Die Konstanten sind an der echten Engine gemessen (scripts/pokal-calibrate.mjs).
// Gemessen (120 Spiele, Okt. 2026): 1,40 Tore je Team; Heimsiege Engine 20/38/78 %, Modell 21/49/71 %
// bei Stärkeunterschied < −5 / −5…5 / > 5.
export const QUICK = { base: 1.4, perPoint: 0.03, home: 0.3 };
// Gegen Profis (Stärkeunterschied bis −30 statt höchstens ±15) ist die Steigung steiler: an der Engine gemessen
// (scripts/bundespokal-calibrate.mjs, 400 Spiele je Zeile) kommt der Amateur gegen Zweit-/Erstligisten auf
// 4,8 / 3,5 % (Kader „mittel") und 5,3 / 3,8 % (Kader „bezirk", der stärkste Bezirksligist); das schnelle Modell
// liefert mit perPoint 0,04 4,7 / 4,4 % (Kader „mittel", 4800 Würfe; mit 0,035: 7,6 / 6,9 %, mit 0,045: 3,1 / 2,9 %).
export const QUICK_BUND = { perPoint: 0.04 };
// Stärkemodell 3 (Konzept Spielerstärke 12.5): Steigung nach dem Niveau der Partie, an der Engine gemessen (Mannschaften eines Niveaus,
// 60 Spiele je Paar, Logarithmus des Torverhältnisses / 2 / Stärkeunterschied): 0,051 (Niveau 1 gg 2, Ø 64), 0,049 (4 gg 5, Ø 89),
// 0,033 (7 gg 8, Ø 128). Dazwischen linear, darunter und darüber konstant.
// Stärkemodell 3: Profis aus Oberliga-Niveau, Technikwerte um den Abstand zum Ziel ihrer Liga angehoben (15 Punkte je Liga über der
// Oberliga: Regionalliga 141, 3. Liga 156, 2. Liga 171, Bundesliga 186 – Konzept Abschnitt 10, Spielwerte); Tempo und Ausdauer
// behalten den alten Profi-Zuschlag (gedeckelt bei 0,98). 0,7 = Anteil der Technikwerte an der Stärke (Gewichte, generator.js).
export const FIELD_STRENGTH_3 = { erst: [186, 3], zweit: [171, 3], amateur: [129, 3] };
// Stärkemodell 4 (Balancing-QA V6b, Bericht 17): Zuschlag nach dem Technikanteil der Position (sim/niveau.js techShare), wie beim
// Anheben auf ein Niveau – so trifft die Stärkezahl der Profis ihr Ziel auch mit den neuen Gewichten.
// Balancing-QA I22 (docs/BALANCING-QA-18-I22-POKAL.md): Seit den längeren Halbzeiten auf dem Großfeld (V4) setzt sich der Profi
// gegen den Amateur fast immer durch (Oberligist weiter in 0,5–1 % statt 3–5 %). Profis lassen im Pokal gegen Amateure Stammkräfte
// draußen: ihr Zuschlag über dem Oberliga-Niveau (129) sinkt im Bundespokal um den Anteil share (Spielwert, per Messung eingestellt;
// ein fester Abzug traf Zweit- und Erstligist nicht zugleich). Schalter aus = wie vorher. Gegen einen stärkeren Amateur (Regionalliga,
// 3. Liga: 140–165) sinkt nur der Vorsprung auf ihn – vorher wurde der Profi dort schwächer als der Gegner.
export const BUND_ROTATION = { on: true, share: 0.5 };
const rested = (str, opp) => str - (BUND_ROTATION.on ? BUND_ROTATION.share : 0) * Math.max(0, str - Math.max(129, opp));
export function profiDelta(klass, pos = 'mid', model = 3, opp = 0) {
  const target = rested(PRO_TARGET[klass.level] ?? 129, opp);
  const tech = (target - 129) / (100 * (model >= 4 ? techShare(pos, model) : 0.7));
  return Object.fromEntries(PROFI_ATTRS.map((k) => [k, k === 'pace' || k === 'stamina' ? klass.boost : tech]));
}
// Gegen Profis (Abstand 50–70 Punkte) ist die Engine flacher: Oberligist (≈ 125) gegen Zweit-/Erstligist (179 / 194), weiter in 5,5 % /
// 3,0 % (scripts/bundespokal-calibrate.mjs … oberliga, je 200 Spiele; Tore 0,33 : 2,64 bzw. 0,20 : 2,76 in den ersten 100).
// QUICK_BUND3 so eingestellt, dass das Schnellmodell dazu passt: 0,02 → 5,1 % / 1,4 % (0,019: 6,3 / 2,2; 0,018: 7,6 / 2,8).
// I22 (Bericht 18): mit längeren Halbzeiten und Rotation (BUND_ROTATION 0,5) Engine 6,3 % / 3,0 % (je 400 Spiele, Modell 4);
// Schnellmodell 0,032 → 7,1 / 3,5 %, 0,033 → 6,9 / 3,0 %, **0,034 → 5,9 / 2,7 %**, 0,035 → 5,4 / 2,1 %.
export const QUICK_BUND3 = { perPoint: 0.034 };
export function quickSlope(c, sa, sb, bund = false) {
  if ((c?.strength ?? 1) < 3) return bund ? QUICK_BUND.perPoint : QUICK.perPoint;
  if (bund) return QUICK_BUND3.perPoint;
  return slopeAt((sa + sb) / 2);
}
export const strength = (c, club, n) => {
  const r = club.squad.map((i) => playerOf(c, i).rating).sort((a, b) => b - a).slice(0, n);
  return r.reduce((s, x) => s + x, 0) / Math.max(1, r.length);
};
// Stärke eines Teilnehmers im Format des Gastgebers dieser Paarung.
export const teamStrength = (c, cup, id, tie) => strength(c, pokalClub(c, cup, id), LEAGUES[Math.min(MAX_LEVEL, Math.max(2, cup.levels[tie.home]))].format ?? 7);
export const poisson = (rng, l) => {
  let k = 0;
  let p = Math.exp(-l);
  let s = p;
  const u = rng.next();
  while (u > s && k < 15) {
    k++;
    p *= l / k;
    s += p;
  }
  return k;
};
// Ein Ligaspiel ohne Verlängerung im Schnellmodell (clubchange.js catchUp).
export function quickScore(c, sh, sa, rng) {
  const pp = quickSlope(c, sh, sa);
  return { home: poisson(rng, QUICK.base * Math.exp(pp * (sh - sa) + QUICK.home)), away: poisson(rng, QUICK.base * Math.exp(-pp * (sh - sa))) };
}
export function quickTie(c, cup, tie, rng) {
  const sh = teamStrength(c, cup, tie.home, tie);
  const sa = teamStrength(c, cup, tie.away, tie);
  const d = sh - sa;
  const pp = quickSlope(c, sh, sa, tie.kind === 'bund');
  const lh = QUICK.base * Math.exp(pp * d + QUICK.home);
  const la = QUICK.base * Math.exp(-pp * d);
  tie.result = { home: poisson(rng, lh), away: poisson(rng, la) };
  // Verlängerung (Einstellung): dieselben Torerwartungen, anteilig für die Dauer (EXTRA_SHARE = ein Drittel der Spielzeit).
  if (tie.result.home === tie.result.away && MATCH.pokalExtra) {
    tie.result = { home: tie.result.home + poisson(rng, lh * EXTRA_SHARE), away: tie.result.away + poisson(rng, la * EXTRA_SHARE) };
    tie.et = true;
  }
  if (tie.result.home === tie.result.away) {
    tie.pens = rng.chance(0.5) ? { home: 5, away: 4 } : { home: 4, away: 5 }; // ohne Szene: Glückssache
  }
  tie.quick = true;
}

// Nach dem eigenen Spiel: die anderen Spiele der Runde, dann ggf. nächste Auslosung.
export function afterHumanTie(c, kind) {
  const cup = pokalOf(c, kind);
  const me = humanClub(c).id;
  const mine = roundTies(cup).find((t) => t.home === me || t.away === me);
  if (mine?.result && tieWinner(mine) !== me) {
    cup.out = true;
    if (kind !== 'bund') adjustMood(c, cup.levels[mine.home] !== cup.levels[mine.away] && cup.levels[tieWinner(mine)] < (c.level ?? 1) ? -0.08 : -0.03);
  }
  finishRound(c, kind);
}

function finishRound(c, kind) {
  const cup = pokalOf(c, kind);
  const rng = createRng((c.seed * 29 + c.season * 457 + cup.round * 61 + SALT[kind][3]) >>> 0);
  for (const t of roundTies(cup)) if (!t.result) quickTie(c, cup, t, rng);
  const me = humanClub(c).id;
  for (const t of roundTies(cup)) if (t.quick && (t.home === me || t.away === me)) logTie(c, cup, t); // ohne dich gespielt
  if (kind === 'bund') return bundRoundEnd(c, cup);
  const winners = roundTies(cup).map(tieWinner);
  if (!winners.includes(me)) cup.out = true;
  if (winners.length === 1) return finishPokal(c, kind, winners[0]);
  cup.round++;
  draw(c, kind, winners);
}

// Überregionaler Pokal: Ende einer Runde. Sieg = weiter (nächste Auslosung), Niederlage = Ausscheiden.
function bundRoundEnd(c, cup) {
  const me = humanClub(c).id;
  const tie = roundTies(cup)[0];
  const won = tieWinner(tie) === me;
  bundMemory(c, cup, tie, won);
  if (cup.field) playFieldRound(c, cup, cup.round, tie);
  if (won && cup.round < cup.rounds.length - 1) {
    cup.round++;
    bundDraw(c, cup);
    return;
  }
  if (!won) cup.out = true;
  // Ausgeschieden: Der Rest des Wettbewerbs wird gleich ausgespielt (Schnellmodell), der echte Sieger steht fest.
  if (cup.field && !won) for (let r = cup.round + 1; r < cup.rounds.length && cup.alive.length > 1; r++) playFieldRound(c, cup, r, null);
  finishPokal(c, 'bund', cup.field ? (won ? me : cup.alive[0]) : tieWinner(tie));
}

// --- Volles Teilnehmerfeld (64) ---------------------------------------------------------------------------------
// Stärke je Verein aus der gemessenen Verteilung seiner Klasse (FIELD_STRENGTH), fest je Saison; der eigene Verein mit
// seinem echten Kader. Die eigene Paarung läuft wie bisher (bundDraw, Spiel oder Liveticker), alle anderen per Schnellmodell.
const KLASS_LEVEL = { erst: 12, zweit: LEVEL_PROFI, amateur: 8 }; // Stufe der Klassen im Pokal (Amateure: Oberliga-Kader)
const klassOf = (level) => (level >= 12 ? 'erst' : level >= LEVEL_PROFI ? 'zweit' : 'amateur');
// Teilnehmer wie in echt (DFB-Spielordnung § 46): alle Vereine der 1. und 2. Liga, vier aus der 3. Liga, dazu Landespokalsieger und
// andere Amateure – aus den Ligen der Karriere (pyramid.js). Kurze Saison: Die kleinen Ligen werden mit weiteren Profis auf je 18
// aufgefüllt. 3. Liga: die besten vier der Vorsaison und die Absteiger aus der 2. Liga (career.cupThird), in der ersten Saison die
// vier stärksten. Aus der eigenen Gegend ist ein Regionalligist dabei, wenn nicht der eigene Verein den Platz hat.
function cupEntrants(c, rng) {
  if (!c.pro) return [...FIELD_PROS(), ...FIELD_AMATEURS()].map((f) => ({ ...f, level: KLASS_LEVEL[f.klass] }));
  const own = c.level ?? 1;
  const out = [];
  const at = (l) => (l === own ? c.clubs.filter((x) => !x.human) : membersOf(c, l)).filter((d) => !out.some((f) => f.id === d.id));
  const add = (list, level, extra) => out.push(...list.map((d) => ({ id: d.id, name: d.name, short: d.short, klass: klassOf(level), level, ...extra?.(d) })));
  for (const klass of ['erst', 'zweit']) {
    const l = KLASS_LEVEL[klass];
    const list = at(l);
    add(list, l);
    add(FIELD_PROS().filter((p) => p.klass === klass && !out.some((f) => f.id === p.id)).slice(0, Math.max(0, 18 - list.length - (own === l ? 1 : 0))), l);
  }
  const str = (level) => (d) => ({ str: defStrength(d, getPool(), level, c.strength ?? 1, TOP_NIVEAU) });
  const seeded = (d) => ((c.cupThird ?? []).includes(d.id) ? 100 : 0) + tierPower(d);
  add(at(10).sort((a, b) => seeded(b) - seeded(a)).slice(0, own === 10 ? 3 : 4), 10, str(10));
  if (own >= 10) add([rng.pick(at(9))], 9, str(9));
  // Übrige Amateure aus dem ganzen Land; wer inzwischen höher spielt, ist schon dabei. Reicht es nicht, rücken Regional- und Oberligisten nach.
  const mixed = (list) => list.map((d) => [rng.next(), d]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const high = new Set([10, 11, 12].flatMap((l) => at(l).map((d) => d.id)));
  const rest = [...mixed(FIELD_AMATEURS().map((a) => leagueDef(c, a.id) ?? a)), ...mixed(at(9)), ...mixed(at(8))];
  add(rest.filter((d, i) => !high.has(d.id) && !out.some((f) => f.id === d.id) && rest.findIndex((x) => x.id === d.id) === i && d.id !== humanClub(c).id).slice(0, 63 - out.length), KLASS_LEVEL.amateur);
  return out;
}
// Verein aus den Ligen der Karriere oder den Nachbarstaffeln (mit Trikot und Kadermischung), sonst undefined.
const leagueDef = (c, id) => [...Object.values(c.leagues ?? {}), ...Object.values(c.outside ?? {})].flat().find((d) => d.id === id);

function initField(c, cup) {
  const rng = createRng((c.seed * 97 + c.season * 331 + 7177) >>> 0);
  const me = humanClub(c);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rng.next())) * Math.cos(2 * Math.PI * rng.next());
  const FS = (c.strength ?? 1) >= 3 ? FIELD_STRENGTH_3 : FIELD_STRENGTH;
  const entry = (f) => ({ ...f, str: +(f.str ?? FS[f.klass][0] + gauss() * FS[f.klass][1]).toFixed(1) });
  cup.field = [{ id: me.id, name: me.name, short: me.short, klass: 'human', level: c.level ?? 1 }, ...cupEntrants(c, rng).map(entry)];
  cup.alive = cup.field.map((f) => f.id);
  cup.fieldTies = [];
}
const OBERLIGA_LEVEL = KLASS_LEVEL.amateur;
// Zugkraft im Pokal wie vor der Pyramide nach oben (Landesliga 6, Oberliga 7, Zweitligist 8, Erstligist 9): die Profis
// stehen jetzt auf 11/12, die Oberliga auf 8 – die Zuschauerzahlen der Pokalspiele bleiben dadurch gleich.
const crowdStep = (level) => (level >= PROFI_KLASSEN.zweit.level ? level - 3 : level >= OBERLIGA_LEVEL ? level - 1 : level);
// Kein Trikot bekannt: Farbe fest aus dem Namen (für Anzeige und Spiel).
const FIELD_COLORS = [0x2f6fb5, 0xc8352f, 0x2e6b3a, 0xe0b020, 0x6b4f8c, 0xe8742a, 0x1f8a8a, 0x8c2f2f, 0x58c9a5, 0x3a8fb7];
function fieldKit(id) {
  let h = 7;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const shirt = FIELD_COLORS[h % FIELD_COLORS.length];
  return { shirt, shorts: 0x1c1c1c, socks: shirt, pattern: 'uni' };
}

// Eine Runde des Feldes: alle Verbliebenen außer der eigenen Paarung werden gelost und per Schnellmodell gespielt (wie
// quickTie: Torerwartung aus dem Stärkeunterschied, QUICK_BUND). Heimrecht beim Klassentieferen. Sieger bleiben in cup.alive.
function playFieldRound(c, cup, r, humanTie) {
  const rng = createRng((c.seed * 101 + c.season * 577 + r * 6151 + 41) >>> 0);
  const me = humanClub(c).id;
  const humanIds = humanTie ? [humanTie.home, humanTie.away].map((id) => (cup.guests.find((g) => g.id === id)?.fieldId ?? id)) : [];
  const rest = cup.alive.filter((id) => !humanIds.includes(id)).sort(() => rng.next() - 0.5);
  const winners = humanTie ? [tieWinner(humanTie) === me ? me : humanIds.find((id) => id !== me)] : [];
  const str = (id) => (id === me ? strength(c, humanClub(c), 11) : cup.field.find((f) => f.id === id).str);
  const lvl = (id) => cup.field.find((f) => f.id === id).level;
  for (let i = 0; i + 1 < rest.length; i += 2) {
    // Heimrecht: Amateur gegen Profi immer der Amateur, sonst der zuerst Gezogene (§ 46 DFB-SpO).
    const ama = (id) => lvl(id) < LEVEL_PROFI;
    const [a, b] = ama(rest[i + 1]) && !ama(rest[i]) ? [rest[i + 1], rest[i]] : [rest[i], rest[i + 1]];
    // I22: Profi gegen Amateur mit Rotation (BUND_ROTATION, wie profiDelta beim Gegner des eigenen Vereins).
    const rot = (x, y) => ((c.strength ?? 1) >= 3 && !ama(x) && ama(y) ? rested(str(x), str(y)) : str(x));
    const sa = rot(a, b), sb = rot(b, a);
    const d = sa - sb;
    const pp = quickSlope(c, sa, sb, true);
    const lh = QUICK.base * Math.exp(pp * d + QUICK.home);
    const la = QUICK.base * Math.exp(-pp * d);
    const t = { round: r, home: a, away: b, result: { home: poisson(rng, lh), away: poisson(rng, la) }, pens: null };
    if (t.result.home === t.result.away) t.pens = rng.chance(0.5) ? { home: 5, away: 4 } : { home: 4, away: 5 };
    cup.fieldTies.push(t);
    winners.push(tieWinner(t));
  }
  cup.alive = winners;
}
// Alle Paarungen einer Runde für die Anzeige: die eigene (mit dem Profi aus dem Feld) und die übrigen.
export const fieldRound = (cup, r = cup.round) => (cup.fieldTies ?? []).filter((t) => t.round === r);

// Eine Runde gegen einen Profi festhalten (Chronik, Museum, Kreisblatt, Prämien, Foto mit dem Star). Sieg = Sensation
// und Einzug in die nächste Runde (Sponsorprämie); knappe Niederlage (höchstens ein Tor Unterschied, auch nach
// Verlängerung/Elfmeterschießen) = achtbar; sonst nur das Erlebnis. Ein Saisonrückschlag wird daraus nie.
function bundMemory(c, cup, tie, won) {
  const me = humanClub(c).id;
  const r = tie.round;
  const rname = roundName(cup, r);
  const hosting = tie.home === me;
  const opp = pokalClub(c, cup, hosting ? tie.away : tie.home);
  const gf = hosting ? tie.result.home : tie.result.away;
  const ga = hosting ? tie.result.away : tie.result.home;
  const close = !won && ga - gf <= 1;
  const pens = tie.pens ? (hosting ? `${tie.pens.home}:${tie.pens.away}` : `${tie.pens.away}:${tie.pens.home}`) : null;
  const score = `${gf}:${ga}${tie.et ? ` ${tr('n. V.', 'a.e.t.')}` : ''}${pens ? ` (${pens} ${tr('i. E.', 'on pens')})` : ''}`;
  const club = humanClub(c).name;
  const last = r === cup.rounds.length - 1;
  (c.bundGames ??= []).push({ season: c.season, year: cup.year, round: r, opp: opp.name, klass: klassOf(cup.levels[opp.id]), gf, ga, et: !!tie.et, pens, won, close });
  const rng = createRng((c.seed * 3 + c.season * 7 + gf * 13 + ga + r * 31) >>> 0);
  const news = (list) => (c.pendingNews ??= []).push(rng.pick(list));
  if (won) {
    adjustMood(c, r === 0 ? 0.25 : 0.12);
    chronicle(c, r === 0
      ? tr(`SENSATION im ${BUND_NAME} ${cup.year}: ${club} wirft den Profiverein ${opp.name} raus (${score}).`, `SENSATION in the ${BUND_NAME} ${cup.year}: ${club} knock out professional club ${opp.name} (${score}).`)
      : tr(`${BUND_NAME} ${cup.year}, ${rname}: ${club} schlägt schon wieder einen Profi – ${opp.name} (${score}).`, `${BUND_NAME} ${cup.year}, ${rname}: ${club} beat yet another professional side – ${opp.name} (${score}).`), 'pokal');
    cup.log.push(tr(`${rname}: ${score} gegen ${opp.name}${last ? ' – POKALSIEG!' : '. Weiter!'}`, `${rname}: ${score} against ${opp.name}${last ? ' – CUP WINNERS!' : '. Through!'}`));
    news(r === 0 ? BUND_TEXT.win(opp.name, club, score) : BUND_TEXT.winLater(opp.name, club, score, rname));
    const p = sponsorPraemie(c, 'bund', BUND_SPONSOR[r]);
    if (p) {
      book(c, tr(`Prämie ${p.sponsor.name}: ${rname} ${BUND_NAME}`, `Bonus ${p.sponsor.name}: ${BUND_NAME} ${rname}`), p.amount);
      adjustRel(p.sponsor, 12);
      cup.log.push(tr(`${p.sponsor.name} legt ${num(p.amount)} € Prämie drauf.`, `${p.sponsor.name} add a €${num(p.amount)} bonus.`));
    } else if (r === 0) cup.log.push(tr('Ohne Hauptsponsor gibt es keine Prämie – nur den Ruhm.', 'No main sponsor, no bonus – just the glory.'));
  } else if (close) {
    adjustMood(c, 0.06);
    chronicle(c, tr(`Achtbar im ${BUND_NAME} ${cup.year} (${rname}): ${club} verliert nur knapp gegen den Profiverein ${opp.name} (${score}).`, `Honourable exit in the ${BUND_NAME} ${cup.year} (${rname}): ${club} lose narrowly to professional club ${opp.name} (${score}).`), 'pokal');
    cup.log.push(tr(`${rname}: knapp ausgeschieden gegen ${opp.name} (${score}). Die Stadt ist stolz.`, `${rname}: narrow exit against ${opp.name} (${score}). The town is proud.`));
    news(BUND_TEXT.closeLoss(opp.name, club, score));
  } else {
    adjustMood(c, 0.02);
    cup.log.push(tr(`${rname}: ausgeschieden gegen ${opp.name} (${score}). Ein Erlebnis bleibt es trotzdem.`, `${rname}: out against ${opp.name} (${score}). An experience all the same.`));
    news(BUND_TEXT.loss(opp.name, club, score));
  }
  // Rundenprämie des Verbands (Verdopplung je Runde, siehe BUND_PRIZE) – wer mitspielt, bekommt sie, ob Sieg oder Niederlage.
  const mult = last ? (won ? BUND_PRIZE_WINNER : BUND_PRIZE[5]) : BUND_PRIZE[r];
  const prize = Math.round(Math.min(homeUnit(c.level ?? 1), BUND_PRIZE_UNIT_MAX) * mult);
  book(c, tr(`Rundenprämie ${BUND_NAME} (${rname})`, `${BUND_NAME} round bonus (${rname})`), prize);
  cup.log.push(tr(`Rundenprämie des Verbands: ${num(prize)} €.`, `Round bonus from the association: €${num(prize)}.`));
  // Foto mit dem Star des Profivereins: kommt in die Vitrine (einmal je Verein), wenn das Spiel wirklich stattfand.
  if (!tie.quick && !(c.trophies ?? []).some((t) => t.kind === 'foto' && t.club === opp.id)) {
    const star = [...opp.squad].map((i) => playerOf(c, i)).sort((a, b) => b.rating - a.rating)[0];
    c.trophies = [...(c.trophies ?? []), { name: tr(`Foto mit ${star.name} (${opp.short})`, `Photo with ${star.name} (${opp.short})`), season: c.season, kind: 'foto', club: opp.id }];
  }
}

// Wochenchat zum Profispiel: Auslosung im Kreisblatt, Kartenansturm, Vorfreude in der Gruppe, Aufbau, Spieltag – je Runde.
export function bundChat(c, chat) {
  const cup = pokalOf(c, 'bund');
  const left = cup && !cup.done && !cup.out ? cup.rounds[cup.round] - c.round : -1;
  if (left < 0) return;
  const rng = createRng((c.seed * 5 + c.season * 11 + c.round * 3) >>> 0);
  const club = humanClub(c);
  const tie = roundTies(cup)[0];
  const opp = pokalClub(c, cup, tie.home === club.id ? tie.away : tie.home).name;
  const talkers = club.squad.filter((idx) => !isCoach(c, idx));
  const say = (text, time) => talkers.length && chat.push({ from: rng.pick(talkers), text, time });
  if (cup.drawn !== cup.round) {
    cup.drawn = cup.round;
    const first = cup.round === 0;
    chat.push({ from: null, text: first ? rng.pick(BUND_TEXT.draw(opp, club.name)) : rng.pick(BUND_TEXT.drawLater(opp, club.name, roundName(cup))), time: 'Mo 07:30', press: true });
    if (tie.home === club.id) chat.push({ from: null, text: rng.pick(BUND_TEXT.tickets(opp)), time: 'Mo 12:15', press: true });
    say(rng.pick(BUND_TEXT.chat(opp)), 'Mo 07:52');
    say(rng.pick(BUND_TEXT.chat(opp)), 'Mo 09:10');
  } else if (left > 0) {
    if (tie.home === club.id && tie.venue === 'stands') chat.push({ from: null, text: rng.pick(BUND_TEXT.hype(opp)), time: 'Do 06:30', press: true }); // Tribüne per Tieflader: nur, wenn sie wirklich gemietet wurde
    say(rng.pick(BUND_TEXT.chat(opp)), 'Do 18:20');
  }
  if (left === 0) {
    if (tie.home === club.id) chat.push({ from: null, text: rng.pick(BUND_TEXT.matchday(opp)), time: 'Fr 17:45', press: true });
    say(rng.pick(BUND_TEXT.chat(opp)), 'Fr 18:30');
  }
}

// Hauptsponsor zahlt für den Pokalsieg (Höhe: PRAEMIE). Ohne Sponsor gibt es nur den Pokal.
function praemie(c, cup, kind) {
  const p = sponsorPraemie(c, kind);
  if (!p) return cup.log.push(tr('Ohne Hauptsponsor gibt es keine Prämie – nur den Pokal.', 'No main sponsor, no bonus – just the trophy.'));
  const cfg = POKALE[kind];
  book(c, tr(`Pokalprämie ${p.sponsor.name}: ${cfg.name}`, `Cup bonus ${p.sponsor.name}: ${cfg.name}`), p.amount);
  adjustRel(p.sponsor, 8);
  cup.log.push(tr(`${p.sponsor.name} legt ${num(p.amount)} € Prämie drauf.`, `${p.sponsor.name} add a €${num(p.amount)} bonus.`));
}

// Zu Wochenbeginn (startWeek): anmelden, und Runden, deren Woche vorbei ist, ohne uns ausspielen.
export function advancePokale(c) {
  for (const kind of KINDS) {
    // Anmelden bis zur ersten Runde (alte Spielstände mitten in der Saison steigen erst nächste Saison ein).
    if (!pokalOf(c, kind) && pokalEligible(c, kind) && !seasonOver(c) && c.round <= pokalRounds(c, kind)[0]) startPokal(c, kind);
    const cup = pokalOf(c, kind);
    if (!cup || cup.done) continue;
    let guard = 0;
    while (!cup.done && cup.rounds[cup.round] < c.round && guard++ < 8) finishRound(c, kind);
  }
  advanceEuro(c); // Europapokal (europa.js): anmelden in der ersten Woche, verpasste Termine ausspielen
}

function finishPokal(c, kind, winner) {
  const cup = pokalOf(c, kind);
  const cfg = POKALE[kind];
  cup.winner = winner;
  cup.done = true;
  const me = humanClub(c).id;
  if (winner === me) cup.wonRound = c.round; // Vereinsheim meldet den Sieg gleich in dieser Woche (pokalWonNow)
  const final = roundTies(cup).at(-1);
  const name = pokalClub(c, cup, winner).name;
  if (kind === 'bund') {
    if (winner === me) {
      c.trophies = [...(c.trophies ?? []), { name: `${cfg.name} ${cup.year}`, season: c.season }];
      adjustMood(c, 0.3);
      const pro = (c.level ?? 1) >= LEVEL_PROFI;
      if (pro) chronicle(c, tr(`${cfg.name}sieger ${cup.year}! ${humanClub(c).name} holt den Pokal in die eigene Stadt.`, `${cfg.name} winners ${cup.year}! ${humanClub(c).name} bring the cup home.`), 'pokalsieg');
      else chronicle(c, tr(`${cfg.name}sieger ${cup.year}! Ein Amateurverein hat den ${cfg.name} gewonnen. ${humanClub(c).name} im Märchenland.`, `${cfg.name} winners ${cup.year}! An amateur club has won the ${cfg.name}. ${humanClub(c).name} in fairy-tale land.`), 'pokalsieg');
      cup.log.push(tr(`POKALSIEGER! Der ${cfg.name} steht in der Vitrine.`, `CUP WINNERS! The ${cfg.name} is in the cabinet.`));
      if (pro) cup.log.push(tr(`Als Pokalsieger seid ihr nächste Saison mindestens im ${EURO_NAMES[CUP_QUAL]} dabei – wenn ihr dann in der 1. Liga spielt.`, `As cup winners you enter at least the ${EURO_NAMES[CUP_QUAL]} next season – if you are in the top division then.`));
    } else if (cup.field) cup.log.push(tr(`${cfg.name}sieger ${cup.year}: ${name}.`, `${cfg.name} winners ${cup.year}: ${name}.`));
  } else if (winner === me) {
    const opp = pokalClub(c, cup, final.home === me ? final.away : final.home).name;
    c.trophies = [...(c.trophies ?? []), { name: `${cfg.name} ${cup.year}`, season: c.season }];
    adjustMood(c, 0.2);
    chronicle(c, tr(`${cfg.name}sieger ${cup.year}! Finale gegen ${opp}.`, `${cfg.name} winners ${cup.year}! Final against ${opp}.`), 'pokalsieg');
    cup.log.push(tr(`POKALSIEGER! Der ${cfg.name} steht in der Vitrine.`, `CUP WINNERS! The ${cfg.name} is in the cabinet.`));
    if (kind === 'kreis') {
      c.pokalQual = c.season + 1; // nächste Saison im Bezirkspokal (ab Kreisliga A)
      cup.log.push(tr('Als Kreispokalsieger seid ihr nächste Saison im Bezirkspokal dabei – wenn ihr dann mindestens in der Kreisliga A spielt.', 'As District Cup winners you enter next season\'s County Cup – if you are in the Premier Division or above by then.'));
    } else if (kind === 'bezirk') {
      c.landQual = c.season + 1; // nächste Saison im Landespokal (ab Kreisliga A)
      cup.log.push(tr(`Als Bezirkspokalsieger seid ihr nächste Saison im ${POKALE.land.name} dabei – wenn ihr dann mindestens in der Kreisliga A spielt.`, `As County Cup winners you enter next season's ${POKALE.land.name} – if you are in the Premier Division or above by then.`));
    } else if (kind === 'land') {
      c.bundQual = c.season + 1; // nächste Saison: erste Runde gegen einen Profi
      cup.log.push(tr(`Als Landespokalsieger seid ihr nächste Saison im ${BUND_NAME} – erste Runde gegen einen Profiverein, Heimrecht.`, `As State Cup winners you enter next season's ${BUND_NAME} – first round at home against a professional club.`));
    }
    praemie(c, cup, kind);
  } else if (final.home === me || final.away === me) {
    adjustMood(c, 0.04);
    chronicle(c, tr(`Im Finale des ${cfg.name}s ${cup.year} gegen ${name} verloren.`, `Lost the ${cfg.name} final ${cup.year} to ${name}.`), 'finale');
    cup.log.push(tr(`Finale verloren. ${cfg.name}sieger: ${name}.`, `Lost the final. ${cfg.name} winners: ${name}.`));
  } else cup.log.push(tr(`${cfg.name}sieger: ${name}.`, `${cfg.name} winners: ${name}.`));
  // Gäste verlassen den Spielstand wieder.
  for (const g of cup.guests) for (const idx of g.squad) if (!c.clubs.some((x) => x.squad.includes(idx))) delete c.players[idx];
}
