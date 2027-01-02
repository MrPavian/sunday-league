// Karriere: eine Saison in der Freizeitliga. Der Zustand ist reines JSON
// (speicherbar); Spieler werden nur über ihre Pool-Nummer referenziert.
import { lifted, liftedAt, niveauOf, TOP_NIVEAU } from '../sim/niveau.js';
import { attrMax, bonusAttr } from '../sim/skill.js';
import { logGrade, logSeason, monthlyAward, seasonAward, trimAwards } from './awards.js';
import { getLang, tr } from '../core/i18n.js';
import { legacySeasonEnd } from './legacy.js';
import { sponsorResult } from './sponsors.js';
import { autoTrip } from './trip.js';
import { absenceMul as facilityAbsence, capacity, fansMul, growthMul, recruitBonus, weeklyFacilities, youthExtra, youthGrowthMul } from './facilities.js';
import { applyPlatz, ensureVertrag, heatedHome, nachholAbsence, platz, platzNewSeason, sperreCheck, sperreText, weeklyPlatz } from './platz.js';
import { createRng } from '../core/rng.js';
import { createPlayerPool, ratePlayer, useRatingModel } from '../sim/generator.js';
import { deductionOf, weeklyDebt } from './debt.js';
import { slotRating } from '../sim/position.js';
import { ensureMind, MIND, MIND_KEYS } from '../sim/mind.js';
import { ATTR_KEYS, ensureStrength } from '../sim/strength.js';
import { afterMatchPositions, deliverGrumbles, famAt, migratePositions, posFamOf } from './positions.js';
import { isRival } from './rivals.js';
import { facesNemesis, hotDuel } from './coachrival.js';
import { clubNumbers, numberOf, numbersOn } from './numbers.js';
import { applyReferee, officialsFor, recordReferee } from './referees.js';
import { createMatch, MATCH, setVenueHome, stepMatch } from '../sim/match.js';
import { createChanceLog, feedChances } from '../sim/chances.js';
import { PITCHES } from '../sim/pitch.js';
import { allPlayers, subRuleFor } from '../sim/squad.js';
import { gradePlayers } from '../sim/stats.js';
import { absenceChance, DECLINE_TEXT, FAREWELL, fulltime, INJURED, JOIN_TEXT, LATE, LATE_STRICT, noReasons, NUDGE_NO, NUDGE_YES, PRO_ABSENCE, PRO_NO, RUMOR_SOURCES, YES } from './chat.js';
import { runHooks } from './hooks.js';
import { EXTRA_CLUBS, HUMAN_CLUB_DEFAULT, LEAGUES, leagueClubs, maxLevel } from './clubs.js';
import { blockText, championWaives, promotionBlock } from './license.js';
import { cpuMoves, ensureLeagues, growLeagues, membersOf, movesNotes, shrinkLeagues, syncOwnLeague } from './pyramid.js';
import { edges, isReal, REAL_LEAGUE, REAL_RULES, realClubs, zones } from './realleagues.js';
import { leagueTitle, localizeClubs, localized, VERBAENDE } from './verband.js';
import { autoRelegation, nextRelegationPitch, relegationNeeded, relegationOf, relegationOutcome, relegationWeek } from './relegation.js';
import { applyPubToTeam } from './pub.js';
import { rollInjuries } from './injuries.js';
import { afterMatchFitness, backFromInjury, fitnessOf, weeklyFitness } from './fitness.js';
import { askAround, checkPromises, pickArgument, revealFirst, startTalk } from './recruiting.js';
import { initAcademy, ownKids, seasonAcademy, weeklyAcademy } from './academy.js';
import { weeklyYouthMatches } from './youthleague.js';
import { seasonBridge, weeklyBridge, youthFactor } from './bridge.js';
import { applyWeather, rollWeather, WEATHER, WEATHER_CHAT } from './weather.js';
import { derbyResult, isDerbyFixture } from './derby.js';
import { applyChemistry, pastLink, relationsAmong, setRelation } from './relations.js';
import { annal, applyFusion, chronicle, initSagas, sagaChat, sagaSeasonEnd, sagaWeek, yearOf } from './sagas.js';
import { reportBench } from './benchsize.js';
import { benchCrew, weeklyStaff } from './staff.js';
import { crewAt } from '../sim/benchcrew.js';
import { growthOf } from './desk.js'; // Schreibtisch des Präsidenten
import { coachWeek, hiredGrowth, presidentSeasonEnd, weeklyHired } from './president.js'; // Präsidium nach dem Traineramt (ROADMAP 11.9)
import { childrenGrowUp, coachAway, coachName, initCoach, isCoach, isPresident, personalWeek, seasonPersonal, weeklyPersonal } from './personal.js';
import { absenceFactor, advanceArcs, applyForm, autoResolve, resultMood, rollNotice, rollWeekEvent, weeklyMood } from './events.js';
import { farewellWeek, tributeDone, tributeFor } from './farewell.js';
import { healthWeek, kneeBack } from './health.js';
import { developYouth, expireYouth, initYouth, retirements, youthIntake } from './youth.js';
import { eloScale, environmentChanged, rememberEnvironment, seasonGain } from './development.js';
import { applyCards, banGames, banReason, isBanned, resetYellows, tickBans } from './suspensions.js';
import { book, closeSeasonFinances, initFinances, makeOffers, matchFinances, UPPER_FANS, weeklyFinances } from './finances.js';

import { nameEditionFor, nameLocaleOf } from '../data/names.js';
import { tierById, tierWeightsFor } from '../data/tiers.js';
import { agedLook, setNameLocale, setNameRegion } from '../data/origins.js';
import { kitPrice, useKitDeal } from './outfitter.js';
import { monthlyCoachAward, seasonCoachAward } from './coachawards.js';
import { focusWeight, trainingGrowth } from './teamtraining.js';
import { turnoutGrowth } from './turnout.js';
import { drillForMatch } from './playidea.js';
import { weeklyBanter } from './banter.js';
import { matchdaySurprise } from './matchday.js';
import { spielberichtStreng, statusFor } from './spielbericht.js';
import { TIP_IDS, weeklyTip } from './tips.js';
import { fenceVoice, heirIntake, heirMoments } from './generations.js';
import { archiveReview, trimReviews } from './review.js';
import { ANNALS, fade, seasonLine } from './annals.js';
import { slim } from './slim.js';
import { clubLifeWeek } from './clublife.js';
import { initFestival } from './festival.js';
import { abandonSummerCup } from './tournament.js';
import { coachOf, afterMatchVoice, deliverNews, grudgeMatch, preMatchVoice } from './opponents.js';
import { midSeasonReport, seasonGoalVerdict, setSeasonGoal } from './board.js';
import { relsMap } from '../sim/bonds.js';
import { generationOf, renewWorld } from './renewal.js';
import { departed } from './election.js';
import { memoryAfterMatch, placeFormers, preMatchMemories, rememberArrival, rememberDeparture, tagStories } from './memory.js';
import { matchStories, trackScoring } from './storylines.js';
import { afterMatchFriends } from './friends.js';
import { patternOrders } from './patterns.js';
import { matchPlan } from '../intel/matchplan.js';
import { afterMatchCaptain, armbandFor, fixArmband, viceOf } from './captain.js';
import { defaultCrest } from '../ui/crest.js';
import { clubTactic, normalizeTactic, systemFormation } from '../sim/tactics.js';
import { orderFits } from '../sim/plan.js';
import { pitchLesson } from './pitchlesson.js';
import { shirtSponsor, sleeveSponsor, sponsorColor, SPONSORS } from './sponsors.js';
import { advancePokale, bundChat } from './pokal.js';
import { seasonPrivat, weeklyPrivat } from './privat.js';
import { euroSeasonEnd } from './europa.js';
import { bundVenueEvent } from './bundevents.js';
import { initTiger, tigerWeek } from './tiger.js';
import { bonusesOf } from './bonuses.js';
import { closeSeasonAnalytics, recordSeasonAnalytics } from './seasonstats.js';
import { noteGoals } from './goalofmonth.js';
import { matchTactic } from './tacticpresets.js';
import { keeperGrowthMul, weeklyTeam } from './coachteam.js';
import { reserveMatchday, reserveSeasonEnd } from './reserve.js';
import { ensureU19, u19Growth, u19Matchday, u19SeasonEnd } from './u19.js';
import { rankTable } from '../core/standings.js';
import { careerAchievements, matchAchievements, seasonAchievements } from './achievements.js';
import { matchRecords } from './records.js';
import { turfOf } from './kunstrasen.js';
import { cleanTexts, plain } from './clean.js';

export const SAVE_VERSION = 1;
export const POOL_SEED = 1921;
export const SQUAD_SHAPES = {
  small: ['gk', 'def', 'def', 'def', 'mid', 'mid', 'mid', 'fwd', 'fwd'],
  large: ['gk', 'gk', 'def', 'def', 'def', 'def', 'mid', 'mid', 'mid', 'mid', 'fwd', 'fwd', 'fwd'],
  xl: ['gk', 'gk', 'def', 'def', 'def', 'def', 'def', 'mid', 'mid', 'mid', 'mid', 'mid', 'fwd', 'fwd', 'fwd'], // Kreisliga A: 9 Spieler + Bank
  xxl: ['gk', 'gk', 'def', 'def', 'def', 'def', 'def', 'def', 'def', 'mid', 'mid', 'mid', 'mid', 'mid', 'mid', 'mid', 'fwd', 'fwd', 'fwd', 'fwd'], // Bezirksliga: 11 + Bank
};
const NUDGES_PER_WEEK = 2; // Nachhaken im Teamchat: zweimal je Spieltag (vom Nutzer festgelegt, 2026-10-23)
export const MAX_SQUAD = 12; // Freizeitliga; in der Kreisklasse mehr (siehe maxSquad)
export const MIN_SQUAD = 7;
const SCOUT_ACTIONS = 2;
// Wer in der Liga spielt, zieht passende Leute an: Stufen-Verteilung je Liga in data/tiers.js (tierWeightsFor).
export const RECRUIT_BASE = { ok: 0.85, gut: 0.65, stark: 0.45, dorfstar: 0.3, superstar: 0.2, legende: 0.15 };
const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

let poolCache = null;
// Ohne Karriere (Freundschaftsspiele): Namen nach Sprache. In einer Karriere gilt ihre Auflage.
let poolEdition = nameEditionFor(getLang());
setNameLocale(nameLocaleOf(poolEdition));
let poolRegion = null; // Bundesland für regionale Namen (origins.js regionalize), null = keine
export const getPool = () => (poolCache ??= createPlayerPool({ seed: POOL_SEED, edition: poolEdition, region: poolRegion }));
// Alte Spielstände würfeln ihre Spieler mit der ersten Namensauflage. region: Bundesland der Karriere (nur deutsche Auflagen).
export function setNameEdition(edition = 1, region = null) {
  setNameLocale(nameLocaleOf(edition)); // Schiri, Trainer, Kinder … passend zu den Spielern
  const land = nameLocaleOf(edition).startsWith('en') ? null : region;
  setNameRegion(land);
  if (edition === poolEdition && land === poolRegion) return;
  poolEdition = edition;
  poolRegion = land;
  poolCache = null;
}
// Regionale Namen nur in Karrieren, die den Verband ab dieser Auflage gewählt haben (career.regionNames) – ältere Spielstände
// mit Verband behalten ihre Namen.
const regionOf = (career) => (career.regionNames ? VERBAENDE[career.verband]?.land ?? null : null);
// Eigene Spieler (du selbst, deine Kinder) liegen im Spielstand statt im Pool.
export const CUSTOM_BASE = 900000;
const CUSTOM = new Map();
export function registerCustomPlayers(career) {
  setNameEdition(career.names ?? 1, regionOf(career));
  CUSTOM.clear();
  // Alte Spielstände kennen den Körper („strength") noch nicht: aus Aussehen/Alter/Position nachtragen (strength.js,
  // ohne Zufallsstrom, also immer derselbe Wert). Pool-Spieler haben ihn von Haus aus.
  for (const [k, p] of Object.entries(career.custom ?? {})) {
    ensureStrength(p);
    ensureMind(p); // Spielintelligenz (Phase 6b) ebenso nachtragen
    CUSTOM.set(Number(k), p);
  }
}
export function addCustomPlayer(career, player) {
  career.custom ??= {};
  const idx = CUSTOM_BASE + Object.keys(career.custom).length;
  const p = { ...player, poolIndex: idx };
  ensureStrength(p);
  ensureMind(p);
  career.custom[idx] = p;
  CUSTOM.set(idx, p);
  return idx;
}
// Eigene Jugend (Akademie, Söhne von Ex-Spielern, Trainerkinder): beim Hochkommen bekommt der Spieler das Niveau seines Vereins –
// eine Stufe unter der Liga, in den Profiligen zwei (Spielwert, 2026-11-06; vorher blieb er auf Kreisliga-Stärke, in der 1. Liga
// kam ein Toptalent mit 76 bei einem Liga-Median von 179). Ohne Angabe (ältere Spielstände) wie bisher ohne Aufschlag.
export const youthNiveau = (career) => {
  const lv = career.level ?? 1;
  return Math.max(1, lv > 8 ? lv - 2 : lv - 1);
};
export const poolPlayer = (index) => CUSTOM.get(index) ?? getPool().get(index);
// Pool-Spieler dieser Karriere ohne Entwicklung und mit Grundalter: der erste unter dieser Nummer oder ein Nachfolger (renewal.js).
export const rawPlayer = (career, idx) => {
  const p = career.custom?.[idx] ?? poolPlayer(idx);
  const gen = idx < CUSTOM_BASE ? generationOf(career, p) : 0;
  if (!gen) return p;
  const [lo, hi] = tierById(p.tier).age;
  return getPool().heir(idx, gen, p.age - gen * (hi - lo + 1) + career.season - 1);
};


// Spieler, wie er in dieser Karriere gerade ist: Pool-Grundwerte plus
// Entwicklung, und jede Saison ein Jahr älter.
export function playerOf(career, idx) {
  // Stärkemodell 3: Pool-Spieler mit dem Aufschlag ihres Niveaus (sim/niveau.js); eigene Spieler (custom) ohne.
  const pn = career.proNiv?.[idx]; // Profi-Niveau 9/10 (squadPicker)
  const own = career.custom?.[idx];
  const model3 = (career.strength ?? 1) >= 3;
  const sm = career.strength ?? 1;
  const base = model3 && own?.niv ? liftedAt(own, own.niv, sm) : model3 && !own && idx < CUSTOM_BASE ? (pn ? liftedAt(rawPlayer(career, idx), pn, sm) : lifted(rawPlayer(career, idx), undefined, sm)) : rawPlayer(career, idx);
  const delta = career.players[idx]?.delta;
  const years = (career.season ?? 1) - 1;
  const extra = career.players[idx]?.addTraits; // z. B. „Ex-Profi" nach der Rückkehr
  if (!delta && years === 0 && !career.players[idx]?.job && !extra) return base;
  const attrs = { ...base.attrs };
  const model = career.strength ?? 1; // Stärkemodell 2: Technikwerte über 1, Stärke ohne Deckel (sim/skill.js attrMax)
  if (delta) for (const k of ATTR_KEYS) if (attrs[k] != null) attrs[k] = Math.max(0.05, Math.min(attrMax(k, model), attrs[k] + (delta[k] ?? 0)));
  if (delta) for (const k of MIND_KEYS) if (attrs[k] != null && delta[k]) attrs[k] = Math.max(0.05, Math.min(attrMax(k, model), attrs[k] + delta[k]));
  const age = base.age + years;
  // Aus Schülern werden mit der Zeit Studenten oder Azubis.
  const job = career.players[idx]?.job; // Jobwechsel aus einer Lebensgeschichte
  const profession = job ? job : base.profession.startsWith('Schüler') && age >= 19 ? (base.poolIndex % 2 ? 'Student (1. Semester)' : 'Azubi Bürokaufmann') : base.profession;
  const p = { ...base, attrs, age, profession, traits: extra ? [...new Set([...base.traits, ...extra])] : base.traits, look: agedLook(base.look, base.age, age, idx) };
  p.rating = ratePlayer(p, model >= 3 ? Infinity : 99, model); // Stärkemodell 3: ohne Deckel bei 99; 4: Gewichte V3
  return p;
}

