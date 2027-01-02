// Jugendabteilung, Karriereende und Ehrenamt: Talente kommen aus der eigenen
// A-Jugend, Ehemalige bleiben dem Verein als Co-Trainer, Wirt oder Platzwart.
import { tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { personName } from '../data/origins.js';
import { hasTrait } from '../data/traits.js';
import { MIND_KEYS } from '../sim/mind.js';
import { ATTR_KEYS } from '../sim/strength.js';
import { niveauFits } from './career.js';
import { onPromote } from './bridge.js';
import { ANNALS } from './annals.js';
import { annal } from './sagas.js';

const YOUTH_MAX_AGE = 19;
// Wirkungen: Spielwerte. Masseur und Zeugwart kosten unbesetzt keine Kraft (personal.js missingStaff), sie sind ein Zusatz.
export const STAFF_ROLES = {
  cotrainer: { name: tr('Co-Trainer', 'Assistant manager'), effect: tr('Spieler entwickeln sich schneller (+15 %).', 'Players develop faster (+15 %).') },
  wirt: { name: tr('Wirt im Vereinsheim', 'Clubhouse bar manager'), effect: tr('Mehr Getränkeverkauf bei Heimspielen (+30 %).', 'More drinks sales at home games (+30 %).') },
  platzwart: { name: tr('Platzwart', 'Groundsman'), effect: tr('Halbe Platzmiete – er macht den Platz selbst.', 'Half the pitch rent – he looks after the pitch himself.') },
  masseur: { name: tr('Masseur', 'Massage therapist'), effect: tr('Etwas weniger Verletzungen (−5 %).', 'Slightly fewer injuries (−5 %).') },
  zeugwart: { name: tr('Zeugwart', 'Kit man'), effect: tr('Kein Waschunfall mit den Trikots, die Stimmung bleibt etwas besser.', 'No laundry accidents with the shirts, the mood stays a bit better.') },
  scout: { name: tr('Spielerbeobachter', 'Scout'), effect: tr('Sieht sich jede Woche einen Spieler von der Gerüchteküche an, du brauchst dafür keine Aktion.', 'Watches one player from the rumour board every week, at no cost of your actions.') },
};
export const ZEUGWART_MOOD = 0.01; // je Woche, halb so viel wie ein Teamchemie-Typ (events.js weeklyMood)
export const masseurInjuryMul = (c) => (c.staff?.masseur ? 0.95 : 1);

// Der Jugendleiter der ersten Stunde springt immer ein, wenn das Amt frei wird. Lebt er nicht mehr (farewell.js), macht es ein anderer.
export function standIn(career) {
  const gone = new Set((career.farewell?.dead ?? []).map((d) => d.name));
  let name = 'Heinz Brückner';
  for (let n = 1; gone.has(name); n++) name = personName(createRng(((career.seed ?? 0) * 131 + n * 7919) >>> 0), 58);
  return { name, quality: 0.4, from: null };
}

export function initYouth(career) {
  career.youth ??= { coach: { name: 'Heinz Brückner', quality: 0.4, from: null }, prospects: [] };
  career.staff ??= { cotrainer: null, wirt: null, platzwart: null };
  // Alte Stände: „der Betreuer“ war nur ein Name ohne Amt.
  if (career.flags?.betreuer) {
    career.staff.zeugwart ??= { idx: null, name: career.flags.betreuer };
    delete career.flags.betreuer;
  }
  career.alumni ??= [];
  return career;
}

const taken = (career) =>
  new Set([...career.clubs.flatMap((c) => c.squad), ...career.youth.prospects, ...career.alumni.map((a) => a.idx), ...(career.farewell?.dead ?? []).map((d) => d.idx)]);

// Neuer Jahrgang in der A-Jugend. deps: { getPool, playerOf, freshRecord }
export function youthIntake(career, deps, rng = createRng(career.seed + career.season * 7919)) {
  const { getPool, playerOf, freshRecord } = deps;
  const pool = getPool();
  const quality = career.youth.coach.quality;
  const count = 2 + (quality >= 0.6 ? 1 : 0) + (deps.extra ?? 0); // Jugendhaus: einer mehr
  const used = taken(career);
  // Stärkemodell 3: Jeder Pool-Spieler hat ein Niveau (sim/niveau.js, Aufschlag je Liga). Der eigene Jahrgang kommt vom Niveau der
  // eigenen Liga (niveauFits, wie Zugänge von außen) – sonst stand ein 17-Jähriger vom Profi-Niveau (Stärke bis 125) in der A-Jugend
  // eines Freizeitligisten (vom Nutzer gemeldet, 2026-11-06). Bessere Jahrgänge bringen Jugendtrainer, Jugendhaus, Internat und NLZ.
  const young = pool.everyone().filter((p) => !used.has(p.poolIndex) && niveauFits(career, p.poolIndex) && playerOf(career, p.poolIndex).age <= 18 && p.tier !== 'legende');
  // Ein guter Jugendtrainer holt öfter die Talentierten.
  const weights = { ok: 0.65 - quality * 0.3, gut: 0.3 + quality * 0.2, stark: 0.05 + quality * 0.1 };
  const intake = [];
  for (let n = 0; n < count && young.length; n++) {
    let r = rng.next() * Object.values(weights).reduce((a, b) => a + b, 0);
    let tier = 'ok';
    for (const [t, w] of Object.entries(weights)) if ((r -= w) < 0) {
      tier = t;
      break;
    }
    const candidates = young.filter((p) => p.tier === tier && !intake.includes(p.poolIndex));
    const p = rng.pick(candidates.length ? candidates : young.filter((q) => !intake.includes(q.poolIndex)));
    if (!p) break;
    intake.push(p.poolIndex);
    career.players[p.poolIndex] ??= freshRecord();
  }
  career.youth.prospects.push(...intake);
  return intake;
}

// Talente entwickeln sich in der Jugend – mit einem guten Trainer schneller.
// factor(idx): Mittrainieren bei der Ersten und ein Pate bringen mehr (siehe bridge.js).
export function developYouth(career, factor = () => 1) {
  const q = career.youth.coach.quality;
  for (const idx of career.youth.prospects) {
    const rec = career.players[idx];
    rec.delta ??= {};
    const f = factor(idx);
    for (const k of [...ATTR_KEYS, ...MIND_KEYS]) { // Spielintelligenz (Phase 6b) wächst in der Jugend mit
      rec.delta[k] = (rec.delta[k] ?? 0) + 0.035 * (0.6 + q) * f;
    }
  }
}

// Zu alt für die Jugend und nicht hochgezogen → wechselt zum Nachbarn.
export function expireYouth(career, playerOf) {
  const leaving = career.youth.prospects.filter((idx) => playerOf(career, idx).age > YOUTH_MAX_AGE);
  career.youth.prospects = career.youth.prospects.filter((idx) => !leaving.includes(idx));
  for (const idx of leaving) delete career.players[idx];
  return leaving;
}

export function promoteProspect(career, idx, maxSquad) {
  const club = career.clubs.find((c) => c.human);
  if (!career.youth.prospects.includes(idx) || club.squad.length >= maxSquad) return false;
  career.youth.prospects = career.youth.prospects.filter((x) => x !== idx);
  club.squad.push(idx);
  if (career.players[idx]) career.players[idx].fromYouth = true; // eigenes Gewächs
  onPromote(career, idx); // Reife und Pate (Brücke A-Jugend → Erste)
  if (career.week) career.week.availability[idx] = 'yes';
  return true;
}

// Wer hört auf? Alte Hasen – und wer ab 33 nur noch auf der Bank sitzt.
export function retirementChance(p, rec) {
  const age = p.age;
  if (age >= 40) return 0.8;
  if (age >= 38) return 0.5;
  if (age >= 36) return 0.25;
  if (age >= 33 && rec.apps <= 1) return 0.3;
  return 0;
}

export function coachQuality(p) {
  const leader = hasTrait(p, 'anfuehrer') || hasTrait(p, 'ex_profi') ? 0.2 : 0;
  return Math.min(0.95, (p.attrs.technique + p.attrs.passing) / 2 + leader);
}

// Karriereende zum Saisonwechsel; Ehemalige übernehmen ein Ehrenamt.
export function retirements(career, deps, minSquad, rng = createRng(career.seed + career.season * 104729)) {
  const { playerOf, book } = deps;
  const club = career.clubs.find((c) => c.human);
  const out = [];
  for (const idx of [...club.squad]) {
    if (club.squad.length <= minSquad) break;
    if (career.coach?.idx === idx) continue; // du hörst nicht einfach auf
    const p = playerOf(career, idx);
    const rec = career.players[idx];
    if (!rng.chance(retirementChance(p, rec))) continue;
    club.squad = club.squad.filter((x) => x !== idx);
    const q = coachQuality(p);
    let role = tr('Ehrenmitglied', 'honorary member');
    if (!career.staff.cotrainer) {
      career.staff.cotrainer = { idx, name: p.name };
      role = STAFF_ROLES.cotrainer.name;
    } else if (q > career.youth.coach.quality) {
      career.youth.coach = { name: p.name, quality: q, from: idx };
      role = tr('Jugendtrainer', 'youth coach');
    } else if (!career.staff.wirt) {
      career.staff.wirt = { idx, name: p.name };
      role = STAFF_ROLES.wirt.name;
    } else if (!career.staff.platzwart) {
      career.staff.platzwart = { idx, name: p.name };
      role = STAFF_ROLES.platzwart.name;
    } else if (!career.staff.zeugwart) {
      career.staff.zeugwart = { idx, name: p.name };
      role = STAFF_ROLES.zeugwart.name;
    }
    const apps = (rec.total?.apps ?? 0) + rec.apps;
    const goals = (rec.total?.goals ?? 0) + rec.goals;
    career.alumni.push({ idx, name: p.name, age: p.age, apps, goals, season: career.season, role, number: career.numbers?.[idx] ?? null });
    if (apps >= ANNALS.veteran) annal(career, tr(`${p.name} hört nach ${apps} Spielen auf (${role}).`, `${p.name} retires after ${apps} games (${role}).`), 'karriereende', { [`p${idx}`]: p.name });
    book(career, tr(`Abschiedsparty für ${p.name}`, `Farewell party for ${p.name}`), 30);
    out.push({ idx, name: p.name, age: p.age, apps, goals, role });
  }
  return out;
}

// Ämter stehen in der Sprache im Spielstand, in der sie vergeben wurden – für die Anzeige übersetzen.
const ROLE_EN = {
  'Co-Trainer': 'assistant manager', 'Wirt im Vereinsheim': 'clubhouse bar manager', Platzwart: 'groundsman', Zeugwart: 'kit man', Jugendtrainer: 'youth coach',
  Ehrenmitglied: 'honorary member', 'Betreuer und Zeugwart': 'kit man and helper', Ehrenpräsident: 'honorary president', Schiedsrichter: 'referee',
};
export const roleName = (role) => tr(role, ROLE_EN[role] ?? role);
