import { tr } from '../core/i18n.js';
import { clamp } from '../core/math.js';
import { createRng } from '../core/rng.js';
import { HIGHER_AMATEUR_CLUBS, LOWER_LEAGUES, PRO_CLUBS } from '../data/clubs.js';
import { LEGEND_ARCHETYPES } from '../data/legends.js';
import { HAIR_COLORS, JOBS_V3, NAME_EDITIONS, SKIN_TONES } from '../data/names.js';
import { hairIndex, personIdentity, regionalize, skinIndex } from '../data/origins.js';
import { RANDOM_TRAIT_IDS } from '../data/traits.js';
import { rollTier, tierById } from '../data/tiers.js';
import { deriveMind } from './mind.js';
import { deriveStrength } from './strength.js';

export const POSITIONS = tr({ gk: 'Torwart', def: 'Abwehr', mid: 'Mittelfeld', fwd: 'Sturm', fan: 'Zuschauer' }, { gk: 'Goalkeeper', def: 'Defence', mid: 'Midfield', fwd: 'Attack', fan: 'Spectator' });

// Freizeitkick-Mischung für Schnellspiele: meist OK/Gut, Stars sind selten,
// ein Ex-Profi ist ein kleines Wunder.
export const HOBBY_TIER_WEIGHTS = { ok: 0.62, gut: 0.28, stark: 0.08, dorfstar: 0.018, superstar: 0.0018, legende: 0.0002 };

// Schwerpunkte je Position (Aufschlag auf die Grundwerte).
const FOCUS = {
  gk: { keeping: 0.2, passing: -0.05, shooting: -0.1 },
  def: { tackling: 0.08, heading: 0.07, shooting: -0.05 },
  mid: { passing: 0.07, stamina: 0.06, technique: 0.03 },
  fwd: { shooting: 0.08, pace: 0.05, tackling: -0.08 },
};

// Fähigkeiten, die gewürfelt werden. „strength" (Körper) steht bewusst NICHT hier: ein weiterer Wurf je Spieler
// würde den Zufallsstrom des ganzen Pools (Namen, Looks, Werte) verschieben. Er wird ohne Zufallsstrom aus Aussehen
// und Position abgeleitet (strength.js, deriveStrength).
const ROLL_ATTRS = ['pace', 'stamina', 'technique', 'passing', 'shooting', 'tackling', 'heading', 'keeping'];

const STORIES = {
  superstar: [
    (c) => tr(`Spielte ${c.years} Jahre ${c.league} beim ${c.amateur}. Dann kamen Job, Haus und Kinder – aber das Kicken lässt er sich nicht nehmen.`, `Played ${c.years} years of ${c.league} football at ${c.amateur}. Then came job, house and kids – but nobody is taking his Sunday kickabout away.`),
    (c) => tr(`Stand mal im erweiterten Profikader von ${c.club}. Kreuzband, zweimal. Jetzt spielt er zum Spaß – und immer noch besser als alle anderen.`, `Was once on the fringes of the ${c.club} first team. Cruciate ligament, twice. Now he plays for fun – and still better than everyone else.`),
    (c) => tr(`Aus der A-Jugend von ${c.club}. Hat sich damals fürs Studium entschieden. Bereut es nur sonntags ein bisschen.`, `Came through the ${c.club} U19s. Chose university instead. Only regrets it a little, on Sundays.`),
    (c) => tr(`${c.years} Jahre ${c.league}, Kapitän beim ${c.amateur}. Ist wegen der Schwiegereltern hergezogen.`, `${c.years} years of ${c.league}, captain at ${c.amateur}. Moved here because of the in-laws.`),
  ],
  dorfstar: [
    (c) => tr(`Torschützenkönig der Kreisliga ${c.year}. Im Ort kennt ihn jeder, im Vereinsheim hat er einen Stammplatz.`, `Top scorer of the district league in ${c.year}. Everyone in town knows him, and he has his own stool at the clubhouse bar.`),
    (c) => tr(`War mal Landesliga beim ${c.amateur}. Kam für die Liebe zurück ins Dorf.`, `Played Landesliga at ${c.amateur}. Came back to the village for love.`),
    () => tr('Macht seit 15 Jahren jedes Tor, das zählt. Behauptet er zumindest.', 'Has scored every goal that mattered for 15 years. Or so he claims.'),
    () => tr('Hat als Einziger im Team eigene Schienbeinschoner. Und einen Spitznamen, den alle benutzen.', 'The only one in the team with his own shin pads. And a nickname everyone uses.'),
  ],
};