// Saisonwechsel: Junge werden besser (vor allem mit Spielpraxis), Ältere langsamer. Wie viel, hängt vom verborgenen
// Entwicklungstyp, vom Höhepunkt der Position und von der Liga ab (development.js); ein Tapetenwechsel kann den
// Knoten platzen lassen. Der Zuwachs (Stärkepunkte) verteilt sich mit Zufall auf die Werte.
export function developPlayers(career) {
  const club = humanClub(career);
  const rng = createRng(hashSeed(career.seed, career.season, 17));
  const strRng = createRng(hashSeed(career.seed, career.season, 18));
  const mindRng = createRng(hashSeed(career.seed, career.season, 19));
  const report = [];
  for (const idx of club.squad) {
    const rec = career.players[idx];
    const before = playerOf(career, idx);
    const age = before.age;
    const practice = rec.apps >= 5 ? 1.3 : rec.apps >= 2 || (rec.apps2 ?? 0) >= 5 ? 1 : 0.6; // Spielpraxis in der Zweiten (reserve.js) zählt wie ein Ergänzungsspieler
    const coach = (career.staff?.cotrainer ? 1.15 : 1) * hiredGrowth(career);
    const mul = practice * coach * (age <= 23 ? youthGrowthMul(career) : 1) * trainingGrowth(career) * turnoutGrowth(career, idx) * growthMul(career) * (before.position === 'gk' ? keeperGrowthMul(career) : 1); // Trainingsplan (teamtraining.js), Trainingsgelände, Torwarttrainer (coachteam.js)
    const { gain, event, prof } = seasonGain(career, idx, before, mul, environmentChanged(career, idx, club));
    const onset = 31 + prof.declineShift; // körperlicher Abbau ab hier, die zweite Stufe drei Jahre später
    rec.delta ??= {};
    for (const k of ATTR_KEYS) {
      // Körper würfelt aus einem eigenen Strom: ein neunter Wurf je Spieler in rng würde die Entwicklung aller
      // folgenden Spieler (und alter Spielstände) verschieben.
      let d = (gain / 100) * (0.5 + (k === 'strength' ? strRng : rng).next()) * focusWeight(career, k, before.position); // Schwerpunkt verteilt den Zuwachs
      if (age >= onset && (k === 'pace' || k === 'stamina')) d -= age >= onset + 3 ? 0.035 : 0.015;
      // Körper: baut ab dem Einsetzen langsam ab – halb so schnell wie Tempo/Ausdauer.
      if (age >= onset && k === 'strength') d -= age >= onset + 3 ? 0.018 : 0.008;
      if (age >= onset + 3 && k !== 'pace' && k !== 'stamina' && k !== 'strength') d -= 0.008 * eloScale(career); // Modell 3: Abbau in Spielstärke
      rec.delta[k] = (rec.delta[k] ?? 0) + d;
    }
    // Spielintelligenz (Phase 6b): wächst mit dem Zuwachs wie die übrigen Werte, aus einem eigenen Strom (sonst verschöbe sich die
    // Entwicklung alter Spielstände), ohne Trainingsschwerpunkt (kommt mit Phase 11) und ohne Abbau im Alter (Spielwert).
    if (MIND.on) for (const k of MIND_KEYS) rec.delta[k] = (rec.delta[k] ?? 0) + Math.max(0, (gain / 100) * (0.5 + mindRng.next()));
    rec.devSeen = career.season;
    report.push({ idx, before: before.rating, event });
  }
  rememberEnvironment(career, club);
  return report;
}

const hashSeed = (...parts) => parts.reduce((h, p) => (Math.imul(h ^ p, 0x9e3779b1) + 0x7f4a7c15) >>> 0, 0x2545f491);

// --- Neue Saison ----------------------------------------------------------------

export const leagueOf = (career) => LEAGUES[career.level ?? 1];
const youthDeps = () => ({ getPool, playerOf, freshRecord, book });
// Kadergrenze: Standard der Liga (LEAGUES maxSquad, Spielwerte), vom Nutzer je Karriere verschiebbar (vom Nutzer gewünscht,
// ROADMAP 11.10): bis hinunter zum Mindestkader, nach oben bis SQUAD_EXTRA_MAX über den Standard. Wer schon mehr Spieler hat,
// behält sie – es kommt nur niemand mehr dazu.
export const SQUAD_EXTRA_MAX = 10;
export const maxSquad = (career) => Math.max(MIN_SQUAD, leagueOf(career).maxSquad + (career.squadExtra ?? 0));
export function setSquadExtra(career, extra) {
  const std = leagueOf(career).maxSquad;
  career.squadExtra = Math.max(MIN_SQUAD - std, Math.min(SQUAD_EXTRA_MAX, Math.round(extra)));
  if (!career.squadExtra) delete career.squadExtra;
  return maxSquad(career);
}

// Kader aus dem Pool ziehen – nach Klassen-Gewichten und Positionen.
// level (Stärkemodell 3, Konzept Spielerstärke 12.5): Spieler nach Niveau statt nach Klasse – ein Verein zieht Spieler seines
// Liga-Niveaus, stärkere Vereine (reichere Klassenmischung als der Ligaschnitt) auch ein paar vom Niveau darüber, schwächere
// vom Niveau darunter. Die Klassen (Etiketten OK bis Ex-Profi) kommen dann in der Mischung der Freizeitliga.
// Stärkemodell neuer Karrieren: 2 = Werte über 1 erlaubt; 3 = Niveau je Spieler (Konzept 12.5, wird mit Durchgang 4 eingeschaltet);
// 4 = Stärke nach Gewichten V3 (Balancing-QA V6b, sim/generator.js RATING_WEIGHTS_V3), auch fürs Anheben.
export const STRENGTH_MODEL = 4;
export const PRO_MODEL = 1; // Konzept Profiligen, Nutzerentscheid 2026-11-05
// Profiligen (pro: career.proNiv): Spieler für Niveau 9 und 10 kommen aus dem Pool der Niveaus 6–8 und bekommen ihr Profi-Niveau
// fest zugeschrieben (playerOf hebt sie dann an) – der Pool hat oben zu wenige Spieler für ganze Profiligen.
export const PRO_SOURCE = [6, 7, 8];
export const proMap = (career) => (career?.pro ? (career.proNiv ??= {}) : null);
// Listen je Klasse, Position und Niveau hängen nur am Pool – einmal bauen statt bei jedem Picker (gemessen: ein Drittel der Zeit
// von createCareer). Die Listen werden nur gelesen.
const pickLists = new WeakMap();
function poolLists(pool) {
  let l = pickLists.get(pool);
  if (!l) {
    l = { base: {}, niv: {}, pro: {} };
    for (const p of pool.everyone()) {
      (l.base[`${p.tier}:${p.position}`] ??= []).push(p.poolIndex);
      const n = niveauOf(p.poolIndex);
      (l.niv[`${p.tier}:${p.position}:${n}`] ??= []).push(p.poolIndex);
      if (PRO_SOURCE.includes(n)) (l.pro[`${p.tier}:${p.position}:P`] ??= []).push(p.poolIndex);
    }
    pickLists.set(pool, l);
  }
  return l;
}
export function squadPicker(rng, used, level = null, pro = null) {
  const lists = poolLists(getPool());
  const byTierPos = { ...lists.base, ...(level ? lists.niv : {}), ...(level >= 8 && pro ? lists.pro : {}) }; // Niveau 9+ erst ab der Oberliga möglich
  const top = pro ? TOP_NIVEAU : 8;
  return (tiers, shape) => {
    const niv = level ? clubNiveaus(tiers, level, top) : null;
    return shape.map((position) => {
      for (let attempt = 0; attempt < 60; attempt++) {
        const tier = weighted(rng, niv ? NIVEAU_TIER_MIX : tiers); // Reihenfolge der Würfe wie bisher: Klasse, dann Niveau
        const nv = niv ? Number(weighted(rng, niv)) : null;
        const list = byTierPos[niv ? `${tier}:${position}:${nv > 8 ? 'P' : nv}` : `${tier}:${position}`];
        if (!list?.length) continue;
        const idx = rng.pick(list);
        if (!used.has(idx) && !(nv <= 8 && pro?.[idx])) {
          used.add(idx);
          if (nv > 8) pro[idx] = nv;
          return idx;
        }
      }
      throw new Error('Pool erschöpft');
    });
  };
}
// Klassenmischung im Stärkemodell 3 (wie die Freizeitliga heute) und Niveau-Mischung eines Vereins aus seiner Klassenmischung.
const NIVEAU_TIER_MIX = { ok: 0.5, gut: 0.35, stark: 0.13, dorfstar: 0.02 };
const TIER_RANK = { ok: 0, gut: 1, stark: 2, dorfstar: 3, superstar: 4, legende: 5 };
const tierScore = (tiers) => {
  const e = Object.entries(tiers ?? { ok: 1 });
  return e.reduce((s, [t, w]) => s + (TIER_RANK[t] ?? 0) * w, 0) / (e.reduce((s, [, w]) => s + w, 0) || 1);
};
const leagueScores = new Map();
// Spreizung innerhalb einer Liga (Spielwert): Der Verein mit der reichsten Klassenmischung seiner Liga zieht CLUB_NIVEAU_SPREAD
// seiner Spieler vom Niveau darüber, der ärmste ebenso viele vom Niveau darunter, dazwischen nach Rang. Rang statt Abstand, weil die
// Mischungen der Stufen 6–8 fast gleich sind (hergeleitet, clubs.js) – sonst lägen dort alle Vereine gleichauf (gemessen 2026-10-31).
export const CLUB_NIVEAU_SPREAD = 0.5;
export function clubNiveaus(tiers, level, top = 8) {
  if (!leagueScores.has(level)) leagueScores.set(level, (LEAGUES[level]?.clubs ?? []).map((d) => tierScore(d.tiers)));
  const scores = leagueScores.get(level);
  const sc = tierScore(tiers);
  const pct = scores.length ? (scores.filter((x) => x < sc - 1e-9).length + 0.5 * scores.filter((x) => Math.abs(x - sc) <= 1e-9).length) / scores.length : 0.5;
  const q = (2 * pct - 1) * CLUB_NIVEAU_SPREAD;
  const up = level < top ? Math.max(0, q) : 0;
  const down = level > 1 ? Math.max(0, -q) : 0;
  const w = { [level]: 1 - up - down };
  if (up) w[level + 1] = up;
  if (down) w[level - 1] = down;
  return w;
}

export function createCareer({ seed = Date.now() % 1e9, club = {}, coach = null, leagueSize = 6 } = {}) {
  const names = nameEditionFor(getLang());
  setNameEdition(names);
  useRatingModel(STRENGTH_MODEL);
  const rng = createRng(seed);
  const league = LEAGUES[1];
  const pick = squadPicker(rng, new Set(), STRENGTH_MODEL >= 3 ? 1 : null);
  const human = { ...HUMAN_CLUB_DEFAULT, ...club, human: true, venue: league.humanVenue };
  const clubs = [human, ...(leagueSize >= REAL_LEAGUE ? realClubs(1) : leagueClubs(league, leagueSize)).map((c) => ({ ...c, human: false }))].map((c) => ({
    ...c,
    squad: pick(c.tiers, SQUAD_SHAPES[league.squadShape]),
  }));

  const players = {};
  for (const c of clubs) for (const idx of c.squad) players[idx] = freshRecord();

  const career = {
    version: SAVE_VERSION,
    names,
    strength: STRENGTH_MODEL, // Stärkemodell (Konzept Spielerstärke 12): nur neue Karrieren, alte Spielstände behalten ihres
    pro: PRO_MODEL, // Profiligen (Regionalliga bis 1. Liga, Verträge, Zulassung): nur neue Karrieren
    pressure: 1, // Vorstand und Erfolgsdruck (pressure.js): nur neue Karrieren
    seed,
    level: 1,
    league: league.name,
    leagueSize,
    season: 1,
    round: 0,
    clubs,
    players,
    fixtures: roundRobin(clubs.map((c) => c.id), rng),
    history: [],
    mood: 0,
    flags: {},
    pendingGrumble: [],
    arcs: [],
    week: null,
  };
  initFinances(career);
  platz(career); // Platzzustand und Pachtvertrag (ROADMAP 11.9)
  initYouth(career);
  youthIntake(career, youthDeps());
  registerCustomPlayers(career);
  initCoach(career, coach);
  initAcademy(career);
  initFestival(career);
  initSagas(career);
  startWeek(career);
  setSeasonGoal(career);
  for (const idx of humanClub(career).squad) if (career.players[idx]) career.players[idx].devSeen = 0; // Gründungskader: kein Tapetenwechsel (development.js)
  runHooks('create', career);
  return career;
}