// Karrierejahre passen zum Alter: frühestens mit 18 bei den Herren.
// Berufe passend zum Alter – kein 17-jähriger Frührentner. Ersetzt nur den
// gezogenen Beruf, damit die Zufallsfolge (und damit der Pool) gleich bleibt.
const MIN_AGE = { Frührentner: 38, 'Student (12. Semester)': 23, Zahnarzt: 26, Steuerberater: 26, Grundschullehrer: 25, Versicherungsmakler: 22, Doktorand: 24, Pfarrer: 28, Immobilienmakler: 23, Winzer: 22, Kioskbesitzer: 24, Tierarzt: 26, Fluglotse: 24, Kommunalpolitiker: 25, Physiotherapeut: 21, Sportlehrer: 25, Musiklehrer: 25, Bestatter: 22, Förster: 23, Gerichtsvollzieher: 26, Uhrmacher: 21, Hufschmied: 20, Ergotherapeut: 21, Logopäde: 21, Hausarzt: 31, Chirurg: 31, Apotheker: 26, Psychologe: 25, Gymnasiallehrer: 26, Architekt: 25, Bauingenieur: 23, Pilot: 23, Rechtsanwalt: 27, Archäologe: 25, Gastwirt: 23 };
const YOUNG_JOBS = ['Schüler (Abi-Jahrgang)', 'Azubi Kfz-Mechatroniker', 'Azubi Elektriker', 'FSJ im Altenheim', 'Schüler'];

export function fitProfession(job, age) {
  if (age <= 18 && !job.startsWith('Azubi')) return YOUNG_JOBS[(job.length + age) % YOUNG_JOBS.length];
  if (age < (MIN_AGE[job] ?? 0)) return YOUNG_JOBS[(job.length + age) % 3];
  return job;
}

function careerFacts(rng, age) {
  return {
    years: rng.int(Math.min(3, age - 18), Math.max(3, Math.min(16, age - 19))),
    club: rng.pick(PRO_CLUBS),
    amateur: rng.pick(HIGHER_AMATEUR_CLUBS),
    league: rng.pick(LOWER_LEAGUES),
    year: rng.int(2012, 2025),
    goals: rng.int(100, 170),
    games: rng.int(260, 430),
  };
}

// Aussehen nach Herkunft für Spieler außerhalb des Pools (Nationalteams: erfundene Kaderspieler, nationalteams.js).
export const lookFor = (rng, age, origin) => makeLook(rng, age, {}, origin);

// origin: Herkunft aus der Namenswahl (ab Auflage 4) – Haut und Haar passen dann dazu.
// Ohne Herkunft bleibt es beim alten Würfeln, damit alte Spielstände gleich aussehen.
function makeLook(rng, age, overrides = {}, origin = null) {
  return {
    skin: origin ? SKIN_TONES[skinIndex(rng, origin)] : rng.pick(SKIN_TONES),
    hair: origin ? HAIR_COLORS[hairIndex(rng, origin, age)] : rng.pick(HAIR_COLORS),
    bald: age > 30 && rng.chance(0.35),
    beard: rng.chance(0.3),
    belly: age > 28 ? rng.next() * 0.9 : rng.next() * 0.3,
    height: rng.range(0.93, 1.07),
    ...overrides,
  };
}

function pickTraits(rng, dist) {
  const roll = rng.next();
  let count = 0;
  for (let acc = dist[0]; roll >= acc && count < dist.length - 1; acc += dist[count + 1]) count++;
  const traits = [];
  while (traits.length < count) {
    const t = rng.pick(RANDOM_TRAIT_IDS);
    if (!traits.includes(t)) traits.push(t);
  }
  return traits;
}

// Name mit Herkunft; die ältesten Namenslisten kennen keine Herkunft.
const identityOf = (names, rng, age) => (names.identity ? names.identity(rng, age) : { name: names.person ? names.person(rng, age) : `${rng.pick(names.first)} ${rng.pick(names.last)}`, origin: null });

function generateLegend(rng, role, names) {
  // Passender Archetyp zur gewünschten Position, sonst irgendeiner (außer Torwart).
  const fitting = LEGEND_ARCHETYPES.filter((a) => (role === 'gk' ? a.role === 'gk' : a.role !== 'gk'));
  const arch = rng.pick(fitting.length ? fitting : LEGEND_ARCHETYPES);
  const age = rng.int(32, 42);
  const attrs = {};
  for (const k of ROLL_ATTRS) attrs[k] = clamp(arch.attrs[k] + rng.gauss() * 0.02, 0.05, 0.98);
  const id = identityOf(names, rng, age);
  const legend = {
    name: id.name,
    age,
    profession: rng.pick(['Privatier', 'Hat eine Fußballschule', 'Teilhaber im Autohaus', 'Gelegentlich TV-Experte']),
    tier: 'legende',
    archetype: arch.id,
    title: arch.title,
    position: arch.role,
    backstory: arch.story(careerFacts(rng, age)),
    attrs,
    traits: [...arch.traits],
    look: makeLook(rng, age, arch.look, id.origin),
  };
  // Körper: Archetyp-Wert, sonst aus dem Aussehen (kein weiterer Zufallswurf, siehe ROLL_ATTRS).
  legend.attrs.strength = arch.attrs.strength ?? deriveStrength(legend);
  Object.assign(legend.attrs, deriveMind(legend)); // Spielintelligenz (mind.js), ebenfalls ohne Zufallsstrom
  return legend;
}

export function generatePlayer(rng, { role = 'mid', tier = null, tierWeights = null, names = { identity: personIdentity, jobs: JOBS_V3 } } = {}) {
  const t = tier ? tierById(tier) : rollTier(rng, tierWeights);
  let player;
  if (t.id === 'legende') {
    player = generateLegend(rng, role, names);
  } else {
    const age = rng.int(t.age[0], t.age[1]);
    const [lo, hi] = t.range;
    const focus = FOCUS[role] ?? {};
    const attrs = {};
    for (const k of ROLL_ATTRS) attrs[k] = clamp(rng.range(lo, hi) + rng.gauss() * 0.04 + (focus[k] ?? 0), 0.08, 0.92);
    if (role !== 'gk') attrs.keeping = 0.1 + rng.next() * 0.2;
    if (age > 32) {
      attrs.pace = clamp(attrs.pace - 0.1, 0.08, 1);
      attrs.stamina = clamp(attrs.stamina - 0.06, 0.08, 1);
      attrs.technique = clamp(attrs.technique + 0.05, 0.08, 1);
    }
    const stories = STORIES[t.id];
    const id = identityOf(names, rng, age);
    player = {
      name: id.name,
      age,
      profession: fitProfession(rng.pick(names.jobs), age),
      tier: t.id,
      position: role,
      backstory: stories ? rng.pick(stories)(careerFacts(rng, age)) : null,
      attrs,
      traits: pickTraits(rng, t.traits),
      look: makeLook(rng, age, {}, id.origin),
    };
    // Körper aus Größe, Bauch, Alter und Position (ohne Zufallsstrom): siehe strength.js.
    player.attrs.strength = deriveStrength(player);
    Object.assign(player.attrs, deriveMind(player)); // Antizipation, Übersicht, Stellungsspiel (mind.js), ohne Zufallsstrom
  }
  player.rating = ratePlayer(player, 99, 3); // Grundstärke mit den alten Gewichten (Pool fest für alle Spielstände); ab Modell 3 rechnen playerOf und lifted neu
  return player;
}