// Saisonwechsel: Tabelle auswerten, auf- oder absteigen, Kader behalten.
export function nextSeason(career) {
  archiveReview(career); // Kreisblatt-Sonderheft ins Archiv, solange die Saisonwerte noch stehen
  const legacyNotes = legacySeasonEnd(career); // Schuhe an den Nagel, Nachfolge
  autoTrip(career); // nicht zu Ende gefahrene Saisonabschlussfahrt
  const rows = table(career);
  const pos = rows.findIndex((r) => r.club.human) + 1;
  const level = career.level ?? 1;
  // Direkt rauf als Meister, direkt runter als Letzter – dazwischen entscheidet die Relegation. Echte Ligagrößen: so viele Plätze wie
  // in der jeweiligen Liga (realleagues.js zones).
  const zone = zones(career);
  autoRelegation(career);
  const rel = relegationOutcome(career);
  // Profiligen (license.js): Verzichtet der Meister, ist der Zweite direkt durch; Zulassung, eigener Verzicht, 1. Liga ganz oben.
  const sporting = pos <= zone.up || (level < maxLevel(career) && pos === zone.up + 1 && championWaives(career, rows)) || !!rel?.promoted;
  const upBlock = pos === 1 || sporting ? promotionBlock(career, level) : null;
  const promoted = sporting && !upBlock;
  const relegated = pos > rows.length - zone.down || !!rel?.relegated;
  const scorer = humanClub(career).squad.map((idx) => ({ idx, goals: career.players[idx]?.goals ?? 0 })).sort((a, b) => b.goals - a.goals)[0];
  const topScorer = scorer?.goals ? { name: playerOf(career, scorer.idx).name, goals: scorer.goals } : null;
  const me = humanClub(career);
  // Mannschaftsfoto und Abschlusstabelle für die Fotowand im Museum (ROADMAP Punkt 40).
  const photo = { shirt: me.kit.shirt, shorts: me.kit.shorts, keeper: me.keeperKit?.shirt, n: me.squad.length };
  const finalTable = rows.map((r) => ({ name: r.club.short ?? r.club.name, pts: r.pts, gd: r.gf - r.ga, ...(r.club.human ? { me: true } : {}) }));
  career.history = [...(career.history ?? []), { season: career.season, league: career.league, pos, champion: rows[0].club.name, topScorer, promoted, relegated, photo, table: finalTable, ...(career.pro ? { level, upBlock } : {}) }];
  const sealed = seasonLine(career.history.at(-1));
  if (sealed) annal(career, sealed.text, sealed.k);
  seasonAchievements(career, { pos, size: rows.length, own: rows[pos - 1], promoted });
  const euroNote = euroSeasonEnd(career, { pos, level, rows, promoted, relegated }); // Europapokal: Rest ausspielen, Startplatz für die nächste Saison (europa.js)
  if (career.pro && ((level === 10 && pos <= 4) || level >= 11)) career.bundQual = career.season + 1; // 3. Liga: die besten vier im überregionalen Pokal (DFB-Regel); 2. und 1. Liga: alle
  const goalVerdict = seasonGoalVerdict(career, pos); // hat der Vorstand bekommen, was er wollte?
  const presidentNotes = presidentSeasonEnd(career, pos); // Präsidium: Zufriedenheit des Trainers, Angebote von außen

  // Spieler der Saison und Saisonbilanz je Spieler, bevor die Zahlen zurückgesetzt werden.
  const bestOfSeason = seasonAward(career, awardDeps(career));
  const coachOfSeason = seasonCoachAward(career, table(career), (idx) => playerOf(career, idx).rating, coachName(career));
  for (const idx of humanClub(career).squad) logSeason(career, idx, playerOf(career, idx).rating);
  closeSeasonAnalytics(career, humanClub(career).squad, humanClub(career).id); // Spieldaten der Saison (seasonstats.js, AFS Phase 1)

  // Entwicklung zuerst – die Einsätze dieser Saison zählen als Spielpraxis.
  const development = developPlayers(career);
  developYouth(career, (idx) => growthOf(career, 'youth') * youthFactor(career, idx, career.fixtures.length) * Math.max((career.players[idx]?.apps2 ?? 0) >= 5 ? 1.15 : 1, u19Growth(career, idx))); // A-Jugendliche mit Einsätzen in der Zweiten: +15 % (Spielwert); in der A-Jugend je nach Runde (u19.js) – das Bessere zählt
  const u19Note = career.u19 ? u19SeasonEnd(career, { playerOf, prospects: career.youth?.prospects ?? [] }) : null; // Rest der Runde, Endrunde, nächste Saison
  seasonBridge(career);
  const retired = retirements(career, youthDeps(), MIN_SQUAD);

  // Saisonwerte in die Karriere-Gesamtstatistik übernehmen. Über den Sommer werden alle wieder fit.
  for (const rec of Object.values(career.players)) {
    delete rec.fitness;
    delete rec.playShare;
    delete rec.apps2;
    delete rec.appsU19;
    rec.total = {
      apps: (rec.total?.apps ?? 0) + rec.apps,
      goals: (rec.total?.goals ?? 0) + rec.goals,
      assists: (rec.total?.assists ?? 0) + rec.assists,
    };
    Object.assign(rec, { apps: 0, goals: 0, assists: 0, gradeSum: 0, graded: 0 });
  }

  const own = rows[pos - 1];
  resetYellows(career); // neue Saison, neue Gelbzähler (offene Sperren bleiben)
  closeSeasonFinances(career, { wins: own.w, goals: own.gf, rank: pos, cards: career.seasonCards });

  const newLevel = promoted ? level + 1 : relegated ? level - 1 : level;
  const league = LEAGUES[newLevel];
  // Auf- und Abstieg der CPU-Vereine in allen Ligen (pyramid.js); die eigene Liga mit ihrer echten Tabelle.
  const cpuMoved = cpuMoves(career, rows.filter((r) => !r.club.human).map((r) => r.club.id), getPool(), rows, newLevel - level);
  const rng = createRng(hashSeed(career.seed, career.season, 99));
  const human = humanClub(career);
  const sagaNotes = sagaSeasonEnd(career, { level });
  human.venue = career.saga.homeLost[newLevel] ?? league.humanVenue;
  let clubs = career.clubs;
  const size = career.nextLeagueSize ?? career.leagueSize ?? 6; // neue Ligagröße gilt ab jetzt
  const wasReal = isReal(career);
  career.leagueSize = size;
  career.nextLeagueSize = null;
  if (isReal(career) && !wasReal) growLeagues(career, newLevel);
  if (!isReal(career) && wasReal) shrinkLeagues(career);
  sagaNotes.push(...movesNotes(career, cpuMoved, newLevel));
  if (upBlock) sagaNotes.push(blockText(career, upBlock, level)); // Profiligen: kein Aufstieg trotz Platz (license.js)
  const reserveNote = reserveSeasonEnd(career, newLevel); // Zweite Mannschaft: Platz, Auf-/Abstieg, nie höher als eine Liga unter der Ersten
  if (reserveNote) sagaNotes.push(reserveNote);
  if (u19Note) sagaNotes.push(u19Note);
  if (euroNote) sagaNotes.push(euroNote);
  if (newLevel === level) {
    // Alle, die schon irgendwo spielen (takenIndices: auch Alte Herren, Nachbarligen, Pokalgäste) – vorher fehlten die Alten Herren,
    // und ein Ü32-Spieler stand zugleich im Kader eines Gegners (Langzeitlauf, 2026-11-06).
    const used = takenIndices(career);
    if ((career.strength ?? 1) >= 3) for (const idx of career.relegation?.opponent?.squad ?? []) used.add(idx); // wie unten beim Ligawechsel
    const pickFusion = squadPicker(createRng(hashSeed(career.seed, career.season, 98)), used, (career.strength ?? 1) >= 3 ? level : null, proMap(career));
    clubs = swapMembers(career, clubs, newLevel, (tiers) => pickFusion(tiers, SQUAD_SHAPES[league.squadShape])); // Auf- und Absteiger tauschen
    const fused = applyFusion(career, clubs, (tiers) => pickFusion(tiers, SQUAD_SHAPES[league.squadShape]), freshRecord);
    clubs = fused.clubs;
    sagaNotes.push(...fused.notes);
    sagaNotes.push(...aiTurnover(career, clubs, pickFusion)); // die Konkurrenz bleibt nicht stehen
    clubs = resizeLeague(career, clubs, league, size, pickFusion, sagaNotes); // Ligagröße geändert?
  } else if (career.saga.fusion) career.saga.fusion = null; // Liga gewechselt – der Nachbar spielt woanders
  if (newLevel !== level) {
    // Neue Liga, neue Gegner. Die alten Gegner verlassen den Spielstand.
    // Die alten Gegner werden frei; alle anderen Vergebenen (Jugend, Alte Herren, Nachbarligen, Pokalgäste) bleiben ausgenommen.
    const oldCpu = new Set(career.clubs.filter((c) => !c.human).flatMap((c) => c.squad));
    const used = new Set([...human.squad, ...[...takenIndices(career)].filter((i) => !oldCpu.has(i))]);
    // Stärkemodell 3: Die Auswahl je Niveau ist kleiner – den Relegationsgegner ausnehmen, sonst landen seine Spieler in der neuen
    // Liga und ihr Datensatz bleibt (gemessen: career.test „play-off“).
    if ((career.strength ?? 1) >= 3) for (const idx of career.relegation?.opponent?.squad ?? []) used.add(idx);
    const pick = squadPicker(rng, used, (career.strength ?? 1) >= 3 ? newLevel : null, proMap(career));
    for (const c of career.clubs) if (!c.human) for (const idx of c.squad) delete career.players[idx];
    clubs = [human, ...[...membersOf(career, newLevel), ...(size === 8 ? (EXTRA_CLUBS[newLevel] ?? []).map((e) => localized(career, e, newLevel, ensureLeagues(career))) : [])].map((c) => ({ ...c, human: false, squad: pick(c.tiers, SQUAD_SHAPES[league.squadShape]) }))];
    for (const c of clubs) for (const idx of c.squad) career.players[idx] ??= freshRecord();
  }
  // Der Relegationsgegner verlässt den Spielstand wieder.
  // Nur der aus dieser Saison: Ein älterer Gegner steht noch im Stand, seine Spieler können längst in der eigenen A-Jugend sein.
  for (const idx of relegationOf(career)?.opponent.squad ?? []) if (!clubs.some((c) => c.squad.includes(idx))) delete career.players[idx];
  if (career.flags) Object.assign(career.flags, { summerfest: false, anniversary: false });
  seasonPersonal(career, pos);
  seasonPrivat(career); // Unterhalt, Wirkung des Trainertypus (privat.js)
  if (career.arcs) career.arcs = career.arcs.filter((a) => a.id !== 'bruder'); // neuer Spielplan
  const renewed = renewWorld(career, clubs, { poolPlayer, playerOf, freshRecord }); // Karriereende und Nachfolger außerhalb des eigenen Vereins (renewal.js)
  if (renewed) sagaNotes.push(renewed);
  Object.assign(career, {
    level: newLevel,
    league: leagueTitle(career, newLevel),
    season: career.season + 1,
    round: 0,
    clubs,
    fixtures: roundRobin(clubs.map((c) => c.id), rng),
  });
  syncOwnLeague(career); // Vereinsliste der eigenen Liga = tatsächliche Gegner (nach Fusion, Zu- und Abgängen)
  trimAwards(career);
  slim(career, true);
  if (ANNALS.on && career.saga) career.saga.chronicle = fade(career.saga.chronicle, career.season);
  const platzNotes = platzNewSeason(career); // Sommerpause: Rasen erholt sich; Pachtangebot
  const leaving = expireYouth(career, playerOf);
  sagaNotes.push(...childrenGrowUp(career));
  sagaNotes.push(...seasonAcademy(career));
  const intake = youthIntake(career, { ...youthDeps(), extra: youthExtra(career) });
  const heir = heirIntake(career); // „der Sohn von …" meldet sich an
  placeFormers(career); // Ehemalige kommen bei der Konkurrenz unter
  startWeek(career);
  const note = (text) => career.week?.chat.splice(1, 0, { from: null, text, time: 'Mo 09:00' });
  setSeasonGoal(career); // neue Saison, neue Ansage
  if (goalVerdict) note(goalVerdict);
  for (const n of presidentNotes) note(n);
  for (const n of coachWeek(career)) note(n); // erste Woche der neuen Saison: Taktik, Zusagen, Kader
  if (bestOfSeason) note(bestOfSeason.text);
  if (coachOfSeason) note(coachOfSeason.text);
  for (const n of sagaNotes) note(n);
  for (const n of legacyNotes) note(n);
  for (const n of platzNotes) note(n);
  for (const n of career.sponsorNotes ?? []) note(n);
  career.sponsorNotes = [];
  for (const r of retired) note(tr(`Abschied: ${r.name} (${r.age}) hört auf – ${r.apps} Spiele, ${r.goals} Tore. Bleibt uns erhalten als ${r.role}.`, `Farewell: ${r.name} (${r.age}) is retiring – ${r.apps} games, ${r.goals} goals. Staying on as ${r.role}.`));
  for (const idx of leaving) note(tr(`${playerOf(career, idx).name} war zu alt für die A-Jugend und ist zum Nachbarn gewechselt.`, `${playerOf(career, idx).name} was too old for the U19s and has moved to a neighbouring club.`));
  if (heir) note(heir);
  if (intake.length) note(tr(`Neuer Jahrgang in der A-Jugend: ${intake.map((idx) => playerOf(career, idx).name).join(', ')}.`, `New intake in the U19s: ${intake.map((idx) => playerOf(career, idx).name).join(', ')}.`));
  const lesson = isPresident(career) ? null : pitchLesson(career, level, newLevel); // andere Spielerzahl: was sich an der Taktik ändert
  if (lesson) note(lesson);
  // Trainingsbericht aus der Saisonvorbereitung in die Gruppe.
  for (const d of development) {
    const now = playerOf(career, d.idx);
    const diff = now.rating - d.before;
    if (d.event === 'durchbruch' || (d.event === 'knoten' && diff >= 4)) {
      const why = d.event === 'knoten' ? tr(' Neue Umgebung, neuer Schwung – bei ihm ist der Knoten geplatzt.', ' New surroundings, new energy – it has finally clicked for him.') : tr(' Keiner weiß genau, warum – aber plötzlich läuft alles.', ' Nobody quite knows why – but suddenly everything works.');
      const text = tr(`Durchbruch: ${now.name} (${now.age}) ist kaum wiederzuerkennen – Stärke ${d.before} → ${now.rating}.${why}`, `Breakthrough: ${now.name} (${now.age}) is barely recognisable – rating ${d.before} → ${now.rating}.${why}`);
      career.week?.chat.splice(1, 0, { from: null, text, time: 'Mo 09:00' });
      note(tr(`Kreisblatt: Der Durchbruch von ${now.name} (${now.age}) – „So einen hatten wir hier lange nicht.“`, `District Gazette: ${now.name}'s (${now.age}) breakthrough – "We have not had one like him here for ages."`));
    } else if (d.event === 'stillstand' && career.staff?.cotrainer) career.week?.chat.splice(1, 0, { from: null, text: tr(`Co-Trainer: ${now.name} tritt auf der Stelle. Vielleicht braucht er mal was Neues – andere Rolle, andere Taktik.`, `Assistant coach: ${now.name} is treading water. Maybe he needs something new – a different role, different tactics.`), time: 'Mo 09:00' });
    else if (diff >= 2) career.week?.chat.splice(1, 0, { from: null, text: tr(`Vorbereitung: ${now.name} (${now.age}) hat richtig zugelegt – Stärke ${d.before} → ${now.rating}.`, `Pre-season: ${now.name} (${now.age}) has really improved – rating ${d.before} → ${now.rating}.`), time: 'Mo 09:00' });
    else if (diff <= -2) career.week?.chat.splice(1, 0, { from: null, text: tr(`${now.name} (${now.age}) merkt die Jahre – Stärke ${d.before} → ${now.rating}.`, `${now.name} (${now.age}) is feeling his age – rating ${d.before} → ${now.rating}.`), time: 'Mo 09:00' });
  }
  const summary = { pos, promoted, relegated, development, retired, intake, leaving };
  runHooks('nextSeason', career, summary);
  return summary;
}

// Gleiche Liga, neue Saison: Wer aufgestiegen oder abgestiegen ist (pyramid.js cpuMoves), geht; die Neuen kommen mit frischem Kader.
function swapMembers(career, clubs, level, pickSquad) {
  const members = membersOf(career, level);
  const ids = new Set(members.map((d) => d.id));
  const extras = new Set(isReal(career) ? [] : (EXTRA_CLUBS[level] ?? []).map((e) => e.id));
  const out = [];
  for (const c of clubs) {
    if (c.human || extras.has(c.id) || ids.has(c.id)) out.push(c);
    else for (const idx of c.squad) if (!career.formers?.[idx]) delete career.players[idx];
  }
  for (const d of members) {
    if (out.some((c) => c.id === d.id)) continue;
    const squad = pickSquad(d.tiers);
    for (const idx of squad) career.players[idx] ??= freshRecord();
    out.push({ ...d, human: false, squad });
  }
  return out;
}

// Ligagröße geändert: Die zwei Zusatzvereine kommen dazu oder melden sich ab.
function resizeLeague(career, clubs, league, size, pick, notes) {
  if (isReal(career)) return clubs; // alle Vereine stehen schon in der Vereinsliste (pyramid.js growLeagues)
  const extras = EXTRA_CLUBS[league.level] ?? [];
  const wanted = new Set(leagueClubs(league, size).map((c) => c.id));
  const out = [];
  for (const c of clubs) {
    if (!c.human && extras.some((e) => e.id === c.id) && !wanted.has(c.id)) {
      for (const idx of c.squad) delete career.players[idx];
      notes.push(tr(`${c.name} meldet sich aus der Liga ab.`, `${c.name} withdraw from the league.`));
    } else out.push(c);
  }
  for (const e of extras) {
    if (!wanted.has(e.id) || out.some((c) => c.id === e.id)) continue;
    const squad = pick(e.tiers, SQUAD_SHAPES[league.squadShape]);
    for (const idx of squad) career.players[idx] ??= freshRecord();
    out.push({ ...localized(career, e, league.level, ensureLeagues(career)), human: false, squad });
    notes.push(tr(`Neu in der Liga: ${e.name}.`, `New in the league: ${e.name}.`));
  }
  return out;
}

// Sommerpause bei der Konkurrenz: Jeder Verein verliert ein, zwei Leute (gern die
// Älteren) und holt Ersatz aus dem Pool – so bleibt die Liga in Bewegung. Wer uns
// besonders wehgetan hat (Angstgegner) oder ein Ehemaliger ist, bleibt eher.
function aiTurnover(career, clubs, pick) {
  const rng = createRng(hashSeed(career.seed, career.season, 97));
  for (const club of clubs) {
    if (club.human || !club.tiers) continue;
    const n = rng.chance(0.35) ? 2 : 1;
    const sticky = (idx) => (career.nemesis?.[idx] ?? 0) >= 2 || career.formers?.[idx];
    const byAge = [...club.squad].filter((idx) => !sticky(idx)).sort((a, b) => playerOf(career, b).age - playerOf(career, a).age);
    for (let k = 0; k < n && byAge.length; k++) {
      const out = rng.chance(0.6) ? byAge.shift() : byAge.splice(rng.int(0, byAge.length - 1), 1)[0];
      const pos = playerOf(career, out).position;
      let inn = null;
      try {
        [inn] = pick(club.tiers, [pos]);
      } catch {
        continue; // Pool für diese Position erschöpft – dann bleibt er halt
      }
      club.squad = club.squad.map((x) => (x === out ? inn : x));
      delete career.players[out];
      career.players[inn] ??= freshRecord();
    }
    // Hat der Verein unter der Saison jemanden von uns abgeworben, ist der Kader größer als
    // üblich: Im Sommer gehen überzählige Ältere ohne Ersatz (der Ehemalige bleibt).
    const usual = SQUAD_SHAPES[leagueOf(career).squadShape].length;
    const surplus = byAge.filter((idx) => club.squad.includes(idx));
    while (club.squad.length > usual && surplus.length) {
      const out = surplus.shift();
      club.squad = club.squad.filter((x) => x !== out);
      delete career.players[out];
    }
  }
  return [];
}

const BAN_TAILS = [
  ['Ich steh am Zaun und motze.', "I'll be at the fence, grumbling."],
  ['Ich komm trotzdem und schlepp die Getränke.', "I'm coming anyway and I'll carry the drinks."],
  ['Ich mach den Linienrichter, wenn ihr einen braucht.', "I'll run the line if you need someone."],
  ['Tut mir leid, Jungs. Ich steh mit Bratwurst an der Bande.', "Sorry, lads. I'll be at the barrier with a sausage."],
]
const freshRecord = () => ({ apps: 0, goals: 0, assists: 0, gradeSum: 0, graded: 0, injuryWeeks: 0, posXp: {} });

function weighted(rng, weights) {
  const entries = Object.entries(weights);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rng.next() * total;
  for (const [k, w] of entries) if ((r -= w) < 0) return k;
  return entries[0][0];
}

// Jeder gegen jeden, Hin- und Rückrunde (Kreis-Methode).
export function roundRobin(ids, rng) {
  const teams = [...ids];
  const n = teams.length;
  const first = [];
  for (let r = 0; r < n - 1; r++) {
    const round = [];
    for (let i = 0; i < n / 2; i++) {
      const a = teams[i];
      const b = teams[n - 1 - i];
      round.push(r % 2 === 0 ? { home: a, away: b } : { home: b, away: a });
    }
    first.push(round);
    teams.splice(1, 0, teams.pop());
  }
  const second = first.map((round) => round.map((f) => ({ home: f.away, away: f.home })));
  return [...first, ...second].map((round) => round.map((f) => ({ ...f, result: null })));
}

// --- Woche: Chatgruppe & Verfügbarkeit ------------------------------------------

export const humanClub = (career) => career.clubs.find((c) => c.human);
export const clubById = (career, id) => career.clubs.find((c) => c.id === id);
export const currentFixtures = (career) => career.fixtures[career.round] ?? null;
export const seasonOver = (career) => career.round >= career.fixtures.length;

export function humanFixture(career) {
  const id = humanClub(career).id;
  return currentFixtures(career)?.find((f) => f.home === id || f.away === id) ?? null;
}

export function startWeek(career) {
  const prevRumors = career.week?.rumors ?? []; // offene Gerüchte bleiben 2–4 Wochen am Brett
  advancePokale(career); // Kreis-/Bezirkspokal: anmelden, verpasste Runden ausspielen
  if (seasonOver(career)) {
    career.week = relegationNeeded(career) ? relegationWeek(career) : null; // Relegation: eigene Woche für Aufstellung und Taktik
    return;
  }
  const rng = createRng(hashSeed(career.seed, career.season, career.round, 1));
  const club = humanClub(career);
  const weather = rollWeather(career);
  const weatherAbsence = WEATHER[weather.id].absence;
  const pro = fulltime(career); // Profis fehlen selten, und Nachhaken hilft gegen Fieber nicht
  const availability = {};
  const chat = [];
  let minute = 0;
  const time = () => {
    minute += 20 + Math.floor(rng.next() * 400);
    const day = Math.min(DAYS.length - 1, Math.floor(minute / 1440));
    const m = minute % 1440;
    return `${DAYS[day]} ${String(8 + Math.floor((m / 1440) * 14)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  };
  const fixture = humanFixture(career);
  const postponed = sperreCheck(career, weather, fixture); // Platzsperre: Nachholspiel am Mittwoch
  const opponent = clubById(career, fixture.home === club.id ? fixture.away : fixture.home);
  // Die Frage des Trainers in Varianten (gezählt: dieselben zwei Sätze standen in jeder Woche, ROADMAP 11.13). Ohne Zufallsstrom.
  const where = fixture.home === club.id;
  const ask = tr(
    [`Sonntag gegen ${opponent.name}${where ? ' bei uns' : ' auswärts'}. Wer kann?`, `${where ? 'Heimspiel' : 'Auswärtsspiel'} gegen ${opponent.name}. Bitte bis Freitag zu- oder absagen.`, `Sonntag: ${opponent.name}${where ? ', bei uns' : ', auswärts'}. Daumen hoch, wer dabei ist.`, `Nächster Gegner: ${opponent.name}${where ? ' auf unserem Platz' : ', wir fahren hin'}. Wer ist dabei?`, `Leute, ${opponent.name}${where ? ' kommt zu uns' : ' wartet auf uns'}. Wer hat Zeit?`],
    [`Sunday against ${opponent.name}${where ? ' at ours' : ' away'}. Who can make it?`, `${where ? 'Home game' : 'Away game'} against ${opponent.name}. Please say yes or no by Friday.`, `Sunday: ${opponent.name}${where ? ', at ours' : ', away'}. Thumbs up if you're in.`, `Next up: ${opponent.name}${where ? ' on our pitch' : ', we travel'}. Who's in?`, `Lads, ${opponent.name}${where ? ' are coming to us' : ' are waiting for us'}. Who's free?`],
  );
  chat.push({ from: null, text: ask[((career.season ?? 1) * 7 + career.round) % ask.length], time: time(), me: true });

  // Nicht zwei Mal derselbe Satz in einer Woche (und möglichst nicht wie letzte Woche) –
  // so einfallslos ist keine Gruppe.
  const lastWeek = new Set((career.week?.chat ?? []).map((m) => m.text));
  const fresh = (list) => {
    const used = (t) => chat.some((m) => m.text === t);
    const unused = list.filter((t) => !used(t));
    const pool = unused.filter((t) => !lastWeek.has(t));
    return rng.pick(pool.length ? pool : unused.length ? unused : list);
  };
  for (const idx of club.squad) {
    const p = rawPlayer(career, idx);
    const rec = career.players[idx];
    let status = 'yes';
    let text;
    if (isCoach(career, idx)) {
      // Du selbst: kein Chat-Eintrag, du bist da – außer du fällst aus.
      availability[idx] = coachAway(career) || isBanned(career, idx) ? 'no' : 'yes'; // auch der Spielertrainer kann gesperrt sein
      continue;
    }
    if (isBanned(career, idx)) {
      const n = banGames(career, idx);
      status = 'no';
      // Zweiter Satz je Spieler verschieden (sonst stand bei zwei Gesperrten derselbe Satz zweimal im Chat, Langzeitlauf 2026-11-07).
      const tail = BAN_TAILS[idx % BAN_TAILS.length];
      text = tr(`Gesperrt (${banReason(rec.ban.reason)}) – noch ${n} ${n === 1 ? 'Spiel' : 'Spiele'}. ${tail[0]}`, `Suspended (${banReason(rec.ban.reason)}) – ${n} more ${n === 1 ? 'game' : 'games'}. ${tail[1]}`);
    } else if (rec.injuryWeeks > 0) {
      status = 'no';
      text = rec.injury && rec.injuryWeeks > 1 ? tr(`Noch ${rec.injuryWeeks} Wochen raus (${rec.injury.label}). Ich komm aber gucken.`, `Out for ${rec.injuryWeeks} more weeks (${rec.injury.label}). I'll come and watch though.`) : fresh(INJURED);
    } else if (rec.awayWeeks > 0) {
      status = 'no';
      text = rec.awayReason ?? tr('Bin diese Woche nicht da.', 'Not around this week.');
    } else if (rng.chance(pro ? PRO_ABSENCE * absenceFactor(career, idx) : absenceChance(p.profession) * (career.spirit ? 0.75 : 1) * absenceFactor(career, idx) * weatherAbsence * facilityAbsence(career) * (postponed ? nachholAbsence(career) : 1))) {
      status = 'no';
      text = fresh(pro ? PRO_NO : noReasons(p.profession));
    } else if (rng.chance(pro ? 0 : 0.07)) {
      // Gleiche Zahl Ziehungen in jeder Liga; ab Kreisliga A kommt kein „später" mehr in Frage.
      status = statusFor(career, 'late');
      text = fresh(spielberichtStreng(career) ? LATE_STRICT : LATE);
    } else {
      text = fresh(YES);
    }
    availability[idx] = status;
    chat.push({ from: idx, text, time: time() });
  }
  // Einer kommentiert das Wetter.
  const talker = club.squad.find((idx) => availability[idx] === 'yes' && !isCoach(career, idx));
  if (talker != null) chat.push({ from: talker, text: rng.pick(WEATHER_CHAT[weather.id]), time: 'Sa 09:40' });
  career.week = { availability, chat, nudges: pro ? 0 : NUDGES_PER_WEEK, nudged: [], lineup: null, training: null, event: null, weather, postponed };
  if (postponed) chat.splice(1, 0, { from: null, text: sperreText(postponed.reason), time: 'Fr 17:00' });
  bundChat(career, chat); // überregionaler Pokal: Auslosung, Vorfreude, Spieltag
  preMatchMemories(career, opponent, chat); // „Wisst ihr, wer bei denen spielt?"
  preMatchVoice(career, opponent, chat); // der Gegnertrainer im Kreisblatt
  const prev = career.fixtures[career.round - 1]?.find((f) => (f.home === club.id || f.away === club.id) && f.result);
  fenceVoice(career, chat, prev && (prev.home === club.id ? [prev.result.home, prev.result.away] : [prev.result.away, prev.result.home])); // die Alten am Zaun
  career.flags ??= {};
  career.flags.derbyRival = leagueOf(career).derby?.club ?? null;
  advanceArcs(career);
  personalWeek(career);
  bundVenueEvent(career); // Spielortwahl vor dem Heimspiel im überregionalen Pokal
  farewellWeek(career); // Todesfall im Verein: nur, wenn sonst keine Entscheidung ansteht
  healthWeek(career); // Krankheit, Rückkehr nach Verletzung, Psyche (health.js)
  weeklyBanter(career); // Sprüche im Chat – mit Folgen
  tigerWeek(career); // Tim „Der Tiger“: Vorwoche verarbeiten, Chatzeile (vor der Ereigniswahl)
  rollWeekEvent(career);
  rollNotice(career); // Schwarzes Brett: kleines Vereinsleben-Thema
  sagaChat(career);
  if (career.round === 0 && career.offersSeason !== career.season) makeOffers(career, career.level ?? 1);
  // Werben dauert: Ein Gerücht hängt 2–4 Wochen am Brett (zuschauen, rumfragen, reden – auch
  // über mehrere Wochen). Wer zugesagt oder abgesagt hat oder woanders unterkam, fliegt raus.
  const taken = takenIndices(career);
  const keep = prevRumors.filter((r) => r.status === 'open' && r.season === career.season && (r.until ?? -1) > career.round && !taken.has(r.idx));
  career.week.rumors = [...keep, ...makeRumors(career, createRng(hashSeed(career.seed, career.season, career.round, 3)), 3 - keep.length, keep.map((r) => r.idx))];
  deliverNews(career, career.week.chat); // Rudelbildung, Handschlag, Wechselwillige
  midSeasonReport(career); // Zwischenzeugnis vom Vorstand
  career.week.actions = SCOUT_ACTIONS;
  weeklyTip(career); // Einsteiger-Hinweis, wenn ein System zum ersten Mal auftaucht
  runHooks('startWeek', career);
}

// Nachhaken bei einer Absage – klappt ungefähr jedes zweite Mal.
export function nudge(career, idx) {
  const w = career.week;
  if (!w || w.nudges <= 0 || w.availability[idx] !== 'no' || w.nudged.includes(idx) || isCoach(career, idx)) return null;
  if (career.players[idx].injuryWeeks > 0 || isBanned(career, idx)) return null;
  const rng = createRng(hashSeed(career.seed, career.round, idx, 7));
  w.nudges--;
  w.nudged.push(idx);
  const ok = rng.chance(0.5);
  if (ok) w.availability[idx] = 'yes';
  const msg = { from: idx, text: rng.pick(ok ? NUDGE_YES : NUDGE_NO), time: 'Sa 21:14' };
  w.chat.push(msg);
  return ok;
}

// --- Aufstellung ----------------------------------------------------------------

// Beste verfügbare Elf für das Format des Platzes; fehlen Leute, hilft ein
// Kumpel aus dem Pool aus ("der Schwager von …").
// manual: vom Trainer gewählte Pool-Nummern je Position (null = automatisch).
// Taktik eines Vereins für ein Format: Der eigene Verein wählt selbst (System je
// Format, ein Spielstil), die anderen haben ihre feste Handschrift.
export function tacticOf(club, format) {
  if (!club.human) return { ...normalizeTactic(club.tactic ?? clubTactic(club.id, format), format), orders: patternOrders(club) }; // Handschrift des Trainers (patterns.js, Punkt 30)
  return { ...normalizeTactic({ style: club.tactic?.style, system: club.tactic?.systems?.[format] }, format), orders: Object.fromEntries(Object.entries(club.tactic?.orders ?? {}).filter(([g, v]) => orderFits(format, g, v))) };
}

// Fester Schütze für kind (sim/tasks.js TAKER_KINDS); null = die Mannschaft entscheidet.
export function setTaker(career, kind, idx) {
  const club = humanClub(career);
  club.tactic ??= { style: 'ausgewogen', systems: {} };
  club.tactic.takers = { ...club.tactic.takers, [kind]: idx };
}

// Spielplan vor dem Spiel: Befehle, mit denen die Mannschaft aufläuft (Gruppe → Wert,
// null nimmt ihn zurück). Gilt für jedes Spiel, bis man ihn ändert.
export function setClubPlan(career, group, value) {
  const club = humanClub(career);
  club.tactic ??= { style: 'ausgewogen', systems: {} };
  club.tactic.orders ??= {};
  if (value == null) delete club.tactic.orders[group];
  else club.tactic.orders[group] = value;
  return club.tactic.orders;
}

export function setClubTactic(career, format, { system, style } = {}) {
  const club = humanClub(career);
  club.tactic ??= { style: 'ausgewogen', systems: {} };
  club.tactic.systems ??= {};
  if (style) club.tactic.style = style;
  if (system && system !== tacticOf(club, format).system) {
    club.tactic.systems[format] = system;
    if (career.week) career.week.lineup = null; // neue Positionen – neu aufstellen
  }
  return tacticOf(club, format);
}

export function buildLineup(career, club, format, availability, rng, manual = null) {
  const formation = systemFormation(format, tacticOf(club, format).system);
  const st = (idx) => statusFor(career, availability[idx]); // alter Stand: 'late' ab Kreisliga A = fehlt
  const avail = club.squad.filter((idx) => st(idx) !== 'no' && !isBanned(career, idx)); // Gesperrte spielen nie, auch wenn ein Ereignis die Zusage zurückholt
  const starters = avail.filter((idx) => st(idx) !== 'late' && st(idx) !== 'bench');
  const late = avail.filter((idx) => st(idx) === 'late');
  const benched = avail.filter((idx) => st(idx) === 'bench'); // Strafbank ab Kreisliga A: im Bericht, ab Anpfiff einwechselbar
  const helpers = [];
  const pool = getPool();
  while (starters.length < formation.length) {
    const idx = rng.int(0, pool.size - 1);
    const p = pool.get(idx);
    if (p.tier !== 'ok' || career.players[idx] || helpers.includes(idx)) continue;
    helpers.push(idx);
    starters.push(idx);
  }
  const lineup = formation.map((_, i) => {
    const idx = manual?.[i];
    return idx != null && starters.includes(idx) ? idx : null;
  });
  // Doppelt gewählte Spieler nur einmal aufstellen.
  lineup.forEach((idx, i) => {
    if (idx != null && lineup.indexOf(idx) !== i) lineup[i] = null;
  });
  const free = starters.filter((idx) => !lineup.includes(idx));
  formation.forEach((slot, i) => {
    if (lineup[i] != null) return;
    // Stärke auf genau dieser Position (alle Werte gewichtet wie die Stärkezahl, Ausdauer
    // inklusive), mit Form so, wie sie im Spiel wirkt (±8 %, wie applyForm). Wer die
    // Position gelernt hat, bekommt einen kleinen Vorsprung.
    const score = (idx) => {
      const p = playerOf(career, idx);
      const k = 1 + 0.08 * (career.players[idx]?.form ?? 0);
      // Fitness: Wer nicht ganz fit ist, startet mit weniger Puste – bei 70 % gut 6 % Abzug.
      const fit = 0.8 + 0.2 * fitnessOf(career, idx);
      // Positionsfremd: Abzug mit Gewöhnung (sim/position.js) – die Elf meidet fremde Positionen von selbst.
      return slotRating(p, slot.role, famAt(career, idx, slot.role)) * k * fit + (p.position === slot.role ? 5 : 0);
    };
    free.sort((a, b) => score(b) - score(a));
    lineup[i] = free.shift();
  });
  return { lineup, bench: [...free, ...benched, ...late], late, helpers, penalty: benched };
}

// --- Gerüchteküche & Transfers -------------------------------------------------------

// Profis (formers[idx].pro) tauchen nie wieder als Amateur auf.
export const takenIndices = (career) =>
  new Set([
    ...career.clubs.flatMap((c) => c.squad),
    ...(career.youth?.prospects ?? []),
    ...(career.alumni ?? []).map((a) => a.idx),
    ...(career.farewell?.dead ?? []).map((d) => d.idx), // Verstorbene kommen nie als Neuzugang wieder (farewell.js)
    ...(career.transfers?.neighbors ?? []).flatMap((n) => n.squad), // Nachbarligen des Transfermarkts (transfers.js)
    ...(career.oldBoys?.squad ?? []), // Alte Herren (oldboys.js): eigener Kader und die Gegner der Ü32-Runde
    ...(career.oldBoys?.league?.opps ?? []).flatMap((o) => o.squad),
    ...Object.entries(career.formers ?? {}).filter(([, f]) => f.pro).map(([k]) => Number(k)),
    // Gäste aus Turnieren und Pokalen, solange sie dabei sind (sonst spielte einer für zwei Vereine).
    ...Object.values(career.cups ?? {}).flatMap((t) => (t.stage !== 'done' ? (t.guests ?? []).flatMap((g) => g.squad) : [])),
    ...Object.values(career.pokale ?? {}).flatMap((t) => (!t.done ? t.guests.flatMap((g) => g.squad) : [])),
    ...(career.friendlies?.guests ?? []).flatMap((g) => g.squad), // Testspielgegner (friendlies.js)
  ]);