// Stärke 1–99, gewichtet nach Position.
export const RATING_WEIGHTS = {
  gk: { keeping: 0.6, passing: 0.1, pace: 0.1, technique: 0.1, stamina: 0.1 },
  def: { tackling: 0.3, heading: 0.15, pace: 0.15, passing: 0.15, stamina: 0.15, technique: 0.1 },
  mid: { passing: 0.25, technique: 0.25, stamina: 0.2, tackling: 0.1, shooting: 0.1, pace: 0.1 },
  fwd: { shooting: 0.3, technique: 0.2, pace: 0.2, heading: 0.1, passing: 0.1, stamina: 0.1 },
};
// Gewichte nach gemessener Wirkung im Spiel (docs/KONZEPT-SPIELERSTAERKE.md 11.6: Regression der Tordifferenz auf zufällige
// Werteverschiebungen je Position, 800 Spiele Rasenplatz + 600 Sportplatz, Engine Stand 2026-10-30). Positive Anteile je Position,
// auf 0,05 gerundet; Werte im Rauschen weggelassen; Kopfball 0,05 bei Abwehr und Sturm vorläufig (auf 7er/9er kaum messbar, Großfeld
// fehlt). Noch nicht in Gebrauch – erst nach der Prüfung an echten Kadern (scripts/rating-validate.mjs).
export const RATING_WEIGHTS_V2 = {
  gk: { keeping: 0.85, passing: 0.15 },
  def: { strength: 0.3, technique: 0.25, pace: 0.2, tackling: 0.15, passing: 0.05, heading: 0.05 },
  mid: { pace: 0.2, strength: 0.2, tackling: 0.15, technique: 0.15, passing: 0.15, stamina: 0.1, shooting: 0.05 },
  fwd: { shooting: 0.3, technique: 0.2, pace: 0.15, tackling: 0.15, strength: 0.05, passing: 0.05, stamina: 0.05, heading: 0.05 },
};

// Gewichte nach Wirkung im heutigen Spiel (Balancing-QA V6b, docs/BALANCING-QA-17-V6B-GEWICHTE.md; Nutzerentscheid 2026-12-02:
// Anzeige und Anheben, nur neue Karrieren = Stärkemodell 4). Regression wie V2 (scripts/qa-attr-exp.mjs reg, je 2 000 Spiele
// Großfeld Niveau 1 und 5, Rasenplatz 7er Niveau 1, Engine nach V6a), gemittelt; nur Werte mit |t| ≥ 2, Anteile auf 0,05 gerundet.
export const RATING_WEIGHTS_V3 = {
  gk: { keeping: 0.8 }, // Summe 0,8 wie der Technikanteil bisher (0,6 + Passen + Technik): Anheben und Skala bleiben für Torhüter gleich
  def: { tackling: 0.4, pace: 0.3, passing: 0.3 },
  mid: { tackling: 0.25, pace: 0.2, technique: 0.15, passing: 0.1, shooting: 0.1, strength: 0.1, stamina: 0.05 },
  fwd: { shooting: 0.35, pace: 0.15, technique: 0.15, tackling: 0.15, strength: 0.15, stamina: 0.05 },
};
// Ausgleich je Position (Punkte): Mittel des Spielerpools (25 000) mit V3 auf das Mittel mit den alten Gewichten gehoben
// (Abwehr 45,1 → 45,8, Mittelfeld 42,4 → 46,7, Torwart 50,5 → 54,2, Sturm gleich). So bleibt die Skala – Ligaziele, Pokal-,
// Europapokal- und Entwicklungstabellen sind in ihr geeicht –, nur die Reihenfolge innerhalb einer Position ändert sich (hergeleitet).
export const RATING_OFFSET_V3 = { gk: 3.7, def: 0.7, mid: 4.3, fwd: 0 };
// Gewichte je Stärkemodell: bis 3 RATING_WEIGHTS, ab 4 RATING_WEIGHTS_V3. Aktives Modell = das der geladenen Karriere
// (career.js createCareer/migrateCareer setzen es, wie registerCustomPlayers); ohne Karriere (Engine, Tests) Modell 3.
export const RATING_MODEL = { model: 3 };
export const weightsFor = (model = RATING_MODEL.model) => (model >= 4 ? RATING_WEIGHTS_V3 : RATING_WEIGHTS);
export const useRatingModel = (model) => (RATING_MODEL.model = model ?? 1);

// Besonderheiten zählen mit: Ex-Profis spielen deutlich über ihren Laufwerten.
export const TRAIT_RATING = { ex_profi: 12, meckerer: -2, raucher: -2 };

// max: Obergrenze der Stärke – 99 im alten Modell, im Stärkemodell 2 (neue Karrieren) ohne Deckel (Konzept 12.2).
export function ratePlayer(p, max = 99, model = RATING_MODEL.model) {
  const W = weightsFor(model);
  const w = W[p.position] ?? W.mid;
  let sum = 0;
  for (const [k, v] of Object.entries(w)) sum += p.attrs[k] * v;
  const bonus = p.traits.reduce((b, t) => b + (TRAIT_RATING[t] ?? 1), 0) + (model >= 4 ? RATING_OFFSET_V3[p.position] ?? RATING_OFFSET_V3.mid : 0);
  return Math.max(1, Math.min(max, Math.round(sum * 100 + bonus)));
}