// Stärkemodell 3 (Konzept Spielerstärke 12.5): Wer neu dazukommt (Gerüchte, Wirt, Probetraining, Nachbarschaft, Rückkehrer,
// Vereinslose), hat das Niveau der eigenen Liga oder eins darunter – über den Tipp vom Wirt auch eins darüber. Weil der Pool unten
// mehr Spieler hat, sind Zugänge im Schnitt etwas schwächer als die Gegner (wie bisher, data/tiers.js ARRIVAL_BASE). Die Klassen
// kommen dann in der Mischung der Freizeitliga. Im alten Modell gilt alles wie bisher (kein Filter, kein zusätzlicher Zufall).
export function niveauFits(career, idx, up = false) {
  if ((career.strength ?? 1) < 3) return true;
  const n = career.proNiv?.[idx] ?? niveauOf(idx);
  const lv = career.level ?? 1;
  // Profiligen: Vereinslose und Zugänge von außen kommen aus dem Amateurbereich (Niveau 7–8); Profis gibt es über Wechsel.
  if (lv > 8) return n >= 7 && n <= lv + (up ? 1 : 0);
  return n >= lv - 1 && n <= lv + (up ? 1 : 0);
}
export const arrivalTiers = (career, source) => tierWeightsFor((career.strength ?? 1) >= 3 ? 1 : career.level, source);

function makeRumors(career, rng, count = 3, exclude = []) {
  const pool = getPool();
  const taken = takenIndices(career);
  for (const idx of exclude) taken.add(idx);
  const rumors = [];
  for (let n = 0; n < count; n++) {
    const tier = weighted(rng, arrivalTiers(career, 'geruecht'));
    const list = pool.byTier(tier).filter((p) => niveauFits(career, p.poolIndex));
    for (let attempt = 0; attempt < 30; attempt++) {
      const p = playerOf(career, rng.pick(list).poolIndex); // echte Stärke mit Liga-Aufschlag (Master-Test K1), heutiger Spieler
      if (taken.has(p.poolIndex) || rumors.some((r) => r.idx === p.poolIndex)) continue;
      const spread = 6 + Math.floor(rng.next() * 6);
      const shift = Math.floor(rng.next() * spread);
      // Pro Woche keine zwei gleichen Gerüchte.
      const templates = RUMOR_SOURCES[tier];
      const offset = Math.floor(rng.next() * templates.length);
      const texts = templates.map((_, k) => templates[(offset + k) % templates.length]({ ...p, first: p.name.split(' ')[0] }));
      const source = texts.find((t) => !rumors.some((r) => r.source.slice(0, 25) === t.slice(0, 25))) ?? texts[0];
      rumors.push({ idx: p.poolIndex, source, scouted: false, status: 'open', range: [p.rating - shift, p.rating - shift + spread], reply: null, season: career.season, until: career.round + 2 + Math.floor(rng.next() * 3) });
      break;
    }
  }
  return rumors;
}

// Ein zusätzliches Gerücht (z. B. vom Wirt): eher die Besseren, die keiner auf dem Zettel hat. pos: nur für diese Position (Suchauftrag).
export function addRumor(career, rng, source, pos = null) {
  const w = career.week;
  if (!w) return null;
  const pool = getPool();
  const taken = takenIndices(career);
  const list = pool.byTier(weighted(rng, arrivalTiers(career, 'wirt'))).filter((p) => (!pos || p.position === pos) && niveauFits(career, p.poolIndex, true));
  if (!list.length) return null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const p = playerOf(career, rng.pick(list).poolIndex);
    if (taken.has(p.poolIndex) || w.rumors.some((r) => r.idx === p.poolIndex)) continue;
    const spread = 5 + Math.floor(rng.next() * 4);
    const shift = Math.floor(rng.next() * spread);
    const rumor = { idx: p.poolIndex, source: source.replace('{first}', p.name.split(' ')[0]), scouted: false, status: 'open', range: [p.rating - shift, p.rating - shift + spread], reply: null, season: career.season, until: career.round + 2 };
    w.rumors.push(rumor);
    return rumor;
  }
  return null;
}

// Alte Spielstände ohne Gerüchteküche nachrüsten.
export function migrateCareer(career) {
  useRatingModel(career.strength);
  registerCustomPlayers(career);
  // Trikotmuster der anderen Vereine nachrüsten (alte Stände kannten nur uni).
  const defs = Object.values(LEAGUES).flatMap((l) => l.clubs);
  for (const club of career.clubs ?? []) {
    const def = !club.human && defs.find((d) => d.id === club.id);
    if (def && club.kit && club.kit.pattern === undefined && def.kit.pattern) club.kit = { ...club.kit, pattern: def.kit.pattern, second: def.kit.second };
  }
  career.level ??= 1;
  for (const club of career.clubs ?? []) for (const idx of club.squad ?? []) career.players[idx] ??= freshRecord(); // Stände, in denen ein Kaderspieler ohne Datensatz stand (events.js resolveEvent)
  // Alter Stand aus Stufe ≥ 4 mit „kommt später": Spielbericht ist zu, er fehlt.
  if (career.week?.availability) for (const k of Object.keys(career.week.availability)) career.week.availability[k] = statusFor(career, career.week.availability[k]);
  career.leagueSize ??= 6;
  career.mood ??= 0;
  career.flags ??= {};
  for (const idx of humanClub(career)?.squad ?? []) if (career.players[idx]) career.players[idx].devSeen ??= 0; // alte Stände: wer schon da ist, ist nicht neu
  if (career.week && career.week.nudges > NUDGES_PER_WEEK) career.week.nudges = NUDGES_PER_WEEK; // alte Stände: früher dreimal Nachhaken
  trimAwards(career); // alte Stände: Auszeichnungen fremder Vereine und alte Sonderhefte nehmen viel Platz weg
  trimReviews(career);
  slim(career);
  migratePositions(career); // Gewöhnung an fremde Positionen (alte Stände: leer)
  initFinances(career);
  platz(career); // alte Stände: Platz gepflegt, Pachtvertrag zu den bisherigen Bedingungen
  ensureVertrag(career);
  initYouth(career);
  initCoach(career);
  if (career.coach) career.coach.mode ??= 'player'; // alte Spielstände: Spielertrainer
  initSagas(career);
  initAcademy(career);
  initFestival(career); // Vereinsfest und Turniere: alte Stände starten leer
  initTiger(career); // Tim „Der Tiger“ (alte Stände: Vorgaben)
  career.history ??= [];
  // Laufende Karrieren kennen das Spiel schon – keine Einsteiger-Hinweise nachträglich.
  if (!career.tipsSeen && ((career.season ?? 1) > 1 || (career.round ?? 0) > 2)) career.tipsSeen = Object.fromEntries(TIP_IDS.map((id) => [id, { old: true }]));
  if (career.week && !career.week.rumors) {
    career.week.rumors = makeRumors(career, createRng(hashSeed(career.seed, career.season, career.round, 3)));
    career.week.actions = SCOUT_ACTIONS;
  }
  runHooks('migrate', career);
  return career;
}

// Wie hoch sind die Chancen, dass jemand zusagt?
export function recruitChance(career, rumor) {
  const p = rawPlayer(career, rumor.idx);
  const club = humanClub(career);
  const rows = table(career);
  const rank = rows.findIndex((r) => r.club.human) + 1;
  const played = rows[0].played > 0;
  let chance = RECRUIT_BASE[p.tier] + (rumor.scouted ? 0.1 : 0);
  const edge = edges(zones(career));
  if (played && rank <= edge.top) chance += 0.08;
  if (played && rank >= edge.low) chance -= 0.05;
  chance += (career.mood ?? 0) * 0.08; // gute Stimmung spricht sich rum
  chance += recruitBonus(career); // warme Duschen, neue Kabine
  if (career.flags?.cityChamp === career.season - 1) chance += 0.05; // Stadtmeister!
  if (p.tier === 'legende') {
    // Ex-Profis wollen keinen Rummel, aber eine gute Truppe.
    if (played && rank === 1) chance -= 0.15;
    if (career.flags?.pressWeeks > 0) chance -= 0.15; // Kreisblatt-Rummel
    const goodVibes = club.squad.some((idx) => ['teamchemie', 'anfuehrer'].some((t) => rawPlayer(career, idx).traits.includes(t)));
    if (goodVibes) chance += 0.12;
  }
  return Math.max(0.05, Math.min(0.95, chance));
}

export function scoutRumor(career, i) {
  const w = career.week;
  const r = w?.rumors[i];
  if (!r || r.scouted || r.status !== 'open' || w.actions <= 0 || coachAway(career)) return false;
  w.actions--;
  r.scouted = true;
  revealFirst(r); // beim Zuschauen merkt man auch, was ihm wichtig ist
  return true;
}

// Werben als Gespräch (recruiting.js): rumfragen, ansprechen, zwei Argumente.
export const askRumor = (career, i) => askAround(career, career.week?.rumors[i], coachAway(career));
export const talkRumor = (career, i) => startTalk(career, career.week?.rumors[i], coachAway(career), humanClub(career).squad.length >= maxSquad(career));
export function argueRumor(career, i, arg) {
  const r = career.week?.rumors[i];
  if (!r) return null;
  return pickArgument(career, r, arg, { player: rawPlayer(career, r.idx), idx: r.idx, baseChance: recruitChance(career, r), join: () => joinSquad(career, r.idx, tr('Bin dabei!', 'I am in!')) });
}

// Neuer Spieler kommt in den Kader, die Gruppe erfährt es sofort.
export function joinSquad(career, idx, text) {
  const club = humanClub(career);
  if (club.squad.length >= maxSquad(career) || club.squad.includes(idx)) return false;
  // Kommt er von einem Gegner? Dann merken – und er spielt dort nicht mehr.
  rememberArrival(career, idx);
  for (const other of career.clubs) if (!other.human) other.squad = other.squad.filter((x) => x !== idx);
  club.squad.push(idx);
  career.players[idx] = freshRecord();
  if (career.week) {
    career.week.availability[idx] = 'yes';
    career.week.chat.push({ from: idx, text: `${tr('(neu in der Gruppe)', '(new in the group)')} ${text}`, time: 'Sa 18:03' });
  }
  // Man kennt sich von früher – im Guten oder im Schlechten.
  const past = pastLink(career, idx);
  if (past) {
    setRelation(career, idx, past.other, past.kind === 'mobber' ? 'feinde' : 'schulfreunde');
    career.flags ??= {};
    career.flags.pastLink = { a: idx, b: past.other, kind: past.kind, round: career.round };
    career.week?.chat.push({ from: past.other, text: past.kind === 'mobber' ? '…' : tr('Ey! Wir waren zusammen auf der Gesamtschule!', 'Hey! We were at school together!'), time: 'Sa 18:10' });
  }
  return true;
}

export function recruit(career, i) {
  const w = career.week;
  const r = w?.rumors[i];
  const club = humanClub(career);
  if (!r || r.status !== 'open' || w.actions <= 0 || coachAway(career)) return null;
  if (club.squad.length >= maxSquad(career)) return 'full';
  const p = rawPlayer(career, r.idx);
  const rng = createRng(hashSeed(career.seed, career.season, career.round, r.idx, 13));
  w.actions--;
  if (rng.chance(recruitChance(career, r))) {
    r.status = 'joined';
    r.scouted = true;
    r.reply = rng.pick(JOIN_TEXT);
    joinSquad(career, r.idx, r.reply);
    return 'joined';
  }
  r.status = 'declined';
  r.reply = rng.pick(DECLINE_TEXT[p.tier] ?? DECLINE_TEXT.default);
  return 'declined';
}

// force: geht auch bei knapper Besetzung (Profivertrag) – dann helfen Aushilfen aus.
export function releasePlayer(career, idx, { force = false } = {}) {
  const club = humanClub(career);
  if ((!force && club.squad.length <= MIN_SQUAD) || !club.squad.includes(idx) || isCoach(career, idx)) return false;
  departed(career, idx); // Wahl: ein Publikumsliebling geht (election.js)
  club.squad = club.squad.filter((x) => x !== idx);
  rememberDeparture(career, idx);
  delete career.players[idx];
  if (career.week) {
    delete career.week.availability[idx];
    if (career.week.lineup) career.week.lineup = career.week.lineup.map((x) => (x === idx ? null : x));
    career.week.chat.push({ from: idx, text: `${FAREWELL[idx % FAREWELL.length]} ${tr('(hat die Gruppe verlassen)', '(left the group)')}`, time: 'Sa 20:30' });
  }
  return true;
}

// --- Verein & Trikots -------------------------------------------------------------

// Trikotfarben: Grundfarben, dazu (2026-11-08, vom Nutzer gewünscht) Farben aus seinen Trikotbögen und Neonfarben.
export const KIT_COLORS = [
  0xf2efe6, 0x1c1c1c, 0xc8352f, 0x8c2f2f, 0xe8742a, 0xe0b020, 0x2e6b3a, 0x5cc46a, 0x2f6fb5, 0x1d2b44, 0x4fa3e0, 0x6b4f8c, 0x9a6b4f, 0x8a9096,
  0xe8dcbc, 0xe07a9a, 0x1a9090, 0x2ec0d0, 0xb2d22e, 0x6e1f3a, 0xc9a43a, 0xc4c9cf, 0x4a4f55,
  0xd8ff2a, 0x39ff6a, 0xff7a1a, 0xff3fa4, 0x2ee6ff, 0xb44dff, // Neon: Gelb, Grün, Orange, Pink, Cyan, Violett
];
export const KIT_PATTERNS = tr(
  { uni: 'Uni', streifen: 'Längsstreifen', nadel: 'Nadelstreifen', ringel: 'Ringel', brustring: 'Brustring', haelften: 'Halb/halb', schaerpe: 'Schärpe', karo: 'Karo', chevron: 'Winkel', seiten: 'Seitenbahnen', schulter: 'Schulterpasse', diagonal: 'Diagonalstreifen', breit: 'Breite Querstreifen', verlauf: 'Farbverlauf', aermel: 'Ärmelfeld',
    zickzack: 'Zickzack', fluegel: 'Flügel', zacken: 'Zacken', halbton: 'Halbton', krakel: 'Krakel', regenbogen: 'Regenbogen', konfetti: 'Konfetti', linien: 'Linienbruch', welle: 'Welle', sterne: 'Sternschultern', brustband3: 'Brustband dreifarbig', keile: 'Keile', blitz: 'Blitz', kante: 'Streifen mit Kante',
    tonstreifen: 'Ton-Streifen', tonringel: 'Ton-Ringel', tonkaro: 'Ton-Karo', tondiagonal: 'Ton-Diagonale', tonschatten: 'Schatten\u00adverlauf', tonpixel: 'Ton-Pixel', doppelstreifen: 'Doppelstreifen', mittelstreifen: 'Mittelstreifen', kreuz: 'Kreuz', vbrust: 'V-Brust', saum: 'Saumband', quadranten: 'Viertel', trikolore: 'Trikolore', dreiband: 'Drei Bänder', doppelring: 'Doppelring', streifenpaar: 'Streifenpaar', winkel3: 'Doppelwinkel', schulter3: 'Schulter mit Kante',
    rahmen: 'Seitenrahmen', feinringel: 'Feine Ringel', blockkaro: 'Blockkaro', dreiringel: 'Dreifarb-Ringel', viertel3: 'Viertel dreifarbig', schaerpe3: 'Doppelschärpe', vwinkel3: 'Doppel-V', vierband: 'Vierfarb-Ringel', wuerfel: 'Würfelraster', saegewinkel4: 'Sägezahn mit Winkel', saege: 'Sägezahn', saege3: 'Sägezahn zweiseitig', saegepasse: 'Sägezahn mit Passe', saegepinsel: 'Sägezahn mit Pinsel', zickzackringel: 'Zickzack-Ringel', harlekin: 'Rauten', harlekin3: 'Harlekin', pinsel: 'Pinselstriche', stern: 'Stern', tonzickzack: 'Ton-Zickzack', tonraute: 'Ton-Rauten', tonsaege: 'Ton-Sägezahn', tonstern: 'Ton-Stern',
    schulternaht: 'Schulternaht', schulterdreieck: 'Schulterdreieck', raglan: 'Raglanpasse', passeband: 'Passe mit Brustband', seitenbalken: 'Seitenbalken', westennaht: 'Westennaht', ringelpasse: 'Passe mit Linien', bogenseiten: 'Bogenseiten', schulterbalken: 'Schulterbalken', pinselschulter: 'Pinselschultern', winkelbalken: 'Winkelbalken', verlaufsringel: 'Verlaufsringel', punktverlauf: 'Punktverlauf', faechersaum: 'Fächersaum', schulterband: 'Schulterband', tonquadrate: 'Ton-Quadrate', tonscherben: 'Ton-Scherben' },
  { uni: 'Plain', streifen: 'Stripes', nadel: 'Pinstripes', ringel: 'Hoops', brustring: 'Chest band', haelften: 'Halves', schaerpe: 'Sash', karo: 'Checks', chevron: 'Chevron', seiten: 'Side panels', schulter: 'Shoulder yoke', diagonal: 'Diagonal stripes', breit: 'Wide hoops', verlauf: 'Gradient', aermel: 'Sleeve panels',
    zickzack: 'Zigzag', fluegel: 'Wings', zacken: 'Jags', halbton: 'Halftone', krakel: 'Squiggles', regenbogen: 'Rainbow', konfetti: 'Confetti', linien: 'Broken lines', welle: 'Wave', sterne: 'Star shoulders', brustband3: 'Three-colour chest band', keile: 'Wedges', blitz: 'Lightning', kante: 'Edged stripes',
    tonstreifen: 'Tonal stripes', tonringel: 'Tonal hoops', tonkaro: 'Tonal checks', tondiagonal: 'Tonal diagonal', tonschatten: 'Shadow fade', tonpixel: 'Tonal pixels', doppelstreifen: 'Double stripes', mittelstreifen: 'Centre stripe', kreuz: 'Cross', vbrust: 'V chest', saum: 'Hem band', quadranten: 'Quarters', trikolore: 'Tricolour', dreiband: 'Three bands', doppelring: 'Double hoop', streifenpaar: 'Stripe pairs', winkel3: 'Double chevron', schulter3: 'Edged yoke',
    rahmen: 'Side frame', feinringel: 'Fine hoops', blockkaro: 'Block checks', dreiringel: 'Three-colour hoops', viertel3: 'Three-colour quarters', schaerpe3: 'Double sash', vwinkel3: 'Double V', vierband: 'Four-colour hoops', wuerfel: 'Block grid', saegewinkel4: 'Sawtooth with chevron', saege: 'Sawtooth', saege3: 'Two-sided sawtooth', saegepasse: 'Sawtooth with yoke', saegepinsel: 'Sawtooth with brush', zickzackringel: 'Zigzag hoops', harlekin: 'Diamonds', harlekin3: 'Harlequin', pinsel: 'Brush strokes', stern: 'Star', tonzickzack: 'Tonal zigzag', tonraute: 'Tonal diamonds', tonsaege: 'Tonal sawtooth', tonstern: 'Tonal star',
    schulternaht: 'Shoulder seams', schulterdreieck: 'Shoulder triangles', raglan: 'Raglan yoke', passeband: 'Yoke and chest band', seitenbalken: 'Side bars', westennaht: 'Vest seam', ringelpasse: 'Yoke with lines', bogenseiten: 'Curved side panels', schulterbalken: 'Shoulder bars', pinselschulter: 'Brushed shoulders', winkelbalken: 'Chevron bars', verlaufsringel: 'Fading hoops', punktverlauf: 'Dot fade', faechersaum: 'Fan hem', schulterband: 'Shoulder band', tonquadrate: 'Tonal squares', tonscherben: 'Tonal shards' },
);
// Kragenart und Ärmelfarbe: optionale Felder am Trikot (alte Stände: Standard / Hauptfarbe).
export const KIT_COLLARS = tr({ standard: 'Schlicht', rund: 'Rundhals', v: 'V-Ausschnitt', polo: 'Polokragen' }, { standard: 'Plain', rund: 'Crew neck', v: 'V-neck', polo: 'Polo collar' });
export const KIT_SLEEVES = tr({ main: 'Hauptfarbe', second: '2. Farbe' }, { main: 'Main colour', second: '2nd colour' });

// Trikots werden vor Saisonbeginn bestellt – danach ist die Saison gelaufen.
export const kitEditable = (career) => career.round === 0;

// Landesverband (verband.js): nur bei der Gründung wählbar; bestimmt die Ligennamen.
export function setVerband(career, id) {
  if (!VERBAENDE[id] || !career.founding) return false;
  career.verband = id;
  career.regionNames = 1; // regionale Vor- und Nachnamen (regionalnames.js)
  setNameEdition(career.names ?? 1, regionOf(career));
  career.league = leagueTitle(career, career.level ?? 1);
  localizeClubs(career, ensureLeagues(career)); // regionale Vereinsnamen (verband.js)
  return true;
}

// free: Gründung zu Karrierebeginn – der Förderverein zahlt die ersten Trikots.
// awayKit: Auswärtstrikot; Heim- und Auswärtssatz zusammen kosten einmal kitCost().
export function updateClub(career, { name, short, kit, awayKit }, { free = false } = {}) {
  if (!free && !kitEditable(career)) return false;
  const club = humanClub(career);
  if (name?.trim()) club.name = plain(name.trim()).slice(0, 32);
  if (short?.trim()) club.short = plain(short.trim()).toUpperCase().slice(0, 4);
  const homeChanged = kit && JSON.stringify({ ...club.kit, ...kit }) !== JSON.stringify(club.kit);
  const awayChanged = awayKit && JSON.stringify({ ...awayKitOf(club), ...awayKit }) !== JSON.stringify(awayKitOf(club));
  if (homeChanged || awayChanged) {
    // Neue Trikots kosten – ohne Geld in der Kasse bleibt's beim alten Satz.
    if (!free) {
      const price = kitPrice(career); // Ausrüster: Rabatt oder Freiware (outfitter.js)
      if (career.cash < price) return 'nocash';
      book(career, price ? tr('Neuer Trikotsatz', 'New kit') : tr('Neuer Trikotsatz (Freiware des Ausrüsters)', 'New kit (free from the kit supplier)'), -price);
      useKitDeal(career);
      club.kitHistory = [...(club.kitHistory ?? []), { season: career.season, kit: { ...club.kit } }].slice(-12); // fürs Museum
    }
    if (homeChanged) club.kit = { ...club.kit, ...kit };
    if (awayChanged) club.awayKit = { ...awayKitOf(club), ...awayKit };
    // Torwart immer in einer Kontrastfarbe zu beiden eigenen Trikots.
    club.keeperKit = keeperKitFor(null, [club.kit.shirt, awayKitOf(club).shirt]);
  }
  return true;
}

// Wappen darf man jederzeit ändern – kostet nichts, steht aber in der Chronik.
export const FOUNDED_MIN = 1880;
// Gründungsjahr des Vereins: von 1880 bis zum aktuellen Spieljahr (Karrierestart: das Startjahr).
export const foundedRange = (career) => [FOUNDED_MIN, Math.max(FOUNDED_MIN, yearOf(career))];
export const clampFounded = (career, year) => {
  const [lo, hi] = foundedRange(career);
  return Math.min(hi, Math.max(lo, Math.round(Number(year)) || career.founded || 2004));
};

// `founded` (optional): neues Gründungsjahr, steht im Wappenband und in der Chronik.
export const setFounded = (career, year) => {
  career.founded = clampFounded(career, year);
};
export function updateCrest(career, crest, founded) {
  if (founded != null) setFounded(career, founded);
  const club = humanClub(career);
  const first = !club.crest;
  if (club.crest) club.crestHistory = [...(club.crestHistory ?? []), { season: career.season, crest: club.crest }].slice(-12);
  club.crest = structuredClone(crest);
  if (!first) chronicle(career, tr(`Neues Vereinswappen für ${club.name}.`, `A new crest for ${club.name}.`), 'wappen');
  return true;
}

export function colorDistance(a, b) {
  const ch = (n, s) => (n >> s) & 255;
  return Math.hypot(ch(a, 16) - ch(b, 16), ch(a, 8) - ch(b, 8), ch(a, 0) - ch(b, 0));
}

// Trikots unterscheidbar: Abstand der Trikotfarben (RGB) über KIT_CLASH, beim Torwart über KEEPER_CLASH.
export const KIT_CLASH = 110;
const KEEPER_CLASH = 150;
const NEUTRAL_KITS = [0xf2efe6, 0x1c1c1c, 0xe0b020];
// Weiß zuletzt: nur, wenn keine Farbe passt (z. B. Orange gegen Blau, der andere Torwart schon in Schwarz).
const KEEPER_COLORS = [0xe8742a, 0x5cc46a, 0xe0b020, 0x6b4f8c, 0x4fa3e0, 0x7a3fa0, 0x1c1c1c, 0xf2efe6];

// Auswärtstrikot: selbst gestaltet (club.awayKit) – sonst aus den Vereinsfarben abgeleitet (CPU-Vereine, alte
// Spielstände): die zweite Farbe als Trikot, die Hauptfarbe als Hose; ohne passende zweite Farbe Weiß oder Schwarz.
export function awayKitOf(club) {
  if (club.awayKit) return club.awayKit;
  const k = club.kit;
  const shirt = k.second != null && colorDistance(k.second, k.shirt) > KEEPER_CLASH ? k.second : (NEUTRAL_KITS.find((c) => colorDistance(c, k.shirt) > KEEPER_CLASH) ?? 0xf2efe6);
  return { shirt, shorts: k.shirt, socks: shirt, pattern: 'uni', second: k.shirt, collar: k.collar ?? 'standard', sleeves: 'main' };
}

// Welches Trikot der Gast trägt: 'heim', 'auswaerts' oder 'ausweich' (neutral) – das erste, das sich vom Trikot der
// Gastgeber abhebt. Verglichen werden nur die Feldtrikots; ein Torwart, der sich beißt, zieht sich um (Regel 4: der
// Torwart muss sich von allen anderen unterscheiden), nicht die ganze Mannschaft.
export function kitChoice(home, away) {
  const apart = (shirt) => colorDistance(shirt, home.kit.shirt) > KIT_CLASH;
  if (apart(away.kit.shirt)) return 'heim';
  if (apart(awayKitOf(away).shirt)) return 'auswaerts';
  return 'ausweich';
}

// Torwart in einer Farbe, die sich von allen anderen Trikots auf dem Platz abhebt (sonst der beste verfügbare).
export function keeperKitFor(current, shirts) {
  const gap = (c) => Math.min(...shirts.map((s) => colorDistance(c, s)));
  if (current && gap(current.shirt) > KEEPER_CLASH) return current;
  const shirt = KEEPER_COLORS.find((c) => gap(c) > KEEPER_CLASH) ?? KEEPER_COLORS.reduce((a, b) => (gap(b) > gap(a) ? b : a));
  return { shirt, shorts: 0x1c1c1c, socks: shirt };
}

// Trikots beider Mannschaften für ein Spiel: Bei ähnlichen Trikots läuft der Gast im Auswärtstrikot auf, passt auch
// das nicht, im Ausweichtrikot. Danach die Torhüter: der der Gastgeber hebt sich von beiden Feldtrikots ab, der des
// Gasts zusätzlich vom Torwart der Gastgeber. Unveränderte Vereine kommen unverändert zurück.
export function resolveKits(home, away) {
  const choice = kitChoice(home, away);
  let kit = away.kit;
  if (choice === 'auswaerts') kit = awayKitOf(away);
  else if (choice === 'ausweich') {
    const alt = NEUTRAL_KITS.find((c) => colorDistance(c, home.kit.shirt) > KEEPER_CLASH) ?? NEUTRAL_KITS.find((c) => colorDistance(c, home.kit.shirt) > KIT_CLASH) ?? 0xf2efe6;
    kit = { shirt: alt, shorts: alt === 0x1c1c1c ? 0xf2efe6 : 0x1c1c1c, socks: alt };
  }
  const homeKeeper = keeperKitFor(home.keeperKit, [home.kit.shirt, kit.shirt]);
  const awayKeeper = keeperKitFor(away.keeperKit, [home.kit.shirt, kit.shirt, homeKeeper.shirt]);
  const homeOut = homeKeeper === home.keeperKit ? home : { ...home, keeperKit: homeKeeper };
  // Das Wappen bleibt, auch wenn das Ausweichtrikot andere Farben hat.
  const awayOut = kit === away.kit && awayKeeper === away.keeperKit ? away : { ...away, crest: away.crest ?? defaultCrest(away), kit, keeperKit: awayKeeper };
  return { home: homeOut, away: awayOut };
}
// Nur der Gast (ältere Aufrufer, Tests).
export const resolveKitClash = (home, away) => resolveKits(home, away).away;

// --- Aufstellung durch den Trainer ------------------------------------------------

// Spielerzahl des nächsten eigenen Spiels – wie prepareMatch: die der Liga, ohne Vorgabe die des Platzes. Nach dem letzten
// Spieltag die der Relegation (nextRelegationPitch).
export function matchFormat(career) {
  if (runningCup(career)) return 5; // Turniere: 5 gegen 5 (tournament.js)
  const f = humanFixture(career);
  if (!f) return nextRelegationPitch(career)?.format ?? leagueOf(career).format ?? PITCHES[humanClub(career).venue].format;
  return leagueOf(career).format ?? PITCHES[clubById(career, f.home).venue].format;
}

// Aktuelle Aufstellung für die Anzeige: gewählte Spieler, Rest automatisch.
// Aushilfen erscheinen als null ("Aushilfe").
// Turnier: wer dabei ist (tournament.js cupAvailability legt t.avail beim ersten Spiel bzw. beim Aufstellen an).
function lineupAvailability(career) {
  const k = runningCup(career);
  const a = k ? career.cups[k].avail : null;
  if (!a) return career.week.availability;
  return Object.fromEntries(humanClub(career).squad.map((idx) => [idx, (career.players[idx]?.injuryWeeks ?? 0) > 0 ? 'no' : a[idx] ?? 'yes']));
}
export function currentLineup(career) {
  const club = humanClub(career);
  const format = matchFormat(career);
  const { lineup, bench, helpers } = buildLineup(career, club, format, lineupAvailability(career), createRng(1), lineupOf(career));
  return {
    format,
    formation: systemFormation(format, tacticOf(club, format).system),
    tactic: tacticOf(club, format),
    lineup: lineup.map((idx) => (helpers.includes(idx) ? null : idx)),
    bench: bench.filter((idx) => !helpers.includes(idx)),
  };
}

// Spieler auf eine Position setzen; steht er schon woanders, wird getauscht.
export function setLineupSlot(career, slot, idx) {
  if (coachAway(career) || isPresident(career)) return; // der Kapitän bzw. der eingestellte Trainer stellt auf
  const { lineup } = currentLineup(career);
  const next = [...lineup];
  const from = next.indexOf(idx);
  if (from >= 0) next[from] = next[slot];
  next[slot] = idx;
  career.week[lineupKey(career)] = next;
}

export function resetLineup(career) {
  career.week[lineupKey(career)] = null;
}

// Tiefe Kopie – das Match verändert seine Spieler, der Pool bleibt unberührt.
const copyPlayer = (p) => ({ ...p, attrs: { ...p.attrs }, traits: [...p.traits], look: { ...p.look } });

function helperOf(career, club, idx) {
  const mate = rawPlayer(career, club.squad[idx % club.squad.length]);
  return { ...copyPlayer(rawPlayer(career, idx)), helperFor: mate.name.split(' ')[0] };
}