export function generateTeam(rng, preset, roles, { tierWeights = HOBBY_TIER_WEIGHTS } = {}) {
  return { ...preset, players: roles.map((role) => generatePlayer(rng, { role, tierWeights })) };
}

// Der große Spielerpool: jeder Spieler entsteht deterministisch aus Seed und
// Nummer – 25.000 Leute, ohne dass man sie speichern muss.
const POSITION_ROLL = [
  ['gk', 0.1],
  ['def', 0.3],
  ['mid', 0.35],
  ['fwd', 0.25],
];

// region: Bundesland für regionale Namen (origins.js regionalize) – erst nach dem Würfeln, damit Werte und „Körper“ gleich bleiben.
export function createPlayerPool({ seed = 1921, size = 25000, edition = 2, region = null } = {}) {
  const names = NAME_EDITIONS[edition] ?? NAME_EDITIONS[2];
  const cache = new Map();
  const get = (index) => {
    if (cache.has(index)) return cache.get(index);
    const rng = createRng((seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0);
    let r = rng.next();
    let role = 'mid';
    for (const [pos, w] of POSITION_ROLL) {
      if ((r -= w) < 0) {
        role = pos;
        break;
      }
    }
    const p = { ...generatePlayer(rng, { role, names }), id: `pool-${index}`, poolIndex: index };
    if (region) p.name = regionalize(p.name, p.age, index, region);
    cache.set(index, p);
    return p;
  };
  // Nachfolger unter derselben Nummer (career/renewal.js): Position, Klasse, Werte und Besonderheiten bleiben, der Mensch ist neu. gen: der
  // wievielte (ab 1), now: sein heutiges Alter. Je Nummer liegt nur der aktuelle im Speicher.
  const heirs = new Map();
  const heir = (index, gen, now) => {
    const last = heirs.get(index);
    if (last?.gen === gen && last.now === now) return last.p;
    const base = get(index);
    const [lo, hi] = tierById(base.tier).age;
    const rng = createRng((seed ^ Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(gen, 0x85ebca6b)) >>> 0);
    const arch = base.archetype ? LEGEND_ARCHETYPES.find((a) => a.id === base.archetype) : null;
    const id = identityOf(names, rng, lo);
    // Beruf: bis 18 Schule oder Lehre, bis zum Mindestalter des Berufs Studium oder Lehre (wie playerOf), dann der Beruf.
    const job = arch ? base.profession : rng.pick(names.jobs.filter((j) => (MIN_AGE[j] ?? 0) <= 28));
    const young = now <= 18 ? fitProfession(job, 18) : index % 2 ? 'Student (1. Semester)' : 'Azubi Bürokaufmann';
    // Aussehen wie beim Würfeln (makeLook): Glatze erst über 30, Bauch erst über 28.
    const look = makeLook(rng, 35, arch?.look, id.origin);
    if (now <= 30 && !arch) look.bald = false;
    if (now <= 28) look.belly /= 3;
    const tell = arch ? arch.story : STORIES[base.tier] ? rng.pick(STORIES[base.tier]) : null;
    const p = {
      ...base,
      name: region ? regionalize(id.name, lo, index + gen * size, region) : id.name,
      age: base.age - gen * (hi - lo + 1),
      profession: now <= 18 || now < (MIN_AGE[job] ?? 0) ? young : job,
      backstory: tell ? tell(careerFacts(rng, lo)) : null,
      look,
    };
    heirs.set(index, { gen, now, p });
    return p;
  };
  let all = null;
  const everyone = () => (all ??= Array.from({ length: size }, (_, i) => get(i)));
  return {
    size,
    get,
    heir,
    everyone,
    countByTier() {
      const counts = {};
      for (const p of everyone()) counts[p.tier] = (counts[p.tier] ?? 0) + 1;
      return counts;
    },
    byTier(tier) {
      return everyone().filter((p) => p.tier === tier);
    },
  };
}