export function teamForMatch(career, club, format, availability, rng, manual = club.human ? lineupOf(career) : null) {
  const { lineup, bench: rest, late, helpers, penalty } = buildLineup(career, club, format, availability, rng, manual);
  const bench = reportBench(career, rest); // ab der 3. Liga nur neun Auswechselspieler (benchsize.js)
  const aiNumbers = club.human ? null : clubNumbers(career, club); // feste Nummern auch beim Gegner (numbers.js)
  const players = [...lineup, ...bench].map((idx) => {
    const p = helpers.includes(idx) ? helperOf(career, club, idx) : applyForm(copyPlayer(playerOf(career, idx)), career.players[idx], club.human ? career.mood ?? 0 : 0);
    p.posFam = posFamOf(career, idx); // Gewöhnung je Rolle für position.js
    const shirtNo = club.human ? numberOf(career, idx) : helpers.includes(idx) ? null : aiNumbers.get(idx) ?? null; // feste Rückennummer (numbers.js), nur Anzeige
    if (shirtNo != null) p.shirtNo = shirtNo;
    if (!helpers.includes(idx)) {
      const bonus = bonusesOf(career, idx); // verdeckte Boni (bonuses.js), nur Stärkemodell 3
      if (bonus.length) p.bonus = bonus;
    }
    if (late.includes(idx)) p.late = true;
    if (penalty.includes(idx)) p.penalty = true; // Strafbank: kein Nachrücker bei Überraschungen am Spieltag
    const fit = helpers.includes(idx) ? 1 : fitnessOf(career, idx);
    if (fit < 1) p.fitness = fit; // Startausdauer im Spiel
    const legs = helpers.includes(idx) ? 0 : career.players[idx]?.legs; // Ausdauer aus dem Trainingslager (camps.js)
    if (legs) p.attrs.stamina = bonusAttr(p.attrs.stamina, p.attrs.stamina + legs);
    return p;
  });
  // Aushilfen haben keine feste Nummer: ab 40, damit es keine doppelte gibt.
  if (numbersOn(career)) {
    let free = 40;
    for (const p of players) if (p.shirtNo == null) p.shirtNo = free++;
  }
  applyPubToTeam(career, club, players); // Bierdeckel-Taktik bzw. Tipp vom Wirt
  // Kapitänsbinde (captain.js, Punkt 41): nur Anzeige im Spiel.
  const band = armbandFor(career, club, lineup.filter((idx) => !helpers.includes(idx) && !late.includes(idx))); // wer später kommt, steht anfangs nicht auf dem Platz
  for (const p of players) if (p.poolIndex === band) p.captain = true;
  if (club.human) { const vice = viceOf(career); for (const p of players) if (p.poolIndex === vice && !p.captain) p.vice = true; } // Ersatzkapitän: übernimmt bei Auswechslung (squad.js)
  tagStories(career, club, players); // Ehemalige, Angstgegner
  if (club.human) applyChemistry(career, lineup.filter((idx) => !helpers.includes(idx)), players); // Kumpels & Rivalen
  // Beziehungen und Form fürs Spiel: Kumpels spielen sich an, wer in Form ist, brennt.
  const regular = [...lineup, ...bench].filter((idx) => !helpers.includes(idx));
  const rels = club.human ? relsMap(relationsAmong(career, regular)) : {};
  for (const p of players) if ((career.players[p.poolIndex]?.form ?? 0) >= 0.3) p.hot = true;
  const drill = club.human ? drillForMatch(career) : null; // wie gut jede Spielweise sitzt (playidea.js)
  return { rels, ...(drill && { drill }), name: club.name, short: club.short, kit: club.kit, keeperKit: club.keeperKit, crest: club.crest ?? defaultCrest(club), tactic: club.human ? { ...tacticOf(club, format), ...matchTactic(career, format), takers: club.tactic?.takers } : tacticOf(club, format), sponsor: clubSponsor(career, club), sleeve: club.human ? clubSleeve(career) : null, players, helpers };
}

// Wer steht vorne auf dem Trikot? Beim eigenen Verein der Trikotsponsor, bei den
// anderen ein fester Betrieb aus dem Ort (manche haben keinen).
export function clubSponsor(career, club) {
  const mine = shirtSponsor(career);
  if (club.human) return mine ? { id: mine.id, name: mine.name, color: sponsorColor(mine) } : null;
  let h = 7;
  for (const ch of String(club.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  if (h % 6 === 0) return null;
  const pool = SPONSORS.filter((s) => s.id !== mine?.id && !s.from); // Gegner: Betriebe aus dem Ort
  const s = pool[h % pool.length];
  return { id: s.id, name: s.name, color: s.color };
}

// Ärmelsponsor des eigenen Vereins (klein auf dem Ärmel); die anderen Vereine haben keinen.
export function clubSleeve(career) {
  const s = sleeveSponsor(career);
  return s ? { id: s.id, name: s.name, color: sponsorColor(s) } : null;
}

// Gegner: ein, zwei Leute fehlen immer.
function aiAvailability(club, rng) {
  const a = {};
  for (const idx of club.squad) a[idx] = rng.chance(0.15) ? 'no' : 'yes';
  return a;
}

// Platz des nächsten eigenen Spiels (mit Wetter) – für die Taktiktafel.
export function nextPitch(career) {
  const f = humanFixture(career);
  if (!f) return nextRelegationPitch(career);
  const home = clubById(career, f.home);
  const league = leagueOf(career);
  const base = PITCHES[home.venue];
  return applyWeather(applyPlatz({ ...turfOf(career, home, base), format: league.format ?? base.format, referee: league.referee || !!base.referee }, career, home), career.week?.weather, heatedHome(career, home));
}

export function prepareMatch(career, fixture, { human = false, duration } = {}) {
  const index = (id) => career.clubs.findIndex((c) => c.id === id);
  const rng = createRng(hashSeed(career.seed, career.season, career.round, index(fixture.home), index(fixture.away)));
  const home = clubById(career, fixture.home);
  const away = clubById(career, fixture.away);
  const league = leagueOf(career);
  const base = PITCHES[home.venue];
  // Das Wetter der Woche gilt auf allen Plätzen der Liga.
  const pitch = applyWeather(applyPlatz({ ...turfOf(career, home, base), format: league.format ?? base.format, referee: league.referee || !!base.referee }, career, home), career.week?.weather, heatedHome(career, home));
  const avail = (c) => (c.human ? career.week.availability : aiAvailability(c, rng));
  const kits = resolveKits(home, away);
  const teamHome = teamForMatch(career, kits.home, pitch.format, avail(home), rng);
  const teamAway = teamForMatch(career, kits.away, pitch.format, avail(away), rng);
  // Matchplan der CPU (AFS Phase 8, intel/matchplan.js): Gegenmittel gegen die erkannte Handschrift des Gegners. Kein Zufallsstrom.
  for (const [club, opp, team] of [[home, away, teamHome], [away, home, teamAway]]) {
    const plan = matchPlan(career, club, opp);
    if (plan) team.tactic = { ...team.tactic, orders: { ...(team.tactic.orders ?? {}), [plan.group]: plan.value } };
  }
  // Der menschliche Verein ist in der Simulation immer Team 0.
  const humanIsAway = human && away.human;
  const teams = humanIsAway ? [teamAway, teamHome] : [teamHome, teamAway];
  const match = createMatch({ seed: rng.int(1, 1e9), pitch, teams, human, duration, incidents: true });
  if (match.referee && pitch.offside) match.officials = officialsFor(career.level); // Gespann nach der Liga (referees.js), nicht in der Halle
  // Freizeitliga: fliegend wechseln; ab der Kreisklasse zählt der Schiri mit.
  match.subRule = subRuleFor(MATCH.subs, career.level);
  // Jeder Verein hat seinen Trainer – der stellt während des Spiels auf seine Art um.
  const persona = (club) => (club.human ? (isPresident(career) ? career.hired?.persona ?? null : null) : coachOf(club).type); // Präsidium: der eingestellte Trainer stellt im Spiel um
  match.coachPersona = humanIsAway ? [persona(away), persona(home)] : [persona(home), persona(away)];
  // Derby: hitziger, mehr Karten – außer man hat sich aufs faire Grillen geeinigt.
  match.derby = (isDerbyFixture(career, fixture) && !career.week?.derbyFair) || grudgeMatch(career, home.human ? away.id : home.id) || ((home.human || away.human) && isRival(career, home.human ? away.id : home.id));
  // Trainer-Rivale (coachrival.js): Ab einer gewissen Hitze wird das Duell hitzig wie ein Derby.
  if ((home.human || away.human) && hotDuel(career)) match.derby = true;
  // Spielertrainer (vom Nutzer, 2026-11-15): Steht er selbst auf dem Platz, ist an der Seitenlinie niemand (render/coaches.js).
  if ((home.human || away.human) && career.coach?.idx != null && career.coach.mode !== 'coachOnly' && !isPresident(career)) {
    match.playerCoach = { team: home.human !== humanIsAway ? 0 : 1, idx: career.coach.idx };
  }
  // Betreuerstab auf der Bank (render/bench.js): bei uns, wer angestellt ist, beim Gegner so viele wie in der Liga üblich.
  const onPitch = new Set(match.players.map((p) => p.poolIndex));
  const crew = (club) => (club.human ? benchCrew(career, { playerOf, playing: onPitch }) : crewAt(career.level ?? 1));
  match.benchCrew = humanIsAway ? [crew(away), crew(home)] : [crew(home), crew(away)];
  if (home.human && tributeFor(career)) match.tribute = tributeFor(career); // Schweigeminute und Trauerflor (farewell.js), nur Darstellung; daheim sind wir Team 0
  if ((home.human || away.human) && facesNemesis(career)) match.coachHeat = career.coachRival.heat ?? 0; // Trainer an der Seitenlinie (sim/coachclash.js, render/coaches.js)
  if (home.human || away.human) applyReferee(career, match); // Schiri aus dem festen Stamm (referees.js)
  // Eigenes Spiel: Manchmal kommt am Spieltag etwas dazwischen.
  if (home.human || away.human) matchdaySurprise(match, humanIsAway || home.human ? 0 : 1, createRng(hashSeed(career.seed, career.season, career.round, 77)), 0.28, null, career.level ?? 1);
  if (home.human || away.human) fixArmband(career, match); // Binde auf dem Platz (captain.js)
  // Zuschauer am Zaun – für die Geräuschkulisse (die Kasse zählt nach dem Spiel selbst).
  const level = career.level ?? 1;
  const fans = level > 5 ? rng.int(...UPPER_FANS[Math.min(12, level)]) : level > 4 ? rng.int(80, 200) : level > 3 ? rng.int(45, 90) : level > 2 ? rng.int(30, 60) : level > 1 ? rng.int(18, 40) : rng.int(5, 14);
  match.crowd = Math.round(fans * (match.derby ? 1.8 : 1) * (home.human ? fansMul(career) : 1));
  if (home.human) match.crowd = Math.min(match.crowd, capacity(career)); // Fassungsvermögen (facilities.js)
  match.homeTeam = humanIsAway ? 1 : 0;
  setVenueHome(match, match.homeTeam);
  // Kleine Geschichten (storylines.js, Punkt 34): Anlässe für Laufschrift, Ticker und Kommentar – nur Text.
  if (home.human || away.human) match.stories = matchStories(career, match, match.teams.findIndex((t) => t.name === (home.human ? home : away).name), home.human ? away.id : home.id);
  // Flutlichtmast ausgefallen und nicht repariert (clublife.js flutlicht_ausfall): Heimspiel am Abend, eine Hälfte im Halbdunkel.
  if (home.human && career.flags?.mastOut === `${career.season}:${career.round}`) match.mastOut = true;
  return { match, humanIsAway, pitch, home, away, helpers: [...teamHome.helpers, ...teamAway.helpers] };
}

// Ungespielte Partie im Hintergrund simulieren, in Häppchen, damit die
// Oberfläche nicht einfriert.
export async function simulate(prepared, { chunk = 6000, yieldFn = () => new Promise((r) => setTimeout(r, 0)) } = {}) {
  const m = prepared.match;
  const log = (m.chances = createChanceLog(m)); // Abschlüsse mit Bild, fürs Tor des Monats (goalofmonth.js)
  let steps = 0;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    if (m.events.length) feedChances(log, m);
    m.events.length = 0;
    if (++steps % chunk === 0) await yieldFn();
  }
  return m;
}

export function simulateSync(prepared) {
  const m = prepared.match;
  const log = (m.chances = createChanceLog(m));
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    if (m.events.length) feedChances(log, m);
    m.events.length = 0;
  }
  return m;
}

// --- Ergebnisse ------------------------------------------------------------------

export function recordResult(career, fixture, prepared) {
  const m = prepared.match;
  const [s0, s1] = m.score;
  fixture.result = prepared.humanIsAway ? { home: s1, away: s0 } : { home: s0, away: s1 };
  // Womit der Mensch aufgelaufen ist – das sieht der nächste CPU-Gegner (AFS Phase 8, intel/matchplan.js seenPattern).
  if (prepared.home?.human || prepared.away?.human) career.seenPlan = { ...(humanClub(career).tactic?.orders ?? {}) };
  const grades = gradePlayers(m);
  for (const p of allPlayers(m)) {
    const rec = career.players[p.poolIndex];
    const st = m.stats.players[p.id];
    if (!rec || !st || st.seconds <= 0) continue;
    rec.apps++;
    rec.lastApp = career.round;
    const share = Math.min(1, st.seconds / (m.duration || st.seconds));
    afterMatchFitness(career, p.poolIndex, share);
    rec.playShare = Math.round(((rec.playShare ?? 0) + share) * 100) / 100; // Spielzeit in ganzen Spielen (Saison)
    rec.goals += st.goals;
    trackScoring(rec, st.goals); // Flaute und Serie (storylines.js)
    rec.assists += st.assists;
    if (grades[p.id] !== undefined) {
      rec.gradeSum += grades[p.id];
      rec.graded++;
      logGrade(rec, career.round, grades[p.id]);
    }
    // Schürfwunden ab ×2 brauchen eine Woche.
    if (p.injury && p.injury.severity >= 2) rec.injuryWeeks = Math.max(rec.injuryWeeks, 1);
  }
  noteGoals(career, prepared); // Tor des Monats (goalofmonth.js)
  recordSeasonAnalytics(career, fixture, prepared); // Spieldaten je Spieler und Verein (seasonstats.js, AFS Phase 1)
  const humanId = humanClub(career).id;
  if (fixture.home === humanId || fixture.away === humanId) {
    rollInjuries(career, prepared); // Zerrung bis Kreuzband
    applyCards(career, prepared); // Sperren aus Rot, Gelb-Rot, fünf Gelben
    memoryAfterMatch(career, prepared); // „ausgerechnet der Ex"
    afterMatchFriends(career, prepared); // Freunde getrennt (friends.js, Punkt 42)
    afterMatchCaptain(career, prepared); // Kapitän: Bank-Gerede, Ansprache in der Krise (captain.js, Punkt 41)
    heirMoments(career); // erstes Tor des Juniors
    matchAchievements(career, m, allPlayers(m)); // Erfolge (achievements.js)
    afterMatchPositions(career, m, humanClub(career).squad); // Gewöhnung & Murren (positions.js)
    {
      const homeH = fixture.home === humanId;
      const oppC = career.clubs.find((x) => x.id === (homeH ? fixture.away : fixture.home));
      matchRecords(career, homeH ? fixture.result.home : fixture.result.away, homeH ? fixture.result.away : fixture.result.home, oppC?.name ?? ''); // Vereinsrekorde (records.js, Punkt 39) – vor afterMatchVoice (c.meetings)
    }
    afterMatchVoice(career, prepared, fixture.home === humanId ? fixture.away : fixture.home);
    const homeSide = fixture.home === humanId;
    recordReferee(career, prepared, homeSide ? fixture.result.home : fixture.result.away, homeSide ? fixture.result.away : fixture.result.home);
  }
  matchFinances(career, fixture, prepared, career.level ?? 1);
  const human = humanClub(career).id;
  if (fixture.home === human) resultMood(career, fixture.result.home, fixture.result.away);
  else if (fixture.away === human) resultMood(career, fixture.result.away, fixture.result.home);
  if (fixture.home === human) sponsorResult(career, fixture.result.home, fixture.result.away, true);
  else if (fixture.away === human) sponsorResult(career, fixture.result.away, fixture.result.home);
  if (isDerbyFixture(career, fixture)) {
    const homeHuman = fixture.home === human;
    derbyResult(career, homeHuman ? fixture.result.home : fixture.result.away, homeHuman ? fixture.result.away : fixture.result.home);
  }
  return fixture.result;
}

export function finishRound(career) {
  if (career.week?.breakWeek === 'winter') return finishWinterBreak(career); // „Weiter“ in der Winterpause: kein Spieltag
  abandonSummerCup(career); // angefangenes Sommerturnier endet mit dem ersten Spieltag
  tributeDone(career);
  autoResolve(career);
  weeklyFinances(career);
  weeklyMood(career);
  weeklyPersonal(career);
  weeklyPrivat(career); // privates Konto und Auftreten des Trainers (privat.js)
  sagaWeek(career);
  weeklyAcademy(career);
  weeklyYouthMatches(career, ownKids(career)); // Jugendspieltag am Wochenende
  weeklyBridge(career); // A-Jugend trainiert bei der Ersten mit
  weeklyFacilities(career);
  weeklyDebt(career);
  const platzNotes = weeklyPlatz(career); // Verschleiß, Pflege des Platzwarts, Grundsteuer
  clubLifeWeek(career); // Förderverein, Beitrag, Kassenwart
  weeklyFitness(career, playerOf, humanClub(career).squad); // erst erholen …
  tickBans(career); // ein Sperrspiel abgesessen
  for (const [key, rec] of Object.entries(career.players)) {
    if (rec.injuryWeeks > 0) {
      rec.injuryWeeks--;
      if (rec.injuryWeeks === 0) backFromInjury(career, Number(key), rec.injury?.weeks ?? 1); // … wer zurückkommt, ist noch nicht ganz da
      if (rec.injuryWeeks === 0) kneeBack(career, Number(key), rec.injury);
    }
    if (rec.injuryWeeks === 0) rec.injury = null;
    if (rec.awayWeeks > 0) rec.awayWeeks--;
  }
  const staffNotes = weeklyStaff(career, { squad: humanClub(career).squad }); // Pauschalen, freie Ämter
  staffNotes.push(...weeklyHired(career)); // Lohn und Laune des eingestellten Trainers (Präsidium)
  staffNotes.push(...weeklyTeam(career)); // Gehälter Trainerteam (ab der Regionalliga)
  const club2 = humanClub(career);
  const line2 = reserveMatchday(career, {
    playerOf,
    squad: club2.squad,
    prospects: career.youth?.prospects ?? [],
    usedFirst: new Set(club2.squad.filter((idx) => career.players[idx]?.lastApp === career.round)),
    unavailable: (idx) => { const r = career.players[idx]; return !r || r.injuryWeeks > 0 || r.awayWeeks > 0 || (r.ban?.games ?? 0) > 0; },
  });
  if (line2) staffNotes.push(line2);
  // A-Jugend als eigenes Team ab der Regionalliga (u19.js): ein Spieltag je Woche, Talente, die bei der Ersten nicht spielten.
  if (ensureU19(career)) {
    const lineU19 = u19Matchday(career, { playerOf, prospects: career.youth?.prospects ?? [], usedFirst: new Set((career.youth?.prospects ?? []).filter((idx) => career.players[idx]?.lastApp === career.round)), unavailable: (idx) => { const r = career.players[idx]; return !r || r.injuryWeeks > 0 || r.awayWeeks > 0; } });
    if (lineU19) staffNotes.push(lineU19);
  }
  careerAchievements(career); // Pokalsieg, Profiluft, Treue (achievements.js)
  career.round++;
  // Winterpause (vom Nutzer gewünscht, 2026-10-21): eine eigene Woche ohne Ligaspiel vor dem Spieltag nach der Hinrunde –
  // dort liegt das Hallenturnier. Vorher lag es in der Woche des Spieltags, direkt vor dem Ligaspiel.
  if (!seasonOver(career) && career.round === winterRound(career) && career.flags?.winterBreak !== career.season) {
    career.week = winterBreakWeek(career);
    deliverNews(career, career.week.chat); // Meldungen vom letzten Spiel vor der Pause
    runHooks('breakWeek', career); // Transfermarkt: Wechselperiode II öffnet schon in der Winterpause
  } else startWeek(career);
  if (career.week) deliverGrumbles(career, career.week.chat); // Murren wegen fremder Position
  for (const text of coachWeek(career)) career.week?.chat.push({ from: null, text, time: 'Mo 08:05' }); // Präsidium: der Trainer erledigt seine Wochenarbeit
  for (const text of staffNotes) career.week?.chat.push({ from: null, text, time: 'Mo 08:00' });
  for (const text of platzNotes) career.week?.chat.push({ from: null, text, time: 'Mo 08:05' });
  // Versprochene Einsätze für Neuzugänge: nach zwei Spieltagen abrechnen.
  checkPromises(career, humanClub(career).squad, (idx, text) => career.week?.chat.push({ from: idx, text, time: 'Mo 08:15' }));
  monthlyAward(career, awardDeps(career));
  monthlyCoachAward(career, coachName(career)); // Trainer des Monats (coachawards.js)
  runHooks('finishRound', career);
}

// Spieltag, vor dem die Winterpause liegt (Saisonmitte; die Pokale meiden diese Woche, pokal.js).
export const winterRound = (c) => Math.floor(c.fixtures.length / 2);

// Woche der Winterpause: kein Ligaspiel, keine Ereignisse und Gerüchte (die laufenden bleiben am Brett). Die Wochenaktionen gibt es
// trotzdem – die Wechselperiode II ist offen (vorher 0: alles am Brett blieb ausgegraut, vom Nutzer gemeldet 2026-11-06). Wer verletzt,
// gesperrt oder verreist ist, fehlt beim Hallenturnier – sonst sind alle da (wie relegationWeek).
function winterBreakWeek(career) {
  const club = humanClub(career);
  const availability = {};
  for (const idx of club.squad) {
    const rec = career.players[idx] ?? {};
    availability[idx] = (isCoach(career, idx) && coachAway(career)) || rec.injuryWeeks > 0 || isBanned(career, idx) || rec.awayWeeks > 0 ? 'no' : 'yes';
  }
  const text = tr('Winterpause! Kein Ligaspiel diese Woche. Wer Lust hat: Hallenturnier am Wochenende.', 'Winter break! No league game this week. Anyone up for it: indoor tournament at the weekend.');
  return { breakWeek: 'winter', availability, chat: [{ from: null, text, time: 'Mo 08:00', me: true }], nudges: 0, nudged: [], lineup: null, training: null, event: null, weather: rollWeather(career), postponed: null, rumors: career.week?.rumors ?? [], actions: SCOUT_ACTIONS };
}

// „Weiter“ nach der Winterpause: Die Woche zählt für Kasse, Erholung, Verletzungen und Ämter, aber nicht als Spieltag
// (keine Sperre abgesessen, kein Spieltag weitergezählt). Danach beginnt die Woche des nächsten Spieltags.
export function finishWinterBreak(career) {
  if (career.week?.breakWeek !== 'winter') return;
  weeklyFinances(career);
  weeklyFitness(career, playerOf, humanClub(career).squad);
  weeklyBridge(career); // A-Jugend trainiert auch in der Pause mit
  for (const [key, rec] of Object.entries(career.players)) {
    if (rec.injuryWeeks > 0) {
      rec.injuryWeeks--;
      if (rec.injuryWeeks === 0) backFromInjury(career, Number(key), rec.injury?.weeks ?? 1);
      if (rec.injuryWeeks === 0) kneeBack(career, Number(key), rec.injury);
    }
    if (rec.injuryWeeks === 0) rec.injury = null;
    if (rec.awayWeeks > 0) rec.awayWeeks--;
  }
  const notes = weeklyStaff(career, { squad: humanClub(career).squad });
  notes.push(...weeklyHired(career));
  notes.push(...weeklyTeam(career));
  (career.flags ??= {}).winterBreak = career.season;
  startWeek(career);
  for (const text of notes) career.week?.chat.push({ from: null, text, time: 'Mo 08:00' });
}

// Läuft gerade ein Turnier des eigenen Vereins (Sommer, Halle, Stadt)? Dann ist das nächste eigene Spiel ein Turnierspiel
// (5 gegen 5), und die Aufstellung dafür steht getrennt von der Liga (week.cupLineup) – zwischen den Spielen rotierbar.
export const runningCup = (career) => ['sommer', 'halle', 'stadt'].find((k) => { const t = career.cups?.[k]; return t && t.season === career.season && t.stage !== 'done'; }) ?? null;
const lineupKey = (career) => (runningCup(career) ? 'cupLineup' : 'lineup');
export const lineupOf = (career) => career.week?.[lineupKey(career)] ?? null;

const awardDeps = (career) => ({ playerOf: (idx) => playerOf(career, idx), clubOfIdx: (idx) => career.clubs.find((c) => c.squad.includes(idx)) ?? null });

export function table(career) {
  const rows = Object.fromEntries(career.clubs.map((c) => [c.id, { club: c, played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }]));
  for (const round of career.fixtures)
    for (const f of round) {
      if (!f.result) continue;
      const h = rows[f.home];
      const a = rows[f.away];
      h.played++;
      a.played++;
      h.gf += f.result.home;
      h.ga += f.result.away;
      a.gf += f.result.away;
      a.ga += f.result.home;
      if (f.result.home > f.result.away) {
        h.w++;
        a.l++;
        h.pts += 3;
      } else if (f.result.home < f.result.away) {
        a.w++;
        h.l++;
        a.pts += 3;
      } else {
        h.d++;
        a.d++;
        h.pts++;
        a.pts++;
      }
    }
  // Punktgleichheit nach DFB-Spielordnung § 46 Nr. 1.3 (core/standings.js): Tordifferenz, Tore, direkter Vergleich, Auswärtstore.
  const games = [];
  for (const round of career.fixtures) for (const f of round) if (f.result) games.push({ home: f.home, away: f.away, hg: f.result.home, ag: f.result.away });
  const list = Object.values(rows);
  for (const r of list) {
    r.id = r.club.id;
    const ded = deductionOf(career, r.id); // Punktabzug (debt.js, Balancing-QA V8)
    if (ded) (r.pts -= ded), (r.deducted = ded);
  }
  return rankTable(list, games, { fallback: (x, y) => x.club.name.localeCompare(y.club.name) });
}

// --- Speichern ---------------------------------------------------------------------

// Drei Speicherplätze. Platz 1 nutzt den alten Schlüssel – bestehende Spielstände bleiben.
export const SLOTS = [1, 2, 3];
const SLOT_KEY = 'sunday-league:slot';
const slotKey = (slot) => (slot === 1 ? 'sunday-league:career' : `sunday-league:career:${slot}`);

export function activeSlot(storage = globalThis.localStorage) {
  try {
    const n = Number(storage?.getItem(SLOT_KEY));
    return SLOTS.includes(n) ? n : 1;
  } catch {
    return 1;
  }
}

export function setActiveSlot(slot, storage = globalThis.localStorage) {
  try {
    storage?.setItem(SLOT_KEY, String(slot));
  } catch {
    // egal
  }
}

// Automatische Sicherung (ROADMAP 11.18 Punkt 4): je Platz ein zweiter Stand – der letzte vor dem Saisonwechsel. Beginnt eine
// neue Saison, wandert der bisher gespeicherte Stand (Ende der alten Saison) in die Sicherung; dorthin kann man unter
// „Spielstände“ zurück. Eine Sicherung je Platz, weil der Browser-Speicher knapp ist (ein Stand hat 100–230 KB, gemessen über
// 15 Saisons; drei Plätze mit Sicherung bleiben unter der üblichen Grenze von 5 MB). Reicht der Platz nicht, fällt die
// Sicherung weg – der Spielstand selbst geht vor.
const backupKey = (slot) => `${slotKey(slot)}:backup`;
const metaKey = (slot) => `${slotKey(slot)}:meta`;
const readMeta = (storage, slot) => {
  try {
    return JSON.parse(storage?.getItem(metaKey(slot)) ?? 'null');
  } catch {
    return null;
  }
};
function rotateBackup(career, storage, slot) {
  const meta = readMeta(storage, slot);
  if (meta && meta.seed !== career.seed) storage.removeItem(backupKey(slot)); // anderer Spielstand im Platz: alte Sicherung gehört nicht dazu
  else if (meta && career.season > meta.season) {
    const old = storage.getItem(slotKey(slot));
    if (old) {
      try {
        storage.setItem(backupKey(slot), old);
      } catch {
        storage.removeItem(backupKey(slot));
      }
    }
  }
}

// Gescheitertes Speichern melden (main.js hängt hier die Anzeige ein, app/safety.js); sonst merkt es niemand (technische Prüfung SAV-02).
export const SAVING = { failed: null };

export function saveCareer(career, storage = globalThis.localStorage, slot = activeSlot(storage)) {
  try {
    career.savedAt = Date.now();
    const raw = JSON.stringify(career);
    try {
      rotateBackup(career, storage, slot);
    } catch {
      // ohne Sicherung weiter
    }
    try {
      storage?.setItem(slotKey(slot), raw);
    } catch {
      storage.removeItem(backupKey(slot)); // Speicher voll: Sicherung opfern, noch einmal versuchen
      storage.setItem(slotKey(slot), raw);
    }
    try {
      storage?.setItem(metaKey(slot), JSON.stringify({ season: career.season, seed: career.seed }));
    } catch {
      // egal
    }
    return true;
  } catch (err) {
    SAVING.failed?.(career, err);
    return false;
  }
}

// Die Sicherung wird zum Spielstand (der bisherige Stand ist danach weg; die Sicherung bleibt stehen).
export function restoreBackup(storage = globalThis.localStorage, slot = activeSlot(storage)) {
  try {
    const raw = storage?.getItem(backupKey(slot));
    const c = raw ? parseCareer(raw) : null;
    if (!c) return false;
    storage.setItem(slotKey(slot), raw);
    storage.setItem(metaKey(slot), JSON.stringify({ season: c.season, seed: c.seed }));
    return true;
  } catch {
    return false;
  }
}

// Ohne eigenen Verein oder Spielplan ist es kein Stand dieses Spiels.
const isCareer = (c) => c?.version === SAVE_VERSION && Array.isArray(c.clubs) && c.clubs.some((x) => x?.human) && Array.isArray(c.fixtures);
function parseCareer(raw) {
  const c = JSON.parse(raw);
  return isCareer(c) ? migrateCareer(cleanTexts(c)) : null;
}

// Lässt sich ein Stand nicht öffnen, gilt der Platz nicht einfach als leer (technische Prüfung SAV-01): Der Rohtext wird unter eigenem
// Namen aufgehoben, bis jemand ihn löscht – auch wenn im selben Platz längst eine neue Karriere läuft.
const damagedKey = (slot) => `${slotKey(slot)}:beschaedigt`;
export const damagedRaw = (storage = globalThis.localStorage, slot = activeSlot(storage)) => storage?.getItem(damagedKey(slot)) ?? null;
export function keepDamaged(storage = globalThis.localStorage, slot = activeSlot(storage)) {
  try {
    const raw = storage?.getItem(slotKey(slot));
    if (raw) storage.setItem(damagedKey(slot), raw);
  } catch {
    // kein Platz für die Kopie: Der Stand selbst bleibt liegen, bis er mit Rückfrage überschrieben wird
  }
}
export const dropDamaged = (storage = globalThis.localStorage, slot = activeSlot(storage)) => storage?.removeItem(damagedKey(slot));

export function loadCareer(storage = globalThis.localStorage, slot = activeSlot(storage)) {
  let raw = null;
  try {
    raw = storage?.getItem(slotKey(slot)) ?? null;
    const c = raw ? parseCareer(raw) : null;
    if (c && damagedRaw(storage, slot) === raw) dropDamaged(storage, slot); // lässt sich nach einem Update wieder öffnen
    if (c || !raw) return c;
  } catch (err) {
    console.warn('Spielstand lässt sich nicht öffnen:', err?.message ?? err);
  }
  keepDamaged(storage, slot);
  return null;
}

// Eckdaten eines gespeicherten Stands, ohne ihn zu laden (Laden würde den Spielerpool umstellen). null: kein lesbarer Stand.
function peek(raw) {
  try {
    const c = JSON.parse(raw ?? 'null');
    if (!isCareer(c)) return null;
    return { club: c.clubs.find((x) => x.human).name, season: c.season, round: Math.min(c.round + 1, c.fixtures.length), rounds: c.fixtures.length, coach: c.coach ? `${c.coach.first ?? ''} ${c.coach.last ?? ''}`.trim() : '', savedAt: c.savedAt ?? null };
  } catch {
    return null;
  }
}

// Kurzinfo je Platz für die Übersicht: Verein, Saison, Spieltag, gespeichert am. damaged: belegt, aber nicht zu öffnen;
// kept: ein beschädigter Stand ist aufgehoben (auch neben einer neuen Karriere).
export function slotSummaries(storage = globalThis.localStorage) {
  return SLOTS.map((slot) => {
    const raw = storage?.getItem(slotKey(slot)) ?? null;
    const kept = damagedRaw(storage, slot);
    const b = peek(storage?.getItem(backupKey(slot)));
    const backup = b && { season: b.season, round: b.round, rounds: b.rounds, savedAt: b.savedAt };
    if (!raw) return { slot, empty: true, kept: !!kept };
    const info = kept === raw ? null : peek(raw);
    return info ? { slot, backup, kept: !!kept, ...info } : { slot, backup, kept: !!kept, damaged: true };
  });
}

// Export als Datei: mit Kennung, damit beim Import nichts Fremdes durchrutscht.
export function exportCareer(career) {
  return JSON.stringify({ game: 'sunday-league', version: SAVE_VERSION, exportedAt: new Date().toISOString(), career }, null, 1);
}

export function importCareer(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('json');
  }
  const raw = data?.game === 'sunday-league' ? data.career : data;
  if (!isCareer(raw)) throw new Error('format');
  return parseCareer(JSON.stringify(raw));
}

export function deleteCareer(storage = globalThis.localStorage, slot = activeSlot(storage)) {
  try {
    storage?.removeItem(slotKey(slot));
    storage?.removeItem(backupKey(slot));
    storage?.removeItem(metaKey(slot));
    dropDamaged(storage, slot);
  } catch {
    // egal
  }
}
